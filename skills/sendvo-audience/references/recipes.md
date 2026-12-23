# Audience recipes

Each one is a ready `criteria` value for `estimate_audience` and `save_audience`. Swap in the user's
area, and work out dates and years from today: the ones here are examples. Then trim or widen to fit.

A recipe finds properties that look right on paper. It can't tell you the state of a roof, who lives
there or what they plan to do.

## Neighbors of a job or a sale

For roofers, painters, landscapers, remodelers and agents. "We just finished a roof on Mill Street."
Name the street only if that customer agreed. A circle covers several streets, so don't write "your
street."

```json
{
  "target": { "mode": "radius", "center": [41.4993, -81.6944], "radiusMiles": 0.35 },
  "filters": { "propertyTypes": ["sfr"], "ownershipTypes": ["individual", "trust"] }
}
```

## Homes built in a certain period

Roofs, windows, heating and cooling, plumbing and panels. Ask the user at what age homes usually need
their work, and count back from this year. For a first roof or furnace, homes built 15 to 30 years ago
are a sensible start. Some will have had it done already, so the card should say "if yours is
original."

```json
{
  "target": { "mode": "zip", "postalCodes": ["44107"] },
  "filters": {
    "propertyTypes": ["sfr"],
    "ownershipTypes": ["individual", "trust"],
    "yearBuilt": { "min": 1996, "max": 2011 }
  }
}
```

## Homes that recently changed owners

Cleaners, painters, locksmiths, insurance agents, dentists, gyms. It misses renters and includes
investors, so greet them as an owner, not as someone who moved in.

Sale records take time to appear, and the newest weeks look thin. For a monthly mailing, give each
month its own window with both dates set: sales from September 1 to 30 this time, October 1 to 31 next
time. Few homes come up twice that way.

```json
{
  "target": { "mode": "radius", "center": [41.4993, -81.6944], "radiusMiles": 5 },
  "filters": { "propertyTypes": ["sfr", "condo"], "saleDate": { "min": "2026-09-01", "max": "2026-09-30" } }
}
```

## Owned a long time

Agents use this for possible sellers, remodelers for kitchens and baths that may be due.

```json
{
  "target": { "mode": "zip", "postalCodes": ["44107", "44116"] },
  "filters": {
    "propertyTypes": ["sfr"],
    "ownershipTypes": ["individual", "trust"],
    "saleDate": { "max": "2012-12-31" },
    "equityPercent": { "min": 50 }
  }
}
```

## Homes like the one that just sold

For agents. Match the sold home within about 15% on value and size, close by.

```json
{
  "target": { "mode": "radius", "center": [41.4993, -81.6944], "radiusMiles": 1 },
  "filters": {
    "propertyTypes": ["sfr"],
    "homeValue": { "min": 340000, "max": 460000 },
    "livingArea": { "min": 1700, "max": 2300 }
  }
}
```

## Bigger projects

Remodels, additions, solar, pools. Value and equity hint at a budget and lot size at the room, but
neither one is a promise.

```json
{
  "target": { "mode": "zip", "postalCodes": ["44022"] },
  "filters": {
    "propertyTypes": ["sfr"],
    "homeValue": { "min": 500000 },
    "equityPercent": { "min": 40 },
    "lotSize": { "min": 12000 }
  }
}
```

## Large yards

Mowing, tree work, fences, irrigation. A quarter acre is about 10,900 square feet.

```json
{
  "target": { "mode": "zip", "postalCodes": ["44022"] },
  "filters": { "propertyTypes": ["sfr"], "lotSize": { "min": 10900, "max": 87120 } }
}
```

## Large homes

House cleaning, window washing, carpet cleaning, moving help.

```json
{
  "target": { "mode": "radius", "center": [41.4993, -81.6944], "radiusMiles": 6 },
  "filters": { "propertyTypes": ["sfr"], "beds": { "min": 4 }, "livingArea": { "min": 2400 } }
}
```

## Small rental buildings

Property managers, contractors who do rentals, investors looking for 2 to 4 units.

```json
{
  "target": { "mode": "county" },
  "countyFips": "39035",
  "filters": { "propertyTypes": ["multi_2_4"] }
}
```

## Company-owned homes

Property managers and trades that serve landlords. These are houses held by a company, not a person.

```json
{
  "target": { "mode": "zip", "postalCodes": ["44109"] },
  "filters": { "propertyTypes": ["sfr", "multi_2_4"], "ownershipTypes": ["corporate"] }
}
```

## Didn't sell

For agents, and **only to count**. The listing ran out without a sale, at the time of the record. Some
of these homes are listed again by now, and nobody can check that here. The mailing itself needs a
list the agent has checked ("Expired listings" in the skill).

```json
{
  "target": { "mode": "zip", "postalCodes": ["44107", "44116"] },
  "signals": ["expired_listing"]
}
```

## Houses recorded as empty

For home buyers and property managers. The card goes to the owner's mailing address. Don't write
"your empty house" on it: the record may be wrong, and it tells a stranger the house is empty.

```json
{
  "target": { "mode": "zip", "postalCodes": ["44109"] },
  "filters": { "propertyTypes": ["sfr", "multi_2_4"] },
  "signals": ["vacant"]
}
```

## Owners who may want a simple sale

For home buyers. Start with long ownership and high equity ("Owned a long time" above). It reaches many
of the same people and doesn't rest on someone's bad year.

If the user asks for records of trouble, read "Hard times" in the main page first. Then:

- `"signals": ["tax_delinquent", "vacant"]` next to `target` finds homes with **any** of them.
- `"preforeclosure": true` next to `target` finds homes in pre-foreclosure. Adding `signals` widens it to
  homes that match either.
- Many states limit what you may offer, say and sign with owners in foreclosure, and charging upfront
  to stop one is generally banned. The user checks with a lawyer before mailing.
- Name the audience by area and date, never by the reason.

## Vacant land

Builders, land buyers, surveyors, land-clearing crews.

```json
{
  "target": { "mode": "county" },
  "countyFips": "39035",
  "filters": { "propertyTypes": ["land"], "lotSize": { "min": 21780 } }
}
```

## A drawn neighborhood

For a subdivision, or an area you mail often, that doesn't follow ZIP lines. Take the corners from a map, in
order around the edge.

```json
{
  "target": {
    "mode": "polygon",
    "vertices": [
      [41.4896, -81.7991],
      [41.4896, -81.7802],
      [41.4781, -81.7802],
      [41.4781, -81.7991]
    ]
  },
  "filters": { "propertyTypes": ["sfr", "condo"] }
}
```
