// Reads pictures without any outside library: size, format, and pixels for PNG.

import { BriefError } from "./brief.mjs";
import { inflateSync } from "node:zlib";

const damaged = (name) => new BriefError(`${name} looks damaged or only partly downloaded. Export it again.`);
const MAX_PIXELS = 4e7;
function readPicture(bytes, name) {
	let picture;
	try {
		picture = readHeader(bytes, name);
	} catch (error) {
		if (error instanceof BriefError) throw error;
		throw damaged(name);
	}
	if (picture.width < 1 || picture.height < 1) throw damaged(name);
	if (picture.width * picture.height > MAX_PIXELS) throw new BriefError(`${name} is ${picture.width} x ${picture.height} pixels, far more than a card can print. Export it at the size the guide names.`);
	return picture;
}
function crc32(bytes) {
	let sum = -1;
	for (const byte of bytes) sum = sum >>> 8 ^ SUMS[(sum ^ byte) & 255];
	return ~sum >>> 0;
}
const SUMS = Array.from({ length: 256 }, (_, byte) => {
	let sum = byte;
	for (let bit = 0; bit < 8; bit += 1) sum = sum >>> 1 ^ (sum & 1 ? 3988292384 : 0);
	return sum;
});
const PNG_START = Buffer.from([
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
]);
const PNG_DEPTHS = {
	0: [
		1,
		2,
		4,
		8,
		16
	],
	2: [8, 16],
	3: [
		1,
		2,
		4,
		8
	],
	4: [8, 16],
	6: [8, 16]
};
function readHeader(bytes, name) {
	if (bytes.subarray(0, 8).equals(PNG_START)) {
		if (!(bytes.readUInt32BE(8) === 13 && bytes.toString("latin1", 12, 16) === "IHDR") || !PNG_DEPTHS[bytes[25]]?.includes(bytes[24])) throw damaged(name);
		return {
			type: "png",
			width: bytes.readUInt32BE(16),
			height: bytes.readUInt32BE(20),
			bytes
		};
	}
	if (bytes[0] === 255 && bytes[1] === 216) return readJpeg(bytes, name);
	if (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") return readWebp(bytes, name);
	throw new BriefError(`${name} isn't a PNG, JPEG or WebP picture. Export it again in one of those.`);
}
function readJpeg(bytes, name) {
	let at = 2;
	let turned = false;
	while (at + 9 < bytes.length) {
		if (bytes[at] !== 255) {
			at += 1;
			continue;
		}
		const marker = bytes[at + 1];
		if (marker === 255) {
			at += 1;
			continue;
		}
		if (marker === 225 && bytes.subarray(at + 4, at + 8).toString("latin1") === "Exif") turned = exifTurned(bytes.subarray(at + 10, at + 2 + bytes.readUInt16BE(at + 2)));
		if (marker >= 192 && marker <= 207 && ![
			196,
			200,
			204
		].includes(marker)) {
			if (turned) throw new BriefError(`${name} is stored sideways with a rotation tag. Open it, save it again as a new file, and use that.`);
			if (!isWhole(bytes, at + 2 + bytes.readUInt16BE(at + 2))) throw damaged(name);
			return {
				type: "jpeg",
				height: bytes.readUInt16BE(at + 5),
				width: bytes.readUInt16BE(at + 7),
				channels: bytes[at + 9],
				bytes
			};
		}
		at += 2 + bytes.readUInt16BE(at + 2);
	}
	throw damaged(name);
}
function isWhole(bytes, start) {
	let scans = 0;
	for (let at = start; at + 1 < bytes.length;) {
		if (bytes[at] !== 255 || bytes[at + 1] === 255) {
			at += 1;
			continue;
		}
		const marker = bytes[at + 1];
		if (marker === 217) return scans > 0;
		if (marker === 0 || marker >= 208 && marker <= 215) {
			at += 2;
			continue;
		}
		if (at + 3 >= bytes.length) return false;
		if (marker === 218) scans += 1;
		at += 2 + bytes.readUInt16BE(at + 2);
	}
	return false;
}
function exifTurned(tiff) {
	if (tiff.length < 14) return false;
	const little = tiff.subarray(0, 2).toString("latin1") === "II";
	const u16 = (at) => little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
	const u32 = (at) => little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at);
	const start = u32(4);
	if (start + 2 > tiff.length) return false;
	for (let i = 0; i < u16(start); i += 1) {
		const at = start + 2 + i * 12;
		if (at + 10 > tiff.length) return false;
		if (u16(at) === 274) return u16(at + 8) > 1;
	}
	return false;
}
function readWebp(bytes, name) {
	const kind = bytes.subarray(12, 16).toString("latin1");
	if (kind === "VP8X") return {
		type: "webp",
		width: 1 + bytes.readUIntLE(24, 3),
		height: 1 + bytes.readUIntLE(27, 3),
		bytes
	};
	if (kind === "VP8L") {
		const packed = bytes.readUInt32LE(21);
		return {
			type: "webp",
			width: 1 + (packed & 16383),
			height: 1 + (packed >>> 14 & 16383),
			bytes
		};
	}
	if (kind === "VP8 ") return {
		type: "webp",
		width: bytes.readUInt16LE(26) & 16383,
		height: bytes.readUInt16LE(28) & 16383,
		bytes
	};
	throw damaged(name);
}
const CHANNELS = {
	0: 1,
	2: 3,
	3: 1,
	4: 2,
	6: 4
};
function pngPixels(picture, name) {
	const { bytes, width, height } = picture;
	const depth = bytes[24];
	const color = bytes[25];
	if (bytes[28] !== 0) throw new BriefError(`${name} is an interlaced PNG. Export it again without interlacing, or as JPEG.`);
	if (depth !== 8 && depth !== 16) throw new BriefError(`${name} has too few colors (${depth}-bit). Export it as a normal PNG or JPEG.`);
	let palette;
	let clear;
	let isWhole = false;
	const parts = [];
	for (let at = 8; at + 8 <= bytes.length;) {
		const length = bytes.readUInt32BE(at);
		const kind = bytes.subarray(at + 4, at + 8).toString("latin1");
		const data = bytes.subarray(at + 8, at + 8 + length);
		const end = at + 8 + length;
		if (end + 4 > bytes.length || bytes.readUInt32BE(end) !== crc32(bytes.subarray(at + 4, end))) throw damaged(name);
		if (kind === "PLTE") palette = data;
		if (kind === "tRNS") clear = data;
		if (kind === "IDAT") parts.push(data);
		at = end + 4;
		if (kind !== "IEND") continue;
		isWhole = true;
		break;
	}
	if (!isWhole || color === 3 && !palette) throw damaged(name);
	const channels = CHANNELS[color];
	const wide = depth / 8;
	const step = channels * wide;
	const row = width * step;
	const whole = height * (row + 1);
	let raw;
	try {
		raw = inflateSync(Buffer.concat(parts), { maxOutputLength: whole });
	} catch {
		throw damaged(name);
	}
	if (raw.length !== whole) throw damaged(name);
	const isClear = (line, from) => {
		if (!clear || color !== 0 && color !== 2 || clear.length < channels * 2) return false;
		for (let i = 0; i < channels; i += 1) {
			const at = from + i * wide;
			if (line[at + wide - 1] !== clear[i * 2 + 1]) return false;
			if (wide === 2 && line[at] !== clear[i * 2]) return false;
		}
		return true;
	};
	const before = Buffer.alloc(row);
	const out = Buffer.alloc(width * height * 3);
	for (let y = 0; y < height; y += 1) {
		const start = y * (row + 1);
		const filter = raw[start];
		if (filter > 4) throw damaged(name);
		const line = raw.subarray(start + 1, start + 1 + row);
		unfilter(line, before, step, filter);
		line.copy(before);
		for (let x = 0; x < width; x += 1) {
			const from = x * step;
			let r = line[from];
			let g = r;
			let b = r;
			let alpha = 255;
			if (color === 3) {
				const index = r;
				if (index * 3 + 2 >= palette.length) throw damaged(name);
				r = palette[index * 3];
				g = palette[index * 3 + 1];
				b = palette[index * 3 + 2];
				alpha = clear?.[index] ?? 255;
			} else if (color === 2 || color === 6) {
				g = line[from + wide];
				b = line[from + wide * 2];
				if (color === 6) alpha = line[from + wide * 3];
			} else if (color === 4) alpha = line[from + wide];
			if (isClear(line, from)) alpha = 0;
			const to = (y * width + x) * 3;
			const lay = (value) => Math.round((value * alpha + 255 * (255 - alpha)) / 255);
			out[to] = lay(r);
			out[to + 1] = lay(g);
			out[to + 2] = lay(b);
		}
	}
	return out;
}
function unfilter(line, above, step, filter) {
	if (filter === 0) return;
	for (let i = 0; i < line.length; i += 1) {
		const left = i >= step ? line[i - step] : 0;
		const up = above[i];
		const corner = i >= step ? above[i - step] : 0;
		let guess = 0;
		if (filter === 1) guess = left;
		else if (filter === 2) guess = up;
		else if (filter === 3) guess = left + up >> 1;
		else {
			const p = left + up - corner;
			const [a, b, c] = [
				Math.abs(p - left),
				Math.abs(p - up),
				Math.abs(p - corner)
			];
			guess = a <= b && a <= c ? left : b <= c ? up : corner;
		}
		line[i] = line[i] + guess & 255;
	}
}

export { pngPixels, readPicture };
