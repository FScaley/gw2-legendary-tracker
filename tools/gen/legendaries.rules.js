// Decisions the generator cannot make by itself (tools/gen/legendaries.js). Every one was read on the item's wiki page.
// items: id or name -> { in, src, out } | { end, src } | { vendor: /name/, cost: /currency/ } | { ach: id } | { forge: /ingredient/ } + tg, free, alt, key, page
const WEAPON = { Axe: 'Axe', Dagger: 'Dagger', Mace: 'Mace', Pistol: 'Pistol', Scepter: 'Scepter', Sword: 'Sword', Focus: 'Focus', Shield: 'Shield', Torch: 'Torch', Warhorn: 'Warhorn', Greatsword: 'Greatsword', Hammer: 'Hammer', LongBow: 'Longbow', Rifle: 'Rifle', ShortBow: 'Short bow', Staff: 'Staff' };
const SLOT = { Helm: ['helm', 'Kask'], Shoulders: ['shoulders', 'Omuz'], Coat: ['coat', 'Göğüs'], Gloves: ['gloves', 'Eldiven'], Leggings: ['legs', 'Bacak'], Boots: ['boots', 'Bot'] };
const CLASS = ['Heavy', 'Medium', 'Light'], ci = it => CLASS.indexOf(it.details.weight_class), si = it => Object.keys(SLOT).indexOf(it.details.type);
const armorSet = (set, root, look, looks) => ({ set, root, match: it => it.type === 'Armor' && !!look(it.name),
  key: it => (looks.length > 1 ? looks.indexOf(look(it.name)) + '_' : '') + it.details.weight_class.toLowerCase() + '_' + SLOT[it.details.type][0],
  name: it => SLOT[it.details.type][1], sec: it => it.details.weight_class + (looks.length > 1 ? ' · ' + look(it.name) : ''),
  order: it => ci(it) * 100 + looks.indexOf(look(it.name)) * 10 + si(it) });
const weaponSet = (set, root, test) => ({ set, root, match: it => it.type === 'Weapon' && test(it.name), key: it => it.details.type.toLowerCase(), name: it => `${WEAPON[it.details.type]} (${it.name})`, order: it => Object.keys(WEAPON).indexOf(it.details.type) });
const GEN2 = ['Eureka', 'Shooshadoo', 'The HMS Divinity', 'Flames of War', 'Sharur', 'The Shining Blade', 'Claw of the Khan-Ur', 'The Binding of Ipos', 'Verdarach', 'Xiuquatl', 'Pharus', 'Exordium'];

// armor tiers (wiki: Triumphant Hero's armor, Mistforged Triumphant Hero's armor, Mistforged Glorious Hero's armor)
const WVW1 = "Triumphant Armor Box: WvW'de Triumphant Armor Reward Track'in (ya da WvW Exclusives) son ödülü, tur başına bir parça. Skin hesapta açıksa gerekmez";
const ticket = slot => [['WvW Skirmish Claim Ticket', { Coat: 350, Leggings: 260 }[slot] || 175], ['Memory of Battle', 250]];
const TIERS = [
  { set: 'wvw', of: [
    { re: /Mistforged/, prev: n => n.replace(/^(Sublime )?Mistforged /, ''), paid: ticket, firstSrc: WVW1, note: 'WvW rütbe 500', src: "Skirmish Supervisor'dan exotic sürümü yeter; o görünümü zaten yapıyorsan ya da skin açıksa gerekmez" },
    { re: /^Triumphant/, prev: n => n, paid: 'first', firstSrc: WVW1 } ] },
  { set: 'pvp', of: [{ re: /^Mistforged/, prev: n => RULE_ARDENT[n.replace(/^Mistforged Glorious Hero's /, '')], note: 'PvP rütbe 100', src: "Aynı slotun Ardent Glorious (ya da Glorious Hero's) skini açık olmalı; skin açıksa gerekmez" }] },
];
const RULE_ARDENT = new Proxy({}, { get: (_, piece) => 'Ardent Glorious ' + piece });

// The 18 ascended "Glorious Hero's" pieces, "Grandmaster ... Mark" recipes and so on: patterns are tried on "<Rarity> <name>"
module.exports = {
  // not targets of their own: a notice; the two Ancora and the three Selachimorpha come out of one container (extraRoots)
  skip: [95093, 105653, 106273, 106658, 105921, 106178],
  extraRoots: ['Aetheric Anchor', 'Selachimorpha Container'],
  idAlias: { 77302: 'cur:70' },   // the old Legendary Insight item -> the wallet currency
  alias: {},
  variantVendor: n => /Triumphant/.test(n) ? 'Skirmish Supervisor (WvW)' : 'Ascended Armor League Vendor (PvP, Hall of Memories)',
  items: {
    // --- containers that are the legendary
    'Aetheric Anchor': { forge: 0, alt: [105653, 106273], src: 'açınca Ancora Pax (staff) ve Ancora Bellum (spear) birlikte gelir' },
    'Selachimorpha Container': { in: [['Gift of the Survivors', 1], ['Gift of the People', 1], ['Gift of Castoran Mastery', 1], ['Agaleus (heavy)', 1]], alt: [106658, 105921, 106178], src: "Mystic Forge; Agaleus'un hangi ağırlığı olduğu fark etmez, üç ağırlık birden açılır" },
    105738: { in: [['Agaleus Container', 1]], alt: [106400, 105438], src: 'Agaleus Container açılınca bir ağırlık seçilir' },
    // --- one recipe of several
    'Transcendence': { forge: /^Gift of the Champion$/ }, 'Eternity': { forge: /^Sunrise$/ }, 'Orrax Contained': { forge: /^Salmon of Knowledge Backpiece$/, src: 'sırtlar yerine Remnant halleri de olur' },
    ...Object.fromEntries(GEN2.map(n => [n, { forge: /^Gift of Maguuma Mastery$/, src: 'Gift of Maguuma Mastery yerine Gift of Desert Mastery de olur' }])),
    // --- Eikasia: the first weight is the achievement's reward, the others are bought
    105171: { key: 'Eikasia, Mists-Grasper (heavy)', in: [['Eikasia, Mists-Grasper Choice', 1]], src: 'Bir ağırlık seçilir' },
    105293: { key: 'Eikasia, Mists-Grasper (medium)', in: [['Eikasia, Mists-Grasper Choice', 1]], src: 'Bir ağırlık seçilir' },
    105317: { key: 'Eikasia, Mists-Grasper (light)', in: [['Eikasia, Mists-Grasper Choice', 1]], src: 'Bir ağırlık seçilir' },
    'Eikasia, Mists-Grasper Choice': { free: [8826], in: [['Gift of Magical Prosperity', 1], ['Gift of Mighty Prosperity', 1], ['Icy Runestone', 200], ['Fractalline Spark', 1]], src: 'İlki bedava: Incursive Investigation ödülü. Sonraki ağırlıklar: Mist Stranger' },
    'Fractalline Spark': { ach: 8814 },
    "Prismatic Champion's Regalia": { ach: 5790 },
    // --- armor
    81476: { in: [['Coin', 20000], ["Grandmaster Tailor's Mark", 3], ['WvW Skirmish Claim Ticket', 175], ['Memory of Battle', 250]], src: 'Satıcı: Skirmish Supervisor (WvW); bedeli setin diğer kasklarıyla aynı' },
    'Mist Pendant': { vendor: /^Ascended Armor League Vendor/, src: 'Satıcı: Ascended Armor League Vendor (PvP). Skirmish Merchant (260 ticket + 250 Memory of Battle) ve fractal satıcısı da satar' },
    'Perfect Mist Core': { in: [['Mist Core Fragment', 4]], src: '4 Mist Core Fragment çift tıklanınca birleşir' },
    'Mist Core Fragment': { end: 'reward', tg: true, src: 'PvP League reward track: Glorious Armor Box içinden seçilir (sezon)' },
    "Recipe Book: Grandmaster Craftsman's Components": { vendor: /Skirmish Merchant/, src: 'Tarif. Skirmish Merchant (WvW); PvP League Vendor (10 ticket) ve BLING-9009 (10 Pristine Fractal Relic) da satar' },
    'Tome of Knowledge': { end: 'reward', src: 'PvP ve WvW reward track\'leri, günlük ödüller, hesap girişleri' },
    // --- common materials
    'Icy Runestone': { vendor: /^Rojan/, cost: /^Coin$/ }, 'Sun Bead': { vendor: /^Cuadinti/ },
    'Integrated Fractal Matrix': { vendor: /^BLING-9009/, src: 'BLING-9009 (Mistlock Observatory): 10 Stabilizing Matrix + 15 Fractal Relic; yüksek seviye fractal sandıklarından da düşer' },
    'Exotic Essence of Luck': { end: 'salvage', src: 'Fine ve Masterwork eşya salvage edilince çıkan luck, Artificer ile birleştirilir (2 Rare = 1 Exotic)' },
    'Rare Essence of Luck': { end: 'salvage', src: 'Fine ve Masterwork eşya salvage edilince çıkan luck, Artificer ile birleştirilir' },
    "Master's Salvage Kit": { vendor: /^Abram/, src: 'Merchant satıcıları' },
    "Box o' Fun": { end: 'drop', src: 'Achievement sandıkları ve Black Lion Chest; TP\'de bazen bulunur' },
    // both can also be promoted in the Mystic Forge from 5 of the smaller one; the fractal vendor is the direct way
    'Glob of Coagulated Mists Essence': { vendor: /^INFUZ-5959/ }, 'Shard of Crystallized Mists Essence': { vendor: /^INFUZ-5959/ },
    'Vial of Condensed Mists Essence': { end: 'drop', src: 'Fractal sandıkları (düşük seviye); Mystic Forge\'da Glob ile birbirine çevrilir' },
    'Crystalline Ore': { end: 'drop', src: "Dragon's Stand metası: Noxious Pod'lar ve sandıklar" },
    'Bottle of Airship Oil': { end: 'drop', src: 'Verdant Brink ve Dragon\'s Stand sandıkları' },
    'Ley Line Spark': { end: 'drop', src: 'Tangled Depths ve Dragon\'s Stand sandıkları' },
    // --- Heart of Thorns trophies
    'Pile of Auric Dust': { end: 'drop', src: 'Auric Basin: meta sandıkları, Lost Arms of an Auric Hero, Auric Basin Hero\'s Choice Chest' },
    'Chak Egg': { end: 'drop', src: 'Tangled Depths: chak event sandıkları ve Crystallized Supply Cache' },
    'Reclaimed Metal Plate': { end: 'drop', src: 'Verdant Brink: rare Reclaimed silahlar salvage edilince kesin çıkar' },
    78685: { page: 'Essence of the Hunt (short bow)' },
    // --- Visions of Eternity
    'Raw Enchanting Stone': { vendor: /^Acolyte of Balance Dexx/, src: 'VoE harita satıcıları: 5 Antiquated Ducat' },
    'Shadowstone Research Data': { vendor: /^Acolyte of Balance Dexx/, src: 'VoE harita satıcıları: 20 Raw Enchanting Stone; Leyspring Hollows sandıkları' },
    'Gift of Tenebral Armor': { skins: true, in: [['Tenebral Ward Medium Helmet', 1], ['Tenebral Ward Medium Pauldrons', 1], ['Tenebral Ward Medium Chestplate', 1], ['Tenebral Ward Medium Gloves', 1], ['Tenebral Ward Medium Leggings', 1], ['Tenebral Ward Medium Boots', 1]], src: 'Tenebral Ward Armor Collection ödülü: 6 zırh skinini aç (bir ağırlık yeter). Ek kopya: VoE harita satıcıları, 25 altın + 300.000 karma' },
    'Tenebral Ward Token: Shoulders': { end: 'drop', src: "Leyspring Hollows'taki büyülü aynalardan ara sıra düşer" },
    'Tenebral Ward Token: Leggings': { end: 'drop', src: "Leyspring Hollows adventure'larında gümüş ya da altın madalyada ara sıra düşer" },
    'Tenebral Ward Token: Boots': { end: 'drop', src: "Leyspring Hollows jumping puzzle'larından ara sıra düşer" },
    'Tenebral Ward Token: Gloves': { end: 'drop', src: "Leyspring Hollows event'lerinden ara sıra düşer" },
    'Gift of Leyspring Hollows Exploration': { end: 'reward', src: 'Harita tamamlama: Leyspring Hollows. Ek kopya: VoE harita satıcıları, 50 altın + 300.000 karma' },
    'Gift of the Tides': { end: 'reward', src: "VoE hikayesi 'Path of Divinity' bölümünün ödülü. Ek kopya: VoE harita satıcıları, 50 altın + 300.000 karma" },
    // --- Janthir Wilds: the map gifts come with map completion (once per character); a vendor sells more copies
    'Gift of Lowland Shore': { end: 'reward', src: 'Harita tamamlama: Lowland Shore (karakter başına). Ek kopya: Guiding Breath (Harvest Den), 100 Curious Lowland Honeycomb + 15 Renown Token + 2.000 Ursus Oblige + 51.000 karma + 250 Ancient Coin' },
    'Gift of Janthir Syntri': { end: 'reward', src: 'Harita tamamlama: Janthir Syntri (karakter başına). Ek kopya: Arid Esker (Echoing Hills), 100 Curious Mursaat Currency + 15 Renown Token + 2.000 Ursus Oblige + 51.000 karma + 250 Ancient Coin' },
    'Gift of Mistburned Barrens': { end: 'reward', src: 'Harita tamamlama: Mistburned Barrens (karakter başına). Ek kopya: Kodan Landspeaker, 100 Curious Mursaat Ruin Shard + 2 Vial of Titan Melted Liquid Obsidian + 2.000 Ursus Oblige + 51.000 karma + 250 Ancient Coin' },
    'Gift of Bava Nisos': { end: 'reward', src: "Harita tamamlama: Bava Nisos (karakter başına). Ek kopya: Ward Trader Sampaguita (Mantle's Arrival), 125 Curious Mursaat Remnants + 2.500 Ursus Oblige + 51.000 karma + 250 Ancient Coin" },
    'Curious Lowland Honeycomb': { end: 'event', src: "Lowland Shore event'leri ve bonus sandıkları; heart satıcısı Guiding Breath tanesini 1.050 karmaya satar" },
    'Curious Mursaat Currency': { end: 'event', src: "Janthir Syntri event'leri ve bonus sandıkları; heart satıcısı Arid Esker tanesini 1.050 karmaya satar" },
    'Curious Mursaat Ruin Shard': { end: 'event', src: "Mistburned Barrens event'leri ve bonus sandıkları; heart satıcısı Kodan Landspeaker tanesini 1.050 karmaya satar" },
    'Curious Mursaat Remnants': { end: 'event', src: "Bava Nisos event'leri (1-2, grup event'leri 2-4)" },
    'Inscribed Shard': { end: 'event', src: "Domain of Kourna: event'ler ve toplanan malzemeler; Local Response haftalığı" },
    'Branded Mass': { end: 'event', src: "Thunderhead Peaks: event'ler ve toplanan malzemeler; Local Response haftalığı" },
    // --- collection pieces made from materials the collection does not list
    'Catalytic Converter': { in: [["Blademaster's Core", 1], ["Axemaster's Core", 1], ["Stavemaster's Core", 1], ["Mordremoth's Core", 1], ['Incomplete Catalytic Converter', 1], ['Vision Crystal', 1]], src: "Decayed Hive'ın (Tangled Depths) altındaki gizli laboratuvarda Ancient Power Core ile birleştirilir" },
    'Chaotic Magics': { in: [['Crystallized Magic', 1], ['Force of the Searing', 1], ['Ectoplasmic Vapor', 1], ['Ley-Line Hub Radiation', 1]], src: 'Dördü çantadayken Crystallized Magic çift tıklanır' },
    'Transcendent Energy': { in: [['Charged Dwarven Spell Trap', 1], ['Energized Soul Battery Fragment', 1], ['Case of Corrupted Crystalline Phials', 1], ['Chaotic Magics', 1]], src: "Malchor's Leap'te Metal Forest hero point'inde birleştirilir" },
    'Alchemical Catalyst': { in: [['Concentrated Volatile Substance', 1], ['Ichor Alkahest', 1], ['Arachnid Venom Decanter', 1], ['Concentrated Maguuma Bacteria', 1]], src: "Timberline Falls'ta Atlalli'nin yanındaki Alchemy Mixing Table'da birleştirilir" },
    'Tormented Aurillium': { in: [['Polished Aurillium', 1]], src: 'Polished Aurillium, Twisted Castle (Stronghold of the Faithful) sırasında kullanılır' },
    'Spirit Strings': { in: [['Itzel Spirit Poison', 1]], src: 'Itzel Spirit Poison, Keep Construct yenilirken kullanılır' },
    'Spirit Weave': { in: [['Energized Spirit Thread', 5]], src: '5 Energized Spirit Thread birleştirilir' },
    'Energized Spirit Thread': { in: [['Spirit Thread', 1]], src: 'Spirit Thread, Tangled Depths chak gerent yenilince ley enerjisiyle doldurulur' },
    'Spirit Thread': { end: 'drop', tg: true, src: 'Gorseval the Multifarious (Spirit Vale): haftada 1' },
    'Feed Herring to Your Raven Chick': { in: [['Herring', 1]], src: "Queensdale'de Fisher Travis'ten alınan balık Raven Chick'e verilir" },
    'Feed Roe to Your Raven Chick': { in: [['Salmon Roe', 1]], src: "Queensdale'de Fisherman Will'den alınan balık yumurtası Raven Chick'e verilir" },
    ...Object.fromEntries([['Notes on Claw Care', 'Tiger Scratching Post'], ['Notes on Exercise', 'Tiger Gym'], ['Notes on Heat Stone Usage', 'Heat Stone'], ['Notes on Napping', 'Tiger Pole'], ['Notes on Tiger Nesting Materials', 'Tiger Nesting Materials'], ['Notes on Tiger Play', 'Tough Leather Ball'],
      ['Simple Notes on Solid Food', 'Tiger Food'], ['Detailed Notes on Solid Food', 'Nutritional Tiger Food'], ['Advanced Notes on Solid Food', 'Infused Tiger Food'], ['Simple Notes on Artificial Tiger Milk', 'Artificial Tiger Milk'], ['Detailed Notes on Artificial Tiger Milk', 'Nutritional Tiger Milk'], ['Advanced Notes on Artificial Tiger Milk', 'Infused Tiger Milk']]
      .map(([note, item]) => [note, { in: [[item, 1]], src: `${item} craft edilip Tiger Den'e bırakılır (tarif: Cymbel)` }])),
    "Recipe: Hunter's Kit": { end: 'quest', src: "Koleksiyon açıkken Snowden Drifts'te Bagred the Hunter öğretir" },
    // --- Aurora: the Druid Stone chain (16 Druid Runestones, one a day)
    "Wardbough's Runestone": { in: [["Element of the Wardbough", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Arboreal Runestone": { in: [["Element of the Arbor", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Oakheart's Runestone": { in: [["Element of the Oakhearts", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Saurian Runestone": { in: [["Element of the Saurians", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Imperial Runestone": { in: [["Element of the Empire", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Webby Runestone": { in: [["Element of Webby", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Wurm Runestone": { in: [["Element of the Wurm", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "Arcanum Runestone": { in: [["Element of Arcanum", 1], ["Druid Runestone", 1]], src: "Druid Runestone + element birleştirilir" },
    "A Flower for Kodama": { in: [["Fire Orchid Blossom", 1]], src: "Savage Rise'da 1 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Flower for Liriodendron": { in: [["Fire Orchid Blossom", 1]], src: "Savage Rise'da 1 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Flower for Broadleaf": { in: [["Fire Orchid Blossom", 1]], src: "Savage Rise'da 1 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Flower for Rosewood": { in: [["Fire Orchid Blossom", 1]], src: "Savage Rise'da 1 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Bouquet for Kodama": { in: [["Fire Orchid Blossom", 3]], src: "3 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Bouquet for Liriodendron": { in: [["Fire Orchid Blossom", 3]], src: "3 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Bouquet for Broadleaf": { in: [["Fire Orchid Blossom", 3]], src: "3 Fire Orchid Blossom ver (Draconis Mons)" },
    "A Bouquet for Rosewood": { in: [["Fire Orchid Blossom", 3]], src: "3 Fire Orchid Blossom ver (Draconis Mons)" },
    81084: { in: [["Fire Orchid Blossom", 5], ["Charged Lodestone", 1]], src: "5 Fire Orchid Blossom + 1 lodestone ver (Draconis Mons)" },
    81048: { in: [["Fire Orchid Blossom", 5], ["Glacial Lodestone", 1]], src: "5 Fire Orchid Blossom + 1 lodestone ver (Draconis Mons)" },
    81021: { in: [["Fire Orchid Blossom", 5], ["Onyx Lodestone", 1]], src: "5 Fire Orchid Blossom + 1 lodestone ver (Draconis Mons)" },
    81125: { in: [["Fire Orchid Blossom", 5], ["Molten Lodestone", 1]], src: "5 Fire Orchid Blossom + 1 lodestone ver (Draconis Mons)" },
    81149: { in: [['Fire Orchid Seed', 1]], src: "Kodama'nın yanındaki verimli toprağa 1 Fire Orchid Seed ek (Draconis Mons)" },
    81073: { in: [['Druid Runestone', 1]], src: "Druid Runestone'u Kodama'ya götür (Draconis Mons)" },
    'Shiny Rock': { in: [['Skritt Worker Contract', 1]], src: "Ember Bay'de Skritt Stash'te Skritt Worker Contract kullan; birkaç deneme sürebilir" },
    // --- Vision
    "Memorial for a Soldier": { in: [["Orichalcum Ingot", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Laborer": { in: [["Cured Hardened Leather Square", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Friend": { in: [["Bolt of Gossamer", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Peacemaker": { in: [["Ancient Wood Plank", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Wanderer": { in: [["Orichalcum Ingot", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Brother": { in: [["Cured Hardened Leather Square", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    "Memorial for a Wife and Son": { in: [["Bolt of Gossamer", 20]], src: "Sun's Refuge'de Amira'dan 20 malzemeyle Awakened Memorial al, anıta götür (Jahai Bluffs)" },
    'Kralkatite Research': { in: [['Kralkatite Ore', 10]], src: "10 Kralkatite Ore çantadayken Yasna ile konuş" },
    'Branded Residue Research': { in: [['Branded Residue', 10]], src: "10 Branded Residue çantadayken Yasna ile konuş (PoF'ta Branded yaratıklardan düşer)" },
    'Powdered Gemstone Research': { in: [['Powdered Rose Quartz', 10]], src: "10 Powdered Rose Quartz çantadayken Yasna ile konuş" },
    '"Hope for Tomorrow"': { in: [['Pocketed Olmakhan Bandolier', 1]], src: "Atholma'da Efi'ye 1 Pocketed Olmakhan Bandolier ver (tüketilir)" },
    87225: { in: [['ach:4112', 1]], src: 'Lasting Bonds: What Comes Next koleksiyonunun ödülü' },
    // --- Ad Infinitum
    "Ascalonian Fractal Field Research Paper": { in: [["Fractal Journal", 1]], src: "Urban Battleground fractal'ının sonundaki araştırmacıya 1 Fractal Journal ver" },
    "Molten Alliance Fractal Field Research Paper": { in: [["Fractal Journal", 1]], src: "Molten Boss fractal'ının sonundaki araştırmacıya 1 Fractal Journal ver" },
    "Thaumanova Fractal Field Research Paper": { in: [["Fractal Journal", 1]], src: "Thaumanova Reactor fractal'ının sonundaki araştırmacıya 1 Fractal Journal ver" },
    "Aetherblade Fractal Field Research Paper": { in: [["Fractal Journal", 1]], src: "Captain Mai Trin fractal'ının sonundaki araştırmacıya 1 Fractal Journal ver" },
    'Fractal Journal': { in: [['Fractal Research Page', 28]], src: '28 Fractal Research Page çift tıklanınca birleşir' },
    'Fractal Research Page': { end: 'reward', tg: true, src: "Günlük önerilen fractal'lar (T3+: günde 3), haftalık Fractal Fighter's Cache ve challenge mode'lar" },
    "Unstable Magically Charged Infusion Sample": { in: [["+4 Agony Infusion", 1]], src: "+4 Agony Infusion çantadayken Swampland fractal'ındaki Mist Geyser'a dokun (tüketilir)" },
    "Weak Magically Charged Infusion Sample": { in: [["+6 Agony Infusion", 1]], src: "+6 Agony Infusion çantadayken Molten Furnace fractal'ındaki Mist Geyser'a dokun (tüketilir)" },
    "Magically Charged Infusion Sample": { in: [["+8 Agony Infusion", 1]], src: "+8 Agony Infusion çantadayken Snowblind fractal'ındaki Mist Geyser'a dokun (tüketilir)" },
    "Explosive Magically Charged Infusion Sample": { in: [["+10 Agony Infusion", 1]], src: "+10 Agony Infusion çantadayken Cliffside fractal'ındaki Mist Geyser'a dokun (tüketilir)" },
    // --- Obsidian
    "Lifeblood of Ignaxious": { end: "event", src: "Boss event, bir kez: Defeat Ignaxious (Heitor's Gate, Inner Nayos)" },
    "Lifeblood of Galene the Seething": { end: "event", src: "Boss event, bir kez: Defeat Galene the Seething (Droknar's Light, Skywatch Archipelago)" },
    "Lifeblood of Nourys, Eyes of the Abyss": { end: "event", src: "Boss event, bir kez: Defeat Nourys (The World Spire, Amnytas meta)" },
    "Lifeblood of Pherus the Subjugator": { end: "event", src: "Boss event, bir kez: Defeat Pherus the Subjugator (Nyedra, Inner Nayos)" },
    "Lifeblood of Knaebelag the Terror": { end: "event", src: "Boss event, bir kez: The Fangs That Gnash metası (Nyedra Surrounds, Inner Nayos)" },
    "Lifeblood of Myros the Spiteful": { end: "event", src: "Boss event, bir kez: Kryptis devriye liderleri (The Bleeding Wastes, Inner Nayos)" },
    // --- Gen 2 precursor collections: deliveries the collection text does not mention
    'Basic Axe Requisition': { in: [['Basic Mithril Axe', 250]], src: "Master Weaponsmith'e 250 Basic Mithril Axe ver (tarifi o öğretir)" },
    'Basic Pistol Requisition': { in: [['Basic Mithril Pistol', 250]], src: "Master Huntsman'a 250 Basic Mithril Pistol ver (tarifi o öğretir)" },
    'Basic Staff Requisition': { in: [['Basic Elder Staff', 250]], src: "Master Artificer'a 250 Basic Elder Staff ver (tarifi o öğretir)" },
    'Basic Short-Bow Requisition': { in: [['Basic Elder Short Bow', 175]], src: "Master Huntsman'a 175 Basic Elder Short Bow ver (tarifi o öğretir)" },
    'Elder Short Bow Stave Requisition': { in: [['Elder Short-Bow Stave', 175]], src: "Master Huntsman'a 175 Elder Short-Bow Stave ver" },
    'Thick Short Bow String Requisition': { in: [['Thick String', 150]], src: "Master Huntsman'a 150 Thick String ver" },
    'Combine Raven and Spirit': { in: [['Vision Crystal', 1]], src: "Primed Raven, Tamed Spirit ve 1 Vision Crystal ile Raven Shaman's Power Source (Snowden Drifts)" },
    'Memories of the Mother': { in: [['Lesser Vision Crystal', 1]], src: "Halkor Meadows yakınında 1 Lesser Vision Crystal kullan" },
    'Memories of the Father': { in: [['Lesser Vision Crystal', 1]], src: "Tribulation Caverns sonunda 1 Lesser Vision Crystal kullan" },
    'Vigil Cat Sitter': { in: [['Slab of Poultry Meat', 2]], src: "Mount Maelstrom'da Elena's Kitties'e 2 Slab of Poultry Meat ver" },
    'Pact Cat Sitter': { in: [['Slab of Poultry Meat', 3]], src: "Caer Aval'daki üç kediye 3 Slab of Poultry Meat ver" },
    'Royal Cat Sitter': { in: [['Slab of Poultry Meat', 1]], src: "Queen's Throne Room'da Shadow'a 1 Slab of Poultry Meat ver" },
    'Feed Clams to Your Raven Chick': { in: [['Clam', 1]], src: "Raven Chick'e 1 Clam ver" },
    'Feed Fish Steak to Your Raven Chick': { in: [['Fish Steak', 1]], src: "Raven Chick'e 1 Fish Steak ver" },
    'Feed Passion to Your Raven Chick': { in: [['Passion Fruit', 1]], src: "Raven Chick'e 1 Passion Fruit ver" },
    'Feed Prickly Pear to Your Raven Chick': { in: [['Prickly Pear', 1]], src: "Raven Chick'e 1 Prickly Pear ver" },
    23916: { in: [['Karma', 420]], src: "Seraph Watchman Morina (Gnashar's Hills, Brisban Wildlands)" },
    'Brick of Clay': { in: [['Geode', 6]], src: 'Dry Top satıcıları: 4-12 Geode (harita seviyesine göre)' },
    'Glass of Buttermilk': { end: 'drop', src: 'Yemek malzemesi torbaları; wiki: Glass of Buttermilk' },
    // one book each: the collection and its sub-collection show the same hand-in as two entries
    78310: { end: 'quest', src: "Bagred'e götürülen aynı kitap (Hunter's Journal)" }, 78152: { in: [['Crude Leather Book', 1]], src: "Crude Leather Book'u Bagred the Hunter'a götür (Snowden Drifts)" },
    78120: { end: 'quest', src: "Cymbel'a götürülen aynı kitap (Naturalist's Journal)" }, 78290: { in: [['Crude Leather Book', 1]], src: "Crude Leather Book'u Cymbel'a götür (Fields of Ruin)" },
    78267: { end: 'quest', src: "Cymbel'a götürülen aynı kitap (Baby Book)" }, 78657: { in: [['Crude Leather Book', 1]], src: "Tiger Den Map'ten sonra Crude Leather Book'u Cymbel'a götür" },
    78707: { end: 'quest', src: "Cymbel'a götürülen aynı kitap (Tiger Training Guide)" }, 78127: { in: [['Crude Leather Book', 1]], src: "Baby Book'tan sonra Crude Leather Book'u Cymbel'a götür" },
    'Hylek Alchemy Chapter 1: Poisons': { end: 'quest', src: "Vial of Potent Hylek Poison ile Atlalli'nin sınavı (Timberline Falls)" },
    'Hylek Alchemy Chapter 2: Healing Breath': { end: 'quest', src: "Vial of Healing Breath ile Atlalli'nin sınavı (Timberline Falls)" },
    "Hylek Alchemy Chapter 3: Sun God's Breath": { end: 'quest', src: "Sun God's Breath Flask ile Atlalli'nin sınavı (Timberline Falls)" },
    'Bloodstone Powder': { end: 'drop', src: 'Salvation Pass (Forsaken Thicket)' }, 'Powdered Aurillium': { end: 'drop', src: "Tarir'in tepesi (Auric Basin)" },
    'Mushroom Emperor Gills': { end: 'drop', src: 'Mushroom Emperor (Tangled Depths)' }, 'Ectoplasmic Residue': { end: 'drop', src: 'Spirit Vale ve hayalet yaratıklar; 10 tanesi birleşir' },
    "Cymbel's Baby Book Notes": { end: 'quest', src: 'Baby Book koleksiyonu açıkken Cymbel verir' }, 'Recipe: Crude Leather Book': { end: 'quest', src: "The Hunt koleksiyonu açıkken Bagred the Hunter öğretir" },
    'Supporter of the Gods': { in: [['Orrian Pearl', 200], ['Karma', 315000]], src: "Siren's Landing: bir tanrı reliquary'sinin satıcısından (Queen Yasamin, King Reza ...) bir Relic sırtı al" },
    'Prototype Fractal Capacitor': { in: [['Fractal Relic', 1350], ['Coin', 2112]], src: "BUY-4373 (Mistlock Observatory)" },
    'Dragon Hatchling Doll': { end: 'quest', src: 'Beş bebek parçası (bu koleksiyonun diğer maddeleri) çantadayken çift tıklanır' },
    'Commission': { end: 'quest', src: "Sun's Refuge'de Amira ile konuş" },
    'Jade Maw Fang': { end: 'quest', src: "Silverwastes'te Vinewrath'ten Vinewrath Tendril al, Solid Ocean fractal'ındaki Frozen Jade Researcher'a ver" },
    'Recipe: Dragonsblood Dagger': { end: 'quest', src: "Dragonsblood Weapon Recipe Book'un içinden çıkar (ağaçta ayrı sayılır)" },
    // --- homestead refinement, at the rate before any efficiency upgrade
    'Refined Homestead Metal': { vendor: /Metal Forge/, cost: /^Mithril Ore$/, src: 'Homestead Metal Forge: 4 Mithril Ore (verimlilik yükseltmesi yokken; başka madenler de olur). Haftada en fazla 200, yükseltmeyle artar' },
    'Refined Homestead Wood': { vendor: /Lumber Mill/, cost: /^Elder Wood Log$/, src: 'Homestead Lumber Mill: 4 Elder Wood Log (verimlilik yükseltmesi yokken; başka odunlar da olur). Haftada en fazla 200, yükseltmeyle artar' },
    'Refined Homestead Fiber': { vendor: /Refinement.Farm/, cost: /^Blueberry$/, src: 'Homestead Farm: 8 Blueberry (verimlilik yükseltmesi yokken; onlarca başka bitki de olur). Haftada en fazla 200, yükseltmeyle artar' },
  },
  patterns: [
    [/^Ascended Glorious Hero's /, { in: [['PvP Tournament Voucher', 10]], src: "Glorious Victor's Armor Box: Lambdin the Latish (Heart of the Mists). Voucher sadece aylık otomatik turnuvada ilk 4'e verilir" }],
    [/ Tribute to /, { vendor: /^Natto/, src: 'Natto (Bloodstone Fen): Unbound Magic. Aynı miktar Volatile Magic, Trade Contract ya da HoT harita parasıyla da alınır' }],
    [/ (Heavy (Corsair|Dragonscale|Glacial|Houndskin|Mursaat)|Bloodstone Crown)/, { end: 'reward', src: "Bölüm mastery'sinin ödül kutusu ya da tekrarlanabilir LS3/LS4 reward track'i, hikaye şartı yok (Mastery kartı)" }],
    [/ Rift Hunter Heavy/, { end: 'reward', src: 'SotO hikayesi (Rift Hunter kutuları) ya da SotO reward track' }],
    [/ Vision of Enemies: /, { in: [[91024, 1]], src: 'Memory Essence Encapsulator elindeyken boss\'u yen' }],
    [/ Tenebral Ward Medium /, { vendor: /^Alliance Field Quartermaster/, cost: /Token/, src: 'Alliance Field Quartermaster (Leyspring Hollows). Token yoksa tam fiyat: 100-250 altın + 2 kat karma + 150-250 Shadowstone Research Data' }],
    [/ Recipe: Grandmaster .*'s Mark$/, { vendor: /Skirmish Supervisor/, src: 'Skirmish Supervisor (WvW); PvP League Vendor (10 ticket) ve BLING-9009 (10 Pristine Fractal Relic) da satar' }],
  ],
  // recipes several sheets teach: the one to count (the others in --report's notes come with a collection or with another sheet of the same tree)
  sheet: { 'Auric Ingot': 'Recipe: Exalted Axe Core' },
  // achievement -> the item that opens it (bought once, not needed when the collection is already open)
  unlock: { 2450: 'HOPE Vol. 1', 2571: 'Astralaria Vol. 1', 2528: 'Nevermore Vol. 1', 2990: 'Chuka and Champawat Vol. 1' },
  // achievement -> achievements that come before it or are one of its pieces
  after: { 2354: [2450], 2556: [2354], 2250: [2556], 2447: [2571], 2433: [2447], 2268: [2433], 2288: [2528], 2336: [2288], 2550: [2336],
    2990: [2920], 2921: [2990], 2951: [2921, 2946], 2974: [2951, 2913, 2933, 2943], 3012: [2646] },
  // skins no single item unlocks: they come from the episode mastery's box, which is in the tree as an achievement
  masterySkins: [6856, 7102, 8032],
  needAch: { envoy: 3012 },
  tiers: TIERS,
  // costs the wiki only mentions in a note; added to whatever the item resolves to
  extra: {
    'Vision of Equipment: Astral Weapons': { in: [[85804, 6], ['Astral weapon recipes', 1]], src: "6 farklı Astral ya da Stellar silah craft et (fiyat örnek olarak dagger ile); sonra Yasna'dan al" },
    'Vision of Equipment: Dragonsblood Weapons': { in: [[89774, 6], ['Dragonsblood Weapon Recipe Book', 1]], src: "6 FARKLI türde Dragonsblood silah craft et (fiyat örnek olarak dagger ile; tarifler Hilina'nın kitabından); sonra Forge Master Hilina'dan al" },
    'Vision of Equipment: Dragon Champion Armor': { in: [['Mist Shard armor (heavy, 6 parça)', 1]], src: "Bir ağırlıkta Tier 1 Mist Shard seti; sonra Traveling Elonian Trader'dan al" },
    'Vision of Equipment: Elegy Armor': { in: [['ach:4376', 1]], src: "The Convergence of Sorrow I: Elegy bitince Amira'dan al" },
    'Vision of Equipment: Olmakhan Bandolier': { in: [[87225, 1]], src: "Reinforced Olmakhan Bandolier'ı edin (Trance Stone'dan sonra yapılırsa kendiliğinden gelir)" },
  },
  achSrc: {
    2646: "The Lost Art of Armor Crafting'i oku (HoT raid'lerinden düşer), sonra koleksiyon", 3012: "Envoy Armor I bitince açılır; ödülü seçilen bir ağırlığın 6 Refined Envoy parçası",
    5790: 'LS2, LS3, LS4 ve Icebrood Saga "Return to ..." meta achievement\'ları',
    8826: 'Fractal Incursion: Working Together, Relic in the Mists, First / Second / Third Recursion', 8814: 'Fractal quickplay: yaklaşık 30 tur (tekrarlanabilir)',
    2738: 'Year of the Ascension Part I kategorisindeki 11 achievement (PvP)',
  },
  curSrc: {},
  sets: [
    armorSet('obsidian', 'Obsidian Set', n => /^Obsidian /.test(n) && 'Obsidian', ['Obsidian']),
    armorSet('envoy', 'Envoy Set', n => /^Perfected Envoy/.test(n) && 'Envoy', ['Envoy']),
    armorSet('wvw', 'WvW Set', n => /^(Sublime )?Mistforged Triumphant/.test(n) ? 'Mistforged' : /^Triumphant/.test(n) && 'Triumphant', ['Triumphant', 'Mistforged']),
    armorSet('pvp', 'PvP Set', n => /^Mistforged Glorious/.test(n) ? 'Mistforged' : /^Ardent Glorious/.test(n) ? 'Ardent' : /^Glorious/.test(n) && 'Glorious', ['Ardent', 'Mistforged', 'Glorious']),
    { set: 'eikasia', root: 'Eikasia Set', match: it => /^Eikasia/.test(it.name), key: it => it.details.weight_class.toLowerCase(), name: it => it.details.weight_class, order: ci },
    weaponSet('gen3', 'Gen 3 Set', n => /^Aurene's /.test(n)),
    weaponSet('gen2', 'Gen 2 Set', n => GEN2.includes(n)),
  ],
};
