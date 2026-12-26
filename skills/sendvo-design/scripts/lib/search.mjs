// Turns what someone typed into the words a photo or layout search can match.

const WHOLE = /^(?:flower|shower|tower|corner|counter)s?$/;
const stems = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((word) => word.length > 4 && !WHOLE.test(word) ? word.replace(/(?:ing|ers?|ies|es|s|y)$/, "") : word.replace(/s$/, ""));
const SMALL = /^(?:a|an|and|are|at|by|for|from|in|is|it|my|of|on|or|our|some|that|the|their|this|to|we|with|you|your|photo|picture|pic|image)$/;
const terms = (text) => [...new Set(stems(text))].filter((term) => term.length > 1 && !SMALL.test(term));

export { stems, terms };
