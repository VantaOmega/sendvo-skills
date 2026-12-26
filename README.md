# Sendvo skills

Teach your AI assistant to run direct mail with [Sendvo](https://www.sendvo.io): find the right homes,
write an offer, design a postcard at the exact print size, and put it all into a draft you approve.

![Sample postcards made with the sendvo-design skill](assets/cards.jpg)

*Made with the `sendvo-design` skill. The businesses are made up.*

There are two parts. The **Sendvo connection** (its MCP server) gives your assistant the tools. These
**skills** teach it how to use them well.

**Your assistant makes drafts. It can't send mail or pay for anything.** You check the card, the list and
the total in Sendvo, then send it yourself.

## Try saying

- "I own a roofing company in Lakewood, Ohio. What should I mail this spring?"
- "Find single-family homes built in 2004 or earlier within 3 miles of my shop. Keep it under 1,000."
- "Make a 6x9 postcard for $40 off gutter cleaning. My brand color is dark green."
- "Turn that card into one for every door on the best mail routes near me."
- "I have a list of past customers. Help me win them back."
- "Is my draft ready to send?"

## Install

Install all 15. They hand work to each other, and five of them use the card tool that comes with
`sendvo-design`.

### Claude Code

Type these inside Claude Code. The Sendvo connection comes with it.

```
/plugin marketplace add VantaOmega/sendvo-skills
/plugin install sendvo@sendvo-skills
```

Then type `/mcp`, choose **plugin:sendvo:sendvo** and sign in. If it isn't in the list, type
`/reload-plugins` first. Already connected Sendvo yourself? Keep one of the two, so your assistant doesn't
see every tool twice.

### Codex, Cursor, GitHub Copilot, Gemini CLI and others

Type this in a terminal. It needs [Node.js](https://nodejs.org) 22.20 or newer.

```
npx skills add VantaOmega/sendvo-skills
```

Choose every skill, then your app. They go into the project you're in. Add `-g` to the end to have them
in all your projects.

Then connect Sendvo with the steps for your app at [sendvo.io/mcp](https://www.sendvo.io/mcp).

### ChatGPT, Claude and other chat apps

Connect Sendvo first: [sendvo.io/mcp](https://www.sendvo.io/mcp). The connection works without the
skills, on a phone too.

If your app takes skills as uploads, download this repository as a zip (**Code**, then **Download ZIP**) and
open it. Make one zip from each folder inside `skills/`, so that opening `sendvo-design.zip` shows a
`sendvo-design` folder with `SKILL.md` in it. Short on time? Start with `sendvo-start`, `sendvo-audience`,
`sendvo-offer-and-copy`, `sendvo-design` and `sendvo-review`.

Chat apps may not be able to run the card tool. Your assistant then designs by hand and tells you which
checks it couldn't do.

### By hand

Download the zip as above, and copy the folders inside `skills/` side by side into your app's skills folder:
`.claude/skills/` for Claude Code, or `.agents/skills/` for Codex and many others, inside your project. Then
connect Sendvo: [sendvo.io/mcp](https://www.sendvo.io/mcp).

### Check that it worked

1. **The skills:** type `/sendvo:sendvo-start` in Claude Code, `$sendvo-start` in Codex, or say "Use the
   sendvo-start skill" anywhere else.
2. **The connection:** the first time, your assistant shows a link to a Sendvo page. Only you can use it, signed
   in to Sendvo, for up to 15 minutes. Choose the workspace your assistant may use, the client if you're an
   agency, and **Prepare** so it can make drafts. Then **Approve access**. Your assistant can't do this for you.

It should then name that workspace and ask what you want to mail. No workspace to choose? Sign in to
[Sendvo](https://app.sendvo.io) with the same account and finish setting it up first.

## What's inside

| Skill | What it does |
|---|---|
| `sendvo-start` | Connects Sendvo and picks the shortest path to a finished draft |
| `sendvo-plays` | 60 mailing ideas in ten industry groups and four for almost anyone, with audience, card, words, timing and rules |
| `sendvo-audience` | Picks homes by area, age, value, last sale, owner type and more, with ready recipes |
| `sendvo-eddm-routes` | Ranks mail routes for Every Door Direct Mail and fits them to a budget |
| `sendvo-your-list` | Gets your own customer list ready to upload, and checks it before you mail |
| `sendvo-offer-and-copy` | Finds the offer and writes words that fit the card |
| `sendvo-design` | Designs both sides at the exact size, checks them, shows a preview and fills an editable draft |
| `sendvo-artwork` | Brings in art from Canva, Photoshop, a designer or an AI image tool, with templates for every size |
| `sendvo-brand` | Keeps your colors, phone, license and return address in one file that fills in every card |
| `sendvo-campaign` | Plans the budget, dates and series, then builds the draft |
| `sendvo-variations` | Makes other sizes, one card for each location, follow-ups and fair A/B tests |
| `sendvo-agency` | Keeps several clients or locations apart, with an approval sheet for each |
| `sendvo-review` | The last look before you approve |
| `sendvo-landing-page` | Builds the page your QR code opens |
| `sendvo-results` | Makes replies countable, then tells you what the mailing did |

## Card sizes

| Mail | Sizes | Artwork with bleed |
|---|---|---|
| Targeted, to homes you choose | 4x6 | 1875 x 1275 px |
| | 6x9 | 2775 x 1875 px |
| | 6x11 | 3375 x 1875 px |
| EDDM, to every door on a route | 5.5x11 | 3375 x 1725 px |

Bleed is the 1/8 inch on every side that gets cut off. Templates to design on top of, with the bleed,
safe area and address area marked: [`skills/sendvo-artwork/guides`](skills/sendvo-artwork/guides).

## The card tool

`sendvo-card.mjs` draws and checks cards on your own computer with the same print rules Sendvo uses.
Your assistant runs it for you. To try it yourself, from this folder:

```
node "skills/sendvo-design/scripts/sendvo-card.mjs" --help
```

- It needs [Node.js](https://nodejs.org) 20 or newer and nothing else to install.
- You can read all of it before you run it. `skills/sendvo-design/scripts/` holds the command, its code in
  `lib/` and its lists in `data/`. Nothing is minified, and it downloads no code.
- It never signs in to Sendvo, changes a draft or spends credits.
- It goes online only to show you cards, or photos to choose from. Your browser then loads lettering from `fonts.googleapis.com` and
  `fonts.gstatic.com`, starter photos from `burst.shopifycdn.com`, `pd.w.org`, `thumb.wikimedia.org` and
  Sendvo's picture storage (its address is `CATALOG_HERO_PUBLIC_SOURCE_PREFIX` in
  `skills/sendvo-design/scripts/lib/design-rules.mjs`), and the pictures and uploaded fonts already on your
  draft.
- It keeps a small hidden folder, `.sendvo-card`, beside what it makes. That's its list of the files it wrote,
  so it never overwrites one you changed. If you delete it, use a new folder next time.
- Preview pictures also need Node 22 and Chrome. Without them you get a web page that looks the same.

## Update

New versions follow changes in Sendvo, so update now and then.

- **Claude Code:** type `/plugin marketplace update sendvo-skills`, then `/reload-plugins`. To get
  updates on their own, open `/plugin`, go to **Marketplaces** and turn on auto-update.
- **Installed with `npx skills`:** type `npx skills update --source VantaOmega/sendvo-skills --discover` in a
  terminal. It updates only these skills and adds new ones. Add `-g` if you installed with `-g`.
- **Uploaded or copied by hand:** delete the old folders, then put in the new ones.

## Good to know

- You need a [Sendvo account](https://app.sendvo.io). Drafts and home counts are free, and credits are
  spent when you send. Some features need a paid plan. Sendvo shows both before you confirm.
- Prices come live from your account, so you won't find any in these files.
- The assistant only works in the workspace you approved. For an agency that's one client's campaigns, but
  saved templates and pictures are shared by the whole workspace. It can't send, pay, or change an audience
  you saved.
- It will ask for your real offer, phone number and address. It's told never to make them up. After the
  first card it can keep them in a small file on your computer, so you don't type them twice.
- Industry rules in these skills are reminders, not legal advice.

## Help

Setup steps for each app: [sendvo.io/mcp](https://www.sendvo.io/mcp)

## License

[MIT](LICENSE). Use the skills and the card tool as you like, and change them. That doesn't cover the photos or
the Sendvo name and logo. The card tool includes other open-source code under
[its own licenses](skills/sendvo-design/THIRD-PARTY-NOTICES.txt).
