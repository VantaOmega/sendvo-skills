// How a card asks people to answer. Sendvo's layouts print a phone number beside the request; a
// shop wants its street there, and an online store its website.

import { phrasesFor } from "./phrases.mjs";
import { BriefError } from "./brief.mjs";
import { arc, bubble, circle, handset, pointer, withHole } from "./layout-parts.mjs";
import { typedPage } from "./web.mjs";

const ONLINE = /\bonline\b|\bwebsite\b|^scan\b|\ben l[ií]nea\b|\bsitio web\b|^escanee\b/i;
const CALL = /^(?:call|phone|dial|ring|give us a call|ll[aá]m[ae])/i;
const SCAN = /^(?:scan|escanee)\b/i;
const TEXT = /^(?:text|textee|env[ií]e(?:nos)? un (?:texto|mensaje))\b/i;
const EMAIL = /^(?:e-?mail|send us an e-?mail)\b/i;
const COME = /^(?:come (?:on )?(?:in|by|over)|(?:stop|drop|swing|walk) (?:in|by)|venga|pase)\b/i;
const VISITS = /^(?!see you (?:soon|again|later|next)\b)(?:come|stop|drop|swing|walk|visit|join|see|find|meet) (?:on |right )?(?:in|by|see|visit|join|meet|us|you|our)\b/i;
const VISIT_ES = /^(?:vis[ií]t[ae]|venga|pase|conozca)/i;
const isVisit = (cta) => VISITS.test(cta) || VISIT_ES.test(cta);
const ROOM = /,|\s+(?=(?:#\s*|(?:suite|ste|unit|bldg|building)\.?\s+)(?:\d|[a-z]\b))/i;
function wayOf({ business, front }, page) {
	if (front.reply) return front.reply;
	const { cta = "", event } = front;
	if (page && ONLINE.test(cta)) return "online";
	if ((event?.place || business.address) && isVisit(cta)) return "visit";
	return business.phone ? "call" : "online";
}
function replyOf(brief) {
	const { business, front, back } = brief;
	if (!business.phone && !business.website) throw new BriefError("business.phone or business.website is needed, so people can reply.");
	const page = typedPage(back.qr, business.website) ?? business.website;
	const way = wayOf(brief, page);
	const place = front.event?.place ?? business.address;
	const goal = {
		call: business.phone,
		visit: place?.split(ROOM)[0],
		online: page
	}[way];
	if (!goal) {
		const missing = {
			call: "phone",
			visit: "address",
			online: "website"
		}[way];
		throw new BriefError(`front.reply is "${way}", which needs business.${missing}.`);
	}
	const { cta = "" } = front;
	const says = `front.cta says "${cta}", and the card has`;
	if (CALL.test(cta) && !business.phone) throw new BriefError(`${says} no number to call. Add business.phone or change front.cta.`);
	if (SCAN.test(cta) && !back.qr) throw new BriefError(`${says} no code to scan. Add back.qr or change front.cta.`);
	if (TEXT.test(cta) && !business.phone) throw new BriefError(`${says} no number to text. Add business.phone or change front.cta.`);
	if (EMAIL.test(cta)) throw new BriefError(`${says} no place for an email address. Ask for a call, a visit or a look online.`);
	if (COME.test(cta) && !place) throw new BriefError(`${says} no street to come to. Add business.address or change front.cta.`);
	if (ONLINE.test(cta) && !SCAN.test(cta) && !page) throw new BriefError(back.qr ? `${says} a code but no web address to type. Add business.website, or a short address for the same page as back.qr.label.` : `${says} no website. Add business.website or change front.cta.`);
	return {
		way,
		goal,
		...phrasesFor(brief).asks[way]
	};
}
function shares(path) {
	const [xs, ys] = [path.map(([x]) => x), path.map(([, y]) => y)];
	const [left, top] = [Math.min(...xs), Math.min(...ys)];
	const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
	const share = (value) => Number(value.toFixed(4));
	return {
		w,
		h,
		points: path.map(([x, y]) => ({
			x: share((x - left) / w),
			y: share((y - top) / h)
		}))
	};
}
const [ARROW, BUBBLE, HANDSET] = [
	pointer,
	bubble,
	handset
].map((cut) => shares(cut(0, 0, 1)));
const isCut = (item, { points }) => item.points?.length === points.length && item.points.every(({ x, y }, i) => Math.hypot(x - points[i].x, y - points[i].y) < .01);
const PIN = shares(withHole([...arc(50, 38, 36, 144.5, 395.5), [50, 100]], circle(50, 38, 14)));
function markReply({ front, back }, { way }, cta = "") {
	const swap = way === "visit" ? [ARROW, PIN] : [BUBBLE, HANDSET];
	if (way === "online" || way === "call" && /\btext\b/i.test(cta)) return;
	const [from, to] = swap;
	for (const item of [...front.elements, ...back.elements]) {
		if (item.kind !== "shape" || !isCut(item, from)) continue;
		const { x, y, w, h } = item.box;
		const tall = Math.max(w, h) * (way === "visit" ? 1.08 : 1);
		const wide = tall * to.w / to.h;
		item.box = {
			x: x + (w - wide) / 2,
			y: y + (h - tall) / 2,
			w: wide,
			h: tall
		};
		item.points = to.points;
	}
}

export { markReply, replyOf };
