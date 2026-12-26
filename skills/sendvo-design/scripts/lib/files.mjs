// Reads the user's files and saves this tool's own, so that neither is ever lost to the other.

import { BriefError } from "./brief.mjs";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";

const PROBLEMS = {
	ENOENT: "there is no file with that name",
	EISDIR: "that is a folder, not a file",
	ENOTDIR: "part of that path is a file, not a folder",
	EACCES: "this computer doesn't allow it",
	EPERM: "this computer doesn't allow it",
	EROFS: "that disk is read-only",
	ENOSPC: "the disk is full"
};
const reason = (error) => PROBLEMS[error.code ?? ""] ?? error.message;
const MAX_BYTES = 100 * 1024 * 1024;
const given = /* @__PURE__ */ new Set();
const numberOf = (path) => {
	const { dev, ino } = statSync(path, { bigint: true });
	return `${dev}:${ino}`;
};
const forgetFiles = () => given.clear();
function keep(...paths) {
	for (const path of paths) try {
		if (path) given.add(numberOf(path));
	} catch {}
}
function readBytes(path) {
	try {
		const stats = statSync(path);
		if (stats.isDirectory()) throw Object.assign(/* @__PURE__ */ new Error(), { code: "EISDIR" });
		if (!stats.isFile()) throw new Error("that isn't a normal file");
		if (stats.size > MAX_BYTES) throw new Error("it is over 100 MB. Use a smaller file");
		keep(path);
		return readFileSync(path);
	} catch (error) {
		throw new BriefError(`Can't open ${path}: ${reason(error)}.`);
	}
}
function readJson(path) {
	const text = readBytes(path).toString("utf8").replace(/^\uFEFF/, "");
	try {
		return JSON.parse(text);
	} catch (error) {
		throw new BriefError(`${path} isn't valid JSON: ${error.message}`);
	}
}
const NOTES = ".sendvo-card";
const noteOf = (path, content) => join(dirname(resolve(path)), NOTES, createHash("sha256").update(`${basename(path).toLowerCase()}\0`).update(content).digest("hex"));
function ownNote(path, instead) {
	let stats;
	try {
		stats = statSync(path);
	} catch {
		return;
	}
	if (given.has(numberOf(path))) throw new BriefError(`${path} is one of the files you gave. ${instead}`);
	if (stats.isDirectory()) throw new BriefError(`Can't save ${path}: that is a folder, not a file.`);
	try {
		const note = noteOf(path, stats.isFile() && stats.size <= MAX_BYTES ? readFileSync(path) : "");
		if (statSync(note).isFile()) return note;
	} catch {}
	throw new BriefError(`${path} is already there and wasn't made by this command, or was changed since. It was left as it is. ${instead}`);
}
function makeRoom(paths, instead = "Choose another name with --out.") {
	const own = paths.flatMap((path) => {
		const note = ownNote(path, instead);
		return note ? [{
			path,
			note
		}] : [];
	});
	for (const { path, note } of own) try {
		rmSync(path);
		rmSync(note, { force: true });
	} catch (error) {
		throw new BriefError(`Can't clear away ${path}: ${reason(error)}.`);
	}
}
function filesNamed(folder, named) {
	try {
		return readdirSync(folder).filter((name) => named.test(name)).map((name) => join(folder, name));
	} catch {
		return [];
	}
}
const otherFolder = (folder) => `Choose a new folder with --out, such as ${basename(resolve(folder))}-2.`;
function write(path, content) {
	const full = resolve(path);
	const [before, note] = [ownNote(path, "Choose another name with --out."), noteOf(path, content)];
	const part = `${full}.${randomUUID()}.part`;
	try {
		mkdirSync(dirname(note), { recursive: true });
		writeFileSync(part, content, { flag: "wx" });
		writeFileSync(note, "");
		renameSync(part, full);
		if (before && before !== note) rmSync(before, { force: true });
	} catch (error) {
		rmSync(part, { force: true });
		throw new BriefError(`Can't save ${path}: ${reason(error)}.`);
	}
	return full;
}

export { filesNamed, forgetFiles, keep, makeRoom, otherFolder, readBytes, readJson, write };
