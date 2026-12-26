# Real estate

The aim is to be the agent people remember. Give every card something true about the reader's own streets.

A home for sale should be shown to renters too, so those plays use EDDM. An offer to owners, such as "what
could yours sell for?", can go to owners.

### Just sold

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"real estate agent","filters":{"propertyTypes":["sfr","condo"],"ownershipTypes":["individual","trust"]}}
```

- **Area:** the nearest few hundred homes, 0.25 to 0.75 miles
- **Say:** "Just sold on [street]."
- **Offer:** "Want to know what yours could sell for? I'll tell you in person or by phone."
- **When:** within three weeks of closing
- **Watch:** ask what the agent's part was: listed it, or brought the buyer. Say only that. If another
  office listed it, get their OK and say whose listing it was. Use a real photo of the home or none, never a
  gallery house. Only print the price if it's public and allowed locally

### Just listed

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"real estate agent","goal":"everyone","deliveryType":"all"}
```

- **Area:** the routes around the listing, picked on a map
- **Say:** "Know someone who'd love to live here?"
- **Offer:** a showing by appointment
- **When:** submit it the day the home is listed
- **Watch:** use the real listing photo, or none (`"photo": false`), never a gallery house. The card tool stops
  on one only when the words say so, as "Just listed" does, so look at every photo yourself. The home may sell
  before the card lands, so make the agent the person to call either way

### Open house for the neighbors

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"real estate agent","goal":"everyone","deliveryType":"all"}
```

- **Area:** the closest routes on a map
- **Say:** "Open house on [street]. Come see inside."
- **Offer:** one time, open to everyone. An early hour only for neighbors can leave people out unfairly
- **When:** submit about four weeks before the day. EDDM days aren't exact
- **Watch:** use the home's own photo, or none. If there isn't that much time, or the home may sell first, send a card with no date on it

### Quarterly market update

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"stats","industry":"real estate agent","filters":{"propertyTypes":["sfr","condo"],"ownershipTypes":["individual","trust"]}}
```

- **Area:** one neighborhood of 500 to 1,500 homes, the same area each time
- **Say:** "[Neighborhood], this spring: [median price], [days on market], [homes sold]."
- **Offer:** the full list of recent sales on request
- **When:** every quarter, in the same week
- **Watch:** use the agent's own MLS figures if the MLS allows it, with the source and dates printed

### Owned a long time

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"letter","industry":"real estate agent","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"saleDate":{"max":"2012-12-31"},"equityPercent":{"min":50}}}
```

- **Area:** the neighborhood the agent already mails, or one or two ZIP codes
- **Say:** "Thinking about what's next?"
- **Offer:** a no-pressure talk about timing, repairs and what the house could bring
- **When:** January and late summer, before the busy seasons
- **Watch:** don't guess at age, retirement or family. Don't say how long they've owned it

### Didn't sell

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"real estate agent"}
```

- **Area:** a list from the agent's own listing service, if its rules allow this use, uploaded by them
  (`sendvo-your-list`). No filters
- **Say:** "Still want to sell? Here's what I'd do differently."
- **Offer:** a second opinion with three specific changes
- **When:** any month, with a fresh list each time
- **Watch:** never criticize the last agent. Just before **every** mailing, the agent takes out homes that
  are listed again. An audience made in Sendvo can't be checked that way ("Expired listings" in
  `sendvo-audience`). "If your home is listed, please disregard" is an extra, not a replacement

### We manage rentals

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"checklist","industry":"property management","filters":{"propertyTypes":["sfr","multi_2_4"],"ownershipTypes":["corporate"]}}
```

- **Area:** the county or the ZIP codes the company covers
- **Say:** "Own a rental in [county]? Skip the phone calls."
- **Offer:** a free rent review
- **When:** any month. Spring and summer are when many leases turn over
- **Watch:** a home owned by a company isn't always a rental, so ask instead of assuming. If the offer
  is about price, print the fee or how it's worked out

## Rules

- **Anything about a listing needs two yeses first:** the listing agent's and the seller's. That covers
  just listed, open house and just sold.
- Brokerage name on every card, plus the license number and the equal housing logo or words as the state
  and brokerage require. Many brokerages approve ads first, so ask.
- **Some states set how large those print.** In Texas, the broker's name is at least half the size of the
  largest contact information on the card. When the brief has a license or `disclosure`, `preview` lists its size
  beside the business name's and the phone's. It doesn't measure a website or street, so compare every one by
  its `sizePx` in `get_campaign_design`. A line that also has `inlineStyleRanges`, `autoFit` or `baseline`, or
  has no `sizePx`, can print smaller than either one says: take those three off it with `update_element` and
  `unset`, and give it a `sizePx`. If the name is too small, enlarge it on the draft and look again.
- **Fair housing applies to words, pictures and the choice of area.** Describe the home, never the people.
  No "perfect for families," "safe neighborhood" or "exclusive community." Don't pick or skip an area
  because of who lives there.
- With EDDM, add `--regulated` to the route picker so routes aren't ranked by income or children. Choosing
  them by hand? Leave income, children and age out of it.
- Home value estimates are estimates. Say so.
- "Guaranteed sale" and "I have a buyer" have to be true, with terms.
