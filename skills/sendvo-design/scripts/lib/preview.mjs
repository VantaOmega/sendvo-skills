// A page that shows both sides the way they print, with the mail areas marked.

import { TRACKING_NUMBER_KEY, deliveryMethodForPostcard, formatFor } from "./design-rules.mjs";
import { designMergeFallbackValues } from "./lettering.mjs";
import { guideLines } from "./guide.mjs";
import { renderPostcardHtml } from "./drawing.mjs";
import { isLibraryPicture } from "./compile.mjs";

const SAMPLE_VALUES = new Map([
	["first_name", "Jordan"],
	["last_name", "Rivera"],
	["mailing_line1", "12 Oak Street"],
	["mailing_line2", ""],
	["mailing_city", "Fairview"],
	["mailing_state", "OH"],
	["mailing_postal_code", "45000"],
	["property_line1", "12 Oak Street"],
	["property_city", "Fairview"],
	["property_state", "OH"],
	["property_postal_code", "45000"],
	["avm_cents", "$312,000"]
]);
function valuesFor(design, samples = {}, isBlank = false) {
	const { formatted } = design.trackingNumber ?? {};
	const own = Object.entries({
		...samples,
		...formatted ? { [TRACKING_NUMBER_KEY]: formatted } : {}
	}).filter(([, sample]) => sample !== "");
	if (!isBlank) return new Map([...SAMPLE_VALUES, ...own]);
	const phone = own.filter(([key]) => key === TRACKING_NUMBER_KEY);
	return new Map([...designMergeFallbackValues(design), ...phone]);
}
function senderOf(sender) {
	const { line1, line2, city, region, postalCode } = sender?.returnAddress ?? {
		line1: "Your return address",
		city: "Your City",
		region: "ST",
		postalCode: "00000"
	};
	return {
		senderName: sender?.name ?? "Your Business",
		returnAddressLine1: line1,
		returnAddressLine2: line2 ?? "",
		returnCity: city,
		returnState: region,
		returnPostalCode: postalCode
	};
}
const PLACEHOLDER = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40"><rect width="60" height="40" fill="#9FB3C8"/><circle cx="44" cy="11" r="5" fill="#fff" opacity=".7"/><path d="M0 40 20 16 34 32 44 22 60 40Z" fill="#486581" opacity=".6"/></svg>`).toString("base64")}`;
function sideHtml({ design, photos, values, sender }, side) {
	const copy = structuredClone(design);
	const swaps = [];
	for (const element of copy[side].elements) {
		if (element.kind !== "image") continue;
		const given = photos.get(element.id);
		if (!given && element.url && !isLibraryPicture(element.url)) continue;
		const stand = `https://sample.convex.cloud/api/storage/picture-${swaps.length}-of-card`;
		element.url = stand;
		swaps.push([stand, given ?? PLACEHOLDER]);
	}
	let html = renderPostcardHtml(copy, side, {
		sender: senderOf(sender),
		postalChrome: "preview",
		mergeValues: values
	});
	for (const [stand, picture] of swaps) html = html.replaceAll(stand, picture);
	return html;
}
const attribute = (html) => html.replaceAll("&", "&amp;").replaceAll("\"", "&quot;");
const escape = (text) => attribute(text).replaceAll("<", "&lt;");
function card(look, side, guides, title = side) {
	const { design } = look;
	const { designW, designH } = formatFor(design.size);
	const scale = 96 / 84;
	const [w, h] = [designW * scale, designH * scale];
	const method = deliveryMethodForPostcard(design.size, design.deliveryMethod);
	const overlay = guides ? `<svg class="guides" viewBox="0 0 ${designW} ${designH}" width="${w}" height="${h}">${guideLines(design.size, method, side, true)}</svg>` : "";
	return `<div class="card" style="width:${w}px;height:${h}px"><iframe title="${title}" srcdoc="${attribute(sideHtml(look, side))}" style="width:${w + 24}px;height:${h + 24}px"></iframe>${overlay}</div>`;
}
const STYLE = `body{margin:0;padding:24px;background:#E8EAED;font:15px/1.5 system-ui,sans-serif;color:#1C1F24}
h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:20px 0 8px}
.card{position:relative;overflow:hidden;background:#fff;box-shadow:0 1px 6px #0003}
.card iframe{position:absolute;left:-12px;top:-12px;border:0}
.guides{position:absolute;inset:0;pointer-events:none}
body.plain .guides{display:none}
#unproven{max-width:760px;padding:12px 16px;border-left:4px solid #B42318;background:#fff}
label{cursor:pointer}ul{padding-left:20px;max-width:760px}`;
const INSPECT = String.raw`async function inspectCards() {
  const soon = (work) => Promise.race([work, new Promise((done) => setTimeout(() => done([]), 8000))]);
  const short = (text) => text.replace(/\s+/g, " ").trim().slice(0, 40);
  const seen = { cards: 0, fonts: [], pictures: [], overlaps: [], outside: [] };
  for (const frame of document.querySelectorAll(".card iframe")) {
    const page = frame.contentDocument;
    if (!page || !page.body || !page.body.firstElementChild) continue;
    seen.cards += 1;
    const side = frame.title;
    const boxes = [];
    // Sendvo's own mail-area labels never print, and ask for no lettering of their own.
    const asked = [...page.querySelectorAll('link[href*="fonts.googleapis.com"]')].map((link) => decodeURIComponent(link.href).replaceAll("+", " ")).join(" ");
    for (const element of page.body.querySelectorAll("*")) {
      const own = [...element.childNodes].filter((node) => node.nodeType === 3 && node.data.trim());
      if (own.length === 0) continue;
      const style = frame.contentWindow.getComputedStyle(element);
      const family = style.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
      if (!asked.includes("family=" + family + ":") && !asked.includes("family=" + family + "&")) continue;
      const face = style.fontStyle + " " + style.fontWeight + ' 20px "' + family + '"';
      // Plain letters come along because no typeface here covers every script.
      const loaded = await soon(page.fonts.load(face, "Aa1 " + element.textContent).catch(() => []));
      if (loaded.length === 0 && !seen.fonts.includes(family)) seen.fonts.push(family);
    }
    let broken = 0;
    const links = new Set();
    for (const element of page.body.querySelectorAll("*")) {
      const link = /^url\(["']?(.*?)["']?\)$/.exec(frame.contentWindow.getComputedStyle(element).backgroundImage);
      if (link) links.add(link[1]);
      if (element.tagName === "IMG") links.add(element.currentSrc || element.src);
    }
    for (const link of links) {
      const drawn = await soon(new Promise((done) => {
        const picture = new Image();
        picture.onload = () => done(picture.naturalWidth > 0);
        picture.onerror = () => done(false);
        picture.src = link;
      }));
      if (drawn !== true) broken += 1;
    }
    if (broken > 0) seen.pictures.push({ side, count: broken });
    const sheet = page.body.firstElementChild;
    const edge = sheet.getBoundingClientRect();
    for (const element of sheet.children) {
      const style = frame.contentWindow.getComputedStyle(element);
      if (style.whiteSpace !== "pre-wrap" || style.transform !== "none") continue;
      const range = page.createRange();
      range.selectNodeContents(element);
      const slack = parseFloat(style.fontSize) * 0.22;
      const lines = [...range.getClientRects()].filter((line) => line.width > 1)
        .map((line) => ({ left: line.left + 2, right: line.right - 2, top: line.top + slack, bottom: line.bottom - slack }));
      const text = short(element.textContent);
      if (lines.some((line) => line.left < edge.left + 12 || line.right > edge.right - 12 || line.top < edge.top + 8 || line.bottom > edge.bottom - 8)) seen.outside.push({ side, text });
      const other = boxes.find((box) => box.lines.some((a) => lines.some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)));
      if (other) seen.overlaps.push({ side, text, other: other.text });
      boxes.push({ text, lines });
    }
  }
  return seen;
}`;
const INSPECT_CARDS = `(async () => { ${INSPECT} return inspectCards(); })()`;
const BANNER = `<p id="unproven" hidden></p><script>${INSPECT}
addEventListener("load", async () => {
  const seen = await inspectCards();
  const lost = [seen.fonts.length && "the card's lettering (" + seen.fonts.join(", ") + ")", seen.pictures.length && "a picture"].filter(Boolean);
  if (lost.length === 0) return;
  const note = document.getElementById("unproven");
  note.textContent = "This is not a true proof. Your browser couldn't load " + lost.join(" and ") + ", so line breaks and spacing here can differ from the printed card. Check your internet connection and reload.";
  note.hidden = false;
});<\/script>`;
function previewPage(look, report) {
	const { design } = look;
	const findings = (report?.findings ?? []).map((item) => `<li><b>${item.level}</b> ${escape([item.side, item.text && `"${item.text}"`].filter(Boolean).join(" "))} ${escape(item.message)}</li>`).join("");
	return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Sendvo card preview</title><style>${STYLE}</style>
<body><h1>${design.size} ${deliveryMethodForPostcard(design.size, design.deliveryMethod) === "eddm" ? "Every Door Direct Mail" : "Targeted"} postcard</h1>
${BANNER}
<label><input type="checkbox" checked onchange="document.body.classList.toggle('plain',!this.checked)"> Show the cut line, safe area and mail areas</label>
<h2>Front</h2>${card(look, "front", true)}
<h2>Back</h2>${card(look, "back", true)}
${findings ? `<h2>Checks</h2><ul>${findings}</ul>` : ""}</body></html>`;
}
function previewSheet(look, guides) {
	const { designW, designH } = formatFor(look.design.size);
	const scale = 96 / 84;
	const gap = 20;
	return {
		html: `<!doctype html><html lang="en"><meta charset="utf-8"><style>${STYLE}body{padding:${gap}px}.card+.card{margin-top:${gap}px}</style><body>${card(look, "front", guides)}${card(look, "back", guides)}</body></html>`,
		width: designW * scale + gap * 2,
		height: designH * scale * 2 + gap * 3
	};
}
const sheetPage = (title, style, body) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><style>${STYLE}${style}</style><body>${body}</body></html>`;
function conceptSheet(cards) {
	const { designW, designH } = formatFor(cards[0].design.size);
	const scale = 96 / 84;
	const [w, h, gap, head] = [
		designW * scale,
		designH * scale,
		28,
		64
	];
	const columns = cards.map(({ name, caption, ...look }) => `<section><h1><b>${escape(name)}</b>${escape(caption)}</h1>${["front", "back"].map((side) => card(look, side, false, `${name} ${side}`)).join("")}</section>`);
	return {
		html: sheetPage("Sendvo card concepts", `body{padding:${gap}px;display:flex;gap:${gap}px;width:max-content}section{width:${w}px}h1{height:${head}px;box-sizing:border-box;margin:0;display:flex;align-items:center;gap:14px;font-size:24px;font-weight:500}h1 b{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1C1F24;color:#fff}.card+.card{margin-top:${gap}px}`, columns.join("")),
		width: cards.length * w + (cards.length + 1) * gap,
		height: head + h * 2 + gap * 3
	};
}
function photoSheet(photos) {
	const [columns, w, gap] = [
		Math.min(4, photos.length),
		330,
		18
	];
	const [tall, words] = [Math.round(w * 848 / 1264), 78];
	const cells = photos.map(({ url, alt, templateId }, i) => `<figure><img src="${attribute(url)}" alt=""><figcaption><b>${i + 1}. ${escape(templateId)}</b>${escape(alt)}</figcaption></figure>`);
	return {
		html: sheetPage("Sendvo starter photos", `body{padding:${gap}px;display:grid;grid-template-columns:repeat(${columns},${w}px);gap:${gap}px;width:max-content}figure{margin:0;height:${tall + words}px;overflow:hidden;background:#fff}img{display:block;width:${w}px;height:${tall}px;object-fit:cover}figcaption{padding:8px 10px;font-size:14px;line-height:1.35}figcaption b{display:block;font-size:16px}`, cells.join("")),
		width: columns * w + (columns + 1) * gap,
		height: Math.ceil(photos.length / columns) * (tall + words + gap) + gap
	};
}
const COUNT_LOST = `(async () => {
  const lost = await Promise.all([...document.images].map((image) => image.decode().then(() => 0, () => 1)));
  return lost.reduce((sum, one) => sum + one, 0);
})()`;

export { COUNT_LOST, INSPECT_CARDS, conceptSheet, photoSheet, previewPage, previewSheet, valuesFor };
