// Reads a JPEG all the way through, so a file that can't be drawn never becomes a print file.
// Keeps only the average brightness of each 8 x 8 block, which is enough to see artwork under an address.

function jpegLight(bytes) {
	const quants = [];
	const dcTables = [];
	const acTables = [];
	const components = [];
	let [width, height, across, down, restart] = [
		0,
		0,
		1,
		1,
		0
	];
	let progressive = false;
	let isRgb = false;
	for (let at = 2;;) {
		while (bytes[at] !== 255 || bytes[at + 1] === 255 || bytes[at + 1] === 0) {
			at += 1;
			if (at >= bytes.length) throw new Error("no end mark");
		}
		const marker = bytes[at + 1];
		if (marker === 217) break;
		if (marker >= 208 && marker <= 215) {
			at += 2;
			continue;
		}
		const end = at + 2 + bytes.readUInt16BE(at + 2);
		const part = bytes.subarray(at + 4, end);
		if (end > bytes.length) throw new Error("cut short");
		at = end;
		if (marker === 219) for (let i = 0; i < part.length;) {
			const wide = part[i] >> 4;
			quants[part[i] & 15] = wide ? part.readUInt16BE(i + 1) : part.readUInt8(i + 1);
			i += wide ? 129 : 65;
			if (i > part.length) throw new Error("quantization table cut short");
		}
		else if (marker === 196) for (let i = 0; i < part.length;) {
			const counts = part.subarray(i + 1, i + 17);
			const total = counts.reduce((sum, count) => sum + count, 0);
			const values = part.subarray(i + 17, i + 17 + total);
			if (counts.length < 16 || values.length < total) throw new Error("code table cut short");
			(part[i] >> 4 ? acTables : dcTables)[part[i] & 15] = huffman(counts, values);
			i += 17 + total;
		}
		else if (marker === 221) restart = part.readUInt16BE(0);
		else if (marker === 238 && part.subarray(0, 5).toString("latin1") === "Adobe") isRgb = part[11] === 0;
		else if (marker >= 192 && marker <= 207 && marker !== 200 && marker !== 204) {
			if (marker > 194 || part[0] !== 8 || components.length > 0) throw new Error("unusual kind");
			progressive = marker === 194;
			height = part.readUInt16BE(1);
			width = part.readUInt16BE(3);
			for (let i = 0; i < part.readUInt8(5); i += 1) {
				const [id, sampling, quant] = [
					6,
					7,
					8
				].map((offset) => part.readUInt8(offset + i * 3));
				const [h, v] = [sampling >> 4, sampling & 15];
				if (h < 1 || h > 4 || v < 1 || v > 4) throw new Error("bad sampling");
				components.push({
					id,
					h,
					v,
					quant,
					perLine: 0,
					before: 0,
					seen: false,
					dc: new Int32Array(0),
					used: null
				});
			}
			if (components.length === 0 || width < 1 || height < 1) throw new Error("no picture");
			across = Math.max(...components.map(({ h }) => h));
			down = Math.max(...components.map(({ v }) => v));
			for (const one of components) {
				one.perLine = Math.ceil(width / (8 * across)) * one.h;
				const blocks = one.perLine * Math.ceil(height / (8 * down)) * one.v;
				one.dc = new Int32Array(blocks);
				if (progressive) one.used = new Uint8Array(blocks * 64);
			}
		} else if (marker === 218) at = readScan(part, at);
	}
	if (components.length === 0 || components.some(({ seen }) => !seen)) throw new Error("no scan");
	isRgb ||= components.map(({ id }) => String.fromCharCode(id)).join("") === "RGB";
	const scales = components.map(({ quant }) => {
		const scale = quants[quant];
		if (scale === void 0) throw new Error("no quantization table");
		return scale / 8;
	});
	const valueAt = (i, x, y) => {
		const { h, v, perLine, dc } = components[i];
		const column = Math.floor(x * h / across / 8);
		const row = Math.floor(y * v / down / 8);
		return Math.max(0, Math.min(255, dc[row * perLine + column] * scales[i] + 128));
	};
	return (x, y) => isRgb && components.length === 3 ? valueAt(0, x, y) * .3 + valueAt(1, x, y) * .59 + valueAt(2, x, y) * .11 : valueAt(0, x, y);
	function readScan(head, start) {
		const count = head.readUInt8(0);
		const inScan = Array.from({ length: count }, (_, i) => {
			const component = components.find(({ id }) => id === head.readUInt8(1 + i * 2));
			if (!component || quants[component.quant] === void 0) throw new Error("bad scan");
			const tables = head.readUInt8(2 + i * 2);
			return {
				component,
				dc: dcTables[tables >> 4],
				ac: acTables[tables & 15]
			};
		});
		const low = head.readUInt8(1 + count * 2);
		const high = head.readUInt8(2 + count * 2);
		const refine = head.readUInt8(3 + count * 2) >> 4 > 0;
		const shift = head.readUInt8(3 + count * 2) & 15;
		if (count < 1 || high > 63 || progressive && low > 0 && count > 1) throw new Error("bad scan");
		let at = start;
		let held = 0;
		let bits = 0;
		let runOfEmpty = 0;
		const bit = () => {
			if (bits === 0) {
				if (at >= bytes.length) throw new Error("cut short");
				held = bytes[at];
				at += 1;
				if (held === 255) {
					if (bytes[at] !== 0) throw new Error("picture data ends early");
					at += 1;
				}
				bits = 8;
			}
			bits -= 1;
			return held >> bits & 1;
		};
		const take = (length) => {
			let value = 0;
			for (let i = 0; i < length; i += 1) value = value << 1 | bit();
			return value;
		};
		const signed = (length) => {
			const value = take(length);
			return length > 0 && value < 1 << length - 1 ? value - (1 << length) + 1 : value;
		};
		const symbol = (table) => {
			if (!table) throw new Error("no code table");
			for (let length = 1, code = 0; length <= 16; length += 1) {
				code = code << 1 | bit();
				if (code <= table.last[length]) return table.values[table.from[length] + code - table.first[length]];
			}
			throw new Error("bad code");
		};
		const readBlock = ({ component, dc, ac }, block) => {
			const { used } = component;
			if (low === 0) {
				if (refine) component.dc[block] |= bit() << shift;
				else {
					const length = symbol(dc);
					if (length > 15) throw new Error("bad code");
					component.before += signed(length);
					component.dc[block] = component.before * (1 << shift);
				}
				component.seen = true;
				if (progressive) return;
			}
			const from = block * 64;
			if (used && refine) return refineBlock(used, from, ac);
			if (runOfEmpty > 0) {
				runOfEmpty -= 1;
				return;
			}
			for (let k = Math.max(1, low); k <= high; k += 1) {
				const code = symbol(ac);
				const [skip, length] = [code >> 4, code & 15];
				if (length === 0) {
					if (skip < 15) {
						runOfEmpty = progressive ? (1 << skip) + take(skip) - 1 : 0;
						return;
					}
					k += 15;
				} else {
					k += skip;
					if (k > 63) throw new Error("too much detail in a block");
					take(length);
					if (used) used[from + k] = 1;
				}
			}
		};
		const refineBlock = (used, from, ac) => {
			let k = low;
			while (runOfEmpty === 0 && k <= high) {
				const code = symbol(ac);
				let skip = code >> 4;
				const isNew = (code & 15) > 0;
				if (isNew) bit();
				else if (skip < 15) {
					runOfEmpty = (1 << skip) + take(skip);
					break;
				}
				for (; k <= high; k += 1) if (used[from + k]) bit();
				else if (skip === 0) break;
				else skip -= 1;
				if (isNew) {
					if (k > 63) throw new Error("too much detail in a block");
					used[from + k] = 1;
				}
				k += 1;
			}
			if (runOfEmpty === 0) return;
			for (; k <= high; k += 1) if (used[from + k]) bit();
			runOfEmpty -= 1;
		};
		const alone = count === 1 ? inScan[0].component : null;
		const columns = Math.ceil(alone ? Math.ceil(width * alone.h / across) / 8 : width / 8 / across);
		const rows = Math.ceil(alone ? Math.ceil(height * alone.v / down) / 8 : height / 8 / down);
		for (const { component } of inScan) component.before = 0;
		for (let unit = 0; unit < columns * rows; unit += 1) {
			if (restart > 0 && unit > 0 && unit % restart === 0) {
				while (bytes[at] === 255 && bytes[at + 1] === 255) at += 1;
				if (bytes[at] !== 255 || (bytes[at + 1] & 248) !== 208) throw new Error("lost its place");
				at += 2;
				[bits, runOfEmpty] = [0, 0];
				for (const { component } of inScan) component.before = 0;
			}
			const [column, row] = [unit % columns, Math.floor(unit / columns)];
			if (alone) {
				readBlock(inScan[0], row * alone.perLine + column);
				continue;
			}
			for (const part of inScan) {
				const { h, v, perLine } = part.component;
				for (let i = 0; i < h * v; i += 1) readBlock(part, (row * v + Math.floor(i / h)) * perLine + column * h + i % h);
			}
		}
		let next = bytes.indexOf(255, at);
		while (next >= 0 && bytes[next + 1] === 0) next = bytes.indexOf(255, next + 2);
		if (next < 0 || next - at > 64) throw new Error("picture data left over");
		return next;
	}
}
function huffman(counts, values) {
	const [first, last, from] = [
		new Int32Array(17),
		new Int32Array(17).fill(-1),
		new Int32Array(17)
	];
	let [code, used] = [0, 0];
	for (let length = 1; length <= 16; length += 1) {
		const count = counts[length - 1];
		first[length] = code;
		from[length] = used;
		if (count > 0) last[length] = code + count - 1;
		code = code + count << 1;
		used += count;
	}
	return {
		first,
		last,
		from,
		values
	};
}

export { jpegLight };
