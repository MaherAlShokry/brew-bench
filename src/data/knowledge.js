/* ================= COFFEE WORDS (glossary) and FROM SEED TO CUP (flow) ================= */
// Glossary categories, in the order they appear.
const GCAT={plant:['The plant and farm','#6B8E4E'],process:['Harvest and processing','#C9964A'],green:['Green coffee and trade','#4F8A74'],roast:['Roasting','#B5533C'],brew:['Brewing and extraction','#8A5A3B'],taste:['Tasting and quality','#9A7390']};
// [term, category, definition, links]. Links: 'p:key' opens a process, 'v:id' a variety, 'k:Term' another word, 'tab:id' a section.
const GLOSSARY=[
  // The plant and farm
  ['Arabica','plant','Coffea arabica, the species behind almost all speciality coffee. It is a natural cross of two older species (C. canephora and C. eugenioides) and pollinates itself, so its varieties stay true from seed.',['v:arabica','k:Robusta']],
  ['Robusta','plant','Coffea canephora. Hardier and happier at low altitude, with roughly twice the caffeine of Arabica and a heavier, more bitter cup. Most of it goes into blends and instant coffee.',['v:robusta','k:Arabica']],
  ['Liberica and Excelsa','plant','A third cultivated species with large, uneven beans and a smoky, fruity, sometimes jackfruit-like cup. Excelsa is now classed as a variety of Liberica.',['v:liberica']],
  ['Variety and cultivar','plant','A variety is a distinct population within a species, like Bourbon or Typica. A cultivar is one selected and kept by people. In coffee the two words are used interchangeably.',['tab:variety']],
  ['Landrace','plant','A population that adapted naturally to one place over generations rather than being bred. Ethiopia’s forest coffees are the classic example.',['v:landrace','k:Heirloom']],
  ['Heirloom','plant','The umbrella word on bags for Ethiopian landraces: thousands of local types that are rarely separated by name.',['v:landrace','k:Landrace']],
  ['Hybrid','plant','A cross between two different parents. F1 hybrids (first-generation crosses such as Centroamericano) are vigorous and productive but must be propagated by cloning or from new crosses to stay uniform.',['v:centroamericano','k:Timor Hybrid']],
  ['Timor Hybrid','plant','A natural Arabica × Robusta cross found on the island of Timor in the 1920s. It gave the world’s coffee its main source of leaf-rust resistance, through Catimor and Sarchimor.',['v:timorhybrid','k:Leaf rust']],
  ['Leaf rust','plant','Roya: a fungus (Hemileia vastatrix) that strips leaves and can wipe out a harvest. The 2012 outbreak in Central America drove a wave of replanting with resistant varieties.',['v:castillo','k:Timor Hybrid']],
  ['Coffee berry borer','plant','Broca: a tiny beetle that bores into the cherry to lay its eggs. It leaves holes in the bean and is one of the most damaging pests worldwide.',['k:Defects']],
  ['Altitude (masl)','plant','Metres above sea level. Higher farms are cooler, so cherries ripen slowly and beans grow denser, usually with more acidity and complexity. Nearer the equator the same flavour comes from higher up.',['k:Density','tab:map']],
  ['Terroir','plant','Everything about a place that shows up in the cup: soil, altitude, rainfall, temperature, shade and the way people farm it.',['tab:map']],
  ['Shade-grown','plant','Coffee grown under a canopy of trees. Shade slows ripening, protects the soil and gives birds and insects a home, usually at the cost of lower yields.',[]],
  ['Coffee cherry','plant','The fruit of the coffee tree. From the outside in: skin, sweet pulp, sticky mucilage, papery parchment, a thin silverskin and, usually, two seeds: the coffee beans.',['k:Mucilage','k:Parchment','k:Peaberry']],
  ['Mucilage','plant','The sticky, sugary layer between the pulp and the parchment. How much of it stays on during drying is what separates washed, honey and natural coffees.',['p:honey','p:washed','k:Fermentation']],
  ['Parchment','plant','Pergamino: the papery shell around each bean. Coffee is dried and rested in parchment, which protects it until milling.',['k:Hulling','k:Reposo']],
  ['Silverskin','plant','The thin skin on the bean itself. Most is removed at the dry mill; what’s left flakes off in the roaster as chaff.',['k:Chaff']],
  ['Peaberry','plant','Caracol: a cherry with one round seed instead of two flat ones, in roughly 5 to 10 per cent of cherries. Often sorted out and sold separately.',['k:Screen size']],
  ['Micro-lot','plant','A small, separately kept lot, often one variety, one plot or one day’s picking, processed and sold on its own so its character isn’t blended away.',['k:Single origin']],
  ['Single origin','plant','Coffee from one country, region, farm or lot rather than a blend. The narrower the source, the more the place and process show.',['k:Micro-lot']],
  ['Washing station','plant','A central wet mill where many smallholders deliver their cherries to be sorted, processed and dried together. Common in Ethiopia, Rwanda, Burundi and Kenya (where they’re called factories).',['p:washed','p:doublewashed']],
  // Harvest and processing
  ['Selective picking','process','Picking only ripe cherries by hand, tree by tree, over several passes. Slower and costlier than strip picking, and the base of almost every speciality coffee.',['k:Brix']],
  ['Strip picking','process','Stripping every cherry off a branch at once, ripe or not, by hand or machine. Cheap, but the mix of ripeness needs careful sorting afterwards.',['k:Selective picking','k:Floating']],
  ['Brix','process','Sugar content, read with a refractometer from a drop of cherry juice. Producers use it to decide when to pick and to follow a fermentation as the sugars are eaten.',['k:Controlled fermentation','k:Refractometer']],
  ['Floating','process','Tipping cherries into water. Ripe, dense cherries sink; underripe, damaged or insect-hit ones float and are skimmed off.',['k:Defects']],
  ['Pulping','process','Squeezing the seeds out of their skin and pulp in a depulper, the first step of washed and honey processing.',['p:washed','p:honey']],
  ['Fermentation','process','Yeasts and bacteria feeding on the sugars in the fruit. In a classic washed coffee it simply loosens the mucilage; in modern processing it is steered on purpose to build fruit, acidity and body.',['p:washed','p:extended','k:Controlled fermentation','k:Co-fermentation']],
  ['Controlled fermentation','process','Fermenting with measured time, temperature, pH and sugar (Brix) instead of by feel, so the flavour is repeatable from lot to lot.',['p:extended','k:Brix']],
  ['Anaerobic fermentation','process','Fermenting in sealed tanks or bags with little or no oxygen. Pressure and CO₂ build up, the microbes change, and the cup turns intensely fruity, winey or spicy.',['p:anaerobic','p:anaerobicnatural','p:anaerobicwashed']],
  ['Carbonic maceration','process','Borrowed from Beaujolais winemaking: whole cherries fermented in tanks flushed with carbon dioxide. Brought to coffee by Saša Sestić, who won the 2015 World Barista Championship with it.',['p:carbonic','k:Anaerobic fermentation']],
  ['Co-fermentation','process','Fermenting coffee together with something else: fruit, spices, hops, cacao, or another coffee’s must. The added flavours can carry into the bean, so good roasters say what went in.',['p:coferment','k:Infused coffee']],
  ['Infused coffee','process','Coffee with flavour added during or after processing, from fruit or spice extracts to aroma oils. The most debated corner of speciality coffee; transparency is what matters.',['p:infused','k:Co-fermentation']],
  ['Inoculation','process','Adding a chosen yeast or bacteria culture (a starter) to the fermentation, the way brewers and bakers do, for more control and a predictable profile.',['p:yeast','p:lactic','p:koji']],
  ['Lactic process','process','A fermentation steered towards lactic acid bacteria, giving creamy body and a yoghurt-like, rounded acidity.',['p:lactic']],
  ['Koji','process','Aspergillus oryzae, the mould behind sake, miso and soy sauce. Grown on coffee it breaks down starches and proteins and adds sweetness and savoury depth.',['p:koji']],
  ['Hydro honey','process','A hybrid process: cherries rest whole like a natural, ferment in tanks, then are pulped and dried with their mucilage on like a honey. Fruit of a natural, finish of a honey.',['p:hydrohoney']],
  ['Alchemy','process','Qima Coffee\u2019s own post-harvest process for Yemeni coffee: whole cherries fermented in stages, including sealed, pressurised tanks with temperature and gas controlled, then slowly dried. Dark fruit, caramel and florals.',['p:alchemy','v:yemenia','k:Anaerobic fermentation']],
  ['Thermal shock','process','Washing fermented coffee in hot water and then cold, to open the bean and lock in aromatics. Developed by Diego Bermúdez at Finca El Paraíso in Cauca, Colombia.',['p:thermalshock']],
  ['Mossto','process','The liquid drained from an earlier fermentation, fed back into a new batch as a starter so the same microbes and flavours carry on.',['p:mossto','k:Inoculation']],
  ['Washed process','process','Pulped, fermented to loosen the mucilage, washed clean, then dried. The cup shows the variety and origin most clearly: bright, clean and precise.',['p:washed','p:doublewashed']],
  ['Natural process','process','Whole cherries dried in the sun with the fruit on, then hulled. Heavier body and jammy, winey fruit, and more room for defects if drying goes wrong.',['p:natural','k:Raised beds']],
  ['Honey process','process','Pulped, then dried with some or all of the mucilage still on. Named for the sticky feel, not the taste. White, yellow, red and black describe how much mucilage stays and how slowly it dries.',['p:honey','p:whitehoney','p:redhoney','p:blackhoney']],
  ['Pulped natural','process','Brazil’s name for a honey-style process: pulped, then dried with the mucilage on. Sweet and round, with lower acidity.',['p:pulpednatural']],
  ['Wet-hulled','process','Giling basah, Indonesia’s method: parchment is stripped while the beans are still wet, then dried. The source of Sumatra’s earthy, heavy, low-acid profile and blue-green beans.',['p:wethulled']],
  ['Raised beds','process','African beds: mesh tables that let air move under the coffee as it dries, for more even, cleaner drying than on a patio.',['k:Drying']],
  ['Drying','process','Taking coffee from around 60 per cent moisture down to 10 to 12 per cent, in the sun or in mechanical dryers. Slow, even drying keeps coffee sweet and stable.',['k:Raised beds','k:Moisture content']],
  ['Reposo','process','Resting: dried parchment is left for weeks before milling so moisture evens out through the bean. It gives a more stable, better-tasting coffee.',['k:Parchment','k:Hulling']],
  ['Hulling','process','At the dry mill, removing the parchment (or the whole dried husk of a natural) to reveal the green bean. Often followed by polishing off the silverskin.',['k:Parchment','k:Green coffee']],
  ['Demucilaging','process','Removing mucilage mechanically instead of by fermentation. It saves water and time and gives a very clean cup.',['p:ecopulped']],
  // Green coffee and trade
  ['Green coffee','green','Raw, unroasted coffee beans, the form coffee is shipped and traded in. Stored well, it keeps for about a year.',['k:Moisture content','k:Water activity']],
  ['Moisture content','green','How much water the green bean holds; 10 to 12 per cent is the usual target. Too wet and it moulds; too dry and it tastes flat and ages fast.',['k:Water activity','k:Drying']],
  ['Water activity','green','How free the water in the bean is, measured from 0 to 1. Below about 0.6 keeps microbes in check and green coffee stable for longer.',['k:Moisture content']],
  ['Density','green','How much a given volume of beans weighs. Dense beans usually come from high altitude, roast more slowly and can take more heat.',['k:Altitude (masl)']],
  ['Screen size','green','Bean size, graded through sieves measured in 64ths of an inch: screen 18 means holes 18/64 inch wide. Bigger isn’t always better, but even sizes roast evenly.',['k:Kenya AA','k:Supremo and Excelso']],
  ['Kenya AA','green','Kenya’s largest grade by screen size (about screen 17 and 18 and up). AB is one size down. The grade says size, not quality.',['k:Screen size']],
  ['Supremo and Excelso','green','Colombian size grades: Supremo is screen 17 and up; Excelso is a slightly smaller mix. Size only, not cup quality.',['k:Screen size']],
  ['SHB and SHG','green','Strictly Hard Bean and Strictly High Grown: Central American grades for coffee from high altitudes, dense beans with more acidity.',['k:Altitude (masl)','k:Density']],
  ['Grade 1','green','Ethiopia’s top grade, with the fewest defects. Grades run from 1 down; many speciality Ethiopians are G1 or G2.',['k:Defects']],
  ['Defects','green','Faults counted in a 350 g sample of green coffee. Primary defects (full black, full sour, mould, foreign matter) are the worst. Speciality grade allows no primary defects and at most five full defects.',['k:Quakers','k:Specialty coffee']],
  ['Quakers','green','Unripe beans that stay pale after roasting and taste of peanut or cereal. Roasters pick them out by eye.',['k:Defects','k:Selective picking']],
  ['Hermetic bags','green','Air-tight liners (GrainPro is a common brand) inside jute sacks. They keep green coffee’s moisture and freshness through shipping and storage.',['k:Green coffee']],
  ['Crop year','green','When a coffee was harvested. Fresh crop is the current harvest; past crop has aged, often tasting woody or papery.',['k:Green coffee']],
  ['C price','green','The benchmark price for Arabica, set by the “C” futures contract traded in New York. Commodity coffee trades against it; speciality usually pays well above.',['k:Fair Trade','k:Direct trade']],
  ['Fair Trade','green','A certification that guarantees co-operatives a minimum price and a social premium, with standards on labour and the environment.',['k:C price']],
  ['Direct trade','green','Roasters buying straight from producers, with prices and quality agreed between them. Not a certification, so what it means depends on the roaster.',['k:C price']],
  ['Q grader','green','A taster certified by the Coffee Quality Institute to score coffee to the speciality standard.',['k:Cupping','k:Specialty coffee']],
  // Roasting
  ['Maillard reaction','roast','The browning reaction between sugars and amino acids, the same one that browns bread crust. It builds the roasted, nutty, chocolatey and savoury notes in coffee.',['k:Caramelisation','k:First crack']],
  ['Caramelisation','roast','Sugars breaking down under heat into caramel, toffee and, taken further, bitter notes. More caramelisation means less fruit acidity and more roast flavour.',['k:Maillard reaction']],
  ['First crack','roast','A popping sound, like popcorn, when steam and gases burst the bean at around 195 to 205°C. Light roasts finish soon after it.',['k:Development time','k:Second crack']],
  ['Second crack','roast','A quieter, faster crackle at around 225°C as the bean’s structure breaks down. Oils come to the surface; dark roasts live here.',['k:First crack']],
  ['Development time','roast','Time from first crack to the end of the roast. Too short tastes grassy and sour; too long flattens sweetness. Often given as a percentage of total roast time (the development ratio).',['k:First crack','k:Underdeveloped']],
  ['Rate of rise','roast','How fast the bean temperature is climbing, in degrees per minute. Roasters steer it to a smooth decline; a stall or crash makes coffee taste flat or baked.',['k:Baked']],
  ['Charge and drop','roast','Charge: loading green coffee into a hot roaster. Drop: releasing it to cool. The temperatures at both are the bookends of a roast profile.',['k:Roast profile']],
  ['Roast profile','roast','The plan for a roast: temperatures, airflow and timing from charge to drop, tuned to each coffee.',['k:Rate of rise','k:Development time']],
  ['Light, medium and dark roast','roast','How far the roast goes. Light keeps origin, acidity and fruit; medium balances sweetness and body; dark brings roast, bitterness and body while origin fades.',['k:Agtron','k:Omni roast']],
  ['Omni roast','roast','One roast meant to work for both filter and espresso, usually light to medium.',['k:Light, medium and dark roast']],
  ['Agtron','roast','A number from a colour meter that reads roast degree: the higher the number, the lighter the roast.',['k:Light, medium and dark roast']],
  ['Underdeveloped','roast','Roasted too briefly after first crack, or unevenly inside the bean. Tastes grassy, sour or like raw peanut, and resists extraction.',['k:Development time']],
  ['Baked','roast','Flat, papery or bready coffee, usually from a roast that stalled. Sweetness and acidity go missing even though colour looks right.',['k:Rate of rise']],
  ['Chaff','roast','Flakes of silverskin that come off in the roaster and are collected by the chaff collector.',['k:Silverskin']],
  ['Degassing','roast','Roasted coffee releasing carbon dioxide over days and weeks. Too much gas pushes water away and makes brewing uneven; that is why you bloom.',['k:Resting','k:Bloom']],
  ['Resting','roast','Waiting after the roast date before brewing, to let gas settle. As a guide: filter from about a week, espresso from about two, lighter and denser roasts often longer.',['k:Degassing']],
  // Brewing and extraction
  ['Extraction yield','brew','The share of the ground coffee’s weight that ends up dissolved in your cup. About 18 to 22 per cent tastes balanced: less is sour and thin, more is bitter and dry.',['k:TDS','k:Refractometer','tab:dial']],
  ['TDS','brew','Total dissolved solids: how strong the brew is, as a percentage of the drink. Filter usually sits around 1.15 to 1.45 per cent, espresso around 8 to 12.',['k:Extraction yield','k:Refractometer']],
  ['Refractometer','brew','A meter that reads TDS from a few drops of coffee, so you can work out extraction yield.',['k:TDS','k:Extraction yield']],
  ['Brew ratio','brew','Coffee to water, such as 1:16 (15 g to 240 g). A lower second number means a stronger cup.',['tab:guide']],
  ['Dose and yield','brew','Dose is the coffee you put in; yield is the drink you get out. For espresso both are weighed: 18 g in, 36 g out is a 1:2 ratio.',['k:Brew ratio']],
  ['Bloom','brew','The first small pour that lets trapped CO₂ escape so water can reach the grounds evenly. Fresher coffee blooms more.',['k:Degassing','tab:tech']],
  ['Percolation and immersion','brew','Percolation: water flows through the coffee (pour-over, espresso). Immersion: coffee steeps in water (French press, cupping). Percolation extracts more efficiently; immersion is more forgiving.',['tab:tech']],
  ['Agitation','brew','Anything that stirs the coffee bed: pouring height, stirring, swirling. More agitation extracts more, and too much can clog the filter with fines.',['tab:tech','k:Fines and boulders']],
  ['Fines and boulders','brew','The dust-sized and oversized pieces in any grind. Fines extract fast and slow the flow; boulders under-extract. A good grinder keeps both low.',['k:Particle distribution','tab:gear']],
  ['Particle distribution','brew','The spread of particle sizes from a grinder. A narrow spread gives clarity; a wider one gives body. It is why grinders taste different at the same setting.',['tab:gear']],
  ['Channeling','brew','Water finding an easy path through the coffee bed and skipping the rest: part over-extracts, part is left behind. The enemy of espresso.',['k:WDT','k:Puck']],
  ['Bypass','brew','Water that passes around the coffee instead of through it, like the gaps in a wide filter or water added after brewing. It dilutes without extracting.',['k:TDS']],
  ['Drawdown','brew','The last stage of a pour-over, as the remaining water drains through the bed. Its length says a lot about your grind.',['tab:dial']],
  ['Water hardness','brew','Minerals in water. Magnesium and calcium help extract flavour; alkalinity (bicarbonate) buffers acidity. Too soft tastes sharp and hollow; too hard tastes chalky and flat.',[]],
  ['WDT','brew','Weiss Distribution Technique: stirring the grounds in the basket with fine needles to break clumps and even out the puck before tamping.',['k:Channeling','k:Puck']],
  ['RDT','brew','Ross Droplet Technique: a drop of water on the beans before grinding to kill static, so grounds don’t cling or spray.',['tab:gear']],
  ['Puck','brew','The disc of compressed coffee in an espresso basket.',['k:Channeling','k:WDT']],
  ['Pre-infusion','brew','Wetting the espresso puck at low pressure before full pressure, so it swells evenly and channels less.',['k:Channeling']],
  ['Crema','brew','The golden foam on espresso: CO₂ and oils emulsified under pressure. Fresh coffee makes more; it says little about taste on its own.',['k:Degassing']],
  ['Ristretto and lungo','brew','Ristretto is a short shot (about 1:1 to 1:1.5): thicker and sweeter. Lungo is a long one (about 1:3 or more): lighter and more bitter.',['k:Dose and yield']],
  // Tasting and quality
  ['Cupping','taste','The standard way to taste coffee: grounds steeped in a bowl, the crust broken and the coffee slurped from a spoon. Every coffee brewed the same way, so they can be compared fairly.',['k:Q grader','k:Specialty coffee']],
  ['Specialty coffee','taste','Coffee that scores 80 or more out of 100 on the speciality cupping scale, with no primary defects.',['k:Cupping','k:Defects']],
  ['Acidity','taste','The bright, lively part of the taste, like biting an apple. Citric (lemon), malic (apple), tartaric (grape) and phosphoric (sparkling) acids each feel different.',['k:Balance']],
  ['Body','taste','Mouthfeel: how heavy and textured the coffee feels, from tea-like to syrupy.',['k:Clarity']],
  ['Sweetness','taste','Perceived sweetness from sugars and aromatic compounds, the mark of ripe fruit and good roasting.',['k:Selective picking']],
  ['Clarity','taste','How distinct each flavour is, rather than blurring together. Washed coffees, paper filters and even grinding help.',['p:washed','k:Body']],
  ['Balance','taste','How acidity, sweetness, body and bitterness sit together. Nothing sticks out; everything has a place.',['k:Acidity','k:Body']],
  ['Aftertaste','taste','The flavours that stay after you swallow: long and sweet is good; short, dry or bitter is not.',[]],
  ['Fragrance and aroma','taste','Fragrance is the smell of dry grounds; aroma is the smell once water hits them.',['k:Cupping']],
  ['Flavour wheel','taste','A chart of tasting words, from general in the middle (fruity) to specific at the edge (blackberry). The best-known is by the SCA and World Coffee Research, based on a sensory lexicon.',['tab:wheel','k:Cupping']],
  ['Ferment and boozy','taste','Winey, rum-like or overripe flavours from long or anaerobic fermentation. Loved by some, a defect to others, and a matter of degree.',['k:Anaerobic fermentation','p:natural']]
];

// From seed to cup: the steps in order. Each step belongs to a phase; the processing step splits into branches.
const FLOW_PHASES={farm:['On the farm','#6B8E4E'],mill:['At the mill','#C9964A'],trade:['Trading','#4F8A74'],roast:['At the roastery','#B5533C'],cup:['In your kitchen','#8A5A3B']};
const FLOW=[
  {id:'seed',ph:'farm',icon:'sprout',t:'Seed and seedling',s:'Nursery',d:'A coffee tree starts as a seed in parchment, planted in a nursery. After about six months to a year the seedling goes out to the field, often under shade trees.',n:['About 3 to 4 years until the first real harvest','Varieties are chosen here: flavour, yield and disease resistance'],k:['Variety and cultivar','Hybrid','Shade-grown'],go:[['tab:variety','Varieties']]},
  {id:'flower',ph:'farm',icon:'flower',t:'Flowering',s:'After the rains',d:'Rain triggers a burst of white, jasmine-scented flowers that last only a few days. Arabica pollinates itself, so each flower can become a cherry.',n:['Cherries take roughly 6 to 9 months to ripen','Several flowerings mean cherries ripen at different times'],k:['Arabica','Altitude (masl)']},
  {id:'harvest',ph:'farm',icon:'cherry',t:'Harvest',s:'Picking ripe cherries',d:'Pickers go over the same trees several times, taking only the ripe red (or yellow, or pink) cherries. Ripeness is the biggest single factor in sweetness.',n:['A picker can gather around 50 to 100 kg of cherries a day','Roughly 6 to 8 kg of cherries make 1 kg of roasted coffee'],k:['Selective picking','Strip picking','Brix']},
  {id:'sort',ph:'mill',icon:'drop',t:'Sorting',s:'Floating and hand sorting',d:'Cherries are floated in water and picked over by hand. Floaters and unripe or damaged cherries are removed before processing.',k:['Floating','Defects']},
  {id:'process',ph:'mill',icon:'flask',t:'Processing',s:'Where most flavour is decided',d:'How the fruit comes off the seed, and what happens while it does, shapes the cup as much as the variety. Tap a path below to read how each one works.',k:['Fermentation','Mucilage'],branch:true},
  {id:'dry',ph:'mill',icon:'sun',t:'Drying',s:'Down to 10 to 12% moisture',d:'On raised beds, patios or in mechanical dryers, the coffee dries over one to four weeks. Slow, even drying keeps it sweet and stable; uneven drying brings mould or flat, woody flavours.',n:['Naturals take longest: the whole fruit is still on','Turned often so it dries evenly'],k:['Drying','Raised beds','Moisture content','Water activity']},
  {id:'rest',ph:'mill',icon:'hourglass',t:'Resting in parchment',s:'Reposo',d:'Dried coffee rests in its parchment for weeks, sometimes months, so moisture evens out through the bean before milling.',k:['Reposo','Parchment']},
  {id:'mill',ph:'mill',icon:'cog',t:'Dry milling',s:'Hulling and polishing',d:'Machines remove the parchment, or the dried husk of a natural, then polish off most of the silverskin. What comes out is green coffee.',k:['Hulling','Silverskin','Green coffee']},
  {id:'age',ph:'mill',icon:'hourglass',t:'Ageing (optional)',s:'Monsooned, barrel-aged, aged green',d:'A few coffees are changed after drying and milling rather than during processing: left in monsoon winds, rested in spirit barrels or simply stored for years. All of them lower acidity and add woody, spicy or boozy notes.',side:true,tree:[{p:'monsooned',r:'India: beans swell and pale in the humid monsoon winds'},{p:'barrelaged',r:'Rested in used whisky, rum or wine barrels'},{p:'aged',r:'Stored for years, traditionally in Indonesia'}]},
  {id:'decaf',ph:'mill',icon:'flask',t:'Decaffeination (optional)',s:'Before roasting',d:'If a coffee is to be decaf, the caffeine comes out now, while the beans are still green: with water, sugarcane-derived ethyl acetate, CO₂ or a solvent.',side:true,tree:[{p:'swisswater',r:'Water and carbon filters, no chemicals'},{p:'sugarcane',r:'Ethyl acetate made from sugarcane'},{p:'co2decaf',r:'Pressurised carbon dioxide'},{p:'mcdecaf',r:'The traditional European solvent method'}]},
  {id:'grade',ph:'trade',icon:'clipboard',t:'Grading and sorting',s:'Size, density, defects',d:'Beans are sorted by size through screens, by density on gravity tables, and for defects by optical sorters and by hand. The grade sets the price.',k:['Screen size','Density','Defects','Kenya AA','SHB and SHG','Grade 1']},
  {id:'cup1',ph:'trade',icon:'cup',t:'Cupping and buying',s:'Tasted before it’s sold',d:'Samples are roasted and cupped by exporters, importers and roasters. Scores, stories and price decide where the coffee goes.',k:['Cupping','Q grader','Specialty coffee','C price','Direct trade','Fair Trade']},
  {id:'ship',ph:'trade',icon:'ship',t:'Shipping',s:'Green coffee travels',d:'Green coffee is packed in jute sacks, usually with a hermetic liner, and shipped by container. The trip can take weeks; heat and humidity are the risks.',k:['Hermetic bags','Crop year']},
  {id:'roast',ph:'roast',icon:'flame',t:'Roasting',s:'Where aroma is born',d:'Heat turns hard, grassy green beans into brittle brown ones. Hundreds of aroma compounds form through the Maillard reaction and caramelisation; first crack marks the start of light roasts.',n:['A typical small-batch roast takes about 8 to 14 minutes','The bean loses about 12 to 20% of its weight, mostly water'],k:['Maillard reaction','First crack','Development time','Rate of rise','Light, medium and dark roast']},
  {id:'degas',ph:'roast',icon:'hourglass',t:'Resting',s:'Letting the gas out',d:'Freshly roasted coffee is full of CO₂. A rest of days to weeks lets it settle so it brews evenly and tastes open.',k:['Degassing','Resting']},
  {id:'grind',ph:'cup',icon:'cog',t:'Grinding',s:'Just before brewing',d:'Grinding opens the bean so water can reach the flavour inside. Size sets how fast it extracts; evenness sets how clean it tastes.',k:['Fines and boulders','Particle distribution','RDT'],go:[['tab:gear','Your grinders']]},
  {id:'brew',ph:'cup',icon:'drop',t:'Brewing',s:'Water does the rest',d:'Water dissolves around a fifth of the ground coffee’s weight. Ratio, temperature, grind and time decide how much, and which flavours, end up in the cup.',k:['Extraction yield','TDS','Brew ratio','Bloom','Percolation and immersion'],go:[['tab:dial','Dial-in'],['tab:recipes','Recipes']]},
  {id:'taste',ph:'cup',icon:'cup',t:'Your cup',s:'Tasting',d:'Everything above shows up here: the variety and farm in the flavour, the process in the fruit and body, the roast in the sweetness, and your brewing in the balance.',k:['Acidity','Body','Sweetness','Clarity','Aftertaste'],go:[['tab:log','Log it']]}
];
// Extra line icons for the flow, drawn like the app's other icons (24 x 24, stroked).
const FICO={sprout:'M12 21v-8 M12 13c0-4-3-6-7-6c0 4 3 6 7 6z M12 11c0-3.5 2.5-6 6.5-6c0 3.5-2.5 6-6.5 6z',
  flower:'M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4z M12 10c-1.5-3 0-6 0-6s1.5 3 0 6z M14 12c3-1.5 6 0 6 0s-3 1.5-6 0z M12 14c1.5 3 0 6 0 6s-1.5-3 0-6z M10 12c-3 1.5-6 0-6 0s3-1.5 6 0z',
  cherry:'M5 15.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z M12 16.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z M8.5 12c.5-4 3.5-7 8.5-8.5 M15.5 13c-.5-3.5 0-6.5 1.5-9.5',
  flame:'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5c.5 2 1.5 3 2.5 3c0-3-1-5.5 0-8z',
  cup:'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 11h1.5a2.5 2.5 0 0 1 0 5H15 M9 3c-1 1.5 1 2.5 0 4 M12.5 3c-1 1.5 1 2.5 0 4',
  ship:'M3 16l2 4h14l2-4z M5 16v-6h14v6 M9 10V6h6v4'};
// The processing paths shown as branches under Processing. Each has a tree: a process can hold its variations,
// and a group (g) gathers related processes. r says how a process relates to the one above it.
const FLOW_BRANCH=[
  {t:'Washed',s:'Pulp off, ferment, wash, dry',d:'Clean and bright',tree:[
    {p:'washed',kids:[{p:'doublewashed',r:'A second soak and wash after the first ferment, as in Kenya'},{p:'ecopulped',r:'The mucilage is scrubbed off by machine instead of fermented off'},{p:'anaerobicwashed',r:'The ferment happens in a sealed, oxygen-free tank'}]}]},
  {t:'Honey',s:'Pulp off, dry with mucilage on',d:'Sweet and round',tree:[
    {p:'honey',kids:[{p:'whitehoney',r:'Least mucilage left on, fastest drying'},{p:'redhoney',r:'More mucilage, slower drying'},{p:'blackhoney',r:'Most mucilage, slowest drying, often shaded'},{p:'hydrohoney',r:'Rested as cherries, fermented, then pulped and dried as a honey'},{p:'pulpednatural',r:'Brazil’s version of the honey process'}]}]},
  {t:'Natural',s:'Dry the whole cherry',d:'Fruity and heavy',tree:[
    {p:'natural',kids:[{p:'anaerobicnatural',r:'Whole cherries sealed and fermented before drying'},{p:'carbonic',r:'Whole cherries fermented under CO₂ before drying'}]}]},
  {t:'Wet-hulled',s:'Hull while still wet',d:'Earthy and low acid',tree:[{p:'wethulled'}]},
  {t:'Fermentation-led',s:'Sealed tanks, starters, added ingredients',d:'Intense and experimental',tree:[
    {p:'anaerobic',kids:[{p:'anaerobicnatural',r:'Sealed as whole cherries, then dried as a natural'},{p:'anaerobicwashed',r:'Pulped, sealed, then washed'},{p:'carbonic',r:'The sealed tank is flushed with carbon dioxide'},{p:'lactic',r:'Conditions steered towards lactic acid bacteria'},{p:'anaerobichoney',r:'Pulped, sealed with the mucilage on, dried as a honey'},{p:'doubleanaerobic',r:'Two sealed ferments, in cherry and after pulping'},{p:'alchemy',r:'Qima\u2019s staged ferment in pressurised tanks, Yemen'}]},
    {p:'extended',r:'Days instead of hours, in cherry or in tanks'},
    {g:'Starter cultures',s:'Adding chosen microbes to steer the ferment',d:'Instead of relying on the wild yeasts and bacteria on the fruit, the producer adds a culture, much as a baker uses a starter. The result is more control and a more repeatable cup.',kids:[{p:'yeast',r:'Selected wine or beer yeasts'},{p:'koji',r:'The mould behind sake and miso'},{p:'mossto',r:'Juice from an earlier fermentation starts the next'}]},
    {p:'thermalshock',r:'A finishing rinse, hot then cold, after a long ferment'},
    {g:'Added ingredients',s:'Fruit, spices or flavour in the process',d:'The most debated corner of speciality coffee. Co-fermented coffees are fermented with something else; infused coffees have flavour added. Good roasters say what went in.',kids:[{p:'coferment',r:'Fermented together with fruit, spices or cultures'},{p:'infused',r:'Flavour added to the beans'}]}]}
];
// Every process key in a tree, once each.
const treeKeys=t=>[...new Set(t.flatMap(n=>(n.p?[n.p]:[]).concat(n.kids?treeKeys(n.kids):[])))];

/* ================= FLAVOUR WHEEL ================= */
// Notes saved before a lone word became a group point to where it lives now.
// Notes moved to another group keep their old ids here, so flavours saved with earlier brews still show (and are
// kept when a brew is edited). Never remove an entry.
const FW_ALIAS={'fruity.other-fruit.coconut':'fruity.tropical-fruit.coconut','fruity.other-fruit.cherry':'fruity.stone-fruit.cherry','fruity.other-fruit.pomegranate':'fruity.orchard-and-vine.pomegranate','fruity.other-fruit.pineapple':'fruity.tropical-fruit.pineapple','fruity.other-fruit.grape':'fruity.orchard-and-vine.grape','fruity.other-fruit.apple':'fruity.orchard-and-vine.apple','fruity.other-fruit.peach':'fruity.stone-fruit.peach','fruity.other-fruit.pear':'fruity.orchard-and-vine.pear','fruity.other-fruit.apricot':'fruity.stone-fruit.apricot','fruity.other-fruit.plum':'fruity.stone-fruit.plum','fruity.other-fruit.mango':'fruity.tropical-fruit.mango','fruity.other-fruit.passion-fruit':'fruity.tropical-fruit.passion-fruit','fruity.other-fruit.lychee':'fruity.tropical-fruit.lychee','fruity.other-fruit.melon':'fruity.orchard-and-vine.melon','fruity.other-fruit.nectarine':'fruity.stone-fruit.nectarine','fruity.other-fruit.papaya':'fruity.tropical-fruit.papaya','fruity.other-fruit.guava':'fruity.tropical-fruit.guava','fruity.other-fruit.kiwi':'fruity.tropical-fruit.kiwi','fruity.other-fruit.watermelon':'fruity.orchard-and-vine.watermelon','fruity.other-fruit.red-apple':'fruity.orchard-and-vine.red-apple','fruity.other-fruit.green-apple':'fruity.orchard-and-vine.green-apple','fruity.other-fruit.quince':'fruity.orchard-and-vine.quince','fruity.other-fruit.persimmon':'fruity.orchard-and-vine.persimmon','fruity.other-fruit.starfruit':'fruity.tropical-fruit.starfruit','fruity.other-fruit.dragon-fruit':'fruity.tropical-fruit.dragon-fruit','fruity.other-fruit.jackfruit':'fruity.tropical-fruit.jackfruit','fruity.other-fruit.tamarind':'fruity.tropical-fruit.tamarind','fruity.other-fruit.banana':'fruity.tropical-fruit.banana','fruity.other-fruit.rhubarb':'fruity.orchard-and-vine.rhubarb','green-vegetative.lemongrass':'green-vegetative.green-vegetative.lemongrass','green-vegetative.mint':'green-vegetative.green-vegetative.mint','floral.black-tea':'floral.tea-like.black-tea','green-vegetative.olive-oil':'green-vegetative.raw-and-beany.olive-oil','green-vegetative.raw':'green-vegetative.raw-and-beany.raw','green-vegetative.beany':'green-vegetative.raw-and-beany.beany','roasted.pipe-tobacco':'roasted.tobacco.pipe-tobacco','roasted.tobacco':'roasted.tobacco.tobacco','spices.pungent':'spices.peppery.pungent','spices.pepper':'spices.peppery.pepper','sweet.vanilla':'sweet.creamy.vanilla','sweet.vanillin':'sweet.creamy.vanillin','sweet.overall-sweet':'sweet.candy.overall-sweet','sweet.sweet-aromatics':'sweet.candy.sweet-aromatics'};
// The tasting words of the Coffee Taster's Flavor Wheel (SCA and World Coffee Research, from the WCR Sensory Lexicon),
// drawn in the app's own colours, with more speciality notes so every group has notes of its own.
// General in the middle, specific at the edge, clockwise from the top.
// A category or group is {n, d, k:[...]}; a note is [name, what it tastes like and where you meet it, links].
// Links: 'p:key' a process, 'v:id' a variety, 'k:Term' a coffee word.
const FWHEEL=[
 {n:'Fruity',c:'#C4473F',d:'Fresh, ripe fruit. The signature of light roasts, high altitude and careful processing.',k:[
  {n:'Berry',d:'Dark, juicy and sweet-tart. Classic in natural Ethiopians and Kenyans.',k:[
   ['Blackberry','Deep, jammy and slightly tannic. Common in Kenyan SL28 and SL34.',['v:sl28','p:doublewashed']],
   ['Raspberry','Bright, tart and fragrant red berry. Found in light-roasted washed and honey coffees.',['p:honey']],
   ['Blueberry','Sweet, perfumed and jammy. The famous note of natural-processed Ethiopians.',['p:natural','v:landrace']],
   ['Strawberry','Soft, sweet red fruit, sometimes like strawberry candy. Often in naturals and anaerobics.',['p:natural','p:anaerobic']],
   ['Blackcurrant','Dark, tart and a little savoury, like cassis. A Kenyan classic.',['v:sl28']],
   ['Cranberry','Sharp, tart red berry. Bright washed East African coffees.',['p:doublewashed']],
   ['Mulberry','Dark, jammy and gently sweet. Naturals from Ethiopia and Yemen.',['p:natural']],
   ['Gooseberry','Tart and green-sweet. Bright Kenyans.',['p:doublewashed']],
   ['Red currant','Small, sharp and juicy red fruit. Kenyans and washed Rwandans.',['v:sl28']],
   ['Boysenberry','A deep, winey cross of blackberry and raspberry. Naturals.',['p:natural']]]},
  {n:'Dried fruit',d:'Concentrated, cooked sweetness. Comes with very ripe cherries, naturals and darker roasts.',k:[
   ['Raisin','Dark, sticky sweetness. Natural process and ripe fruit push it forward.',['p:natural']],
   ['Prune','Heavy, dark dried fruit. Common in fuller natural coffees and medium-dark roasts.',['p:natural']],
   ['Fig','Rich, seedy and jammy. Ripe naturals and medium roasts.',['p:natural']],
   ['Date','Deep, sticky sweetness. Naturals and medium-dark roasts.',['p:natural']],
   ['Dried apricot','Concentrated, chewy stone fruit. Honeys and Yemeni coffees.',['p:honey','v:yemenia']],
   ['Dried cherry','Sweet-tart and dense. Naturals and anaerobic naturals.',['p:natural']],
   ['Dried mango','Chewy, sweet tropical fruit. Naturals and anaerobics.',['p:anaerobicnatural']]]},
  {n:'Tropical fruit',c:'#F59E0B',d:'Lush, ripe and exotic. Naturals, anaerobics and Pink Bourbon, Geisha and Sidra lots.',k:[
   ['Mango','Ripe, lush tropical fruit. Naturals and anaerobic coffees.',['p:anaerobic']],
   ['Passion fruit','Tart, tropical and aromatic. Anaerobic and some Kenyan coffees.',['p:anaerobic']],
   ['Pineapple','Sweet-sour tropical fruit. Often in anaerobic and carbonic-maceration coffees.',['p:carbonic','p:anaerobic']],
   ['Lychee','Floral, juicy tropical fruit. Some Geisha and anaerobic lots.',['v:geisha']],
   ['Papaya','Soft, ripe tropical fruit. Naturals and anaerobics.',['p:anaerobic']],
   ['Guava','Perfumed, sweet-tart tropical fruit. Experimental lots and Pink Bourbon.',['v:pinkbourbon','p:thermalshock']],
   ['Coconut','Creamy, nutty tropical note. Shows up in some anaerobic and Central American lots.',['p:anaerobic']],
   ['Banana','Ripe, soft and sweet. Naturals and some anaerobics.',['p:natural']],
   ['Kiwi','Green, tart and juicy. Kenyans and some Rwandans.',['v:sl28']],
   ['Starfruit','Tart, light and juicy. Bright washed coffees.',['p:washed']],
   ['Dragon fruit','Mild and sweet with a floral edge. Experimental lots.',['p:coferment']],
   ['Jackfruit','Ripe, candy-like tropical fruit. Anaerobic naturals.',['p:anaerobicnatural']],
   ['Tamarind','Sweet-sour and date-like. Naturals from Yemen and India.',['v:yemenia']],
   ['Mangosteen','Sweet, floral and gently tart. Some Geisha and Sidra lots.',['v:sidra']],
   ['Soursop','Creamy, sweet and tangy, like custard with citrus. Anaerobic naturals.',['p:anaerobicnatural']],
   ['Rambutan','Juicy and floral, close to lychee. Washed and honey Geishas.',['v:geisha']],
   ['Longan','Sweet and musky, a deeper lychee. Naturals and honeys.',['p:honey']],
   ['Feijoa','Perfumed, tangy and minty-sweet. Experimental fermentations.',['p:yeast']],
   ['Maracuya','Intense, sour-sweet passion fruit, as Latin American cuppers call it. Colombian anaerobics.',['p:anaerobic']],
   ['Tropical punch','A blend of ripe tropical fruit juices. Co-ferments and thermal shock lots.',['p:coferment']],
   ['Piña colada','Pineapple and coconut, creamy and sweet. Anaerobic naturals.',['p:anaerobicnatural']],
   ['Acerola','Small, sharp red tropical cherry. Bright Brazilian and Colombian naturals.',['p:natural']]]},
  {n:'Stone fruit',c:'#F97316',d:'Soft, juicy fruit with a pit. Floral washed coffees, Geishas and good honeys.',k:[
   ['Peach','Soft, floral stone fruit. Typical of Geisha and washed Ethiopians.',['v:geisha','p:washed']],
   ['Nectarine','Juicy stone fruit with a bright skin. Washed Ethiopians and Geishas.',['v:geisha']],
   ['Apricot','Soft, tangy stone fruit. Washed Ethiopians and Central Americans.',['p:washed']],
   ['Plum','Dark, juicy stone fruit. Naturals and fuller washed coffees.',['p:natural']],
   ['Cherry','Red cherry, from fresh to cola-like. Common in Central and South American coffees.',['v:bourbon']],
   ['White peach','Delicate, perfumed and very sweet. Washed Geishas and Ethiopians.',['v:geisha']],
   ['Yellow peach','Ripe, round and juicy. Honeys and washed Central Americans.',['p:honey']],
   ['Black cherry','Dark, rich and sweet. Naturals and fuller Bourbons.',['v:bourbon']],
   ['Sour cherry','Tart, red and juicy. Bright washed Kenyans and Colombians.',['v:sl28']],
   ['Greengage','Sweet, honeyed green plum. Washed Rwandans and Burundians.',['v:jackson']],
   ['Mirabelle','Small, golden and honey-sweet plum. Yellow Bourbons and honeys.',['v:yellowbourbon']]]},
  {n:'Orchard and vine',d:'Apples, pears, grapes and melons: crisp, juicy and clean.',k:[
   ['Pomegranate','Tart, juicy and tannic red fruit. Typical of bright Kenyan and Rwandan coffees.',['v:sl28']],
   ['Grape','Juicy, winey sweetness. Common in Kenyans and in naturals.',['p:natural']],
   ['Apple','Crisp malic acidity, like a fresh green or red apple. Classic in washed Central Americans.',['p:washed','v:caturra']],
   ['Pear','Delicate, sweet and juicy. Common in clean washed coffees.',['p:washed']],
   ['Melon','Light, juicy and fresh. Some washed Ethiopians and honeys.',['p:honey']],
   ['Watermelon','Light, juicy and sweet. Washed Colombians and Ethiopians.',['p:washed']],
   ['Red apple','Sweet, crisp apple. Washed Central Americans.',['p:washed']],
   ['Green apple','Tart, crisp malic acidity. Washed Colombians and Kenyans.',['p:washed']],
   ['Quince','Fragrant, honeyed orchard fruit. Honeys and Yemeni coffees.',['p:honey']],
   ['Persimmon','Soft, honeyed and lightly spiced. Naturals.',['p:natural']],
   ['Rhubarb','Tart, red and juicy. Bright washed coffees.',['p:washed']],
   ['Asian pear','Crisp, watery and lightly sweet. Clean washed coffees.',['p:washed']],
   ['Muscat grape','Floral, perfumed white grape. Washed Geishas and Ethiopians.',['v:geisha']],
   ['Concord grape','Dark, grapey and jammy, like grape jelly. Naturals.',['p:natural']],
   ['Honeydew','Pale, sweet and juicy melon. Washed Ethiopians and honeys.',['p:honey']],
   ['Cantaloupe','Ripe, orange and musky-sweet melon. Honeys and naturals.',['p:honey']]]},
  {n:'Citrus fruit',d:'Bright, zesty acidity. Mostly citric acid, at its clearest in light, washed coffees.',k:[
   ['Grapefruit','Tart and a little bitter. Kenyans and some Ethiopians.',['p:doublewashed']],
   ['Orange','Sweet citrus, from juice to marmalade. Common in washed Latin American coffees.',['p:washed']],
   ['Lemon','Sharp, clean citrus. Washed Ethiopians, especially Yirgacheffe.',['p:washed','v:landrace']],
   ['Lime','Zesty and green. Some washed East African and Colombian coffees.',['p:washed']],
   ['Mandarin','Sweet, soft citrus. Washed Central and South American coffees.',['p:washed']],
   ['Bergamot','Floral, perfumed citrus, as in Earl Grey. Geisha and washed Ethiopians.',['v:geisha']],
   ['Tangerine','Sweet, bright orange citrus. Washed Colombians and Ethiopians.',['p:washed']],
   ['Blood orange','Orange with a red-berry edge. Washed Kenyans and Ethiopians.',['p:washed']],
   ['Yuzu','Fragrant, sharp and floral citrus. Washed Geishas and Ethiopians.',['v:geisha']],
   ['Kumquat','Tart peel and sweet flesh at once. Washed Central Americans.',['p:washed']],
   ['Pomelo','Mild, sweet grapefruit. Light washed coffees.',['p:washed']]]}]},
 {n:'Sour/Fermented',c:'#D3A043',d:'Sourness and fermentation. Pleasant and winey in balance, a defect when it dominates.',k:[
  {n:'Sour',d:'Acids you taste on their own. Fine in small amounts; too much means under-extraction or a defect.',k:[
   ['Sour aromatics','A sharp, sour smell, often from over-fermented or under-extracted coffee.',['k:Acidity']],
   ['Acetic acid','Vinegar-like. A little adds sparkle; a lot is a fermentation defect.',['k:Fermentation']],
   ['Butyric acid','Like parmesan or sour milk. Almost always a fermentation defect.',['k:Defects']],
   ['Isovaleric acid','Sweaty, cheesy and sour. A sign of over-fermentation.',['k:Defects']],
   ['Citric acid','Clean citrus sourness, the main acid in bright washed coffees.',['k:Acidity']],
   ['Malic acid','Green-apple sourness. Common in high-grown Central American coffees.',['k:Acidity']]]},
  {n:'Alcohol/Fermented',d:'Boozy, winey and ripe. Typical of naturals and experimental fermentations.',k:[
   ['Winey','Like red wine: fruity, a little tannic. Naturals and long fermentations.',['p:natural','k:Ferment and boozy']],
   ['Whiskey','Boozy and oaky. Barrel-aged and some anaerobic coffees.',['p:barrelaged']],
   ['Fermented','Funky, yeasty and ripe. Anaerobic, yeast and co-fermented coffees lean this way.',['p:anaerobic','k:Fermentation']],
   ['Overripe','Fruit past its best, close to rotting. Too-ripe cherries or uneven drying.',['k:Selective picking']],
   ['Rum','Dark, sweet and boozy. Anaerobic and rum-barrel-aged coffees.',['p:anaerobic','p:barrelaged']],
   ['Red wine','Dark fruit with some grip and tannin. Naturals and carbonic maceration.',['p:natural','p:carbonic']],
   ['White wine','Crisp, juicy acidity like a dry white: grape, green apple, a little floral. Bright washed and anaerobic washed coffees.',['p:washed','p:anaerobicwashed']],
   ['Sparkling wine','Lively, crisp and fizzy-tasting acidity, like champagne. Kenyans and bright anaerobic washed lots.',['p:doublewashed','p:anaerobicwashed']],
   ['Rosé','Light red fruit with a dry, juicy finish. Some honeys and carbonic coffees.',['p:redhoney','p:carbonic']],
   ['Cider','Fermented apple: tart, juicy and a little funky. Some naturals and yeast-fermented coffees.',['p:yeast','p:natural']],
   ['Brandy','Warm, dried-fruit spirit. Long natural fermentations and barrel-aged lots.',['p:extended','p:barrelaged']],
   ['Port','Sweet, fortified dark fruit. Anaerobic naturals and barrel-aged lots.',['p:barrelaged']],
   ['Liqueur','Sweet, boozy fruit. Anaerobic naturals and co-ferments.',['p:anaerobicnatural']]]}]},
 {n:'Green/Vegetative',c:'#678C4C',d:'Plant and vegetable notes. Usually from under-ripe cherries, under-roasting or under-extraction.',k:[
  {n:'Raw and beany',d:'Raw, oily and bean-like. Usually a sign of a light or underdeveloped roast.',k:[
   ['Olive oil','Smooth, slightly green and oily. Some naturals and lighter roasts.',[]],
   ['Raw','Like raw beans or nuts. Very light or underdeveloped roasts.',['k:Underdeveloped']],
   ['Beany','Raw bean, like a pulse. Roasts that did not develop enough.',['k:Development time']]]},
  {n:'Green/Vegetative',d:'Fresh or cooked green plants. A hint is lively; a lot reads as unripe.',k:[
   ['Under-ripe','Green, astringent and sharp. Unripe cherries in the lot.',['k:Selective picking']],
   ['Peapod','Green, sweet and beany. A classic sign of underdeveloped roasts.',['k:Underdeveloped']],
   ['Fresh','Fresh-cut green, like crushed leaves. Light roasts.',[]],
   ['Dark green','Cooked greens, like spinach. Under-roasting or old green coffee.',[]],
   ['Vegetative','Vegetable-like, from celery to cooked veg. Underdeveloped roasts.',['k:Underdeveloped']],
   ['Hay-like','Dry grass and straw. Old or poorly stored green coffee.',['k:Crop year']],
   ['Herb-like','Fresh herbs like basil or mint. Some Ethiopians and Kenyans.',[]],
   ['Lemongrass','Bright, citrusy herb. Geishas and washed Ethiopians.',['v:geisha']],
   ['Mint','Cool and fresh. Some Ethiopians and Kenyans.',[]]]}]},
 {n:'Other',c:'#6C8DA0',d:'Papery, musty and chemical notes. Mostly defects from storage, roasting or water.',k:[
  {n:'Papery/Musty',d:'Stale, damp and dusty. Usually from storage, packaging or the filter.',k:[
   ['Stale','Flat and dull. Coffee roasted too long ago or ground too early.',['k:Resting']],
   ['Cardboard','Wet cardboard. Old coffee, or an unrinsed paper filter.',[]],
   ['Papery','Like paper. Unrinsed filters and stale coffee.',[]],
   ['Woody','Dry wood. Old green coffee or past-crop beans.',['k:Crop year']],
   ['Moldy/Damp','Damp cellar. Coffee that got wet in storage.',['k:Moisture content']],
   ['Musty/Dusty','Dusty attic. Old or badly stored coffee.',['k:Hermetic bags']],
   ['Musty/Earthy','Damp earth. Wet-hulled Indonesian coffees and monsooned coffee.',['p:wethulled','p:monsooned']],
   ['Animalic','Leathery, farmyard. Some heavy naturals and wet-hulled coffees.',['p:wethulled']],
   ['Meaty/Brothy','Savoury, like stock. Rare; heavy fermentation or old coffee.',[]],
   ['Phenolic','Like disinfectant or plasters. A serious defect, often from chlorinated water.',['k:Defects']]]},
  {n:'Chemical',d:'Tastes that do not belong in the cup. Usually a defect or contamination.',k:[
   ['Bitter','A harsh, lingering bitterness. Over-extraction or very dark roasts.',['k:Extraction yield']],
   ['Salty','Salty, often with a flat finish. Hard water or over-extraction.',['k:Water hardness']],
   ['Medicinal','Like cough syrup or iodine. A defect, sometimes from processing.',['k:Defects']],
   ['Petroleum','Like diesel. Contamination in transport or storage.',['k:Defects']],
   ['Skunky','Pungent, like a skunk. A defect from spoiled cherries.',['k:Defects']],
   ['Rubber','Burnt rubber. Common in Robusta and very dark roasts.',['v:robusta']]]}]},
 {n:'Roasted',c:'#8B5A3C',d:'Flavours made by the roast itself. Grow stronger the darker the roast.',k:[
  {n:'Tobacco',d:'Dry, aromatic leaf. Medium-dark roasts, aged coffees and some Indonesians.',k:[
   ['Pipe tobacco','Sweet, aromatic tobacco. Medium-dark roasts and aged coffees.',['p:aged']],
   ['Tobacco','Dry tobacco leaf. Darker roasts and some Indonesian coffees.',[]],
   ['Cigar box','Cedar and dry tobacco. Aged and darker-roasted coffees.',['p:aged']]]},
  {n:'Burnt',d:'Carbonised, smoky notes from dark roasting. Pleasant when light, harsh when strong.',k:[
   ['Acrid','Sharp, burnt and stinging. Scorched or very dark roasts.',['k:Light, medium and dark roast']],
   ['Ashy','Like an ashtray. Very dark roasts.',['k:Second crack']],
   ['Smoky','Wood smoke. Dark roasts.',['k:Second crack']],
   ['Brown roast','Classic roasted coffee and toast. Medium to dark roasts.',['k:Maillard reaction']]]},
  {n:'Cereal',d:'Grainy, toasty sweetness from the early stages of roasting.',k:[
   ['Grain','Toasted grain or bread crust. Lighter roasts.',['k:Maillard reaction']],
   ['Malt','Malted barley, sweet and toasty. Common in Brazilian and medium roasts.',['p:pulpednatural']],
   ['Toast','Toasted bread. Medium roasts.',['k:Maillard reaction']],
   ['Biscuit','Sweet, buttery baked dough. Brazilians and medium roasts.',['p:pulpednatural']]]}]},
 {n:'Spices',c:'#9A4655',d:'Warm and pungent spice. From the variety, the origin or the roast.',k:[
  {n:'Peppery',d:'Sharp, hot spice that tingles on the tongue.',k:[
   ['Pungent','Sharp and spicy in the nose. Some Indonesian coffees.',[]],
   ['Pepper','Black pepper heat. Some Ethiopians, Rwandans and darker roasts.',[]],
   ['Pink peppercorn','Fruity, gentle pepper. Some Rwandan, Burundian and Ethiopian coffees.',[]],
   ['Ginger','Warm, zesty heat. Some Kenyan and co-fermented coffees.',['p:coferment']]]},
  {n:'Brown spice',d:'Baking spices. Often in Central Americans and medium roasts.',k:[
   ['Anise','Liquorice-like sweetness. Some Ethiopian and Yemeni coffees.',['v:yemenia']],
   ['Nutmeg','Warm and woody spice. Medium roasts.',[]],
   ['Cinnamon','Sweet, warm spice. Central Americans and some co-fermented coffees.',['p:coferment']],
   ['Clove','Warm, numbing spice. Some Indonesian and Indian coffees.',['p:monsooned']],
   ['Cardamom','Fragrant, cool and resinous. The spice in Arabic coffee, and a note in some Yemeni lots.',['v:yemenia']],
   ['Allspice','Clove, cinnamon and pepper together. Some Yemeni and Indian coffees.',['v:yemenia']],
   ['Star anise','Sweet liquorice spice. Some anaerobics and Ethiopians.',['p:anaerobic']]]}]},
 {n:'Nutty/Cocoa',c:'#7B5842',d:'Nuts and chocolate. The comforting base of medium roasts and many Brazilian and Central American coffees.',k:[
  {n:'Nutty',d:'Roasted nuts. Brazilian and pulped natural coffees, and medium roasts.',k:[
   ['Peanuts','Roasted peanut. Brazilian coffees and darker roasts.',['p:pulpednatural']],
   ['Hazelnut','Sweet, toasty nut. Central Americans and medium roasts.',[]],
   ['Almond','Delicate, sweet nut, like marzipan. Lighter roasts and washed coffees.',['p:washed']],
   ['Walnut','Woody, slightly bitter nut. Medium-dark roasts.',[]],
   ['Pecan','Sweet, buttery nut. Central Americans and medium roasts.',[]],
   ['Macadamia','Creamy, rich nut. Some Brazilian and Hawaiian coffees.',['v:kona']],
   ['Cashew','Soft, buttery and mild. Brazils and pulped naturals.',['p:pulpednatural']],
   ['Pistachio','Green, sweet and nutty. Some Ethiopians and honeys.',['p:honey']]]},
  {n:'Cocoa',d:'Chocolate, from milk to dark. Builds with the roast and with body.',k:[
   ['Milk chocolate','Creamy, sweet chocolate. Brazilians, Colombians and medium roasts.',['k:Body']],
   ['Chocolate','Classic chocolate: sweet with a little bitterness. Medium roasts.',['k:Body']],
   ['Dark chocolate','Bittersweet cocoa. Fuller coffees and darker roasts.',['k:Light, medium and dark roast']],
   ['Cocoa nib','Bitter, roasty raw cocoa. Darker roasts and fuller coffees.',[]],
   ['Cacao','Raw, fruity chocolate. Naturals from Central and South America.',['p:natural']],
   ['White chocolate','Creamy, milky sweetness. Sweet honeys and pulped naturals.',['p:pulpednatural']],
   ['Cocoa powder','Dry, dusty, bittersweet chocolate. Brazils and darker roasts.',['p:pulpednatural']]]}]},
 {n:'Sweet',c:'#D07B3D',d:'Sugar, caramel and vanilla. The sweetness of ripe fruit and good roasting.',k:[
  {n:'Brown sugar',d:'Cooked sugars, made as the roast caramelises.',k:[
   ['Molasses','Dark, slightly bitter sugar. Fuller and darker coffees.',['k:Caramelisation']],
   ['Maple syrup','Woody, rich syrup. Honey and pulped natural coffees.',['p:honey']],
   ['Caramelized','Caramel and toffee. Medium roasts.',['k:Caramelisation']],
   ['Honey','Floral, rounded sweetness. Honey-process and many washed coffees.',['p:honey']],
   ['Toffee','Buttery cooked sugar. Medium roasts.',['k:Caramelisation']],
   ['Panela','Raw cane sugar, a little earthy. Colombian and Central American coffees.',[]],
   ['Caramel','Cooked sugar, warm and rich. Most well-developed coffees.',[]],
   ['Brown sugar','Soft, molasses-tinged sweetness. Central Americans and honeys.',['p:honey']],
   ['Cane sugar','Clean, light sweetness. Washed Colombians and Central Americans.',['p:washed']],
   ['Butterscotch','Buttery caramel. Pulped naturals and honeys.',['p:pulpednatural']],
   ['Dulce de leche','Milky caramel. Sweet Central and South Americans.',['p:honey']]]},
  {n:'Creamy',d:'Creamy, round sweetness.',k:[
   ['Vanilla','Creamy vanilla. Some Ethiopian and Central American coffees.',[]],
   ['Vanillin','Sweet, synthetic-leaning vanilla. Often in co-fermented or infused coffees.',['p:infused']],
   ['Custard','Eggy, creamy vanilla sweetness. Rich naturals and honeys.',['p:honey']],
   ['Butter','Rich, round and smooth. Brazils and pulped naturals.',['p:pulpednatural']],
   ['Cream','Soft, milky body. Honeys and pulped naturals.',['p:honey']]]},
  {n:'Candy',c:'#EC4899',d:'Sugary, sweet-shop sweetness, from general to very specific.',k:[
   ['Overall sweet','General sweetness without a specific note. A sign of ripe fruit and good extraction.',['k:Sweetness']],
   ['Sweet aromatics','Sweet-smelling, like candy or cake. Aroma more than taste.',['k:Fragrance and aroma']],
   ['Cotton candy','Light, airy spun sugar. Some washed and honey coffees.',['p:honey']],
   ['Bubblegum','Fruity, pink candy. Anaerobic and carbonic-maceration coffees.',['p:carbonic']],
   ['Marshmallow','Soft, vanilla-sugar sweetness. Sweet honeys and naturals.',['p:honey']],
   ['Nougat','Honey, nuts and soft sugar. Brazils and honeys.',['p:pulpednatural']],
   ['Candied fruit','Sugary, glacé fruit. Anaerobic naturals and co-ferments.',['p:anaerobicnatural']],
   ['Jelly beans','Chewy, fruity sugar in many flavours. Co-ferments and anaerobic naturals.',['p:coferment']],
   ['Gummy bears','Soft, fruity, chewy candy. Carbonic maceration and anaerobic lots.',['p:carbonic']],
   ['Fruit gums','Firm, glossy fruit candy. Anaerobic washed coffees.',['p:anaerobicwashed']],
   ['Hard candy','Clear, boiled-sugar sweetness. Sweet washed and honey coffees.',['p:honey']],
   ['Lollipop','Bright, fruity boiled sugar. Thermal shock and yeast lots.',['p:thermalshock']],
   ['Sour candy','Sweet with a sharp citric fizz. Lactic and bright anaerobic coffees.',['p:lactic']],
   ['Sherbet','Fizzy, sweet and tangy powder. Bright washed Kenyans and lactic lots.',['p:lactic']],
   ['Rock candy','Crystalline, clean sugar. Very clean washed coffees.',['p:washed']],
   ['Licorice','Dark, sweet and aniseed. Wet-hulled and aged coffees.',['p:wethulled']],
   ['Candied ginger','Sugary heat. Some Yemeni and spiced naturals.',['v:yemenia']],
   ['Candied orange peel','Sweet, bitter-edged citrus. Washed Ethiopians and honeys.',['p:honey']],
   ['Caramel apple','Toffee over tart apple. Washed Central Americans.',['p:washed']],
   ['Fruit punch','Sweet, mixed red fruit drink. Co-ferments and anaerobics.',['p:coferment']]]},
  {n:'Drinks',d:'Soft drinks and juices: sweetness with a lift of acidity, often a little spice or sparkle.',k:[
   ['Ginger ale','Sweet and lightly spicy with a crisp, fizzy-tasting finish. Some Kenyans, honeys and co-fermented lots.',['p:honey','p:coferment']],
   ['Cola','Dark sugar, a little spice and citrus. Fuller Central and South American coffees.',['v:bourbon','p:pulpednatural']],
   ['Cherry cola','Red cherry over cola sweetness. Bourbons and red honeys.',['v:bourbon','p:redhoney']],
   ['Root beer','Sweet, herbal and a little like liquorice. Some naturals and anaerobics.',['p:anaerobic']],
   ['Cream soda','Vanilla sweetness with a light, creamy feel. Sweet honeys and naturals.',['p:honey']],
   ['Lemonade','Sweet and sour lemon. Bright washed East African coffees.',['p:washed']],
   ['Orange juice','Sweet, juicy citrus. Washed Latin American coffees.',['p:washed']],
   ['Grape juice','Sweet, dark grape. Naturals and Kenyans.',['p:natural','v:sl28']],
   ['Kombucha','Tart, fizzy and fermented tea. Yeast and anaerobic coffees.',['p:yeast','p:anaerobic']],
   ['Tonic water','Bitter-sweet and crisp, with a clean finish. Some washed and anaerobic washed lots.',['p:anaerobicwashed']],
   ['Sangria','Red wine, fruit and spice. Carbonic and long natural fermentations.',['p:carbonic','p:extended']],
   ['Pink lemonade','Sweet, tart and berried. Washed Colombians and bright honeys.',['p:honey']],
   ['Passion fruit soda','Fizzy and tropical. Anaerobic and thermal shock lots.',['p:thermalshock']],
   ['Hibiscus tea','Tart, red and floral. Bright washed Ethiopians.',['p:washed']],
   ['Mulled wine','Red wine with warm spice. Barrel-aged and long-fermented coffees.',['p:barrelaged']],
   ['Cocktail cherry','Sweet, almond-scented red cherry. Anaerobic naturals.',['p:anaerobicnatural']]]},
  {n:'Desserts',d:'Baked and sweet-shop flavours: sugar, fruit and fat together, as roasters describe whole impressions.',k:[
   ['Apple pie','Baked apple, cinnamon and pastry. Washed Central Americans at medium roast.',['v:caturra','p:washed']],
   ['Brownie','Rich, fudgy chocolate. Brazilians and fuller medium roasts.',['p:pulpednatural']],
   ['Cheesecake','Creamy, sweet and a little tangy. Lactic-fermented coffees and sweet honeys.',['p:lactic']],
   ['Key lime pie','Tart lime over sweet cream. Bright washed and lactic coffees.',['p:washed','p:lactic']],
   ['Black Forest cake','Chocolate, cherry and cream. Naturals and fuller bourbons.',['p:natural','v:bourbon']],
   ['Baklava','Honey, nuts and pastry. Yemeni and sweet natural coffees.',['v:yemenia','p:natural']],
   ['Turkish delight','Rose-scented, sugary sweetness. Some Ethiopians and anaerobic lots.',['v:landrace','p:anaerobic']],
   ['Marmalade','Bittersweet cooked orange. Washed coffees with sweet citrus.',['p:washed']],
   ['Jam','Cooked, concentrated fruit. Naturals.',['p:natural']],
   ['Praline','Caramelised nuts. Brazils and Central Americans.',['p:pulpednatural']],
   ['Marzipan','Sweet almond paste. Some Yemeni and honey lots.',['p:honey']],
   ['Crème brûlée','Vanilla custard under burnt sugar. Sweet Geishas and honeys.',['p:honey']],
   ['Tiramisu','Coffee, cocoa and cream. Rich, sweet naturals.',['p:natural']],
   ['Banana bread','Warm, ripe banana and baked sugar. Naturals and anaerobic naturals.',['p:natural']],
   ['Carrot cake','Spiced, moist and sweet. Medium-roast naturals.',['p:natural']],
   ['Lemon tart','Buttery pastry with bright lemon. Washed Kenyans and Ethiopians.',['p:washed']],
   ['Panna cotta','Silky cream and vanilla. Sweet honeys.',['p:honey']],
   ['Pavlova','Crisp meringue, cream and red fruit. Bright, sweet naturals.',['p:natural']],
   ['Strawberry shortcake','Sweet berries and cream. Anaerobic naturals.',['p:anaerobicnatural']],
   ['Mango sticky rice','Ripe mango with sweet coconut cream. Anaerobic and co-fermented lots.',['p:coferment']],
   ['Churros','Fried dough, cinnamon and sugar. Brazils and pulped naturals.',['p:pulpednatural']],
   ['Flan','Caramel and set custard. Honeys and pulped naturals.',['p:pulpednatural']]]}]},
 {n:'Floral',c:'#B4688F',d:'Flowers and tea. Delicate notes that need light roasting and careful brewing.',k:[
  {n:'Tea-like',d:'Tea flavours and a light, tea-like body. Washed Ethiopians, Kenyans and Geisha.',k:[
   ['Black tea','Tea-like body and gentle tannin. Washed Ethiopians and Kenyans.',['p:washed']],
   ['Earl Grey','Black tea with bergamot: floral citrus. Washed Ethiopians and some Geisha.',['v:geisha']],
   ['Green tea','Fresh, grassy and gently astringent. Light, washed coffees.',['p:washed']],
   ['Oolong','Toasty-floral tea with a honeyed finish. Some Geisha and washed Panamas.',['v:geisha']],
   ['White tea','Very delicate, sweet and floral tea. Light, washed Geisha and Ethiopians.',['v:geisha','p:washed']],
   ['Jasmine tea','Green tea scented with jasmine: floral and clean. Washed Ethiopians and Geisha.',['v:geisha','v:landrace']],
   ['Iced tea','Light, sweet and refreshing, with a soft tannin. Clean washed and honey coffees as they cool.',['p:washed','p:honey']],
   ['Peach iced tea','Sweet stone fruit over light tea. Washed Ethiopians, Geisha and many light honeys.',['v:geisha','p:honey']],
   ['Lemon iced tea','Citrus over light tea, sweet and crisp. Washed East African coffees.',['p:washed']],
   ['Rooibos','Red bush tea: sweet, woody and a little honeyed. Some naturals and honeys.',['p:honey']],
   ['Darjeeling','Light, muscatel black tea. Washed Ethiopians and Geishas.',['v:geisha']],
   ['Matcha','Grassy, sweet and umami green tea. Some washed Ethiopians and Geishas.',['v:geisha']],
   ['Hojicha','Roasted green tea: toasty and sweet. Washed coffees at medium roast.',['p:washed']],
   ['Genmaicha','Green tea with toasted rice. Clean washed coffees.',['p:washed']],
   ['Chai','Black tea with warm spice. Spiced naturals and Yemeni coffees.',['v:yemenia']],
   ['Lapsang souchong','Smoky black tea. Some wet-hulled and darker roasts.',['p:wethulled']],
   ['Assam','Malty, strong black tea. Fuller washed coffees.',['p:washed']]]},
  {n:'Floral',d:'Fragrant flowers. Geisha and washed Ethiopians are the classic examples.',k:[
   ['Chamomile','Gentle, herbal and honeyed. Some Ethiopian and Colombian coffees.',[]],
   ['Rose','Rose petal and rose water. Some Ethiopians and anaerobic lots.',['p:anaerobic']],
   ['Jasmine','Perfumed white flowers. The hallmark of Geisha and washed Ethiopians.',['v:geisha','p:washed']],
   ['Orange blossom','Sweet, perfumed citrus flower. Washed Ethiopians and Geisha.',['v:geisha']],
   ['Elderflower','Delicate, sweet and floral. Light washed coffees.',['p:washed']],
   ['Lavender','Herbal and floral. Rare; some Ethiopian and anaerobic coffees.',[]],
   ['Hibiscus','Tart, floral and red, like hibiscus tea. Kenyan and some natural coffees.',['p:natural']],
   ['Honeysuckle','Sweet, nectar-like flower. Washed Ethiopians, Geisha and light honeys.',['v:geisha','p:whitehoney']],
   ['Coffee blossom','The coffee plant\u2019s own white flower, jasmine-like and sweet. Washed Ethiopians and Geisha.',['v:landrace','v:geisha']],
   ['Lilac','Soft, powdery spring flower. Some washed Ethiopian and Panamanian lots.',['p:washed']],
   ['Violet','Perfumed and a little powdery, like violet sweets. Some Kenyans and naturals.',['v:sl28','p:natural']],
   ['Magnolia','Creamy, lemony white flower. Geisha and washed Ethiopians.',['v:geisha']],
   ['Gardenia','Rich, heady white flower. Some Geisha and anaerobic washed lots.',['v:geisha','p:anaerobicwashed']],
   ['Lily','Fresh, sweet and green-floral. Light washed coffees.',['p:washed']],
   ['Peony','Light, rosy and fresh. Some Ethiopian and Colombian lots.',[]],
   ['Geranium','Leafy, rose-like and a little green. Some Ethiopians and Kenyans.',['v:landrace']],
   ['Lemon blossom','Bright, zesty flower. Washed Ethiopians, especially Yirgacheffe.',['v:landrace','p:washed']],
   ['Frangipani','Creamy, tropical blossom. Washed Geishas.',['v:geisha']],
   ['Osmanthus','Apricot-scented blossom. Washed Ethiopians and Sidra.',['v:sidra']],
   ['Ylang-ylang','Heady, sweet tropical flower. Geisha and Ethiopian landraces.',['v:landrace']],
   ['Tuberose','Rich, creamy white flower. Anaerobic washed Geishas.',['p:anaerobicwashed']],
   ['Acacia','Light, honeyed blossom. White honeys.',['p:whitehoney']],
   ['Cherry blossom','Faint, sweet and powdery. Washed Geishas and Ethiopians.',['p:washed']]]}]}
];

/* ================= ROASTERS ================= */
// Specialty roasters Scan recognises by name, wherever the name sits on the bag (or in its web address).
// 'Name|alias|alias': aliases catch the short form a bag or logo often uses.
const ROASTERS=[
 // Nordics
 'Tim Wendelboe|wendelboe','La Cabra','Coffee Collective','Prolog Coffee','April Coffee Roasters|april coffee','Andersen & Maillard','Drop Coffee','Koppi','Morgon Coffee Roasters|morgon coffee','Da Matteo','Johan & Nyström|johan & nystrom|johan och nystrom','Kaffa Roastery','Fuglen','Supreme Roastwork','Talor & Jørgen|talor & jorgen|talor og jorgen','Solberg & Hansen','Kaffebrenneriet','Good Life Coffee','Story Coffee','Kalle Freese',
 // UK and Ireland
 'Square Mile Coffee Roasters|square mile coffee|square mile','Origin Coffee|origin coffee roasters','Workshop Coffee','Caravan Coffee Roasters|caravan coffee','Ozone Coffee','Dark Arts Coffee','Climpson & Sons|climpson and sons','Union Hand-Roasted|union coffee','Extract Coffee Roasters|extract coffee','Dark Woods Coffee','Clifton Coffee','Has Bean|hasbean','Colonna Coffee|colonna','Rave Coffee','Assembly Coffee','Round Hill Roastery|round hill','Crankhouse Coffee','Girls Who Grind','Dear Green Coffee','Curve Coffee','Plot Roasting','Sweven Coffee','Manumit Coffee','Obadiah Coffee','Cast Iron Coffee','3FE|third floor espresso','Roasted Brown','Full Circle Roasters','Steampunk Coffee','Pact Coffee','Grind Coffee',
 // Europe
 'The Barn|the barn coffee roasters|barn coffee','Bonanza Coffee|bonanza coffee roasters','Five Elephant|fiveelephant','JB Kaffee','Father Carpenter','Elbgold','19grams','Machhörndl|machhorndl','Fjord Coffee','Friedhats','White Label Coffee','Man Met Bril','Manhattan Coffee Roasters|manhattan coffee','DAK Coffee Roasters|dak coffee','Rum Baba','Nomad Coffee','Right Side Coffee','Hola Coffee','Syra Coffee','Puchero Coffee','Satan\'s Coffee Corner','Three Marks Coffee','Gardelli Specialty Coffees|gardelli','Ditta Artigianale','His Majesty the Barista','Orsonero','Lot Sixty One|lot61','Bocca Coffee','Coffee Circle','Belleville Brûlerie|belleville brulerie','Café Lomi|cafe lomi','Terres de Café|terres de cafe','KB Coffee Roasters','Hexagone Café|hexagone cafe','Kawa Coffee','Tanat Coffee','Nuance Café|nuance cafe','Coutume Café|coutume','Mok Coffee','OR Coffee','Hayb Coffee|hayb','Coffeelab|coffee lab poland','Audun Coffee','Doubleshot','Candycane Coffee','Fragments Coffee','Vienna Coffee Company','Kaffeefabrik','Balthasar Kaffee','Gota Coffee','Collective Coffee','Kaffeine','Röstbar|rostbar',
 // North America
 'Onyx Coffee Lab|onyx coffee','Sey Coffee|sey','Counter Culture Coffee|counter culture','Intelligentsia','Stumptown Coffee Roasters|stumptown','Blue Bottle Coffee|blue bottle','George Howell Coffee|george howell','Heart Coffee Roasters|heart coffee','Coava Coffee|coava','Sightglass Coffee|sightglass','Ritual Coffee Roasters|ritual coffee','Verve Coffee Roasters|verve coffee','Passenger Coffee','Black & White Coffee Roasters|black & white coffee|black and white coffee','Methodical Coffee','Madcap Coffee|madcap','Olympia Coffee','Little Wolf Coffee','Prodigal Coffee','Perc Coffee','Greater Goods Coffee','Equator Coffees','Partners Coffee','Devoción|devocion','Variety Coffee Roasters','Corvus Coffee','Wonderstate Coffee','Brandywine Coffee Roasters|brandywine coffee','Dogwood Coffee','Huckleberry Roasters','Ruby Coffee Roasters|ruby coffee','Tandem Coffee','Proud Mary Coffee|proud mary','Kuma Coffee','Vibrant Coffee','Archetype Coffee','Hydrangea Coffee','Moonwake Coffee','Picky Chemist','Flower Child Coffee','Rose Coffee','Luminous Coffee','Botz Coffee','DAK','Pilot Coffee Roasters|pilot coffee','Phil & Sebastian|phil and sebastian','49th Parallel','Rogue Wave Coffee','Subtext Coffee','De Mello Palheta|de mello','Detour Coffee','September Coffee','Monogram Coffee','Elm Coffee Roasters|elm coffee','Bird Rock Coffee','Klatch Coffee','Temple Coffee','Philz Coffee','Peet\'s Coffee|peets coffee','La Colombe','Joe Coffee','Café Grumpy|cafe grumpy','Parlor Coffee','Gimme! Coffee|gimme coffee','Ceremony Coffee','Vigilante Coffee','Panther Coffee','Messenger Coffee','Sweet Bloom Coffee|sweet bloom','Cat & Cloud|cat and cloud','Mostra Coffee','Dayglow','Apollon\'s Gold|apollons gold','Hatch Coffee','Revolver Coffee','Nemesis Coffee','Pirates of Coffee','Café Imports|cafe imports',
 // Asia and Oceania
 'Glitch Coffee|glitch coffee & roasters','Onibus Coffee','Leaves Coffee','Kurasu','Unlimited Coffee Roasters|unlimited coffee','Light Up Coffee','Maruyama Coffee','Switch Coffee Tokyo','Lilo Coffee Roasters|lilo coffee','Weekenders Coffee','Single O','Fritz Coffee Company|fritz coffee','Coffee Libre','Momos Coffee','Anthracite Coffee','Center Coffee','Namusairo','Seesaw Coffee','Simple Kaffa','% Arabica|arabica kyoto','Common Man Coffee Roasters|common man coffee','Nylon Coffee Roasters|nylon coffee','PPP Coffee','Tiong Hoe','Market Lane Coffee|market lane','Ona Coffee','Seven Seeds','Small Batch Roasting|small batch coffee','Axil Coffee Roasters|axil coffee','Code Black Coffee','Toby\'s Estate|tobys estate','Allpress Espresso|allpress','Coffee Supreme','Flight Coffee','Patricia Coffee Brewers','St Ali|st. ali','Industry Beans','Proud Mary','Rumble Coffee','Sample Coffee','Mecca Coffee','Artificer Coffee','Wide Open Road','Gridlock Coffee','Kokako','Ozone Coffee Roasters NZ','Eight Ounce Coffee','Nomadic Coffee','Blue Tokai','Subko','Third Wave Coffee',
 // Producers who roast
 'Ninety Plus|ninety plus coffee|90+ coffee',
 // Middle East and Africa
 'Spirit Hub|spirithub|spirit hub roastery','Brew92|brew 92','Camel Step','Archers Coffee|archers','Elixir Bunn','Half Million','Barn\'s|barns cafe','Medd Café|medd cafe','Raw Coffee Company|raw coffee','Seven Fortunes Coffee Roasters|seven fortunes','Boon Coffee','Nightjar Coffee','Specialty Batch','Kava Coffee Roasters','Il Caffè di Roma','Coffee Architecture','Cupagahwa','Rumble Coffee Kuwait','Kayan Coffee','Golden Ratio Coffee','Bloom Coffee Roasters','Origin Roasters','Sumo Coffee','Coffee Island','Taf Coffee','Mi Kafe','Truth Coffee','Rosetta Roastery','Origin Coffee Roasting','Deluxe Coffeeworks','Bean There Coffee','Tomoca'
];
// Where each of those roasters is based (its country's flag code), by its first name above. Ones we aren't sure of are
// left out; you set those on the roastery's page.
const ROASTER_HOME=(()=>{const m={};`dk:La Cabra,Coffee Collective,Prolog Coffee,April Coffee Roasters,Andersen & Maillard
no:Tim Wendelboe,Fuglen,Supreme Roastwork,Talor & Jørgen,Solberg & Hansen,Kaffebrenneriet
se:Drop Coffee,Koppi,Morgon Coffee Roasters,Da Matteo,Johan & Nyström
fi:Kaffa Roastery,Good Life Coffee,Kalle Freese
gb:Square Mile Coffee Roasters,Origin Coffee,Workshop Coffee,Caravan Coffee Roasters,Ozone Coffee,Dark Arts Coffee,Climpson & Sons,Union Hand-Roasted,Extract Coffee Roasters,Dark Woods Coffee,Clifton Coffee,Has Bean,Colonna Coffee,Rave Coffee,Assembly Coffee,Round Hill Roastery,Crankhouse Coffee,Girls Who Grind,Dear Green Coffee,Curve Coffee,Plot Roasting,Sweven Coffee,Manumit Coffee,Obadiah Coffee,Steampunk Coffee,Pact Coffee,Grind Coffee
ie:3FE,Roasted Brown
de:The Barn,Bonanza Coffee,Five Elephant,JB Kaffee,Father Carpenter,Elbgold,19grams,Machhörndl,Fjord Coffee,Coffee Circle
nl:Friedhats,White Label Coffee,Man Met Bril,Manhattan Coffee Roasters,DAK Coffee Roasters,DAK,Lot Sixty One,Bocca Coffee
es:Nomad Coffee,Right Side Coffee,Hola Coffee,Syra Coffee,Puchero Coffee,Satan's Coffee Corner
it:Gardelli Specialty Coffees,Ditta Artigianale,Orsonero
fr:Belleville Brûlerie,Café Lomi,Terres de Café,KB Coffee Roasters,Hexagone Café,Kawa Coffee,Tanat Coffee,Coutume Café
be:Mok Coffee,OR Coffee
pl:Hayb Coffee,Coffeelab
cz:Doubleshot
at:Vienna Coffee Company,Kaffeefabrik,Balthasar Kaffee,Gota Coffee
us:Onyx Coffee Lab,Sey Coffee,Counter Culture Coffee,Intelligentsia,Stumptown Coffee Roasters,Blue Bottle Coffee,George Howell Coffee,Heart Coffee Roasters,Coava Coffee,Sightglass Coffee,Ritual Coffee Roasters,Verve Coffee Roasters,Passenger Coffee,Black & White Coffee Roasters,Methodical Coffee,Madcap Coffee,Olympia Coffee,Little Wolf Coffee,Prodigal Coffee,Perc Coffee,Greater Goods Coffee,Equator Coffees,Partners Coffee,Devoción,Variety Coffee Roasters,Corvus Coffee,Wonderstate Coffee,Brandywine Coffee Roasters,Dogwood Coffee,Huckleberry Roasters,Ruby Coffee Roasters,Tandem Coffee,Kuma Coffee,Vibrant Coffee,Archetype Coffee,Hydrangea Coffee,Moonwake Coffee,Picky Chemist,Flower Child Coffee,Elm Coffee Roasters,Bird Rock Coffee,Klatch Coffee,Temple Coffee,Philz Coffee,Peet's Coffee,La Colombe,Joe Coffee,Café Grumpy,Parlor Coffee,Gimme! Coffee,Ceremony Coffee,Vigilante Coffee,Panther Coffee,Messenger Coffee,Sweet Bloom Coffee,Cat & Cloud,Mostra Coffee,Dayglow,Café Imports
ca:Pilot Coffee Roasters,Phil & Sebastian,49th Parallel,Rogue Wave Coffee,Subtext Coffee,De Mello Palheta,Detour Coffee,September Coffee,Monogram Coffee,Hatch Coffee,Revolver Coffee,Nemesis Coffee,Pirates of Coffee
jp:Glitch Coffee,Onibus Coffee,Leaves Coffee,Kurasu,Unlimited Coffee Roasters,Light Up Coffee,Maruyama Coffee,Switch Coffee Tokyo,Lilo Coffee Roasters,Weekenders Coffee,% Arabica
kr:Fritz Coffee Company,Coffee Libre,Momos Coffee,Anthracite Coffee,Center Coffee,Namusairo
cn:Seesaw Coffee
tw:Simple Kaffa
sg:Common Man Coffee Roasters,Nylon Coffee Roasters,PPP Coffee,Tiong Hoe
au:Single O,Market Lane Coffee,Ona Coffee,Seven Seeds,Small Batch Roasting,Axil Coffee Roasters,Code Black Coffee,Toby's Estate,Patricia Coffee Brewers,St Ali,Industry Beans,Proud Mary,Rumble Coffee,Sample Coffee,Mecca Coffee,Artificer Coffee,Wide Open Road
nz:Allpress Espresso,Coffee Supreme,Flight Coffee,Kokako,Ozone Coffee Roasters NZ
in:Blue Tokai,Subko,Third Wave Coffee
om:Spirit Hub
pa:Ninety Plus
sa:Brew92,Camel Step,Archers Coffee,Elixir Bunn,Half Million,Barn's,Medd Café
ae:Raw Coffee Company,Seven Fortunes Coffee Roasters,Boon Coffee,Nightjar Coffee,Specialty Batch
kw:Rumble Coffee Kuwait
gr:Coffee Island,Taf Coffee
za:Truth Coffee,Rosetta Roastery,Origin Coffee Roasting,Deluxe Coffeeworks,Bean There Coffee
et:Tomoca`.split('\n').forEach(l=>{const [cc,ns]=l.split(/:(.*)/s);ns.split(',').forEach(n=>m[n]=cc)});return m})();

