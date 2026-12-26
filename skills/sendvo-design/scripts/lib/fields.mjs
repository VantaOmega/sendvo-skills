// The {{fields}} a targeted card can print: Sendvo's own, and columns of a list the user uploads.

import { STANDARD_MERGE_FIELDS, mergeMeasureSample } from "./lettering.mjs";

const FIELD = /\{\{\s*([^}]*?)\s*\}\}/g;
let samples = {};
function makeRoomFor(columns = {}) {
	samples = columns;
}
const filledIn = (text) => text.replace(FIELD, (_, key) => {
	const given = samples[key] ?? "";
	return mergeMeasureSample(key, given.length > LONG.length ? given : LONG);
});
const LONG = "Longer value";
function columnField(header) {
	return header.trim().replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toLowerCase();
}
const OWN_NAME = {
	avm: "avm_cents",
	mailing_zip: "mailing_postal_code",
	owner_first_name: "first_name",
	owner_last_name: "last_name",
	property_address: "property_line1",
	property_zip: "property_postal_code"
};
const PRIVATE = /(?:^|_)(?:email|phone|ssn|social_security|token|password|secret|notes?)(?:_|$)|^source_id$/;
function neverPrints(field) {
	const own = Object.hasOwn(OWN_NAME, field) ? OWN_NAME[field] : void 0;
	if (own) return `Sendvo keeps that column as {{${own}}}. Use {{${own}}} on the card instead.`;
	return PRIVATE.test(field) ? `Sendvo never prints columns with notes, emails, phone numbers, record numbers or passwords. Take {{${field}}} off the card.` : void 0;
}
const OTHER_WORDS = {
	zip: "postal_code",
	street: "line1",
	address: "line1"
};
function likelyFields(name) {
	const words = columnField(name);
	if (words === "") return [];
	const wanted = words.replace(/zip|street|address/, (word) => OTHER_WORDS[word]);
	const property = (key) => Number(key.startsWith("property"));
	return STANDARD_MERGE_FIELDS.map(({ key }) => key).filter((key) => key === wanted || key.endsWith(`_${wanted}`) || wanted.endsWith(`_${key}`)).sort((a, b) => property(b) - property(a));
}
function unknownField(name) {
	const likely = likelyFields(name).map((key) => `{{${key}}}`);
	return `Sendvo has no {{${name}}} field. ${likely.length > 0 ? `Use ${likely.join(" or ")}` : "Use one of Sendvo's fields"}, or write it in plain words.`;
}

export { FIELD, columnField, filledIn, likelyFields, makeRoomFor, neverPrints, unknownField };
