// Drives an installed Chromium-family browser over the DevTools protocol, with no npm
// dependencies. One-shot flags such as --screenshot can hang on some machines, so every
// step here has a deadline and the browser is always killed at the end.

import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const HOME = homedir();
function candidatePaths() {
	const paths = [];
	for (const name of [
		"SENDVO_CHROME",
		"CHROME_PATH",
		"CHROME"
	]) {
		const value = process.env[name];
		if (value) paths.push(value);
	}
	if (process.platform === "darwin") for (const root of ["/Applications", join(HOME, "Applications")]) paths.push(`${root}/Google Chrome.app/Contents/MacOS/Google Chrome`, `${root}/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`, `${root}/Chromium.app/Contents/MacOS/Chromium`, `${root}/Brave Browser.app/Contents/MacOS/Brave Browser`);
	else if (process.platform === "win32") for (const root of [
		process.env.PROGRAMFILES,
		process.env["PROGRAMFILES(X86)"],
		process.env.LOCALAPPDATA
	]) {
		if (!root) continue;
		paths.push(join(root, "Google/Chrome/Application/chrome.exe"), join(root, "Microsoft/Edge/Application/msedge.exe"));
	}
	else {
		for (const bin of [
			"google-chrome",
			"google-chrome-stable",
			"chromium",
			"chromium-browser"
		]) paths.push(`/usr/bin/${bin}`, `/usr/local/bin/${bin}`);
		paths.push("/snap/bin/chromium", "/usr/bin/microsoft-edge");
	}
	return paths;
}
function cachedBrowsers() {
	const roots = [
		join(HOME, "Library/Caches/ms-playwright"),
		join(HOME, ".cache/ms-playwright"),
		join(HOME, ".cache/puppeteer/chrome"),
		join(HOME, ".agent-browser/browsers")
	];
	const inside = [
		"chrome-mac/Chromium.app/Contents/MacOS/Chromium",
		"Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
		"chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
		"chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
		"chrome-linux/chrome",
		"chrome-linux64/chrome"
	];
	const found = [];
	for (const root of roots) {
		let versions = [];
		try {
			versions = readdirSync(root).sort((a, b) => b.localeCompare(a, void 0, { numeric: true }));
		} catch {
			continue;
		}
		for (const version of versions) for (const tail of inside) found.push(join(root, version, tail));
	}
	return found;
}
function findChrome() {
	return [...candidatePaths(), ...cachedBrowsers()].find((path) => existsSync(path)) ?? null;
}
function withDeadline(work, ms, label) {
	let timer;
	const deadline = new Promise((_, reject) => {
		timer = setTimeout(() => reject(/* @__PURE__ */ new Error(`The browser took too long to ${label}.`)), ms);
	});
	return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}
async function endBrowser(child, askToClose) {
	const running = () => child.exitCode === null && child.signalCode === null;
	if (running()) {
		const gone = new Promise((done) => child.once("exit", () => done()));
		await withDeadline(Promise.all([askToClose(), gone]), 1500, "close").catch(() => void 0);
	}
	if (child.pid !== void 0) if (process.platform === "win32") {
		if (running()) spawnSync("taskkill", [
			"/pid",
			String(child.pid),
			"/T",
			"/F"
		]);
	} else try {
		process.kill(-child.pid, "SIGKILL");
	} catch {}
	child.stderr?.destroy();
	child.unref();
}
async function withChrome(executable, use) {
	if (typeof WebSocket === "undefined") throw new Error("Picture previews need Node 22 or newer.");
	const profile = mkdtempSync(join(tmpdir(), "sendvo-card-"));
	const child = spawn(executable, [
		"--headless=new",
		"--remote-debugging-port=0",
		`--user-data-dir=${profile}`,
		"--no-first-run",
		"--no-default-browser-check",
		"--disable-extensions",
		"--disable-background-networking",
		"--disable-component-update",
		"--disable-breakpad",
		"--disable-crash-reporter",
		"--hide-scrollbars",
		"--force-color-profile=srgb",
		"about:blank"
	], {
		stdio: [
			"ignore",
			"ignore",
			"pipe"
		],
		detached: process.platform !== "win32"
	});
	let socket;
	let askToClose = async () => void 0;
	try {
		const endpoint = await withDeadline(new Promise((resolve, reject) => {
			let log = "";
			child.on("error", reject);
			child.on("exit", () => reject(/* @__PURE__ */ new Error("The browser closed before it was ready.")));
			child.stderr?.on("data", (chunk) => {
				log += chunk.toString();
				const match = /DevTools listening on (ws:\/\/(?:127\.0\.0\.1|\[::1\]|localhost):\S+)/.exec(log);
				if (match?.[1]) resolve(match[1]);
			});
		}), 3e4, "start");
		const ws = new WebSocket(endpoint);
		socket = ws;
		await withDeadline(new Promise((resolve, reject) => {
			ws.addEventListener("open", () => resolve());
			ws.addEventListener("error", () => reject(/* @__PURE__ */ new Error("Couldn't talk to the browser.")));
		}), 1e4, "connect");
		let nextId = 0;
		const pending = /* @__PURE__ */ new Map();
		ws.addEventListener("message", (event) => {
			const message = JSON.parse(String(event.data));
			const waiter = pending.get(message.id);
			if (!waiter) return;
			pending.delete(message.id);
			if (message.error) waiter.reject(new Error(message.error.message));
			else waiter.resolve(message.result);
		});
		const send = (method, params = {}, sessionId) => {
			nextId += 1;
			const id = nextId;
			const reply = new Promise((resolve, reject) => pending.set(id, {
				resolve,
				reject
			}));
			ws.send(JSON.stringify({
				id,
				method,
				params,
				...sessionId ? { sessionId } : {}
			}));
			return withDeadline(reply, 2e4, "draw the card");
		};
		askToClose = () => send("Browser.close");
		const { targetId } = await send("Target.createTarget", { url: "about:blank" });
		const { sessionId } = await send("Target.attachToTarget", {
			targetId,
			flatten: true
		});
		const page = (method, params = {}) => send(method, params, sessionId);
		const evaluate = async (expression) => {
			const reply = await page("Runtime.evaluate", {
				expression,
				awaitPromise: true,
				returnByValue: true
			});
			if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
			return reply.result.value;
		};
		return await use({
			evaluate,
			async open(url) {
				const { errorText } = await page("Page.navigate", { url });
				if (errorText) throw new Error(`The browser couldn't open the page (${errorText}).`);
				await evaluate(`(async () => {
          const wait = (ms) => new Promise((done) => setTimeout(done, ms));
          const until = Date.now() + 10000;
          while (Date.now() < until && (location.href === "about:blank" || document.readyState !== "complete")) await wait(40);
          await Promise.race([document.fonts.ready, wait(6000)]);
          await wait(60);
        })()`);
			},
			async screenshot(width, height, scale) {
				await page("Emulation.setDeviceMetricsOverride", {
					width: Math.ceil(width),
					height: Math.ceil(height),
					deviceScaleFactor: scale,
					mobile: false
				});
				const { data } = await page("Page.captureScreenshot", {
					format: "png",
					clip: {
						x: 0,
						y: 0,
						width,
						height,
						scale: 1
					}
				});
				return Buffer.from(data, "base64");
			}
		});
	} finally {
		await endBrowser(child, askToClose);
		try {
			socket?.close();
		} catch {}
		try {
			rmSync(profile, {
				recursive: true,
				force: true,
				maxRetries: 4,
				retryDelay: 60
			});
		} catch {}
	}
}

export { findChrome, withChrome };
