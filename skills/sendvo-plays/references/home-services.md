# Home services

Two kinds of job, two kinds of card. For a big one-time job, offer a **free estimate**. For a repeat
service, offer a **low-cost first visit**.

The filters find houses of a certain age or size, and the card goes to the owner. They can't show a worn
roof, an old furnace or storm damage, so the card says "if yours is original."

### Roof check before storm season

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"roofing","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"yearBuilt":{"min":1996,"max":2011}}}
```

- **Area:** ZIP codes they serve with many homes from those years. After a storm, ask the user which
  streets were hit. Sendvo doesn't know
- **Say:** "How many winters does your roof have left?"
- **Offer:** a free roof check with photos, "if your roof is original"
- **When:** March or April, and again in September
- **Watch:** don't claim damage nobody has seen. **If a storm already hit,** this isn't the card. Mail only
  the streets the user names, offer an inspection, and check the state's rules for roofers after a storm

### First-time tune-up

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"heating and cooling","filters":{"propertyTypes":["sfr"],"yearBuilt":{"max":2014}}}
```

- **Area:** 5 to 10 miles around the shop
- **Say:** "[$XX] AC tune-up before the first hot week."
- **Offer:** a fixed price with what's included on the back
- **When:** April for cooling, September for heating
- **Watch:** limit the area to what the crew can reach before the heat arrives. The filter knows the
  house's age, not the unit's

### Lawn season sign-up

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"steps","industry":"lawn care","goal":"homeowners","deliveryType":"all"}
```

- **Area:** routes next to each other, so the truck stays on a few streets
- **Say:** "Your Saturdays back, from [$XX] a mow."
- **Offer:** the first mow free or half price with a season sign-up. Print the sign-up part right beside
  it
- **When:** late February to March, and a second card about three weeks later if the budget covers it
- **Watch:** "from" prices need the lot size they're based on

### Quarterly pest plan

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"checklist","industry":"pest control","goal":"homeowners","deliveryType":"all"}
```

- **Area:** neighborhoods with existing accounts
- **Say:** "Ants in the kitchen again?"
- **Offer:** the first treatment discounted, with the regular price shown
- **When:** March, then June
- **Watch:** pest ads have their own rules. Leave out "safe" and "non-toxic" unless the user has checked
  that they may say it

### House cleaning, first visit

```json
{"deliveryMethod":"targeted","size":"4x6","industry":"house cleaning","filters":{"propertyTypes":["sfr"],"beds":{"min":3},"livingArea":{"min":2000}}}
```

- **Area:** close to homes already on the schedule
- **Say:** "Come home to a clean house on Friday."
- **Offer:** money off the first cleaning
- **When:** March, and early November before guests arrive
- **Watch:** say what a first cleaning covers and what costs extra

### Before and after

```json
{"deliveryMethod":"targeted","size":"6x11","layout":"before-after","industry":"painter","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"yearBuilt":{"max":2000}}}
```

- **Area:** the same part of town as the job in the photo
- **Say:** "Same house. [Number] days apart."
- **Offer:** a free estimate and color advice
- **When:** April for outdoor work, January for indoor
- **Watch:** both photos must be the same real job, from the same angle, with the customer's OK

### The bigger project

```json
{"deliveryMethod":"targeted","size":"6x11","industry":"kitchen remodeling","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"],"homeValue":{"min":500000},"equityPercent":{"min":40}}}
```

- **Area:** two or three ZIP codes with past projects
- **Say:** "The kitchen you keep talking about."
- **Offer:** a free design visit, with no pressure to sign
- **When:** January, then every two months to the same homes if the budget covers it
- **Watch:** value and equity only hint at a budget. Never mention either on the card

### Winter plumbing check

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"checklist","industry":"plumber","filters":{"propertyTypes":["sfr"],"yearBuilt":{"max":1985}}}
```

- **Area:** older neighborhoods nearby
- **Say:** "Five things to check before the first freeze."
- **Offer:** a winter check at a fixed price. Make the list useful even to someone who never calls
- **When:** October
- **Watch:** put the after-hours number on both sides if there is one

## Rules

- **License:** ask for the number for every state the card reaches, and print it where the state asks
  for it. "Licensed and insured" only if both are true.
- **"Free estimate" has to be free.** If there's a trip charge, print the charge and drop the word "free."
- **Insurance claims:** no "insurance will pay," and no offer to handle or win the claim.
- No fake urgency: no "final notice," no card that looks like it's from the city or the utility.
- Rebates, tax credits and energy savings change often. Check the current program before printing one.
- Slow down when the schedule is full. Don't mail more homes than the crew can serve.
