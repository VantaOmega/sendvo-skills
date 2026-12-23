# Auto repair, tires, car washes and dealers

For a repair shop, sell trust and distance. For a dealer, give a specific reason to come in on a specific
date.

### New customer check

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"auto repair","goal":"everyone","deliveryType":"all"}
```

- **Area:** the closest routes, within a 10 minute drive
- **Say:** "Oil change and a straight answer: [$XX]."
- **Offer:** a common service at a fixed price, with the kinds of oil and cars it covers
- **When:** any month, with four to six weeks to use it
- **Watch:** the price includes every fee people can't refuse. Say what costs extra by choice, such as
  synthetic oil

### Before the road trip

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"checklist","industry":"auto repair","goal":"everyone","deliveryType":"all"}
```

- **Area:** the closest routes, or the same ones as the last card
- **Say:** "Six things to check before 500 miles."
- **Offer:** a trip check at a fixed price
- **When:** May, and early November
- **Watch:** make the list useful on its own, even to someone who never comes in

### Winter tires and batteries

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"price-list","industry":"tire shop","goal":"everyone","deliveryType":"all"}
```

- **Area:** a slightly wider drive than for oil changes
- **Say:** "Free battery test before the first freeze."
- **Offer:** the free test, and tire prices for common sizes
- **When:** October to early November
- **Watch:** tire prices include whatever everyone has to pay, and say what that is: mounting, balancing,
  disposal. Don't promise the car
  will start

### Wash club

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"coupons","industry":"car wash","goal":"everyone","deliveryType":"all"}
```

- **Area:** routes along the roads people take past the wash, picked on a map
- **Say:** "Your first wash is on us."
- **Offer:** one free wash, one upgrade, one month of membership at a trial price
- **When:** after pollen season, and after road salt
- **Watch:** say what the membership costs after the trial and how to cancel

### We'd like to buy your car

```json
{"deliveryMethod":"eddm","size":"5.5x11","layout":"letter","industry":"car dealer","goal":"everyone","deliveryType":"all"}
```

- **Area:** the closest routes, 5 to 10 miles around the lot
- **Say:** "We need good used cars. Yours might be one."
- **Offer:** a written offer in one visit, with nothing to buy
- **When:** when stock is low
- **Watch:** Sendvo doesn't know what anyone drives, so don't act as if you do. No "about your 2019 Honda"

### The big sale weekend

```json
{"deliveryMethod":"eddm","size":"5.5x11","industry":"car dealer","goal":"everyone","deliveryType":"all"}
```

- **Area:** routes within a 20 minute drive
- **Say:** "[Dates]. [Number] cars under [$XX,XXX]."
- **Offer:** three or four real cars with stock numbers and prices
- **When:** one to two weeks before. Submit about four weeks ahead, because EDDM days aren't exact
- **Watch:** print the dates, never "this weekend." The event has to really end. Cars can sell before
  the card lands, so say how many there are at each price

## Rules

- **Prize draws** go to a lawyer before anything is drawn. Mailed ones have their own federal rules on what
  the card itself must say and on taking people off the list. The lawyer approves the finished card.
- **Nothing fake:** no pretend keys or checks, and no "recall" or "warranty expired" notice from someone
  who doesn't have that car on record.
- **Prices:** the price on the card is the full price, with every dealer charge a buyer can't refuse, the
  document fee too. Only government charges, such as tax and registration, can be named apart. Count "[number]
  cars under [$XX,XXX]" by that full price, and print the stock numbers. States add their own rules on dealer
  ads.
- **Payments, APR and lease numbers** need full terms in readable type, written by their finance or
  compliance person.
- "Service due" only for a shop's own customers with a real service record (`sendvo-your-list`).
- Certifications only if they're current.
- Emissions, inspection and repair shops often have to print a state license number.
