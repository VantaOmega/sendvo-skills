// Turns a finished front and back picture into the two-page PDF Sendvo's
// "Upload finished design" takes, and says what would print badly.

import { BLEED_DESIGN_UNITS } from "./design-rules.mjs";
import { BriefError } from "./brief.mjs";
import { sizeFacts } from "./guide.mjs";
import { jpegLight } from "./jpeg.mjs";
import { pngPixels, readPicture } from "./pictures.mjs";
import { deflateSync } from "node:zlib";

const BLEED = BLEED_DESIGN_UNITS;
const MAX_PDF = 50 * 1024 * 1024;
const PDF_START = Buffer.from("%PDF-1.4\n%âãÏÓ\n", "latin1");
function buildArtwork(files, size, method, fit = "exact") {
	const facts = sizeFacts(size, method);
	const stops = [];
	const warnings = [];
	const pages = [];
	if (files.front.bytes.equals(files.back.bytes)) warnings.push("The front and the back are the same picture. Check that you meant that.");
	for (const side of ["front", "back"]) {
		const { name, bytes } = files[side];
		const picture = readPicture(bytes, name);
		const before = stops.length;
		const problem = sizeProblem(picture, facts, name);
		if (problem === "no-bleed" && fit !== "enlarge") stops.push(`${name} is ${picture.width} x ${picture.height}, the finished card shape with no bleed. Export it at ${px(facts)} with the background running to the edges. Or use --enlarge, which grows it to cover the bleed. The cut then takes ${trimmed(picture, facts)}.`);
		else if (problem === "no-bleed") warnings.push(`${name} was enlarged to make the bleed, so the cut takes ${trimmed(picture, facts)}. Look at the finished edges in the PDF, 1/8 inch in from each side.`);
		else if (problem === "shape") stops.push(`${name} is ${picture.width} x ${picture.height}, which is the wrong shape for a ${facts.size} card. Export it at ${px(facts)}.`);
		const dpi = Math.min(picture.width / facts.artworkIn.width, picture.height / facts.artworkIn.height);
		if (dpi < 150) stops.push(`${name} works out to ${Math.floor(dpi)} DPI and will print blurry. Export it at ${px(facts)}.`);
		else if (dpi < 250) warnings.push(`${name} works out to ${Math.floor(dpi)} DPI. It will print, but ${px(facts)} is sharper.`);
		if (picture.type === "webp") {
			stops.push(`${name} is a WebP. Export it as PNG or JPEG for the print file.`);
			continue;
		}
		if (picture.channels === 4) {
			stops.push(`${name} is a CMYK JPEG. Export it in RGB (sRGB); colors are converted for print later.`);
			continue;
		}
		if (stops.length > before) continue;
		const pixels = picture.type === "png" ? pngPixels(picture, name) : void 0;
		const light = pixels ? lightOf(pixels, picture.width) : lightOfJpeg(picture, name);
		if (side === "back" && hasInkInPanel(light, picture, facts)) warnings.push("The mailing panel on the back isn't blank and white. The address and barcode print there, so color or artwork under them is lost or makes them unreadable. Compare with the guide.");
		pages.push({
			picture,
			pixels
		});
	}
	const pdf = stops.length === 0 ? writePdf(pages, facts) : Buffer.alloc(0);
	if (pdf.length > MAX_PDF) stops.push("The PDF came out over 50 MB. Save the pictures as high-quality JPEG and run this again.");
	return {
		pdf,
		stops,
		warnings,
		facts
	};
}
const px = (facts) => `${facts.artworkPx.width} x ${facts.artworkPx.height} px`;
function sizeProblem(picture, facts, name) {
	if (Math.min(picture.width, picture.height) < 1) throw new BriefError(`${name} is empty.`);
	const shape = picture.width / picture.height;
	const near = (box) => Math.abs(shape / (box.width / box.height) - 1) < .004;
	if (near(facts.artworkIn)) return null;
	return near(facts.trimIn) ? "no-bleed" : "shape";
}
const lightOf = (pixels, width) => (x, y) => {
	const at = (y * width + x) * 3;
	return pixels[at] * .3 + pixels[at + 1] * .59 + pixels[at + 2] * .11;
};
function lightOfJpeg({ bytes }, name) {
	try {
		return jpegLight(bytes);
	} catch {
		throw new BriefError(`${name} can't be read all the way through, so it may not print. Open it, save it again as a PNG, and use that.`);
	}
}
function hasInkInPanel(lightAt, picture, facts) {
	const page = {
		w: facts.canvas.width + BLEED * 2,
		h: facts.canvas.height + BLEED * 2
	};
	const scale = Math.max(page.w / picture.width, page.h / picture.height);
	const left = (page.w - picture.width * scale) / 2;
	const top = (page.h - picture.height * scale) / 2;
	const inside = picture.type === "jpeg" ? 8 * scale : 0;
	let inked = 0;
	let looked = 0;
	for (const zone of facts.zones.filter((item) => item.mustStayEmpty)) for (let row = 1; row < 100; row += 1) for (let column = 1; column < 200; column += 1) {
		const across = inside + (zone.w - inside * 2) * column / 200;
		const down = inside + (zone.h - inside * 2) * row / 100;
		const x = Math.floor((zone.x + BLEED + across - left) / scale);
		const y = Math.floor((zone.y + BLEED + down - top) / scale);
		looked += 1;
		if (lightAt(Math.min(x, picture.width - 1), Math.min(y, picture.height - 1)) < 238) inked += 1;
	}
	return inked > looked * .003;
}
function trimmed({ width, height }, { artworkIn, trimIn }) {
	const grown = Math.max(artworkIn.width / width, artworkIn.height / height);
	const lost = (pixels, trim) => (1 - trim / (pixels * grown)) / 2 * trim;
	const inches = (value) => `${value.toFixed(2)} inch`;
	return `${inches(lost(width, trimIn.width))} off the left and right of the picture, and ${inches(lost(height, trimIn.height))} off the top and bottom`;
}
function writePdf(pages, facts) {
	const W = facts.artworkIn.width * 72;
	const H = facts.artworkIn.height * 72;
	const objects = [];
	const add = (head, stream) => {
		objects.push(stream ? Buffer.concat([
			Buffer.from(`${head.replace(/>>$/, `/Length ${stream.length} >>`)}\nstream\n`),
			stream,
			Buffer.from("\nendstream")
		]) : Buffer.from(head));
		return objects.length;
	};
	add("<< /Type /Catalog /Pages 2 0 R >>");
	add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
	for (const { picture, pixels } of pages) {
		const first = objects.length + 1;
		const cover = Math.max(W / picture.width, H / picture.height);
		const w = picture.width * cover;
		const h = picture.height * cover;
		const n = (value) => Number(value.toFixed(3));
		add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(W)} ${n(H)}] /Contents ${first + 1} 0 R /Resources << /XObject << /Art ${first + 2} 0 R >> >> >>`);
		add("<< >>", Buffer.from(`q ${n(w)} 0 0 ${n(h)} ${n((W - w) / 2)} ${n((H - h) / 2)} cm /Art Do Q`));
		const gray = picture.channels === 1;
		add(`<< /Type /XObject /Subtype /Image /Width ${picture.width} /Height ${picture.height} /BitsPerComponent 8 /ColorSpace /${gray ? "DeviceGray" : "DeviceRGB"} /Filter /${pixels ? "FlateDecode" : "DCTDecode"} >>`, pixels ? deflateSync(pixels, { level: 6 }) : picture.bytes);
	}
	const parts = [PDF_START];
	let at = parts[0].length;
	const offsets = objects.map((object, i) => {
		const whole = Buffer.concat([
			Buffer.from(`${i + 1} 0 obj\n`),
			object,
			Buffer.from("\nendobj\n")
		]);
		const start = at;
		parts.push(whole);
		at += whole.length;
		return start;
	});
	parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${at}\n%%EOF\n`));
	return Buffer.concat(parts);
}

export { buildArtwork };
