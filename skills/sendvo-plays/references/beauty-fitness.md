# Salons, spas, gyms, studios, kids' classes and pet groomers

People tend to stay close and come back, so pick the closest routes on a map and sell the first visit. The
second one is up to the service.

### First visit

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"hair salon","goal":"everyone","deliveryType":"all"}
```

- **Area:** routes within 5 to 10 minutes
- **Say:** "Your new favorite [salon] is on [street]."
- **Offer:** money off a first cut, or an add-on for free
- **When:** any month
- **Watch:** say which stylists or services it covers

### Menu for the fridge

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"price-list","industry":"hair salon","goal":"higher-income","deliveryType":"all"}
```

- **Area:** the closest routes. Use the goal only to choose among those
- **Say:** "Six things we do best."
- **Offer:** clear prices, and the QR code opens the booking page
- **When:** early May and late November
- **Watch:** use "from" if the price depends on hair length or time

### Two weeks to try it

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"gym","goal":"everyone","deliveryType":"all"}
```

- **Area:** routes within a 10 minute drive
- **Say:** "14 days. Every class. [$XX]."
- **Offer:** a short paid trial
- **When:** late December to January, and late August
- **Watch:** say what happens on day 15. No surprise renewals

### Bring a friend

```json
{"deliveryMethod":"targeted","size":"4x6","layout":"coupons","industry":"gym"}
```

- **Area:** current members, from the business's own list (`sendvo-your-list`). No filters
- **Say:** "One for you. One for a friend."
- **Offer:** two coupons, so both people get something
- **When:** a slow month
- **Watch:** make the second coupon easy to hand over

### Due for a groom

```json
{"deliveryMethod":"targeted","size":"4x6","industry":"pet groomer"}
```

- **Area:** past customers, from the business's own list (`sendvo-your-list`). No filters
- **Say:** "Time for a bath for {{dog_name}}." It takes a column with the pet's name in every row
- **Offer:** a small extra, such as a nail trim or a bandana. One offer fills a 4x6; three coupons need a 6x11
- **When:** a week before the coat needs it, usually six to eight weeks after the last visit
- **Watch:** take out any pet that has died or moved away. Two pets in one home need one line that names both

### Class sign-ups

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"steps","industry":"swim school","goal":"families","deliveryType":"all"}
```

- **Area:** routes near the schools they draw from
- **Say:** "Swim lessons start [June 14]."
- **Offer:** a free trial class
- **When:** early August, January, and March to April for summer
- **Watch:** list ages, days and prices. Parents plan with a calendar in hand

### Gift cards

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"spa","goal":"higher-income","deliveryType":"all"}
```

- **Area:** the closest routes. Use the goal only to choose among those
- **Say:** "Mom said not to get her anything. Get her this."
- **Offer:** a small bonus card with each gift card
- **When:** late April. For late November, write a holiday headline
- **Watch:** print the bonus card's end date

## Rules

- **Memberships and trials:** price, length, what it costs when the trial ends, whether it renews by
  itself and how to cancel, in readable type next to the offer.
- No weight-loss numbers, body shaming or "results in 30 days." No before-and-after bodies.
- Show their own space, clients who agreed, and their own work. A child's photo needs a parent's written
  OK.
- Injectables, lasers and other medical treatments follow medical ad rules. The licensed provider needs to
  approve the card. Read the rules in `references/health.md` too.
