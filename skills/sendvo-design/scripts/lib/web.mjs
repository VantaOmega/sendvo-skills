// Web addresses: the page one opens, and how people type it.

const TAG = /^(?:utm_\w+|gclid|gbraid|wbraid|fbclid|msclkid|mc_[ce]id|_gl)(?:=|$)/i;
function pageOf(address) {
	const [, host = "", path = "", query = "", place = ""] = /^(?:https?:\/\/)?(?:www\.)?([^/?#]*)([^?#]*)\??([^#]*)#?(.*)$/i.exec(address.trim()) ?? [];
	const choices = query.split("&").filter((each) => each && !TAG.test(each));
	return [
		host.toLowerCase() + path.replace(/\/+$/, ""),
		choices.length > 0 ? `?${choices.sort().join("&")}` : "",
		place && `#${place}`
	].join("");
}
const hostOf = (address) => pageOf(address).replace(/[/:?#].*$/, "");
const isAddress = (words) => /^(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(words);
const TYPED = 30;
function typedPage(qr, website) {
	if (!qr) return void 0;
	if (qr.label && isAddress(qr.label)) return qr.label;
	const page = pageOf(qr.url);
	if (website && page === pageOf(website)) return website;
	return (!website || hostOf(page) === hostOf(website)) && page.length <= TYPED && !/[?#{}[\]]/.test(page) ? page : void 0;
}

export { hostOf, pageOf, typedPage };
