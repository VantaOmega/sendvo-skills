// How large the lines a regulator may ask about print, so a person can hold them against the rule.

const POINTS_PER_UNIT = 72 / 84;
const LICENSE = /\b(?:lic(?:ense|encia|\.|\b)|nmls|dre\b|cslb|tdlr).*\d/i;
const DISCLOSURE = /equal housing|commitment to lend|\bapr\b|terms apply|prior results|attorney advertising|\bfdic\b|past performance|not affiliated|publicidad de abogado/i;
const PHONE = /\d{3}[^\d]{0,3}\d{4}/;
const plain = (words) => words.replace(/\s+/g, " ").trim().toLowerCase();
function smallPrint(design, brief) {
	const lines = [...design.front.elements, ...design.back.elements].flatMap((element) => element.kind === "text" && element.text && element.sizePx ? [{
		text: plain(element.text),
		points: element.sizePx * POINTS_PER_UNIT
	}] : []);
	const sizesOf = (words, otherwise) => {
		const wanted = words && plain(words);
		return lines.filter(({ text }) => wanted ? text.includes(wanted) : otherwise?.test(text)).map(({ points }) => points);
	};
	const { name, phone, license } = brief?.business ?? {};
	const legal = [{
		what: "license",
		sizes: sizesOf(license, brief ? void 0 : LICENSE)
	}, {
		what: "disclosure",
		sizes: sizesOf(brief?.back.disclosure, brief ? void 0 : DISCLOSURE)
	}];
	if (legal.every(({ sizes }) => sizes.length === 0)) return void 0;
	return `Print sizes in points: ${[
		{
			what: "business name",
			size: Math.max(...sizesOf(name))
		},
		{
			what: "phone",
			size: Math.max(...sizesOf(phone, PHONE))
		},
		...legal.map(({ what, sizes }) => ({
			what,
			size: Math.min(...sizes)
		}))
	].filter(({ size }) => Number.isFinite(size)).map(({ what, size }) => `${what} ${Number(size.toFixed(1))}`).join(", ")}. Some states and regulators say how large a license, a company name or a disclosure must be. Check these against the rule that covers this business.`;
}

export { smallPrint };
