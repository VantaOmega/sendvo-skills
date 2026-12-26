# Insurance, mortgage, tax, advisors, banks and lawyers

People are choosing someone to trust, not only a product. Put a real local person on the card, and have
their compliance person read it before it's final. Some mailings here need that person **before** you
pick an audience, so start with the rules at the end.

### A review, not a sales call

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"checklist","industry":"insurance","filters":{"propertyTypes":["sfr","condo"],"saleDate":{"min":"2026-02-01","max":"2026-02-28"}}}
```

- **Area:** 10 miles around the office. The owner may live in another state, so ask compliance whether
  owners elsewhere can get it. If not, use EDDM, which goes only to addresses on the routes you pick,
  renters and businesses included
- **Say:** "Does your home insurance still fit your home?"
- **Offer:** a free coverage review with a named local agent
- **When:** monthly, to homes that changed owners about eleven months ago, when a first policy may be
  coming up for renewal
- **Watch:** don't mention the purchase. No savings amounts without the wording the insurer requires

### Medicare questions

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"medicare","goal":"everyone","deliveryType":"all"}
```

- **Area:** the routes closest to the meeting place on a map, with `--regulated`. Never by age
- **Say:** "Medicare questions? Ask in person."
- **Offer:** a free information session at a library or office
- **When:** early October. Open enrollment runs October 15 to December 7
- **Watch:** settle the Medicare questions in the rules before you draft

### First home

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"steps","industry":"home loans","goal":"everyone","deliveryType":"all"}
```

- **Area:** the routes closest to the office on a map, with `--regulated`
- **Say:** "Buying a first home? Start with a 20-minute talk."
- **Offer:** a plain list of what to bring
- **When:** February to March, and September
- **Watch:** leave out "pre-approved," rates, payments, down payments and loan lengths

### Tax season

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"price-list","industry":"tax preparer","goal":"everyone","deliveryType":"all"}
```

- **Area:** the routes closest to the office
- **Say:** "Taxes done by someone you can sit down with."
- **Offer:** clear starting prices, and early-bird times
- **When:** January, then early March
- **Watch:** no promised refunds, and nothing that looks like an IRS letter

### Meet your new neighbor at the bank

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"bank","goal":"businesses","deliveryType":"all"}
```

- **Area:** routes near the branch with the most businesses. The homes on them get the card too
- **Say:** "New on [street]: [name], and coffee."
- **Offer:** a short planning talk
- **When:** the first two months after opening or hiring
- **Watch:** FDIC or NCUA wording only for insured deposits, exactly as the rules set it

### Put it in writing

```json
{"deliveryMethod":"targeted","size":"6x9","industry":"estate lawyer","filters":{"propertyTypes":["sfr"],"ownershipTypes":["individual","trust"]}}
```

- **Area:** 5 to 10 miles around the law office
- **Say:** "Who gets the house? Is it written down?"
- **Offer:** a fixed-fee will or a first meeting at a stated price
- **When:** January, and early fall
- **Watch:** keep it general. Don't aim it at probate or divorce records. Some owners live in another state,
  so say where the lawyer practices

## Rules

**Stop and ask compliance or a lawyer before the audience or the draft:**

- **People picked from credit files.** "Prescreened" or "pre-selected" offers of credit or insurance have
  their own federal rules and required notices.
- **Any payment, rate, down payment or loan length.** Each one can bring required disclosures. Leave
  them off unless compliance wrote the line.
- **Medicare.** Ask who's sponsoring it, whether the event teaches or sells, and whether plans or
  enrollment will come up. The card states the sponsor and the kind of event, in wording the plan has
  approved. No scare lines, and nothing that looks like it's from Medicare or the government.
- **Law firms writing to people after an event,** such as an accident, an arrest, a lawsuit or a
  foreclosure. States set waiting periods, labels and filing rules. The firm's responsible lawyer
  approves the audience, the timing and the words. Even a general card may need "Advertisement" and that
  lawyer's name.

**Don't make a debt-collection postcard at all.** Federal rules don't let debt collectors use postcards.
An ad for debt relief is a different job with its own rules, so that one goes to a lawyer first.

**On every card:**

- **Pick areas by distance, not by people.** Check "Fair and lawful" in `sendvo-audience`. With EDDM,
  always add `--regulated` to the route picker. Choosing routes by hand? Leave income, children and age out of it.
- **Mortgage:** NMLS number for the person and the company, and the equal housing words or logo.
- **Insurance:** license number where required, only states they're licensed in, and the insurer's own
  approval steps. **Some states set its size.** California ties it to the size of the phone number or address on the card,
  so ask compliance how large it has to be. The card tool prints it small, and `preview`
  lists its size. Too small? Enlarge it on the draft (`update_element`, or in Sendvo's designer) and look
  again.
- **Investments:** no promised returns, required disclosures in readable type, firm approval first.
- Nothing that looks like a bill, a check, a government form or an existing account notice.
- Don't print anything that shows you know someone's debts, credit or loan details.
