// Picks carrier routes for Every Door Direct Mail from a saved find_eddm_routes answer.

import { BriefError } from "./brief.mjs";

const GOALS = {
	everyone: {
		about: "Food, retail, fitness, events: the most households per route.",
		weights: { households: 1 }
	},
	homeowners: {
		about: "Work on houses: owner-occupied, single-family streets.",
		weights: {
			ownerOccupiedPct: 5,
			singleFamilyPct: 3,
			households: 1
		}
	},
	"bigger-projects": {
		about: "Remodels, roofs, solar, pools: owners with higher home values.",
		weights: {
			ownerOccupiedPct: 4,
			medianHomeValue: 4,
			singleFamilyPct: 2
		}
	},
	"higher-income": {
		about: "Premium services and hospitality: higher household income.",
		weights: {
			medianIncome: 5,
			households: 1
		}
	},
	families: {
		about: "Kids' classes, family dining, children's dentistry: homes with children.",
		weights: {
			childrenPct: 5,
			households: 1
		}
	},
	businesses: {
		about: "Selling to other businesses: the most business addresses.",
		weights: { businesses: 1 }
	}
};
const EDDM_MINIMUM = 200;
const EDDM_ZIP_MAXIMUM = 5e3;
const MAX_ROUTES = 1e3;
const MAX_ZIPS = 250;
const PERSONAL = ["childrenPct", "medianIncome"];
const DELIVERY_TYPES = [
	"all",
	"residential",
	"business"
];
const number = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const plain = (value) => value.toLocaleString("en-US");
function readRoutes(input) {
	const at = (value) => Array.isArray(value) ? { routes: value } : value?.routes ? value : value?.structuredContent ? at(value.structuredContent) : value?.data ? at(value.data) : void 0;
	const found = at(input);
	const given = found?.routes;
	if (!Array.isArray(given) || given.length === 0) throw new BriefError("No routes in that file. Save the answer from find_eddm_routes and try again.");
	const routes = /* @__PURE__ */ new Map();
	for (const route of given) {
		const { zip, routeId } = route ?? {};
		if (typeof zip !== "string" || !/^\d{5}$/.test(zip) || typeof routeId !== "string" || routeId.length < 1 || routeId.length > 80) throw new BriefError("Each route needs a zip and a routeId, as find_eddm_routes returns them.");
		if (![
			route.households,
			route.businesses,
			route.total ?? 0
		].every(isCount)) throw new BriefError(`Route ${zip} ${routeId} has an address count that isn't a whole number. Save the find_eddm_routes answer unchanged and try again.`);
		const known = routes.get(`${zip} ${routeId}`);
		if (known && (known.households !== route.households || known.businesses !== route.businesses || known.total !== route.total)) throw new BriefError(`Route ${zip} ${routeId} is in the file twice with different counts. Get the routes again from Sendvo.`);
		routes.set(`${zip} ${routeId}`, route);
	}
	const rate = number(found.creditsPerPiece);
	return {
		routes: [...routes.values()],
		creditsPerPiece: rate !== null && rate > 0 ? rate : null
	};
}
const cardsOn = (route, type) => type === "residential" ? route.households : type === "business" ? route.businesses : route.total ?? route.households + route.businesses;
const stateOf = (route) => route.place?.match(/\b[A-Z]{2}$/)?.[0];
const weightsOf = ({ goal, deliveryType }) => goal === "everyone" && deliveryType === "business" ? [["businesses", 1]] : Object.entries(GOALS[goal].weights);
function pickRoutes(input, options) {
	if (!Object.hasOwn(GOALS, options.goal)) throw new BriefError(`goal must be one of: ${Object.keys(GOALS).join(", ")}.`);
	const deliveryType = options.deliveryType ?? "all";
	const weights = weightsOf({
		goal: options.goal,
		deliveryType
	});
	if (options.regulated && weights.some(([fact]) => PERSONAL.includes(fact))) throw new BriefError(`"${options.goal}" sorts by facts about the people who live there. Housing, lending, insurance and job advertisers can't target that way. Use everyone, homeowners or bigger-projects.`);
	if (!DELIVERY_TYPES.includes(deliveryType)) throw new BriefError("--type must be all, residential or business.");
	if (options.goal === "businesses" && deliveryType === "residential") throw new BriefError("--type residential mails homes only, so it can't reach businesses. Use --type business, or all for both.");
	for (const [name, value] of [["--pieces", options.pieces], ["--credits", options.credits]]) if (value !== void 0 && !(Number.isFinite(value) && value > 0)) throw new BriefError(`${name} must be a number above zero.`);
	const { routes: all, creditsPerPiece } = readRoutes(input);
	if (options.credits !== void 0 && creditsPerPiece === null) throw new BriefError("That file has no credit rate, so a credit budget can't be used. Give --pieces instead.");
	const notes = [];
	const limited = options.pieces !== void 0 || options.credits !== void 0;
	const states = [...new Set(all.map(stateOf).filter((state) => state !== void 0))].sort();
	const state = options.state?.toUpperCase();
	if (state && !states.includes(state)) throw new BriefError(`None of these routes is in ${state}. ${states.length > 0 ? `They are in ${states.join(", ")}.` : "The file doesn't say which state they are in."}`);
	if (!state && states.length > 1) {
		const what = `These routes are in ${states.join(" and ")}, and one Sendvo audience holds one state.`;
		if (limited) throw new BriefError(`${what} Add --state ${states[0]}, then run this again for the other with its own limit.`);
		notes.push(`${what} Add --state to see one at a time.`);
	}
	const routes = state ? all.filter((route) => stateOf(route) === state) : all;
	if (options.regulated && weights.some(([fact]) => fact === "medianHomeValue")) notes.push("Mailing only higher-value areas can leave out groups that housing and lending rules protect. Have whoever handles compliance agree to the area first.");
	const ranges = /* @__PURE__ */ new Map();
	for (const [fact] of weights) {
		const values = routes.map((route) => number(route[fact])).filter((value) => value !== null);
		if (values.length === 0) {
			notes.push(`Sendvo has no ${LABELS[fact]} figures for these routes, so that was left out.`);
			continue;
		}
		if (values.length < routes.length) notes.push(`${routes.length - values.length} of ${routes.length} routes have no ${LABELS[fact]} figure. They were ranked as average on that.`);
		ranges.set(fact, [Math.min(...values), Math.max(...values)]);
	}
	const ranked = routes.map((route) => ({
		...route,
		score: scoreOf(route, weights, ranges),
		pieces: cardsOn(route, deliveryType)
	})).filter((route) => route.pieces > 0).sort((a, b) => b.score - a.score || b.pieces - a.pieces || a.zip.localeCompare(b.zip) || a.routeId.localeCompare(b.routeId));
	if (ranked.length === 0) notes.push("None of these routes has addresses of that kind.");
	const most = Math.floor(Math.min(options.pieces ?? Number.MAX_SAFE_INTEGER, options.credits !== void 0 ? options.credits / creditsPerPiece + 1e-9 : Number.MAX_SAFE_INTEGER));
	const byCount = weights.length === 1 && ["households", "businesses"].includes(weights[0][0]);
	const reach = options.goal === "businesses" || deliveryType === "business" ? "businesses" : "households";
	const worth = (route) => (byCount ? 1 : 5 + route.score) * route[reach];
	if (ranked.length > 0 && ranked.every((route) => route[reach] === 0)) notes.push(`None of these routes has ${LABELS[reach]} addresses, which is what this goal is after.`);
	const picked = limited ? choose(ranked, most, worth, notes) : ranked;
	const chosen = new Set(picked);
	const pieces = picked.reduce((sum, route) => sum + route.pieces, 0);
	if (!limited) notes.push("No limit was given, so this is every route, best first. Set --pieces or --credits to choose from them.");
	else if (picked.length > 0) notes.push("Look at these routes on a map before they go on a draft. The choice knows the numbers, not which streets are next to each other.");
	if (deliveryType === "all" && routes.some((route) => route.businesses > 0)) notes.push("This mails homes and businesses. --type residential or --type business mails only one kind, where the route allows it.");
	return {
		goal: options.goal,
		deliveryType,
		creditsPerPiece,
		picked,
		skipped: ranked.filter((route) => !chosen.has(route)),
		pieces,
		credits: creditsPerPiece === null ? null : Math.max(0, Math.ceil(pieces * creditsPerPiece - 1e-9)),
		notes,
		request: limited && picked.length > 0 ? {
			routes: picked.map(({ zip, routeId }) => ({
				zip,
				routeId
			})),
			deliveryType
		} : null
	};
}
function choose(ranked, limit, worth, notes) {
	if (ranked.every((route) => worth(route) === 0)) return [];
	const perZip = /* @__PURE__ */ new Map();
	const routes = ranked.filter((route) => route.pieces <= limit).sort((a, b) => worth(b) / b.pieces - worth(a) / a.pieces || b.pieces - a.pieces).filter(({ zip }) => {
		if (!perZip.has(zip) && perZip.size === MAX_ZIPS) return false;
		perZip.set(zip, []);
		return true;
	}).slice(0, MAX_ROUTES);
	for (const route of routes) perZip.get(route.zip).push(route);
	const loose = [];
	const capped = [];
	for (const [zip, inZip] of perZip) {
		const total = cardsIn(inZip);
		if (total <= EDDM_ZIP_MAXIMUM || limit <= EDDM_ZIP_MAXIMUM) {
			loose.push(...inZip);
			continue;
		}
		capped.push(inZip);
		notes.push(`${zip} has ${plain(total)} addresses. One mailing can send ${plain(EDDM_ZIP_MAXIMUM)} to a ZIP code, so the rest need another campaign on another day.`);
	}
	const most = Math.min(limit, cardsIn(loose) + capped.length * EDDM_ZIP_MAXIMUM);
	const step = Math.max(1, Math.ceil(routes.length * most / 4e7), Math.ceil(Math.sqrt(capped.length * EDDM_ZIP_MAXIMUM * most / 4e8)));
	const room = Math.floor(most / step);
	let table = tableOf(loose, room, step, worth);
	for (const inZip of capped) {
		const zipRoom = Math.min(room, Math.floor(EDDM_ZIP_MAXIMUM / step));
		table = joined(table, tableOf(inZip, zipRoom, step, worth));
	}
	let at = -1;
	for (let sum = Math.ceil(EDDM_MINIMUM / step); sum <= room; sum += 1) if (table.best[sum] > 0 && (at < 0 || table.best[sum] > table.best[at])) at = sum;
	const picked = new Set(at < 0 ? [] : table.routesAt(at));
	for (const route of step > 1 ? routes : []) {
		if (picked.has(route) || worth(route) === 0) continue;
		const sameZip = [...picked].filter(({ zip }) => zip === route.zip);
		if (cardsIn([...picked, route]) > limit) continue;
		if (cardsIn([...sameZip, route]) <= EDDM_ZIP_MAXIMUM) picked.add(route);
	}
	if (picked.size > 0) return ranked.filter((route) => picked.has(route));
	const smallest = Math.min(...ranked.map((route) => route.pieces));
	notes.push(limit < EDDM_MINIMUM ? `That limit is ${plain(limit)} cards. EDDM campaigns need at least ${EDDM_MINIMUM}.` : smallest > limit ? `The smallest route here is ${plain(smallest)} cards, which is over the limit of ${plain(limit)}. A route can't be split.` : `No mix of these routes comes to between ${EDDM_MINIMUM} and ${plain(limit)} cards. Add a ZIP code or raise the limit.`);
	return [];
}
const cardsIn = (routes) => routes.reduce((sum, route) => sum + route.pieces, 0);
function tableOf(routes, room, step, worth) {
	const best = new Float64Array(room + 1).fill(-1);
	best[0] = 0;
	const sizes = routes.map((route) => Math.ceil(route.pieces / step));
	const taken = routes.map((route, i) => {
		const size = sizes[i];
		const value = worth(route);
		const took = new Uint8Array(room + 1);
		for (let at = room; at >= size; at -= 1) {
			const before = best[at - size];
			if (before < 0 || before + value <= best[at]) continue;
			best[at] = before + value;
			took[at] = 1;
		}
		return took;
	});
	return {
		best,
		routesAt(at) {
			const picked = [];
			for (let i = routes.length - 1; i >= 0 && at > 0; i -= 1) {
				if (!taken[i][at]) continue;
				picked.push(routes[i]);
				at -= sizes[i];
			}
			return picked;
		}
	};
}
function joined(first, second) {
	const best = new Float64Array(first.best.length).fill(-1);
	const fromSecond = new Int32Array(first.best.length);
	for (let used = 0; used < second.best.length; used += 1) {
		const value = second.best[used];
		if (value < 0) continue;
		for (let at = used; at < best.length; at += 1) {
			const rest = first.best[at - used];
			if (rest < 0 || rest + value <= best[at]) continue;
			best[at] = rest + value;
			fromSecond[at] = used;
		}
	}
	return {
		best,
		routesAt: (at) => [...first.routesAt(at - fromSecond[at]), ...second.routesAt(fromSecond[at])]
	};
}
const LABELS = {
	households: "household",
	businesses: "business",
	medianIncome: "income",
	ownerOccupiedPct: "owner-occupied",
	childrenPct: "homes with children",
	singleFamilyPct: "single-family",
	medianHomeValue: "home value"
};
const FIGURES = {
	households: (value) => `${plain(value)} homes`,
	businesses: (value) => `${plain(value)} businesses`,
	medianIncome: (value) => `$${plain(value)} income`,
	ownerOccupiedPct: (value) => `${Math.round(value)}% owners`,
	childrenPct: (value) => `${Math.round(value)}% with children`,
	singleFamilyPct: (value) => `${Math.round(value)}% single-family`,
	medianHomeValue: (value) => `$${plain(value)} home value`
};
function whyRoute(route, { goal, deliveryType }) {
	return weightsOf({
		goal,
		deliveryType
	}).map(([fact]) => fact).flatMap((fact) => {
		const value = number(route[fact]);
		return value === null ? [] : FIGURES[fact](value);
	}).join(", ");
}
function scoreOf(route, weights, ranges) {
	let total = 0;
	let sum = 0;
	for (const [fact, weight] of weights) {
		const range = ranges.get(fact);
		if (!range) continue;
		const value = number(route[fact]);
		const [low, high] = range;
		total += weight * (value === null || high === low ? .5 : (value - low) / (high - low));
		sum += weight;
	}
	return sum === 0 ? 50 : Math.round(total / sum * 100);
}

export { GOALS, pickRoutes, whyRoute };
