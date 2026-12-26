# Sizes and areas to keep empty

<!-- Generated from Sendvo's print settings by build.mjs. -->

One inch is 84 canvas units. `x: 0, y: 0` is the top-left corner of the finished card.
Every edge is cut, so backgrounds run 10.5 units (1/8 inch) past it: a full background on the front is
`x: -10.5, y: -10.5`, and the width and height below plus 21. Keep words and logos at least
10.5 units inside the edge; 21 looks better.

## Card sizes

| Card | Canvas (units) | Full background | Finished artwork | Artwork page with bleed |
|---|---|---|---|---|
| 4x6 Targeted | 504 x 336 | 525 x 357 | 1875 x 1275 px | 6.25 x 4.25 in |
| 6x9 Targeted | 756 x 504 | 777 x 525 | 2775 x 1875 px | 9.25 x 6.25 in |
| 6x11 Targeted | 924 x 504 | 945 x 525 | 3375 x 1875 px | 11.25 x 6.25 in |
| 5.5x11 EDDM | 924 x 462 | 945 x 483 | 3375 x 1725 px | 11.25 x 5.75 in |

Targeted mail goes to chosen addresses. EDDM (Every Door Direct Mail) goes to every door on a mail
route, and comes in 5.5x11 only. The backs differ: check the right row below.

## Areas on the back

Sendvo prints the address and postage on the back. The front has no such areas.

- **Editable card:** anything that overlaps a "Keep empty" area stops the mailing, even a plain
  background. Put color on the back in pieces around them. "Avoid" areas get printed over.
- **Finished PDF:** nothing stops it. Sendvo prints white over the mailing area, so whatever is there is
  lost.

| Card | Area | x | y | Width | Height | Rule |
|---|---|---|---|---|---|---|
| 4x6 Targeted | Barcode strip along the bottom | 215.59 | 273 | 275.81 | 52.5 | Keep empty |
| 4x6 Targeted | Address and barcode panel, upper part | 215.59 | 126 | 275.81 | 147 | Keep empty |
| 4x6 Targeted | Postage | 378 | 0 | 126 | 84 | Avoid |
| 4x6 Targeted | Return address | 0 | 0 | 210 | 63 | Avoid |
| 6x9 Targeted | Barcode strip along the bottom | 407.4 | 441 | 336 | 52.5 | Keep empty |
| 6x9 Targeted | Address and barcode panel, upper part | 407.4 | 294 | 336 | 147 | Keep empty |
| 6x9 Targeted | Postage | 630 | 0 | 126 | 84 | Avoid |
| 6x9 Targeted | Return address | 0 | 0 | 210 | 63 | Avoid |
| 6x11 Targeted | Barcode strip along the bottom | 575.4 | 441 | 336 | 52.5 | Keep empty |
| 6x11 Targeted | Address and barcode panel, upper part | 575.4 | 294 | 336 | 147 | Keep empty |
| 6x11 Targeted | Postage | 798 | 0 | 126 | 84 | Avoid |
| 6x11 Targeted | Return address | 0 | 0 | 210 | 63 | Avoid |
| 5.5x11 EDDM | Address and barcode panel, upper part | 577.5 | 10.5 | 336 | 199.5 | Keep empty |
| 5.5x11 EDDM | Postage | 787.5 | 10.5 | 126 | 96.6 | Avoid |

## Limits

Sendvo refuses or blocks a card that breaks one of these:

- Up to 60 elements on each side and 40 operations in one `edit_campaign_design` call.
- Text no smaller than 9.4 units (8 point).
- A picture for `import_image`: PNG, JPEG or WebP, up to 20 MB, 300 to 12,000 pixels on each edge.
- A QR code is never flipped.

These are for a card that reads and scans well. Sendvo doesn't refuse a card that breaks one, so check
them yourself:

- A QR code is 63 units (3/4 inch) or bigger and never rotated. Phones struggle with a smaller one.
- Text of 13 units or more reads comfortably in the hand.
- A picture has 300 pixels per printed inch. Under 150 looks soft.
