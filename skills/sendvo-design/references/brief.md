# The brief

A JSON file with the facts for one card. Leave out what you don't have, or leave it `""`: empty space
beats filler. Keys starting with `_` are notes to yourself.

A misspelled field gets an error, and so does one the chosen layout has no room for. Nothing you wrote
goes missing quietly, except a legal line when a brand file for another business brings its own
(`disclosure`, below).

**With a brand file** (`--brand brand.json`, made by `sendvo-brand`), `business` needs only `name`, and
`trade` to choose photos. Leave out `colors`. The file fills in the rest, along with any legal line for the
back and, on a targeted card, the return address on the preview. Its details win over the ones in the brief.
For the same business, the tool names a changed phone, website, address or license, but not hours, colors, a
logo or a website that only got a page added or taken off (`example.com` and `example.com/book`). What the file leaves
out can stay as the brief has it, so for another location with the same name, cut `business` down to `name`
and `trade` first, and take out a `back.disclosure` that's only the first one's. Then read every line for
the first one's details. **Reusing another business's brief?** Leave its `business` as it is: the tool then
stops where that exact name, phone, website or address is anywhere else on the card. It misses a short form
of the name, one with `'s`, and one of only one or two letters, such as "AC". It can miss a website with a `?` in it. Read every line for the old
name, and check the offer, the review, the photo and the QR link yourself.

## Top level

| Field | Notes |
|---|---|
| `size`, `deliveryMethod` | `4x6`, `6x9` or `6x11` with `targeted`. `5.5x11` with `eddm`. |
| `colors` | The business's own: `primary` (required), `accent`, `dark`, `light`, each `#RRGGBB`. The tool adjusts a shade when words on it would be hard to read. |
| `palette` | Or a ready-made set for a business with no colors, by name (`layouts.md`). Never both. With neither, `concepts` gives each card its own. |
| `business` | `name` (required), `phone`, `website`, `address`, `hours`, `license`, all text, and `logo`, a picture that prints on the front in place of the name. It needs a phone or a website, so people can reply. The website prints without `https://` and a last `/`, but with everything else, so leave out tracking tags such as `?utm_source=`. `trade`, such as "pet groomer", chooses the photos and never prints. A bare license number gets "License" in front of it. |
| `language` | `es` for a card in Spanish. It changes the few words the card adds by itself, such as "Expires". You write all the others. |
| `style` | Only for a layout made for one kind of content, such as `coupons`: the name of the layout it borrows its type and shapes from |
| `listColumns` | Columns of the user's own list that the card prints, each with a made-up sample for the preview: `{ "Dog name": "Biscuit" }`. See Names. |

## `front`

| Field | Shape |
|---|---|
| `layout` | A name from `layouts.md`. Leave it out for `concepts`, which chooses. If you set one there, the first card uses it when it suits the facts and photos, and the tool says when it doesn't. The others can too when few layouts suit the facts. `preview` and `compile` need one. |
| `headline`, `subhead` | Text. When `offer` is here in `front` and has a `label`, the subhead can print on the back. Look where it went. |
| `cta` | What to do, in a few words. It prints right beside the way to do it. |
| `reply` | Which way that is: `call` (the phone), `visit` (the street, from `event.place` or `address`) or `online` (the website). Leave it out and `cta` decides. "Come in", "Come by today" or "Visit us" means visit when there's a street, and so can other words that open with coming, seeing or meeting, such as "See our work" or "Meet our team". "Book online", "See our website" or "Scan to book" means online when there's an address to type. Most others mean call, or the website when there's no phone. Look at what prints beside it, and set `reply` if it's the wrong one. The back prints the others too, as far as they fit. |
| `offer` | `{ "value": "$89", "label": "AC tune-up", "detail": "", "expires": "May 31", "code": "", "terms": "" }`. `value` is the part people see first. Keep it short: it prints larger as "$150" with "off a water heater" as the `label`. |
| `event` | `{ "month": "OCT", "day": "12", "weekday": "Saturday", "time": "10 am to 4 pm", "place": "77 Main Street" }` |
| `photo` | A picture, see below. `false` for type alone. |
| `moreColor` | `true` prints the dark parts of the front in the main color. |

Write phone numbers the way they should print, without a 1 in front.

The layouts made for one kind of content each need their own field:

| Layout | Field | Shape |
|---|---|---|
| `big-offer` | `offer` | As above. `value` prints as large as it goes, so keep it to "$45" or "Free". No headline needed. |
| `price-list` | `prices` | 2 to 8 of `{ "name": "Oil change", "price": "$49" }` |
| `checklist` | `items` | 3 to 7 short lines |
| `steps` | `steps` | 2 to 4 of `{ "title": "Call", "text": "We answer until 8 pm" }`. `text` is optional. |
| `stats` | `stats`, `source` | 2 to 4 of `{ "value": "24", "label": "years in Fairview" }`. `source` is where the figures come from, and the date. |
| `coupons` | `offers` | 2 or 3, each shaped like `offer` |
| `review` | `review` | `{ "quote": "", "by": "" }`. The customer's exact words, used with permission. |
| `letter` | `letter` | `{ "greeting": "Hello neighbor,", "body": "", "signature": "", "title": "" }`. Only `body` is required. `\n` starts a new line. |
| `before-after` | `photos` | Two pictures, each with a `label` ("Before", "After") |

`examples/` has a full brief for each.

## `back`

| Field | Shape |
|---|---|
| `headline`, `body` | Text. On a 4x6, keep the headline under 30 characters and `body` to a sentence. |
| `items` | Two to four short lines |
| `offer` | Only when the front has none. It keeps the deal off the front and prints it here. An offer in `front` is repeated on the back by itself when it fits with all its conditions, and rarely on a 4x6. Look at the back to see whether it did. |
| `qr` | `{ "url": "https://..." }`. Up to 500 characters, with no spaces. The page it opens prints beside the code, without tracking tags. On a card people answer online it prints beside the request instead, and the code says "Scan to visit". One over 30 characters, with a `?` or `#` it needs, or, when there's a `website`, on another site doesn't print: the card shows `website` instead, which may be a different page, or no address when there's no `website`. For those, set a `label`: a short address that opens **the same page**, such as `example.com/spring`. It prints **in place of** the address, so never put words such as "See the menu" in it. |
| `review` | `{ "quote": "", "by": "" }` |
| `signature` | A name, for a personal card |
| `disclosure` | Required small print: brokerage, NMLS, equal housing. It prints last on the back, and is never left off to save room. **With a brand file for another business than the brief's, that file's line replaces this one, and the tool doesn't say so.** Does the card need both, such as a sponsor's line? Put both in the `disclosure` of a copy of the brand file, for this card. The conditions of an offer go in its own `terms`. |
| `photo` | A second picture, or `false` for none. Without it, the back shows the starter template's second photo, or your own uploaded photo again. One already on the draft (`elementId`) prints only once, so it can't go here on a two-photo layout (`ledger`, `souvenir` or `journal`), which shows this picture on the front too. Upload it, or pick another layout. |

Sendvo prints the address on the back, so it has less room than the front. On a 4x6, choose three
things at most.

## Three messages at once

`angles`, at the top level, is for `concepts` only. List one to three groups of `front` fields, and each
card uses the next group in place of the same fields in `front`:

```json
{
  "angles": [
    { "headline": "Is your roof ready for spring?" },
    { "headline": "Free roof check this month" },
    { "headline": "Your neighbors' roofer since 1998" }
  ]
}
```

The other facts stay the same. The layouts usually differ too, so this is for choosing a message, not for a
test. For a real A/B test, change one thing in one finished card (`sendvo-variations`).

## Pictures

One of these, never two:

| Picture | Shape |
|---|---|
| A starter photo | `{ "templateId": "..." }`, from `photos` or a card that `concepts` made. The draft has to be made from that template. Front only. |
| The user's own, uploaded | `{ "uploadId": "...", "alt": "What it shows" }`. In ChatGPT, `import_image` gives the id. |
| One already on the draft | `{ "elementId": "...", "alt": "What it shows" }`, with the id from `get_campaign_design` |

Photos fill their shape, so the edges get cropped. `"focalX": 0.5, "focalY": 0.3`, from 0 to 1, choose the
part to keep in view. Starter photos already have theirs. Logos are never cropped.

Aim for 300 pixels per printed inch: a photo across half a 6x9 needs about 1,350 pixels of width.

`--photo MINE=photo.jpg` shows a local file in a preview, for a picture with `"uploadId": "MINE"`. It
doesn't put the picture on the draft: `compile` needs the real `uploadId`, which starts with `upl_`.

## Names

On targeted cards the text can include fields such as `{{first_name}}` and `{{property_city}}`.
`sendvo-offer-and-copy` has the list. Not on EDDM. A missing first name prints as "Neighbor", or as
"Vecino" when `language` is `es`. Other missing fields print nothing, so read each line without them.

**The property fields are different.** Where a record has no property street, town, state or ZIP, Sendvo prints
the owner's **mailing** one in its place. That can be another house in another town, and no preview shows it. So
don't write "your house on {{property_line1}}" or "we're working in {{property_city}}" on a card from the map:
name the town yourself. They're fine on the user's own list when every row has the property's address.

A field Sendvo doesn't know stops the card, because it's usually a typing mistake, such as `city` for
`property_city`. A column from the user's own list is fine once you name it in `listColumns`.
`Last visit` prints with `{{last_visit}}` (`sendvo-your-list`). Sendvo keeps some columns private and never
prints them, such as notes, phone and email. The tool refuses those.

A preview fills every field with a made-up home, so you see "Hi Jordan". Add `--blank` to see the card a home with
nothing on file gets. Look at both. If a line falls apart without its field, write it so it doesn't need one.
