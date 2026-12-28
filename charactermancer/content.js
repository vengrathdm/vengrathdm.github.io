// Extra 2014-rules content. Anything not tagged here counts as PHB.
(() => {
const D = DATA, src = { race: {}, sub: {}, bg: {} };
const AB = { s:"STR", d:"DEX", c:"CON", i:"INT", w:"WIS", h:"CHA" };
const bonus = t => Object.fromEntries((t.match(/\w\d/g) || []).map(x => [AB[x[0]], +x[1]]));
// Name|book|bonus (* = free +2/+1)|variant:bonus,...
`Aarakocra|EEPC|d2w1
Aasimar|VGM
Genasi|EEPC
Goliath|VGM
Tabaxi|VGM
Kobold|VGM
Gith|MTF
Bugbear|VGM|s2d1
Firbolg|VGM|w2s1
Goblin|VGM|d2c1
Hobgoblin|VGM|c2i1
Kenku|VGM|d2w1
Lizardfolk|VGM|c2w1
Orc|VGM|s2c1
Triton|VGM|s1c1h1
Yuan-ti Pureblood|VGM|h2i1
Tortle|TTP|s2w1
Locathah|LR|s2d1
Grung|OGA|d2c1
Verdan|AI|c1h2
Centaur|GGR|s2w1
Loxodon|GGR|c2w1
Minotaur|GGR|s2c1
Vedalken|GGR|i2w1
Simic Hybrid|GGR|*
Changeling|ERLW|*
Kalashtar|ERLW|w2h1
Shifter|ERLW|*|Beasthide,Longtooth,Swiftstride,Wildhunt
Warforged|ERLW|*
Dragonmarked|ERLW|*|Detection,Finding,Handling,Healing,Hospitality,Making,Passage,Scribing,Sentinel,Shadow,Storm,Warding
Draconblood Dragonborn|EGW|i2h1
Ravenite Dragonborn|EGW|s2c1
Leonin|MOT|c2s1
Satyr|MOT|h2d1
Infernal Legacy Tiefling|MTF|h2|Baalzebul:i1,Dispater:d1,Fierna:w1,Glasya:d1,Levistus:c1,Mammon:i1,Mephistopheles:i1,Zariel:s1
Dhampir|VRGR|*
Hexblood|VRGR|*
Reborn|VRGR|*
Fairy|MPMM|*
Harengon|MPMM|*
Owlin|SCC|*
Astral Elf|AAG|*
Autognome|AAG|*
Giff|AAG|*
Hadozee|AAG|*
Plasmoid|AAG|*
Thri-kreen|AAG|*
Kender|DSotDQ|*
Custom Lineage|TCE|*`.split("\n").forEach(line => {
  const [n, book, b = "", subs] = line.split("|");
  src.race[n] = book;
  if (D.races[n]) return;
  D.races[n] = { languages: ["Common"], languageChoices: 1, flex: b === "*", fixed: bonus(b), skills: [],
    subs: Object.fromEntries((subs || n).split(",").map(s => { const [k, v = ""] = s.split(":"); return [k, bonus(v)]; })) };
});
for (const [race, book, list] of [["Elf","MTF","Eladrin:h1,Sea Elf:c1,Shadar-kai:c1"],["Elf","EGW","Pallid Elf:w1"],["Halfling","SCAG","Ghostwise Halfling:w1"],["Halfling","EGW","Lotusden Halfling:w1"]])
  list.split(",").forEach(s => { const [k, v] = s.split(":"); D.races[race].subs[k] = bonus(v); src.sub[k] = book; });
src.sub.Duergar = src.sub.Svirfneblin = "SCAG";
["Chromatic","Metallic","Gem"].forEach(k => src.sub[k + " Dragonborn"] = "FTD");
Object.entries({ Bugbear:["Stealth"], Goliath:["Athletics"], Tabaxi:["Perception","Stealth"], Satyr:["Performance","Persuasion"], Harengon:["Perception"], Owlin:["Stealth"] })
  .forEach(([r, s]) => D.races[r].skills = s);

D.classes.Artificer = { subs: [], n: 2, saves: ["CON","INT"], skills: ["Arcana","History","Investigation","Medicine","Nature","Perception","Sleight of Hand"] };
D.classReference.Artificer = { hitDie: 8, armor: ["Light armor","Medium armor","Shields"], weapons: ["Simple weapons"], tools: ["Thieves' tools","Tinker's tools","One artisan's tools"], feature: "Magical Tinkering, Spellcasting" };
D.classes.Bard.subs = D.classes.Bard.subs.filter(s => s !== "College of Dance"); // 2024 rules only
`DMG|Cleric:Death Domain|Paladin:Oathbreaker
SCAG|Barbarian:Path of the Battlerager|Cleric:Arcana Domain|Fighter:Purple Dragon Knight|Monk:Way of the Long Death|Paladin:Oath of the Crown|Warlock:The Undying
XGE|Barbarian:Path of the Ancestral Guardian,Path of the Storm Herald,Path of the Zealot|Bard:College of Glamour,College of Swords,College of Whispers|Cleric:Forge Domain,Grave Domain|Druid:Circle of Dreams,Circle of the Shepherd|Fighter:Arcane Archer,Cavalier,Samurai|Monk:Way of the Drunken Master,Way of the Kensei,Way of the Sun Soul|Paladin:Oath of Conquest,Oath of Redemption|Ranger:Gloom Stalker,Horizon Walker,Monster Slayer|Rogue:Inquisitive,Mastermind,Scout,Swashbuckler|Sorcerer:Divine Soul,Shadow Magic,Storm Sorcery|Warlock:The Celestial,The Hexblade|Wizard:War Magic
TCE|Artificer:Alchemist,Armorer,Artillerist,Battle Smith|Barbarian:Path of the Beast,Path of Wild Magic|Bard:College of Creation,College of Eloquence|Cleric:Order Domain,Peace Domain,Twilight Domain|Druid:Circle of Spores,Circle of Stars,Circle of Wildfire|Fighter:Rune Knight,Psi Warrior|Monk:Way of Mercy,Way of the Astral Self|Paladin:Oath of Glory,Oath of the Watchers|Ranger:Fey Wanderer,Swarmkeeper|Rogue:Phantom,Soulknife|Sorcerer:Aberrant Mind,Clockwork Soul|Warlock:The Fathomless,The Genie|Wizard:Bladesinging,Order of Scribes
EGW|Fighter:Echo Knight|Wizard:Chronurgy Magic,Graviturgy Magic
VRGR|Bard:College of Spirits|Warlock:The Undead
FTD|Monk:Way of the Ascendant Dragon|Ranger:Drakewarden
DSotDQ|Sorcerer:Lunar Sorcery
BGG|Barbarian:Path of the Giant`.split("\n").forEach(line => {
  const [book, ...groups] = line.split("|");
  groups.forEach(g => { const [c, list] = g.split(":"); list.split(",").forEach(s => {
    src.sub[s] = book; if (!D.classes[c].subs.includes(s)) D.classes[c].subs.push(s); }); });
});

// Skill letters a-r follow the SKILLS order in data.js
`SCAG|City Watch:dg,Clan Crafter:fg,Cloistered Scholar:fc,Courtier:gn,Faction Agent:gi,Far Traveler:gl,Inheritor:rc,Knight of the Order:nf,Mercenary Veteran:dn,Urban Bounty Hunter:gq,Uthgardt Tribe Member:dr,Waterdhavian Noble:fn
CoS|Haunted One:ci
ToA|Anthropologist:go,Archaeologist:fr
GoS|Fisher:fr,Marine:dr,Shipwright:fl,Smuggler:de
BGDIA|Faceless:eh
GGR|Azorius Functionary:gh,Boros Legionnaire:dh,Dimir Operative:eq,Golgari Agent:kr,Gruul Anarch:br,Izzet Engineer:ci,Orzhov Representative:ho,Rakdos Cultist:am,Selesnya Initiate:kn,Simic Scientist:cj
AI|Celebrity Adventurer's Scion:lm,Failed Merchant:in,Gambler:eg,Plaintiff:jn,Rival Intern:fi
ERLW|House Agent:in
EGW|Grinner:em,Volstrucker Agent:eq
MOT|Athlete:ad
VRGR|Investigator:gi
WBtW|Feylost:er,Witchlight Hand:mp
SCC|Lorehold Student:fo,Prismari Student:am,Quandrix Student:ck,Silverquill Student:hn,Witherbloom Student:kr
AAG|Astral Drifter:go,Wildspacer:dr
DSotDQ|Knight of Solamnia:dr,Mage of High Sorcery:cf
BGG|Giant Foundling:hr,Rune Carver:fg
SatO|Gate Warden:nr,Planar Philosopher:cn
BMT|Rewarded:gn,Ruined:qr`.split("\n").forEach(line => {
  const [book, list] = line.split("|");
  list.split(",").forEach(s => { const [n, k] = s.split(":"); src.bg[n] = book;
    D.backgrounds.splice(-1, 0, n);
    D.backgroundSkills[n] = [...k].map(c => D.skills[c.charCodeAt(0) - 97]);
    D.backgroundLanguages[n] = { choices: 1 }; });
});
D.sources = src;
})();
