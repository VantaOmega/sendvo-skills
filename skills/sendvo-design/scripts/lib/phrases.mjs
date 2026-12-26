// The few words a card adds to the customer's own, in the language of the card.

const PHRASES = {
	en: {
		expires: (day) => `Expires ${day}`,
		code: (code) => `Use code ${code}`,
		license: (number) => `License ${number}`,
		call: (phone) => `Call ${phone}`,
		open: (hours) => `Open ${hours}`,
		times: /^(?=\d|daily|every|24|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|week)/i,
		scan: "Scan to visit",
		before: "Before",
		after: "After",
		neighbor: "Neighbor",
		source: (name) => `Source: ${name}`,
		asks: {
			call: {
				ask: "Give us a call",
				short: "Call us"
			},
			visit: {
				ask: "Come see us",
				short: "Come in"
			},
			online: {
				ask: "Visit us online",
				short: "Visit us"
			}
		}
	},
	es: {
		expires: (day) => `Vence el ${day.replace(/^el\s+/i, "")}`,
		code: (code) => `Use el código ${code}`,
		license: (number) => `Licencia ${number}`,
		call: (phone) => `Llame al ${phone}`,
		open: (hours) => `Abierto ${hours.charAt(0).toLowerCase()}${hours.slice(1)}`,
		times: /^(?=\d|diario|todos|24|de lun|(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)[a-z]*\b)/i,
		scan: "Escanee para visitar",
		before: "Antes",
		after: "Después",
		neighbor: "Vecino",
		source: (name) => `Fuente: ${name}`,
		asks: {
			call: {
				ask: "Llámenos hoy",
				short: "Llámenos"
			},
			visit: {
				ask: "Venga a vernos",
				short: "Visítenos"
			},
			online: {
				ask: "Visítenos en línea",
				short: "Visítenos"
			}
		}
	}
};
const LANGUAGES = Object.keys(PHRASES);
const phrasesFor = ({ language = "en" }) => PHRASES[language];

export { LANGUAGES, phrasesFor };
