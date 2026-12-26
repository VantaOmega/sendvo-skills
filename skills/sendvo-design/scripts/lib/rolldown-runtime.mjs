// Lets the open-source packages here load as modules.

import { createRequire } from "node:module";

var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod), cb = null), mod.exports);
var __require = /* @__PURE__ */ createRequire(import.meta.url);

export { __commonJSMin, __require };
