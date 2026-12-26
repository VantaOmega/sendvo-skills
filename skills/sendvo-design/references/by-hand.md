# Design without the card tool

For assistants that can call Sendvo's tools but can't run a command. It's slower, and you do the
checking.

## Start from an editable template

1. `list_templates` with the size and mail type. Choose from `starters`: a card under `saved` may be
   finished art, which can't be edited. `preview_template` on two or three. Pick by layout, not by topic.
   Words and colors change easily, structure doesn't.
2. Tell the user the headline, offer, colors and layout you plan to use, and get a yes.
3. `create_campaign_draft` with that template, a clear name, and the `sender` if the account has none.
   For an agency, check the client first and always pass that client's `sender`. If there's already a
   draft in this size and mail type, ask before you replace its design.
4. `get_campaign_design` for the element ids, positions and `designRevision`.
5. Make the changes with `edit_campaign_design`.
6. `get_campaign` and read the print check.

## The whole call

```json
{
  "campaignId": "CAMPAIGN_ID",
  "expectedRevision": 3,
  "operations": [
    { "op": "set_text", "elementId": "HEADLINE_ID", "text": "Before the first freeze" }
  ]
}
```

- `expectedRevision` is the `designRevision` you just read.
- One call takes up to 40 operations and saves all of them or none. Send every change together if you can.
- More than 40? Each answer says the `designRevision` the design is at now. The next call has to use it:

```
First call:   "expectedRevision": 3    the answer says "designRevision": 4
Second call:  "expectedRevision": 4
```

**A `conflict` answer with `design_changed`** means the design changed after you read it, perhaps by hand in
Sendvo. Read it again, keep what the person changed, and write new edits. Don't resend the old ones. For any
other `conflict` reason, follow the returned guidance instead of assuming the design changed.

## The edits you'll use most

These go in `operations`. Change what's there:

```json
[
  { "op": "set_brand_colors", "accent": "#1F5B3A", "dark": "#14251B", "light": "#F6F3EA" },
  { "op": "set_text", "elementId": "HEADLINE_ID", "text": "Before the first freeze" },
  { "op": "style_text", "elementId": "HEADLINE_ID", "sizePx": 58, "weight": 600 },
  { "op": "move", "elementId": "HEADLINE_ID", "x": 42, "y": 60, "w": 420, "h": 130 },
  { "op": "set_qr", "elementId": "QR_ID", "url": "https://www.lakesideheating.example/offer" },
  { "op": "remove", "elementId": "UNUSED_ID" }
]
```

New pieces, sized for a 6x9 front:

```json
[
  { "op": "add_element", "side": "front", "index": 0, "element": {
      "kind": "shape", "shapeKind": "rectangle", "color": "#1F5B3A",
      "box": { "x": -10.5, "y": -10.5, "w": 777, "h": 525 } } },
  { "op": "add_element", "side": "front", "element": {
      "kind": "text", "role": "headline", "text": "Before the first freeze",
      "font": { "google": { "family": "Archivo Black" } }, "sizePx": 60, "weight": 400,
      "color": "#FFFFFF", "lineHeight": 1.05,
      "box": { "x": 42, "y": 60, "w": 480, "h": 140 } } }
]
```

- A new element goes on top unless you give an `index`. `0` is the very back.
- `move` keeps things inside the card. For a background that runs past the edge, use `add_element` as
  above, or `update_element` with a new `box`.
- Some elements are locked and take only new words. An empty text isn't allowed: use `remove`.
- `get_design_reference` lists every field an edit can use. For card sizes go by `sizes.md`, and for a
  town use `{{property_city}}` or `{{mailing_city}}`. Where a record has no property town, the first one
  prints the mailing town too, so to say where a home is, write the town out.
- `set_text` can add only Sendvo's own fields. To add a column of the user's own list, such as
  `{{last_visit}}`, use `update_element` and put two things in `set`: the `text`, and `tokens` with every field in it,
  `[{ "key": "last_visit", "fallback": "" }]`.

## Measure twice

- 84 units is one inch. `sizes.md` has each canvas and the areas to keep empty on the back.
- Run backgrounds 10.5 units (1/8 inch) past every edge. Keep words at least 10.5 inside it. 21 looks
  better.
- No full background on the back: anything over the address or barcode area stops the mailing, even plain
  color. Color the back in pieces around them.
- Type sizes for a 6x9: headline 50 to 90, subhead 20 to 26, body 14 to 18, small print 10 or more.
  For a 4x6, about two thirds of that for the headline, and the same small sizes.
- **Will it fit?** Letters average about 0.55 times the type size in width, or 0.65 for heavy
  capitals. A 60-unit headline in a 480-unit box holds about 14 letters a line. Leave 10% spare.
- Text height is about size x line height x number of lines.
- White words need a dark color behind them, and dark words a light one. Yellow, orange, light green and
  sky blue are usually too light for white words.
- Google fonts come in weight 400 or 600 only.

## Before you show it

- [ ] No leftover template words, names, prices or phone numbers, on either side
- [ ] Nothing important within 1/8 inch of an edge
- [ ] Nothing in the address or postage area on the back
- [ ] The print check has no blockers
- [ ] The user has seen both sides: the picture in the answer if your app shows one, or `designerUrl`
- [ ] The real business name and return address show at `reviewUrl`, once the audience is in too
- [ ] A card with names still reads well when a first name is missing. A `{{first_name}}` you add here prints
      "Neighbor" then, in any language. For another word, set its `fallback` in the element's `tokens`

In Sendvo's designer, the user can change the card by hand too. Read the design again before your next
edit.
