#!/usr/bin/env node
// sendvo-card, part of the Sendvo skills: https://github.com/VantaOmega/sendvo-skills
// Works with Node 20 or newer, nothing to install. The code is in lib/ and its lists are in data/, all
// readable. It never contacts the user's Sendvo account or spends credits. A preview loads the card's
// lettering and pictures from the web, and the skills say where from. Licenses for the open-source code
// in lib/: ../THIRD-PARTY-NOTICES.txt

import { main } from "./lib/cli.mjs";

process.exitCode = await main(process.argv.slice(2));
