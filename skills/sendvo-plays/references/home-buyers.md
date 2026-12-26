# House and land buyers

Owners may get a lot of these. Sound like a person, say plainly that you want to buy, and plan on more
than one card.

### The plain note

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"letter","industry":"home buyer","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"saleDate":{"max":"2014-12-31"},"equityPercent":{"min":40}}}
```

- **Area:** the ZIP codes where they really buy
- **Say:** "Hi {{first_name}}, I'd like to buy a house in [neighborhood]. Would you sell yours?"
- **Offer:** as-is, no repairs or cleaning, and the owner picks the closing date, if all of that's true
- **When:** any month, with the next card four to six weeks later
- **Watch:** sign it with a real name and a number that person answers. A home held in a trust may have no
  first name, so look at it with `preview --blank` too

### Three plain facts

```json
{"deliveryMethod":"targeted","size":"4x6","layout":"steps","industry":"home buyer","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"saleDate":{"max":"2014-12-31"},"equityPercent":{"min":40}}}
```

- **Area:** the same saved audience as the note. It stores rules, not names, so a few homes can change
- **Say:** "Call. Get an offer. Pick the day."
- **Offer:** a written offer, free and with no obligation
- **When:** the second card, about a month after the note
- **Watch:** use the same name and number as the note, and say again that you're the buyer

### Small buildings

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"apartment building","filters":{"propertyTypes":["multi_2_4"],"saleDate":{"max":"2015-12-31"}}}
```

- **Area:** the county
- **Say:** "Would you sell your building in [county]?"
- **Offer:** buy it with the tenants in place, if there are any and they really do that
- **When:** late fall and winter
- **Watch:** it may be a rental, or the owner may live there. Don't assume either. Never tell owners to
  push tenants out

### Vacant land

```json
{"deliveryMethod":"targeted","size":"4x6","layout":"letter","industry":"land buyer","filters":{"propertyTypes":["land"],"lotSize":{"min":21780}}}
```

- **Area:** a county
- **Say:** "I'd like to buy your land in [county]."
- **Offer:** the buyer pays closing costs, if true
- **When:** any month
- **Watch:** many parcels have no street address or town, so name the county, which is true for all of them

## Rules

- **Don't print the home's address on a card from the map.** Where a record has no street or town, Sendvo
  prints the owner's **mailing** address in its place, and the card names the wrong house. It's fine with
  the user's own list when every row has the property's address.
- **Say you're the buyer,** not an agent helping them sell. Agents who also buy must usually say they hold
  a license.
- **Assigning the contract to someone else?** Some states require saying so, and some require a license.
  The user checks with a lawyer in that state before mailing.
- **Start with years of ownership and equity.** If the user asks for tax, probate, divorce, bankruptcy,
  foreclosure or empty-house records, read "Hard times" in `sendvo-audience` first.
- **Never hint at why someone got the card.** No mention of taxes, a death, a divorce or an empty house.
- **Owners in foreclosure** are protected by special laws in many states: required notices, waiting
  periods, limits on what can be promised. A lawyer comes first. Never offer to stop a foreclosure.
- No official look: no seals, "final notice," case numbers, fake checks or yellow sticky notes that
  pretend a neighbor wrote them.
- Don't promise a price or "cash in 7 days" unless it happens every time.
- **When someone says stop,** they shouldn't get the next card. The user adds that address to a
  do-not-mail list before the next campaign is sent (see "Leaving out certain people" in `sendvo-audience`).
