# Charities, schools, faith groups and clubs

One person, one story, one ask. A list of programs is harder to care about.

**Two groups, two mailings.** People who've given before come from the group's own list
(`sendvo-your-list`). New neighbors get EDDM, renters included.

For people who've given, go in this order: thank you, then what it did, then the next ask. Write to anyone
who's stopped giving too, starting with what their last gift did.

### One story

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"letter","industry":"charity","goal":"everyone","deliveryType":"all"}
```

- **Area:** new neighbors, in the town where the work happens
- **Say:** "Last winter, a neighbor of yours slept in [a car]."
- **Offer:** a specific ask: "[$35] covers a week of [groceries]"
- **When:** early to mid-November
- **Watch:** a real story, with that person's written permission. Changed names and details can still
  give someone away in a small town

### You're invited

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"fundraiser","goal":"everyone","deliveryType":"all"}
```

- **Area:** the routes closest to the event on a map
- **Say:** "Pancakes. Fire trucks. Saturday."
- **Offer:** what's free, what's for sale and where the money goes
- **When:** two to three weeks before. Submit about five weeks ahead, because EDDM days aren't exact
- **Watch:** parking, access and a rain plan on the back

### Here's what you did

```json
{"deliveryMethod":"targeted","size":"6x9","layout":"stats","industry":"charity"}
```

- **Area:** past donors, from the group's own list (`sendvo-your-list`). No filters
- **Say:** "You did this: [214] coats, [9] schools."
- **Offer:** nothing. This is a thank-you
- **When:** January to February, or after a project ends
- **Watch:** real numbers only, with the dates they cover. The next ask goes on a different card

### We need hands

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"steps","industry":"volunteer","goal":"everyone","deliveryType":"all"}
```

- **Area:** the closest routes
- **Say:** "Two hours. Once a month."
- **Offer:** three dates to choose from, and a real name to call
- **When:** January and September
- **Watch:** say what volunteers will do, and any age limit or background check

### Before December 31

```json
{"deliveryMethod":"targeted","size":"4x6","industry":"charity"}
```

- **Area:** past donors, from the group's own list (`sendvo-your-list`). No filters
- **Say:** "One more [family] before the year ends?"
- **Offer:** one amount, one link, one QR code
- **When:** the second week of December. Submit before Thanksgiving, because December mail is slow
- **Watch:** leave out anyone who gave last week. They get the thank-you

## Rules

- **Two names never share a story.** If a donor card uses `{{first_name}}`, keep it in the greeting,
  well away from the person in the story, so nobody mistakes one for the other. Show the user the card
  with a name and without one.
- **"Tax-deductible"** only if they've confirmed it. If donors get something back, such as a dinner or a
  shirt, only the part above its value may count, and the card should say so.
- **"Your gift will be matched"** only if it's confirmed, with the match's limit and source.
- **Asking for money needs permission in many states.** Check for every state the card goes to, not only
  the one the group is in. Some also require a printed statement.
- Choose routes by distance, not by guesses about who lives there or what they believe.
- Children's faces and names need written permission from a parent.
- **Raffles** often need a permit, and mailing about them has its own rules. Ask a lawyer first.
- **Election and ballot mail is out of scope here.** It has its own legal notices and deadlines.
- Special nonprofit postage rates aren't something these tools can set up. Show the normal Sendvo price.
