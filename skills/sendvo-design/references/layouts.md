# Layouts and colors

<!-- Generated from the card tool by build.mjs. -->

Set `front.layout` in the brief. Leave it out with `concepts`, which picks three that suit the
business. The layouts are Sendvo's own, so the card stays fully editable in the Sendvo designer.

## Layouts for any message

Each takes `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `offer`, `items`, `event`. Any size works. `concepts`
passes over a layout that can't hold the copy at a readable size.

"Dark" is a deep shade of the main color and "light" a pale one. Changing the colors never turns a
dark layout light or a light one dark, so for that choose another layout. For more of the main color,
set `front.moreColor` to true: the dark parts of the front print in the main color instead.
`big-offer`, below, prints its words on the main color already.

Colors and lettering don't go inside `front`. `colors`, `palette` and `style` sit at the top level of
the brief, next to `size`.

The lettering sets the mood, so it's the quickest answer to "warmer", "less corporate" or "more
upscale".

| Layout | Lettering | With a photo | Words on | Without one | Words on |
|---|---|---|---|---|---|
| `folio` | classic, bookish | the photo cut with a bowed edge | light | type alone, set as two panels | dark |
| `arc` | warm, soft | the photo in an arch | dark | type alone, set as two panels | dark |
| `night` | elegant, upscale | the photo filling the card and fading into the color | dark | type alone, set as a big round shape | the main color, or light beside an offer |
| `stub` | bold, plain-spoken | the photo on a ticket stub | light | type alone, set as a ticket | light |
| `broadside` | loud, tall capitals | the photo cut on a slant | dark | type alone, set as a poster | the main color |
| `crest` | warm, soft | the photo cut with a wave | light | type alone, set as a framed notice | light |
| `signal` | modern, technical | the photo cut to a point | dark | type alone, set as a ticket | light |
| `margin` | classic, bookish | the photo with a torn-paper edge | light | type alone, set as two panels | dark |
| `current` | friendly, rounded | the photo cut with a wave | light | type alone, set as a big round shape | the main color, or light beside an offer |
| `souvenir` | elegant, upscale | the photo as printed snapshots, two different photos | a tint of the main color | type alone, set as a big round shape | the main color, or light beside an offer |
| `ledger` | modern, technical | the photo in tiles, two different photos | dark | type alone, set as a ticket | light |
| `gallery` | classic, bookish | the photo filling the card and fading into the color | dark | type alone, set as a framed notice | light |
| `sleeve` | bold, plain-spoken | the photo in a big circle | dark | type alone, set as a ticket | light |
| `frame` | elegant, upscale | the photo behind a framed plaque | light | type alone, set as a framed notice | light |
| `market` | warm, soft | the photo with a scalloped edge | light | type alone, set as a big round shape | the main color, or light beside an offer |
| `pennant` | bold, plain-spoken | the photo cut on a slant | dark | type alone, set as a poster | the main color |
| `field` | friendly, rounded | the photo in tiles | a tint of the main color | type alone, set as a poster | the main color |
| `seal` | classic, bookish | the photo with a scalloped edge | light | type alone, set as a framed notice | light |
| `corner` | bold, plain-spoken | the photo cut with one sweeping curve | dark | type alone, set as a poster | the main color |
| `journal` | warm, soft | the photo as printed snapshots, two different photos (6x11 and 5.5x11 only) | light | type alone, set as two panels | dark |

## Layouts made for one kind of content

| Layout | Good for | Needs |
|---|---|---|
| `big-offer` | One deal, with the amount as large as it goes | `front.offer` |
| `price-list` | What common jobs cost, on a list | `front.prices` (2 to 8) |
| `checklist` | Signs to look for, or everything that's included | `front.items` (3 to 7) |
| `steps` | How it works, in two to four steps | `front.steps` (2 to 4) |
| `stats` | Two to four figures that make the case | `front.stats` (2 to 4) |
| `coupons` | Two or three coupons to cut out | `front.offers` (2 to 3) |
| `review` | A real customer's words, set large | `front.review` |
| `letter` | A short signed note from one person | `front.letter` |
| `before-after` | The same place before and after the work | `front.photos` (2) |

These borrow their type and shapes from a layout in the first table. Set `style` to its name to
choose which.

| Layout | Prints |
|---|---|
| `big-offer` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `offer` |
| `price-list` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `prices`, `offer` |
| `checklist` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `items`, `offer` |
| `steps` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `steps`, `offer` |
| `stats` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `stats`, `offer`, `source` |
| `coupons` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `offers` |
| `review` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `review`, `offer` |
| `letter` | `layout`, `headline`, `subhead`, `cta`, `reply`, `photo`, `moreColor`, `letter`, `offer` |
| `before-after` | `layout`, `headline`, `subhead`, `cta`, `reply`, `moreColor`, `photos`, `offer` |

Anything else in `front` gets an error, so nothing goes missing without you knowing.

## Named colors

Use the business's own colors whenever it has any: `"colors": {"primary": "#1F5FA8"}`. For a
business with none, set `palette` to one of these names.

| Name | Main color | Second color | Dark | Paper |
|---|---|---|---|---|
| `spruce` | #E47744 | #E7B960 | #153D35 | #FAF6E7 |
| `bluejay` | #2865C1 | #ECA341 | #132E4F | #F5F4E8 |
| `burgundy` | #C84142 | #EC9F61 | #531D30 | #FCF0E3 |
| `honey` | #D78127 | #FBBC3A | #362419 | #FFF3D9 |
| `paprika` | #B93422 | #FAAC41 | #431E16 | #FFF0D6 |
| `surf` | #008784 | #F39647 | #0C3C4C | #F8F5DC |
| `lake` | #1173A7 | #E85E37 | #0B3356 | #E7F6FC |
| `alpine` | #287351 | #F3BD49 | #173B30 | #F9F6EB |
| `iris` | #644592 | #EB785C | #292248 | #FCF6E9 |
| `clay` | #AB4B28 | #E5AC57 | #54281C | #F8EDD7 |
| `plum` | #A4345E | #F09971 | #41273C | #FFF2EF |
| `flame` | #E34328 | #FFB634 | #20222F | #FFF6E8 |
| `harbor` | #29646B | #F18358 | #122D39 | #F8F3E8 |
| `field` | #618436 | #E7B634 | #263C22 | #FAF7E0 |
| `cobalt` | #294BB2 | #FD9C31 | #142458 | #F6F2E2 |
| `ink` | #C74723 | #D59F64 | #201E1A | #FCF6EA |
| `fig` | #734074 | #E28E55 | #422042 | #FAEDE7 |
| `rose` | #BE4654 | #FFAF74 | #52222C | #FFF3E5 |
| `twilight` | #3E4F8F | #FFA657 | #172047 | #F8F1E9 |
| `petrol` | #267765 | #F1B74D | #10343A | #F0F5E6 |
| `olive` | #757933 | #C96734 | #293728 | #FFF6DC |
| `brick` | #9F2C2D | #D9963C | #411E21 | #FEF1DB |
| `sky` | #31638C | #F67749 | #172938 | #F6F4ED |
| `marina` | #235589 | #DC4935 | #123756 | #FEF7E4 |
| `sage` | #4F8068 | #EBA769 | #1B3935 | #F6F6E9 |
| `wheat` | #97532B | #EEB54B | #492E1D | #FFF9DF |
| `coral` | #DE5543 | #F4AC56 | #1C343D | #FFF2E2 |
| `mint` | #13887C | #FB8E5E | #0E3437 | #EEFAF3 |
| `lilac` | #8B579B | #EC7358 | #2A2647 | #FFF7EE |
| `oxide` | #BD3D24 | #ECA045 | #1A282C | #F3F1E6 |
| `forest` | #356947 | #DA763D | #142E25 | #F5F5DE |
| `orchard` | #CA4829 | #F6BD45 | #213C2D | #FFF2D5 |
| `orchid` | #8842A4 | #F5735A | #342143 | #F5EEFB |
| `dusk` | #5C5795 | #F59752 | #28243D | #FFF3D8 |
| `rust` | #AD5128 | #EEA451 | #273237 | #F8F0DD |
| `racing` | #C72D2C | #FCB82D | #152333 | #FCF9E8 |
