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
    // --- homestead refinement, at the rate before any efficiency upgrade
    'Refined Homestead Metal': { vendor: /Metal Forge/, cost: /^Mithril Ore$/, src: 'Homestead Metal Forge: 4 Mithril Ore (verimlilik yükseltmesi yokken; başka madenler de olur). Haftada en fazla 200, yükseltmeyle artar' },
    'Refined Homestead Wood': { vendor: /Lumber Mill/, cost: /^Elder Wood Log$/, src: 'Homestead Lumber Mill: 4 Elder Wood Log (verimlilik yükseltmesi yokken; başka odunlar da olur). Haftada en fazla 200, yükseltmeyle artar' },
    'Refined Homestead Fiber': { vendor: /Refinement.Farm/, cost: /^Blueberry$/, src: 'Homestead Farm: 8 Blueberry (verimlilik yükseltmesi yokken; onlarca başka bitki de olur). Haftada en fazla 200, yükseltmeyle artar' },
  },
  patterns: [
    [/^Ascended Glorious Hero's /, { in: [['PvP Tournament Voucher', 10]], src: "Glorious Victor's Armor Box: Lambdin the Latish (Heart of the Mists). Voucher sadece aylık otomatik turnuvada ilk 4'e verilir" }],
    [/ Tribute to /, { vendor: /^Natto/, src: 'Natto (Bloodstone Fen): Unbound Magic. Aynı miktar Volatile Magic, Trade Contract ya da HoT harita parasıyla da alınır' }],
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
  needAch: { envoy: 3012 },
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
