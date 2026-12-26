// What people call their trade, and what a photo has to show to suit it. A window cleaner's photo
// on a roofer's card reads as a mistake, so a photo that doesn't fit is worse than none.

const HOME = "Home services";
const AUTO = "Automotive";
const PERSONAL = "Personal services & fitness";
const HEALTH = "Dental, medical & health";
const FOOD = "Restaurants & food";
const MONEY = "Financial & insurance";
const WORK = "Local B2B";
const SHOPS = "Retail & local";
const GOOD = "Nonprofit & community";
const AGENTS = "Real estate agents";
const INVESTORS = "Real estate investing";
const LENDERS = "Mortgage & lending";
const EVENTS = "Events & seminars";
const ONLINE = "E-commerce & reorder";
const HOUSE = /^(?!.*(solar|abandoned|weathered|sedan|green lawn|drop cloths)).*(suburban (home|roofline|cul)|brick (home|country house|duplex)|home exterior|colonial|bungalow|cape cod|upscale home|townhomes|beige house|home with crisp|californian home|house with garage|rental home|ranch home|victorian|stately|classic home|terracotta house|residential neighborhood|tree-lined|neighborhood rooftops)/i;
const KEYS = /new house keys|(set|ring) of house keys|^house keys? (with|resting)|key opening door|brass (house )?key (turning|resting|at)|exchanging a brass/i;
const LIVING = /^(?!.*(boxes|empty)).*(living room|yellow sofa|bay-window|armchair at dusk)/i;
const KITCHEN = /kitchen with (large|white)|modern kitchen|cooking range|wooden kitchen/i;
const DOGS = /terrier|puppy|golden retriever|beagle|dog desires/i;
const CATS = /tabby|kitten|curious cat/i;
const PETS = new RegExp(`${DOGS.source}|${CATS.source}`, "i");
const MEETING = /team (listens|meeting)|work meeting|business (sales )?meeting/i;
const BOXES = /moving box|boxes on table|emptied garage|box with packing|garage packed|cardboard box$/i;
const FESTIVAL = /on stage|concert audience|ferris wheel|street fair|vendor tents|string lights over|fireworks|festival grounds/i;
const TEACHING = /seminar room|lecture hall|convention hall|hands clapping|laptop and notebook/i;
const GIVING = /volunteer|serving soup|gala\b|pavilion|community garden|donated|plant a seedling|teddy bears/i;
const PARCELS = /shipping box|kraft (shipping|parcel|box)|subscription box|white tissue|online shopping|shopping bags|parcels|shipping supplies/i;
const SAVINGS = /rocking chairs|advisory|coins|piggy bank|older couple|sailboat|wooden bench|finances|reading charts/i;
const RECORDS = /(a|and) calculator|receipts|filed folders|binders|ledger|taxes to do|finances|paperwork/i;
const DOCTOR = /doctor|stethoscope|consultation desk|treatment studio|medical exam room|exam-table paper/i;
const TABLE = /restaurant (table|corner)|chef's hands|plated dishes|family-style|tasting course|table for two/i;
const REPAIR = /brake|on a lift|inspection lift|mechanic|engine (funnel|bay)|diagnostic|coilover|wrenches in a line|under the hood|transmission gears/i;
const eitherOf = (...words) => new RegExp(words.map(({ source }) => `(?:${source})`).join("|"), "i");
const SEVERAL = /(?![!:.,]?(?: \d+| two| three| four| five| six| several| many)? (?:new )?(?:homes|houses|properties|listings)\b)/;
const ONE_HOME = eitherOf(new RegExp(`(?<!\\b(?:we|we've|homes|houses|properties|that|what|which|have) )\\b(?:just|recently|newly) (?:sold|listed)\\b(?! out\\b)${SEVERAL.source}`), /\bnew listing\b|\bunder contract\b|\bsale pending\b/, /(?<!\b(?:your|a|any|every|my) )\b(?:home|house|condo|townhome|property) (?:just |has |is )*(?:now )?(?:sold|for sale)\b/, /\bsold (?:in \d+ (?:days|hours)|(?:over|above) (?:the )?asking)\b/, /\brec[ie]é?e?n (?:vendid|listad)[oa]\b|\bacaba de vender|\bse vendi[oó]\b|\bvendid[oa] en \d+ d[ií]as\b/, /(?<!\b(?:su|tu|una|cada) )\b(?:casa|propiedad) (?:en|a la) venta\b/);
const ONE_HOME_BY_AN_AGENT = eitherOf(new RegExp(`(?<!\\b(?:homes|houses|properties|that|what|which|have) )\\b(?:just|now) (?:sold|listed)\\b${SEVERAL.source}`), /\bopen house\b|\bcasa abierta\b/, /\bsold\b[!:.,]? ?(?:for |at )?(?:\$ ?\d|\d+ (?!(?:homes|houses|properties|listings)\b)[a-z])/);
const AGENT = /\b(?:real(?:ty|tors?| estate)|brokers?|brokerage|listings?|homes|bienes ra[ií]ces)\b/i;
function isOneHome(words, isAgent = AGENT.test(words)) {
	const plain = words.replace(/[\s\-\u2010-\u2015/_]+/g, " ");
	return ONE_HOME.test(plain) || isAgent && ONE_HOME_BY_AN_AGENT.test(plain);
}
const HOME_INSIDE = /\b(home|house|condo|townhomes?|porch|bungalow|bedroom|kitchen)\b/i;
const showsHome = (alt) => !KEYS.test(alt) && [
	HOUSE,
	LIVING,
	HOME_INSIDE
].some((shows) => shows.test(alt));
const TRADES = [
	[
		/(vacant|raw|buy|sell) land\b|land (buyers?|for sale)|acreage/i,
		INVESTORS,
		/grass field|overlooking farm|oak tree in a sunlit meadow|country house/i,
		HOUSE
	],
	[
		/we buy|cash (offer|buyer)|house buyers?|home buyers?|investors?\b|wholesal/i,
		INVESTORS,
		HOUSE,
		/front door|porch|house keys|row of city houses|cottage/i
	],
	[
		/mortgage|lend(er|ing)|refinanc|home loan/i,
		LENDERS,
		KEYS,
		HOUSE
	],
	[
		/realt|real estate|homes? for sale|open house|just (sold|listed)/i,
		AGENTS,
		HOUSE,
		KEYS
	],
	[
		/commercial (clean|janit)|janitor|office clean/i,
		WORK,
		/office lobby|office partition|office floor|squeegee|spotless medical|kitchen baseboard/i,
		/cleaning suppl/i
	],
	[
		/(managed )?it (services?|support)|cyber|computer|network/i,
		WORK,
		/server cabinet|network cables|on computer/i,
		/organized workspace|headset/i
	],
	[
		/signs?\b|signage/i,
		WORK,
		/monument sign|open sign/i
	],
	[
		/screen ?print|print(ing|ers?)\b|embroider|promotional/i,
		WORK,
		/tshirts|t shirt|colored paper/i
	],
	[
		/commercial roof/i,
		WORK,
		/commercial (flat roof|rooftop)|commercial roof/i
	],
	[
		/commercial (hvac|heat|cool|refrig)/i,
		WORK,
		/HVAC/
	],
	[
		/commercial (landscap|lawn)/i,
		WORK,
		/landscaping|landscaped|campus lawns/i,
		/mowed lawn|green lawn/i
	],
	[
		/snow ?(plow|removal|clear)|ice management/i,
		WORK,
		/plow/i
	],
	[
		/asphalt|sealcoat|paving|striping/i,
		WORK,
		/asphalt/i,
		/concrete driveway/i
	],
	[
		/freight|courier|logistics|warehous|trucking|fulfil|delivery service/i,
		WORK,
		/loading dock|warehouse roads|white (trucks|delivery vans|work vans)|shipping box/i
	],
	[
		/vending|office coffee|micro-?market/i,
		WORK,
		/coffee bar|micro-market|coffee machine|coffee tasting|pouring an espresso/i
	],
	[
		/shred|recycl/i,
		WORK,
		/shredded|bales|old electronics/i
	],
	[
		/security|alarm|surveillance/i,
		WORK,
		/security camera|combination lock/i,
		HOUSE
	],
	[
		/locksmith/i,
		HOME,
		/deadbolt|cut key|door handle|combination lock/i,
		KEYS
	],
	[
		/photograph/i,
		WORK,
		/photographer|film camera/i
	],
	[
		/auto glass|windshield/i,
		AUTO,
		/windshield|car window at winter/i,
		/rain covered/i
	],
	[
		/car wash|detailing|ceramic coat|window tint/i,
		AUTO,
		/suds|car wash|detailed leather|polisher|coated paint|tint film/i,
		/car glows|rain covered|beaded with/i
	],
	[
		/tires?\b|wheels?\b|alignment/i,
		AUTO,
		/tires\b|alloy wheel|alignment target/i,
		/brake/i
	],
	[
		/collision|body shop|auto body|dent repair/i,
		AUTO,
		/paint booth|masked car|headlight/i,
		/car glows|rain covered/i
	],
	[
		/tow(ing)?\b|roadside/i,
		AUTO,
		/tow truck/i,
		/highway|road (through|on)/i
	],
	[
		/driv(ing|er'?s?) (school|ed|lesson)/i,
		AUTO,
		/driver s pov|holding car keys/i,
		/highway|winding road/i
	],
	[
		/(classic|vintage|antique|muscle) cars?|(auto|car|vehicle) restorations?\b/i,
		AUTO,
		/classic car|vintage car|sports car/i,
		/speedometer/i
	],
	[
		/(water|fire|smoke|flood|storm|mold)[- ](damage|cleanup|remediation|restoration)|(damage|disaster) (cleanup|restoration)|restorations?\b/i,
		HOME,
		/pipe joint|clean basement|empty (living )?room|bare hardwood/i,
		HOUSE
	],
	[
		/dealership|used cars|car sales|motors\b/i,
		AUTO,
		/holding car keys|new key fob|silver sedan|pickup truck|lone car/i,
		/highway|winding road|roadtrip/i
	],
	[
		/auto(motive)?\b|cars?\b|mechanic|oil change|brakes?\b|transmission|garage repair/i,
		AUTO,
		REPAIR,
		/tires in|speedometer|holding car keys/i
	],
	[
		/pizz/i,
		FOOD,
		/pizza/i,
		/pasta|spaghetti/i
	],
	[
		/trattoria|italian|pasta/i,
		FOOD,
		/pasta|spaghetti/i,
		/pizza/i
	],
	[
		/taco|taqueria|mexican|burrito|cantina/i,
		FOOD,
		/taco|burritos/i
	],
	[
		/sushi|japan|ramen|izakaya/i,
		FOOD,
		/sushi|ramen|noodle soup/i
	],
	[
		/chinese|dumpling|dim sum|noodle|thai|vietnam|pho\b|korean/i,
		FOOD,
		/dumplings|noodle soup|thai food/i,
		/ramen|chinese/i
	],
	[
		/food truck/i,
		FOOD,
		/food truck/i,
		/hamburger|taco/i
	],
	[
		/cater/i,
		FOOD,
		/catering|platters|appetizer boards|luncheon table|banquet/i,
		/celebration table/i
	],
	[
		/hotel|motel|inn\b|bed (and|&) breakfast|b&b|resort|vacation rental|getaway/i,
		EVENTS,
		/calm lake|still water|mountain ridgeline|sailboat|canoes/i,
		/champagne toast|winding road|roadtrip/i
	],
	[
		/cafe\b|coffee|espresso|brunch|breakfast|tea ?house/i,
		FOOD,
		/espresso|cup of coffee|coffee beans|barista|brunch|go coffee|coffee tasting/i,
		/pancakes|bagels/i
	],
	[
		/baker|\bbread|bagels?\b|croissant|muffins?\b|cakes?\b|pastr|do(ugh)?nut|cupcake/i,
		FOOD,
		/fresh bread|bagels|layered cake|birthday cake|bakery/i,
		/truffles/i
	],
	[
		/chocolat|candy|confection|sweets/i,
		FOOD,
		/truffles|dark chocolate/i
	],
	[
		/bbq|barbe[cq]ue|smokehouse|ribs\b/i,
		FOOD,
		/brisket|rotisserie|wings/i,
		/hamburger/i
	],
	[
		/burger/i,
		FOOD,
		/hamburger/i
	],
	[
		/hot ?dogs?\b/i,
		FOOD,
		/hot dog/i,
		/hamburger/i
	],
	[
		/ice cream|gelato|frozen yogurt/i,
		FOOD,
		/gelato|ice cream/i
	],
	[
		/seafood|oyster|fish\b|crab/i,
		FOOD,
		/oysters|fish and chips|scallop|clams/i
	],
	[
		/steak|chop ?house/i,
		FOOD,
		/ribeye|table for two/i,
		/red wine|restaurant table/i
	],
	[
		/pub\b|brew|tavern|taproom|sports bar|wine bar|winery|cocktail/i,
		FOOD,
		/crispy wings|craft cocktail|spritz|red wine|summer drinks/i,
		/pub table|champagne toast/i
	],
	[
		/deli\b|sandwich|subs\b/i,
		FOOD,
		/sandwich|takeout bags/i,
		/bagels/i
	],
	[
		/restaurant|bistro|grill\b|diner\b|eatery|kitchen & bar|supper/i,
		FOOD,
		TABLE,
		/summer drinks|farm vegetables|celebration table/i
	],
	[
		/(animal|pet|dog|cat) (shelter|rescue|adoption)|humane|adopt/i,
		GOOD,
		PETS
	],
	[
		/pet (store|shop|supply|food)|pet supplies/i,
		SHOPS,
		/dog biscuits|kibble|dog desires/i,
		PETS
	],
	[
		/veterin|vets?\b|animal (hospital|clinic)/i,
		HEALTH,
		PETS
	],
	[
		/(dog|puppy) ?(groom|wash|walk|sit|board|train|day|care)|doggy|obedience/i,
		PERSONAL,
		DOGS,
		/dog biscuits/i
	],
	[
		/cat ?(groom|sit|board|care)|cattery/i,
		PERSONAL,
		CATS
	],
	[
		/pets? ?(groom|wash|walk|sit|board|train|day|care|spa|service)|groomer|kennel|\bpets\b/i,
		PERSONAL,
		DOGS,
		PETS
	],
	[
		/pediatric dent|kids'? dent/i,
		HEALTH,
		/dinosaur|toothbrush/i,
		/dentist chair|dental (chair|teeth)/i
	],
	[
		/orthodon|invisalign|braces\b/i,
		HEALTH,
		/dental teeth|toothbrush/i,
		/dentist chair|dental chair/i
	],
	[
		/dent(al|ist)|teeth whitening/i,
		HEALTH,
		/(dentist|dental) chair|toothbrush/i,
		/green apple|dental|whitening/i
	],
	[
		/chiropract|physical therap|physio|rehab/i,
		HEALTH,
		/chiropractic|therapy putty|parallel bars|stretching|treatment studio/i,
		/foam rollers|massage table/i
	],
	[
		/optom|optic|eye ?(care|wear|doctor|glass)|vision/i,
		HEALTH,
		/eyeglass|glasses (frames|beside)|sunglasses/i
	],
	[
		/hearing|audiolog/i,
		HEALTH,
		/hearing aid/i,
		/older couple|old hands/i
	],
	[
		/senior|elder|home (health|care)|caregiv|assisted living|hospice/i,
		HEALTH,
		/old hands|older couple/i,
		/rocking chairs/i
	],
	[
		/dermatol|skin ?care|med ?spa|aesthetic|botox|beauty|cosmetic|soap/i,
		HEALTH,
		/dermatology|skincare|serum|cosmetics/i,
		/soap bar|spa supplies/i
	],
	[
		/pharmac/i,
		HEALTH,
		/pharmacy|prescription/i
	],
	[
		/pediatric/i,
		HEALTH,
		/pediatric|stacking toy|baby/i,
		DOCTOR
	],
	[
		/counsel(ing|or)|psych|mental health|therapist/i,
		HEALTH,
		/counseling|river stones|calm lake/i,
		/meadow|ridgeline|armchairs/i
	],
	[
		/nutrition|diet|weight loss|wellness/i,
		HEALTH,
		/vegetables flatlay|glass of water|green apple|grain bowls/i,
		/yoga|runner/i
	],
	[
		/clinic|medical|doctor|physician|urgent care|family practice|primary care|health\b/i,
		HEALTH,
		DOCTOR
	],
	[
		/barber/i,
		PERSONAL,
		/barber|straight razor|shaving tools|beard oil/i
	],
	[
		/nails?\b|manicure|pedicure/i,
		PERSONAL,
		/nail-art|nail polish|polish bottles/i
	],
	[
		/lash|brows?\b/i,
		PERSONAL,
		/lash /i,
		/cosmetics/i
	],
	[
		/hair|salon|stylist|blow ?dry/i,
		PERSONAL,
		/\bhair\b|blow dryer|styling (chair|station)|salon trolley|box braids/i
	],
	[
		/wedding|bridal/i,
		EVENTS,
		/wedding (arch|dress|bands)/i,
		/champagne toast|banquet/i
	],
	[
		/day spa|spa\b|massage|facials?\b|waxing|sauna/i,
		PERSONAL,
		/\bspa\b|massage|facial studio|sauna|cold-plunge|wax pot/i
	],
	[
		/yoga|pilates|barre\b/i,
		PERSONAL,
		/pilates|yoga/i,
		/stretching|foam rollers/i
	],
	[
		/martial|karate|jiu|taekwondo|judo|dojo/i,
		PERSONAL,
		/martial/i
	],
	[
		/boxing|kickbox/i,
		PERSONAL,
		/boxing/i
	],
	[
		/dance|ballet/i,
		PERSONAL,
		/\bdance|ballet/i
	],
	[
		/swim/i,
		PERSONAL,
		/swimming|neighborhood pool/i
	],
	[
		/tennis|pickleball/i,
		PERSONAL,
		/tennis net/i
	],
	[
		/gym\b|fitness|crossfit|personal train|bootcamp/i,
		PERSONAL,
		/^(?!.*manikins).*(\bgym\b|dumbbells|free weights|exercise bike|workout|the track)/i,
		/runner|resistance bands/i
	],
	[
		/tailor|sewing|alteration|quilt|fabric|yarn|knit/i,
		SHOPS,
		/sewing machine|colorful fabric|yarn/i
	],
	[
		/day ?care|child ?care|preschool/i,
		PERSONAL,
		/stacking toy|picture-book|tiny chairs|wooden toy|pencil crayons/i,
		/baby on lap|grey clay|reading a book/i
	],
	[
		/tutor|learning center|test prep/i,
		PERSONAL,
		/school supplies|pencil crayons|classroom desk|student using/i,
		/reading a book|picture-book/i
	],
	[
		/solar/i,
		HOME,
		/solar panels/i
	],
	[
		/window (clean|wash)/i,
		HOME,
		/squeegee/i,
		/large windows|bay-window|bright living room/i
	],
	[
		/(pressure|power|soft) ?wash/i,
		HOME,
		/pressure washer/i,
		HOUSE
	],
	[
		/garage door/i,
		HOME,
		/garage door at dusk|house with garage/i,
		HOUSE
	],
	[
		/chimney|fireplace/i,
		HOME,
		/^(?!.*gifts).*(chimney|fireplace)/i
	],
	[
		/roof|gutters?\b|siding/i,
		HOME,
		/^(?!.*solar).*(shingle roof|metal roof|gutter|californian home|grey roof|suburban roof)/i,
		HOUSE
	],
	[
		/hvac|heating|cooling|air condition|furnace|heat pump|a\/?c\b/i,
		HOME,
		/condenser|conditioner gauges|furnace|heat-pump|ductwork/i,
		LIVING
	],
	[
		/plumb|drains?\b|sewer|septic|water heater|leaks?\b/i,
		HOME,
		/faucet|shower|copper pipe|painted wrenches/i,
		KITCHEN
	],
	[
		/electric(al|ian)|electric( (co|company|service|contract|llc|inc)|$)|generator|ev charg|lighting/i,
		HOME,
		/electrician|EV charger|lightbulb|light bulbs|outdoor lights/i,
		LIVING
	],
	[
		/lawn|mowing|turf|sprinkler|irrigation|weed/i,
		HOME,
		/mowed lawn|lawn mower|pop-up sprinkler|green lawn|neat lawn/i,
		/treatment mist|manicured hedges|campus lawns|lush backyard|garden trees/i
	],
	[
		/tree (care|service|removal|trim)|arbor/i,
		HOME,
		/tree branches|oak tree/i,
		/tree-lined/i
	],
	[
		/landscap|hardscap|garden(er|ing)|yard/i,
		HOME,
		/paver patio|garden border|mowed lawn|lush backyard|manicured hedges|garden path|fence flowers/i,
		/gardening tools|outdoor lights|garden trees|lawn/i
	],
	[
		/pest|termite|exterminat|mosquito/i,
		HOME,
		/\bants?\b|treating the foundation|treatment mist/i,
		HOUSE
	],
	[
		/carpet|upholstery/i,
		HOME,
		/beige carpet/i,
		LIVING
	],
	[
		/clean(ing|ers?)\b|maids?\b|housekeep/i,
		HOME,
		/spotless sunlit|cleaning suppl/i,
		/living room|kitchen with large|modern kitchen/i
	],
	[
		/paint(ing|ers?)?\b/i,
		HOME,
		/paint roller|roller applying|crisp new paint|half-painted/i,
		/victorian|yellow door|colorful doors|painted ladies|painted sage/i
	],
	[
		/fenc(e|ing)|decks?\b/i,
		HOME,
		/fence\b|deck boards/i,
		HOUSE
	],
	[
		/pools?\b|hot tub/i,
		HOME,
		/swimming (in clear )?pool|in clear pool/i
	],
	[
		/windows?\b|doors?\b/i,
		HOME,
		/vinyl window|large windows|front door (with|ajar)|yellow door|navy front door|colorful doors/i,
		HOUSE
	],
	[
		/floor|tile\b|epoxy/i,
		HOME,
		/garage floor|hardwood floors|bare floors/i,
		LIVING
	],
	[
		/concrete|paver|patio|mason|driveway/i,
		HOME,
		/paver patio|concrete driveway/i,
		HOUSE
	],
	[
		/moving|movers?\b|junk|haul|storage/i,
		HOME,
		BOXES
	],
	[
		/insulat/i,
		HOME,
		/insulation/i,
		HOUSE
	],
	[
		/appliance/i,
		HOME,
		/front-load washer|cooking range/i,
		KITCHEN
	],
	[
		/remodel|renovat|kitchens?\b|bath(room)?s?\b|cabinet/i,
		HOME,
		KITCHEN,
		/white tile shower|sink faucet|living room/i
	],
	[
		/interior design|home stag|decorat/i,
		HOME,
		/living room (interior|designed)|yellow sofa|bright living room/i,
		KITCHEN
	],
	[
		/handyman|contractor|construction|builders?\b|carpent|home (repair|improvement)/i,
		HOME,
		/tool belt|hand tools|construction worker/i,
		HOUSE
	],
	[
		/insur/i,
		MONEY,
		/umbrella|sedan parked|car key fob|father and child|heart house/i,
		HOUSE
	],
	[
		/tax(es)?\b|accountan|accounting|bookkeep|cpa\b|payroll/i,
		MONEY,
		RECORDS,
		MEETING
	],
	[
		/law(yers?|s)?\b|attorney|legal|notary|estate plan|probate/i,
		MONEY,
		/fountain pen resting|reading glasses, and a pen|hands pen notebook|handshake/i,
		/paperwork|advisory/i
	],
	[
		/financial|retire|medicare|wealth|invest|credit union|bank\b|advis/i,
		MONEY,
		SAVINGS,
		MEETING
	],
	[
		/travel|cruise|tours?\b/i,
		MONEY,
		/airport|suitcases|sailboat/i,
		/skyline|winding road/i
	],
	[
		/florist|flowers?\b|floral/i,
		SHOPS,
		/rose in bouquet|cut flowers|potted flowers|wrapped bouquet/i,
		/garden center|flower shop/i
	],
	[
		/garden center|nursery|plants?\b|greenhouse/i,
		SHOPS,
		/garden center|seedlings|bulbs in|potted plant/i,
		/potted seeds|succulents|gardening/i
	],
	[
		/librar/i,
		GOOD,
		/library (reading|box|checkout)|picture-book|holds a book|books ready/i,
		/stack of books/i
	],
	[
		/book(s|store|shop)\b/i,
		SHOPS,
		/bookstore|antique books|stack of books|for you shelf|holds a book/i
	],
	[
		/furniture|mattress|home decor/i,
		SHOPS,
		/furniture showroom|dining set|yellow sofa|living room (interior|designed)/i,
		LIVING
	],
	[
		/jewel|watch(es)?\b/i,
		SHOPS,
		/wedding bands|velvet gift|wristwatch/i,
		/gift box/i
	],
	[
		/bikes?\b|bicycle|cycling/i,
		SHOPS,
		/bike (ride|wheel|lane)|bicycle/i
	],
	[
		/toys?\b/i,
		SHOPS,
		/wooden toy|teddy/i
	],
	[
		/hardware|tools?\b/i,
		SHOPS,
		/hardware store|tools lined up|hand tools/i
	],
	[
		/music|instruments?\b|records?\b|vinyl|piano|guitar/i,
		SHOPS,
		/instruments hung|vinyl record|guitar|piano|violin/i
	],
	[
		/antique|vintage|thrift|consign/i,
		SHOPS,
		/antique mall|vintage (clocks|sweaters)|antique books/i
	],
	[
		/clothing|boutique|apparel|shoes?\b|fashion/i,
		SHOPS,
		/sweaters|jean jacket|knit scarf|running shoes|sale racks/i,
		/shopfronts|shopping package/i
	],
	[
		/food (bank|pantry|drive)/i,
		GOOD,
		/food pantry|canned goods|serving soup|crate of fresh|meal box/i
	],
	[
		/grocer|farmers? market|farm\b|butcher|cheese|produce/i,
		SHOPS,
		/produce|cheese wheels|market table|tomato market|strawberries$|farm vegetables/i,
		/groceries/i
	],
	[
		/gifts?\b|candles?\b|pottery|ceramic/i,
		SHOPS,
		/gift (box|bag)|candle burning|ceramic mugs|filled with pottery|amber candle/i
	],
	[
		/church|charit|non-?profit|fundrais|donat|volunteer|foundation|minist/i,
		GOOD,
		GIVING,
		/hands clapping/i
	],
	[
		/banquet|event (venue|space|hall|center)|part(y|ies)\b|private events?/i,
		EVENTS,
		/banquet|ballroom|celebration table|champagne toast|wedding arch|string lights/i,
		/summer drinks|flutes/i
	],
	[
		/seminar|workshop|webinar|lecture|conference|class(es)?\b/i,
		EVENTS,
		TEACHING,
		MEETING
	],
	[
		/festival|concert|fair\b|show\b/i,
		EVENTS,
		FESTIVAL
	],
	[
		/staffing|recruit|consulting|marketing|cowork/i,
		WORK,
		MEETING,
		/interview|web design/i
	],
	[
		/e-?commerce|online (store|shop)|subscription|reorder/i,
		ONLINE,
		PARCELS
	],
	[
		/property manage|landlord|rental (homes?|propert)|apartments?\b|leasing office/i,
		AGENTS,
		/rental home|condo (building|towers)|apartment building|duplex|townhomes/i,
		HOUSE
	],
	[
		/retail|(shop|store)s?\b/i,
		SHOPS,
		/shopfronts|shop window|outside a shop|gift (box|bag)|shopping package|bookstore frontage/i
	]
];
const GENERAL = {
	[HOME]: {
		shows: /tool belt|tidy home/i,
		also: HOUSE
	},
	[AUTO]: {
		shows: REPAIR,
		also: /highway|car glows/i
	},
	[HEALTH]: { shows: DOCTOR },
	[WORK]: {
		shows: MEETING,
		also: /office lobby|headset|organized workspace/i
	},
	[SHOPS]: { shows: /shopfronts|sidewalk outside|shopping package|store owner/i },
	[PERSONAL]: { shows: /towels and eucalyptus|spa supplies|studio floor/i },
	[FOOD]: { shows: TABLE },
	[MONEY]: {
		shows: SAVINGS,
		also: RECORDS
	},
	[GOOD]: { shows: GIVING },
	[AGENTS]: {
		shows: HOUSE,
		also: KEYS
	},
	[INVESTORS]: {
		shows: HOUSE,
		also: KEYS
	},
	[LENDERS]: {
		shows: KEYS,
		also: HOUSE
	},
	[EVENTS]: {
		shows: TEACHING,
		also: FESTIVAL
	},
	[ONLINE]: { shows: PARCELS }
};
const TRADE_ROWS = TRADES.map(([words, industry, shows, also]) => ({
	words: new RegExp(`\\b(?:${words.source})`, "i"),
	trade: {
		industry,
		shows,
		...also ? { also } : {}
	}
}));
function tradeOf(text) {
	const plain = text.normalize("NFD").replace(/\p{M}/gu, "");
	return TRADE_ROWS.find(({ words }) => words.test(plain))?.trade;
}
const anyOf = (industry) => ({
	industry,
	...GENERAL[industry]
});
function suits(trade, alt) {
	if (trade.shows.test(alt)) return 2;
	return trade.also?.test(alt) ? 1 : 0;
}

export { AGENTS, CATS, DOGS, HOUSE, KEYS, KITCHEN, PETS, anyOf, isOneHome, showsHome, suits, tradeOf };
