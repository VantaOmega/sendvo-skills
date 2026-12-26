// Turns a brief into a complete Sendvo postcard design.

import { isStandardMergeField } from "./lettering.mjs";
import { FIELD, makeRoomFor, unknownField } from "./fields.mjs";
import { phrasesFor } from "./phrases.mjs";
import { BriefError, photoOf } from "./brief.mjs";
import { TEMPLATE_PHOTO, templatePhoto } from "./photos.mjs";
import { LAYOUTS, draw, isLayout, refuseMisfit } from "./studio.mjs";

function compose(given) {
	const card = drawCard(given);
	refuseMisfit(withStarterPhoto(given), card);
	return card.design;
}
function photoNote(brief, { front, back }) {
	if (!(photoOf(brief) || brief.front.photos) || brief.back.photo === false || back.elements.some(({ kind }) => kind === "image")) return void 0;
	if (comesBack(brief)) return "The back has no photo, because its words need the room. With fewer words there, it comes back.";
	const { photo } = brief.back;
	if (!photo) return void 0;
	if (front.elements.some((element) => element.id === photo.elementId && !("uploadId" in element))) return void 0;
	return "The back has no photo: back.photo has no room beside the business details and the headline there. Shorten those, such as the hours or the address, or use a bigger card.";
}
function comesBack(brief) {
	const { subhead: _, ...front } = brief.front;
	const { headline, photo } = brief.back;
	try {
		const { design } = drawCard({
			...brief,
			front,
			back: {
				headline,
				...photo && { photo }
			}
		});
		return design.back.elements.some(({ kind }) => kind === "image");
	} catch (error) {
		if (error instanceof BriefError) return false;
		throw error;
	}
}
function drawCard(given) {
	const brief = withStarterPhoto(given);
	makeRoomFor(brief.listColumns);
	const { layout: name } = brief.front;
	if (!isLayout(name)) throw new BriefError(`front.layout must be one of: ${LAYOUTS.join(", ")}.`);
	const card = draw(brief, name);
	return {
		...card,
		design: bindMergeFields(card.design, brief)
	};
}
function withStarterPhoto(brief) {
	const photo = photoOf(brief);
	if (!photo?.templateId) return brief;
	const library = templatePhoto(photo.templateId, brief.size, brief.deliveryMethod);
	const { templateId: _, ...rest } = photo;
	return {
		...brief,
		front: {
			...brief.front,
			photo: {
				...rest,
				elementId: TEMPLATE_PHOTO,
				alt: library.libraryAlt,
				library
			}
		}
	};
}
function bindMergeFields(design, { listColumns = {}, ...brief }) {
	for (const side of [design.front, design.back]) for (const element of side.elements) {
		if (element.kind !== "text") continue;
		const keys = [...new Set([...(element.text ?? "").matchAll(FIELD)].map((match) => match[1]))];
		if (keys.length === 0) continue;
		if (design.deliveryMethod === "eddm") throw new BriefError(`EDDM cards go to every mailbox on a route with no names, so {{${keys[0]}}} can't be filled in. Write it without the merge field.`);
		const wrong = keys.find((key) => !isStandardMergeField(key) && !Object.hasOwn(listColumns, key));
		if (wrong !== void 0) throw new BriefError(`${unknownField(wrong)} If it is a column in a list the user uploads, name that column in listColumns.`);
		element.tokens = keys.map((key) => ({
			key,
			fallback: key === "first_name" ? phrasesFor(brief).neighbor : ""
		}));
	}
	return design;
}

export { compose, drawCard, photoNote };
