// Levels 1-20, multiclassing, ASI/feats, expertise, spell slots and the preview sidebar.
(() => {
// name: [subclass level, caster divisor, multiclass prerequisite, multiclass proficiencies, features]
const C = {
Artificer:[3,2,"INT","Light and medium armor, shields, thieves' and tinker's tools","1 Magical Tinkering;2 Infuse Item;3 The Right Tool;6 Tool Expertise;7 Flash of Genius;10 Magic Item Adept;11 Spell-Storing Item;14 Magic Item Savant;18 Magic Item Master;20 Soul of Artifice"],
Barbarian:[3,0,"STR","Shields, simple and martial weapons","1 Rage, Unarmored Defense;2 Reckless Attack, Danger Sense;5 Extra Attack, Fast Movement;7 Feral Instinct;9 Brutal Critical;11 Relentless Rage;15 Persistent Rage;18 Indomitable Might;20 Primal Champion"],
Bard:[3,1,"CHA","Light armor, one skill, one instrument","1 Bardic Inspiration, Spellcasting;2 Jack of All Trades, Song of Rest;3 Expertise;5 Font of Inspiration;6 Countercharm;10 Magical Secrets;20 Superior Inspiration"],
Cleric:[1,1,"WIS","Light and medium armor, shields","1 Spellcasting;2 Channel Divinity;5 Destroy Undead;10 Divine Intervention"],
Druid:[2,1,"WIS","Light and medium armor, shields (nonmetal)","1 Druidic, Spellcasting;2 Wild Shape;18 Timeless Body, Beast Spells;20 Archdruid"],
Fighter:[3,0,"STR/DEX","Light and medium armor, shields, simple and martial weapons","1 Fighting Style, Second Wind;2 Action Surge;5 Extra Attack;9 Indomitable"],
Monk:[3,0,"DEX+WIS","Simple weapons, shortswords","1 Martial Arts, Unarmored Defense;2 Ki, Unarmored Movement;3 Deflect Missiles;4 Slow Fall;5 Extra Attack, Stunning Strike;6 Ki-Empowered Strikes;7 Evasion, Stillness of Mind;10 Purity of Body;13 Tongue of Sun and Moon;14 Diamond Soul;15 Timeless Body;18 Empty Body;20 Perfect Self"],
Paladin:[3,2,"STR+CHA","Light and medium armor, shields, simple and martial weapons","1 Divine Sense, Lay on Hands;2 Fighting Style, Spellcasting, Divine Smite;3 Divine Health;5 Extra Attack;6 Aura of Protection;10 Aura of Courage;11 Improved Divine Smite;14 Cleansing Touch"],
Ranger:[3,2,"DEX+WIS","Light and medium armor, shields, simple and martial weapons, one skill","1 Favored Enemy, Natural Explorer;2 Fighting Style, Spellcasting;3 Primeval Awareness;5 Extra Attack;8 Land's Stride;10 Hide in Plain Sight;14 Vanish;18 Feral Senses;20 Foe Slayer"],
Rogue:[3,0,"DEX","Light armor, one skill, thieves' tools","1 Expertise, Sneak Attack, Thieves' Cant;2 Cunning Action;5 Uncanny Dodge;7 Evasion;11 Reliable Talent;14 Blindsense;15 Slippery Mind;18 Elusive;20 Stroke of Luck"],
Sorcerer:[1,1,"CHA","None","1 Spellcasting;2 Font of Magic;3 Metamagic;20 Sorcerous Restoration"],
Warlock:[1,0,"CHA","Light armor, simple weapons","1 Pact Magic;2 Eldritch Invocations;3 Pact Boon;11 Mystic Arcanum;20 Eldritch Master"],
Wizard:[2,1,"INT","None","1 Spellcasting, Arcane Recovery;18 Spell Mastery;20 Signature Spells"]};
const FEATS = "Actor,Alert,Athlete,Charger,Crossbow Expert,Defensive Duelist,Dual Wielder,Dungeon Delver,Durable,Elemental Adept,Grappler,Great Weapon Master,Healer,Heavily Armored,Heavy Armor Master,Inspiring Leader,Keen Mind,Lightly Armored,Linguist,Lucky,Mage Slayer,Magic Initiate,Martial Adept,Medium Armor Master,Mobile,Moderately Armored,Mounted Combatant,Observant,Polearm Master,Resilient,Ritual Caster,Savage Attacker,Sentinel,Sharpshooter,Shield Master,Skilled,Skulker,Spell Sniper,Tavern Brawler,Tough,War Caster,Weapon Master,Artificer Initiate,Chef,Crusher,Eldritch Adept,Fey Touched,Fighting Initiate,Gunner,Metamagic Adept,Piercer,Poisoner,Shadow Touched,Skill Expert,Slasher,Telekinetic,Telepathic".split(",");
const SLOTS = "2 3 42 43 432 433 4331 4332 43331 43332 433321 433321 4333211 4333211 43332111 43332111 433321111 433331111 433332111 433332211".split(" ");
const A = DATA.abilities, $$ = s => document.querySelectorAll(s);
Object.values(DATA.classes).forEach(c => delete c.expertise);
const rules = () => RULESETS.find(r => r.id === S.ruleset) || {};
const opt = (list, val, blank) => (blank ? `<option value="">${blank}</option>` : "") + list.map(v => `<option ${String(v) === String(val) ? "selected" : ""}>${escapeHtml(v)}</option>`).join("");
const range = n => Array.from({ length: Math.max(0, n) }, (_, i) => i + 1);

function classes() {
  S.level = Math.min(S.level || 1, rules().maxLevel || 20);
  let left = S.level - 1;
  S.multi = (rules().multiclass === false ? [] : S.multi || []).filter(m => DATA.classes[m.name] && m.name !== S.className && left > 0);
  S.multi.forEach(m => { m.lv = Math.max(1, Math.min(m.lv, left)); left -= m.lv; if (!DATA.classes[m.name].subs.includes(m.sub)) m.sub = ""; });
  S.multi.forEach(m => { if (m.lv < C[m.name][0]) m.sub = ""; });
  if (S.className && left + 1 < C[S.className][0]) S.subclass = "";
  return S.className ? [{ name: S.className, lv: left + 1, sub: S.subclass }, ...S.multi] : [];
}
const slotsOf = () => classes().flatMap(c => range(c.lv).filter(l => [4,8,12,16,19].includes(l) || (c.name === "Fighter" && [6,14].includes(l)) || (c.name === "Rogue" && l === 10)).map(l => ({ key: c.name + l, label: `${c.name} ${l}` })));
const picks = () => slotsOf().map(s => S.asi?.[s.key] || {});
const xpMax = () => classes().reduce((n, c) => n + 2 * (c.name === "Rogue" ? 1 + (c.lv >= 6) : c.name === "Bard" ? (c.lv >= 3) + (c.lv >= 10) : 0), 0);
const pb = () => 2 + Math.floor((S.level - 1) / 4);
const mod = v => Math.floor((v - 10) / 2), sign = v => (v >= 0 ? "+" : "") + v;

R.scores = () => {
  const b = R.bonus(), champion = classes().some(c => c.name === "Barbarian" && c.lv === 20);
  return Object.fromEntries(A.map(a => {
    let v = Number(S.assign[a] || 0) + Number(b[a] || 0);
    picks().forEach(p => v = Math.min(20, v + (p.a === a) + (p.b === a)));
    if (champion && (a === "STR" || a === "CON")) v += 4;
    return [a, v];
  }));
};
const baseSkills = R.proficientSkills;
R.proficientSkills = () => [...new Set([...baseSkills(), ...(S.multi || []).map(m => m.skill).filter(Boolean)])];
R.skillModifier = s => sign(mod(R.scores()[R.skillAbility(s)]) + (R.proficientSkills().includes(s) ? pb() * (S.expertise.includes(s) ? 2 : 1) : 0));
const baseValidation = R.validation;
R.validation = () => {
  const list = classes(), sc = R.scores();
  const meets = n => { const p = C[n][2]; return p.includes("/") ? p.split("/").some(a => sc[a] >= 13) : p.split("+").every(a => sc[a] >= 13); };
  const checks = baseValidation().filter(c => c.key !== "subclass");
  checks.push({ key: "subclass", label: "Subclasses", ok: list.every(c => c.lv < C[c.name][0] || c.sub) });
  if (list.length > 1) checks.push({ key: "multi", label: "Multiclass ability minimums (13)", ok: list.every(c => meets(c.name)) });
  checks.push({ key: "asi", label: "Ability score improvements", ok: picks().every(p => p.feat || (p.a && p.b)) });
  checks.push({ key: "choices", label: "Feature choices", ok: choiceSlots().every(x => x.value) });
  return checks;
};

function derived() {
  const list = classes(), sc = R.scores(), con = mod(sc.CON), feats = picks().map(p => p.feat).filter(Boolean);
  const die = n => DATA.classReference[n].hitDie;
  let hp = list.length ? die(list[0].name) - (die(list[0].name) / 2 + 1) : 0;
  list.forEach(c => hp += c.lv * (die(c.name) / 2 + 1));
  hp += S.level * (con + (feats.includes("Tough") ? 2 : 0) + (S.subrace === "Hill Dwarf" ? 1 : 0));
  const casters = list.map(c => ({ c, d: /Eldritch Knight|Arcane Trickster/.test(c.sub) ? 3 : C[c.name][1] })).filter(x => x.d && !(x.d === 3 && x.c.lv < 3) && !(x.d === 2 && x.c.lv < 2 && x.c.name !== "Artificer"));
  const caster = casters.length === 1 ? Math.ceil(casters[0].c.lv / casters[0].d)
    : casters.reduce((n, { c, d }) => n + (c.name === "Artificer" ? Math.ceil(c.lv / 2) : Math.floor(c.lv / d)), 0);
  const w = list.find(c => c.name === "Warlock");
  return { classes: list, hp: list.length ? hp : "—", proficiency: sign(pb()), feats,
    spellSlots: caster ? [...SLOTS[caster - 1]].map((n, i) => `L${i + 1}: ${n}`) : [],
    pactSlots: w ? `${w.lv < 2 ? 1 : w.lv < 11 ? 2 : w.lv < 17 ? 3 : 4} × level ${Math.min(5, Math.ceil(w.lv / 2))}` : "",
    choices: choiceSlots().filter(x => x.value).map(x => `${x.label}: ${x.value}`),
    features: list.flatMap(c => C[c.name][4].split(";").map(f => [parseInt(f), f.replace(/^\d+ /, "")]).filter(f => f[0] <= c.lv).map(f => `${c.name} ${f[0]}: ${choiceSlots().filter(x => x.id.startsWith(c.name) && x.label.endsWith(" feature")).reduce((t, x) => { const base = { "Favored Foe": "Favored Enemy", "Deft Explorer": "Natural Explorer", "Primal Awareness": "Primeval Awareness", "Nature's Veil": "Hide in Plain Sight" }[x.value]; return base ? t.replace(base, x.value) : t; }, f[1])}`)),
    multiclassProficiencies: list.slice(1).map(c => `${c.name}: ${C[c.name][3]}`) };
}
const items = l => l.length ? `<ul>${l.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : "<p>None yet</p>";

// [class, subclass, levels granting a pick, title, options]. * = Tasha's, "9:" = minimum class level
const STYLE = "Archery,Defense,Dueling,Great Weapon Fighting,Protection,Two-Weapon Fighting,Blind Fighting*,Interception*,Superior Technique*,Thrown Weapon Fighting*,Unarmed Fighting*";
const CH = [
["Fighter","","1","Fighting style",STYLE],["Fighter","Champion","10","Second fighting style",STYLE],
["Paladin","","2","Fighting style","Defense,Dueling,Great Weapon Fighting,Protection,Blessed Warrior*,Blind Fighting*,Interception*"],
["Ranger","","2","Fighting style","Archery,Defense,Dueling,Two-Weapon Fighting,Blind Fighting*,Druidic Warrior*,Thrown Weapon Fighting*"],
["Ranger","","1","Enemy feature","Favored Enemy,Favored Foe*"],["Ranger","","1","Explorer feature","Natural Explorer,Deft Explorer*"],
["Ranger","","3","Awareness feature","Primeval Awareness,Primal Awareness*"],["Ranger","","10","Stealth feature","Hide in Plain Sight,Nature's Veil*"],
["Ranger","Hunter","3","Hunter's prey","Colossus Slayer,Giant Killer,Horde Breaker"],["Ranger","Hunter","7","Defensive tactics","Escape the Horde,Multiattack Defense,Steel Will"],
["Ranger","Hunter","11","Multiattack","Volley,Whirlwind Attack"],["Ranger","Hunter","15","Superior defense","Evasion,Stand Against the Tide,Uncanny Dodge"],
["Cleric","","8","8th-level strike","Domain feature,Blessed Strikes*"],
["Sorcerer","","3 3 10 17","Metamagic","Careful,Distant,Empowered,Extended,Heightened,Quickened,Subtle,Twinned,Seeking*,Transmuted*"],
["Sorcerer","Draconic Bloodline","1","Dragon ancestor","Black,Blue,Brass,Bronze,Copper,Gold,Green,Red,Silver,White"],
["Warlock","","3","Pact boon","Blade,Chain,Tome,Talisman*"],
["Warlock","","2 2 5 7 9 12 15 18","Eldritch invocation","Agonizing Blast,Armor of Shadows,Beast Speech,Beguiling Influence,Devil's Sight,Eldritch Mind*,Eldritch Sight,Eldritch Spear,Eyes of the Rune Keeper,Fiendish Vigor,Gaze of Two Minds,Mask of Many Faces,Misty Visions,Repelling Blast,Book of Ancient Secrets,Voice of the Chain Master,Thief of Five Fates,5:Mire the Mind,5:One with Shadows,5:Sign of Ill Omen,5:Thirsting Blade,7:Bewitching Whispers,7:Dreadful Word,7:Sculptor of Flesh,9:Ascendant Step,9:Minions of Chaos,9:Otherworldly Leap,9:Whispers of the Grave,12:Lifedrinker,15:Chains of Carceri,15:Master of Myriad Forms,15:Visions of Distant Realms,15:Witch Sight"],
["Warlock","The Genie","1","Genie kind","Dao,Djinni,Efreeti,Marid"],
["Fighter","Battle Master","3 3 3 7 7 10 10 15 15","Maneuver","Commander's Strike,Disarming Attack,Distracting Strike,Evasive Footwork,Feinting Attack,Goading Attack,Lunging Attack,Maneuvering Attack,Menacing Attack,Parry,Precision Attack,Pushing Attack,Rally,Riposte,Sweeping Attack,Trip Attack,Ambush*,Bait and Switch*,Brace*,Commanding Presence*,Grappling Strike*,Quick Toss*,Tactical Assessment*"],
["Fighter","Arcane Archer","3 3 7 10 15 18","Arcane shot","Banishing,Beguiling,Bursting,Enfeebling,Grasping,Piercing,Seeking,Shadow"],
["Fighter","Rune Knight","3 3 7 10 15","Rune","Cloud,Fire,Frost,Stone,7:Hill,7:Storm"],
["Barbarian","Path of the Totem Warrior","3","Totem spirit","Bear,Eagle,Wolf,Elk,Tiger"],["Barbarian","Path of the Totem Warrior","6","Aspect of the beast","Bear,Eagle,Wolf,Elk,Tiger"],["Barbarian","Path of the Totem Warrior","14","Totemic attunement","Bear,Eagle,Wolf,Elk,Tiger"],
["Barbarian","Path of the Storm Herald","3","Storm environment","Desert,Sea,Tundra"],
["Druid","Circle of the Land","2","Land","Arctic,Coast,Desert,Forest,Grassland,Mountain,Swamp,Underdark"]];
const choiceSlots = () => classes().flatMap(c => CH.filter(h => h[0] === c.name && (!h[1] || h[1] === c.sub)).flatMap(h => {
  const tce = !Array.isArray(rules().books) || rules().books.includes("TCE");
  const list = h[4].split(",").filter(o => (tce || !o.endsWith("*")) && c.lv >= (parseInt(o) || 0)).map(o => o.replace(/^\d+:|\*$/g, ""));
  const got = S.choice?.[c.name + h[3]] || [];
  return h[2].split(" ").filter(l => c.lv >= +l).map((l, i) => ({ id: c.name + h[3], i, label: `${c.name}: ${h[3]}`, value: list.includes(got[i]) ? got[i] : "", list: list.filter(o => o === got[i] || !got.includes(o)) }));
}));
function board() {
  const list = classes(), rs = rules(), max = rs.maxLevel || 20;
  const rows = list.map((c, i) => `<li class="${i ? "" : "first"}">
    <div class="who"><b>${c.name}</b><small>${i ? "Added class" : "Starting class: saves, proficiencies, first hit die"}</small></div>
    <div class="step"><button data-lv="-1" data-i="${i}" aria-label="Remove a ${c.name} level" ${c.lv < 2 ? "disabled" : ""}>−</button><output>${c.lv}</output><button data-lv="1" data-i="${i}" aria-label="Add a ${c.name} level" ${S.level >= max ? "disabled" : ""}>+</button></div>
    ${c.lv >= C[c.name][0] ? `<select data-sub="${i}" aria-label="${c.name} subclass">${opt(DATA.classes[c.name].subs, c.sub, "Choose subclass")}</select>` : `<small>Subclass at ${c.name} level ${C[c.name][0]}</small>`}
    ${i && ["Bard","Ranger","Rogue"].includes(c.name) ? `<select data-m="${i - 1}" aria-label="${c.name} skill">${opt(c.name === "Bard" ? DATA.skills : DATA.classes[c.name].skills, S.multi[i - 1].skill, "Bonus skill")}</select>` : ""}
    ${i ? `<span><button data-first="${i - 1}">Make starting class</button> <button data-drop="${i - 1}">Remove</button></span>` : ""}</li>`).join("");
  const free = Object.keys(DATA.classes).filter(n => !list.some(c => c.name === n));
  return `<h2>Levels: ${list.map(c => `${c.name} ${c.lv}`).join(" + ")} = ${S.level}</h2><ul class="board">${rows}</ul>` +
    (rs.multiclass !== false && S.level < max ? `<select data-add aria-label="Multiclass">${opt(free, "", "Multiclass into…")}</select>` : "");
}
const classStep = renderStep[2];
renderStep[2] = () => {
  const list = classes(), rs = rules(), prof = R.proficientSkills();
  const ch = choiceSlots().map(x => `<div class="row"><b>${x.label}</b><select data-choice="${x.id}" data-i="${x.i}" aria-label="${x.label}">${opt(x.list, x.value, "Choose")}</select></div>`).join("");
  const asi = slotsOf().map(s => { const p = S.asi?.[s.key] || {}; const f = (k, label, l) => `<select data-asi="${s.key}" data-k="${k}" aria-label="${s.label} ${label}">${opt(l, p[k], label)}</select>`;
    return `<div class="row"><b>${s.label}</b>${p.feat ? "" : f("a", "+1 ability", A) + f("b", "+1 ability", A)}${rs.feats === false || p.a || p.b ? "" : f("feat", "or a feat", FEATS)}</div>`; }).join("");
  const xp = xpMax() ? `<h2>Expertise (${S.expertise.length}/${xpMax()})</h2><div class="specimen-rack">${[...prof, ...(list.some(c => c.name === "Rogue") ? ["Thieves' tools"] : [])].map(s => choice("xp", s, s, S.expertise.includes(s))).join("")}</div>` : "";
  return classStep() + (ch ? `<h2>Feature choices</h2>${ch}` : "") + (asi ? `<h2>Ability score improvements</h2>${asi}` : "") + xp;
};
renderStep[3] = () => {
  const sc = R.scores(), used = A.map(a => Number(S.assign[a]));
  const cards = A.map(a => { const base = Number(S.assign[a] || 0);
    return `<div class="card ${base ? "set" : ""}" data-ability-slot="${a}"><h3>${a}</h3><output>${base ? sc[a] : "—"}</output>
    <span>${base ? `Modifier ${R.modifier(sc[a])}` : "Not set"}</span>
    <select data-score="${a}" aria-label="${a} base score">${opt(R.scoreArray, base, "Pick")}</select>
    <span>${base ? `${base} base, ${sign(sc[a] - base)} bonus` : ""}</span></div>`; }).join("");
  return `<section><h2>Ability scores</h2><p>Pick a score in each box, or drag one onto it. Picking a used score swaps the two.</p>
  <div class="pearl-tray">${R.scoreArray.filter(v => !used.includes(v)).map(v => `<span class="pearl" draggable="true" data-ability="${v}">${v}</span>`).join("") || "All six assigned"}</div>
  <div class="abilities">${cards}</div></section>`;
};
renderStep[6] = () => {
  const d = derived(), sc = R.scores(), prof = R.proficientSkills(), saves = R.saves(), bg = DATA.backgroundReference[S.background] || {}, e = escapeHtml;
  const race = !S.subrace || S.subrace === S.race ? S.race : `${S.race} (${S.subrace})`;
  const part = (title, body) => `<section><h3>${title}</h3>${body}</section>`;
  const line = (on, x, name, val) => `<li class="${on ? "on" : ""}"><i aria-hidden="true">${x ? "◆◆" : on ? "◆" : "◇"}</i><span>${name}</span><b>${val}</b></li>`;
  const dice = Object.entries(d.classes.reduce((m, c) => { const h = DATA.classReference[c.name].hitDie; m[h] = (m[h] || 0) + c.lv; return m; }, {})).map(([h, n]) => `${n}d${h}`).join(" + ");
  const first = d.classes[0] ? DATA.classReference[d.classes[0].name] : {};
  const features = d.classes.map(c => `<h4>${c.name} ${c.lv}${c.sub ? `, ${e(c.sub)}` : ""}</h4><dl>${d.features.filter(f => f.startsWith(c.name + " ")).map(f => { const [head, text] = f.split(": "); return `<dt>${head.slice(c.name.length + 1)}</dt><dd>${text}</dd>`; }).join("")}</dl>`).join("");
  const slots = d.spellSlots.map(t => { const [l, n] = t.split(": "); return line(true, false, `Level ${l.slice(1)}`, "○ ".repeat(+n)); }).join("") + (d.pactSlots ? line(true, false, "Pact magic", d.pactSlots) : "");
  const facts = [["Armor", first.armor], ["Weapons", first.weapons], ["Tools", [...(first.tools || []), ...(bg.tools || [])]], ["Languages", languageSummary()]]
    .map(([k, v]) => `<p><b>${k}.</b> ${e(v?.join(", ") || "None")}</p>`).join("") + d.multiclassProficiencies.map(t => `<p>${e(t)}</p>`).join("");
  return `<article class="codex">
  <header class="crest"><h2>${e(S.name || "Unnamed")}</h2>
    <p>Level ${S.level} ${e(race)} ${d.classes.map(c => `${c.name} ${c.lv}`).join(" / ")}</p>
    <p>${e(S.background)}${S.alignment ? `, ${e(S.alignment)}` : ""}</p></header>
  <div class="scores">${A.map(a => `<div><span>${a}</span><strong>${R.modifier(sc[a])}</strong><b>${sc[a]}</b></div>`).join("")}</div>
  <div class="vital-band">${[["Hit points", d.hp], ["Armor class", 10 + mod(sc.DEX)], ["Initiative", sign(mod(sc.DEX))], ["Proficiency", d.proficiency], ["Passive Perception", 10 + Number(R.skillModifier("Perception"))], ["Hit dice", dice || "—"]].map(([k, v]) => `<div><strong>${v}</strong><span>${k}</span></div>`).join("")}</div>
  <div class="leaves"><div>
    ${part("Saving throws", `<ul>${A.map(a => line(saves.includes(a), false, a, R.savingThrowModifier(a))).join("")}</ul>`)}
    ${part("Skills", `<ul>${DATA.skills.map(n => line(prof.includes(n), S.expertise.includes(n), n, R.skillModifier(n))).join("")}</ul><small>◇ untrained, ◆ proficient, ◆◆ expertise. Armor class is unarmored.</small>`)}
    ${part("Proficiencies and languages", facts)}
  </div><div>
    ${part("Class features", features)}
    ${d.choices.length ? part("Chosen options", d.choices.map(t => `<p>${e(t)}</p>`).join("")) : ""}
    ${d.feats.length ? part("Feats", `<p>${e(d.feats.join(", "))}</p>`) : ""}
    ${slots ? part("Spellcasting", `<ul>${slots}</ul>`) : ""}
    ${part("Background", `<p><b>${e(S.background)}.</b> ${e(bg.feature || "")}</p>${bg.equipment ? `<p>${e(bg.equipment)}</p>` : ""}`)}
    ${S.notes ? part("Notes", `<p class="notes">${e(S.notes)}</p>`) : ""}
  </div></div>
  <footer><div class="signed"><span>${e(S.player)}</span><small>Player</small></div>
    <div class="seal" aria-label="Level ${S.level}">${S.level}</div>
    <div class="signed"><span>${e(S.campaign)}</span><small>Campaign</small></div></footer>
  <div class="codex-actions"><button class="seal-btn" data-save>Save character</button><button onclick="window.print()">Print or save as PDF</button></div>
  </article>`;
};
let peek = "";
function preview() {
  const el = document.querySelector(".preview-body");
  if (!el) return;
  const d = derived(), sc = R.scores(), prof = R.proficientSkills();
  const missing = R.validation().filter(c => !c.ok).map(c => c.label);
  const race = !S.subrace || S.subrace === S.race ? S.race : `${S.race} (${S.subrace})`;
  const sec = (kind, title, body) => `<div class="pv ${kind}"><h3>${title}</h3>${body}</div>`;
  const fact = (k, v) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`;
  const skills = [...DATA.skills, "Thieves' tools"].filter(n => prof.includes(n) || (n === "Thieves' tools" && S.expertise.includes(n))).map(n => {
    const x = S.expertise.includes(n);
    return `<li class="${x ? "exp" : ""}"><span>${n}${x ? "<small>Expertise</small>" : ""}</span>${DATA.skills.includes(n) ? `<b>${R.skillModifier(n)}</b>` : ""}</li>`;
  }).join("");
  const pips = (label, n) => `<li><span>${label}</span><b class="pips" role="img" aria-label="${n} slots">${"◆".repeat(n)}</b></li>`;
  const slots = d.spellSlots.map((t, i) => pips(`${["1st", "2nd", "3rd"][i] || i + 1 + "th"} level`, +t.split(": ")[1])).join("");
  const pact = d.pactSlots ? d.pactSlots.split(" ") : null;
  el.innerHTML = `${peek}<h2>${escapeHtml(S.name || "Unnamed")}</h2>
  <dl>${fact("Race", race || "Not chosen")}${fact("Class", d.classes.map(c => `${c.name} ${c.lv}`).join(", ") || "Not chosen")}${fact("Background", S.background || "Not chosen")}</dl>
  ${sec("vitals", "Vital statistics", `<div class="stats">${A.map(a => `<div>${a}<b>${S.assign[a] ? sc[a] : "—"}</b>${S.assign[a] ? R.modifier(sc[a]) : ""}</div>`).join("")}</div>
    <dl>${fact("Level", S.level)}${fact("Hit points", S.assign.CON && d.classes.length ? d.hp : "—")}${fact("Proficiency bonus", d.proficiency)}${fact("Initiative", S.assign.DEX ? R.modifier(sc.DEX) : "—")}${fact("Passive Perception", S.assign.WIS ? 10 + Number(R.skillModifier("Perception")) : "—")}</dl>`)}
  ${sec("skills", "Trained skills", skills ? `<ul>${skills}</ul>` : "<p>None yet</p>")}
  ${sec("tongues", "Languages", items(languageSummary()))}
  ${slots || pact ? sec("magic", "Spell slots", `<ul>${slots}${pact ? pips(`Pact, level ${pact[3]}`, +pact[0]) : ""}</ul>`) : ""}
  ${sec("todo", "Still to choose", missing.length ? items(missing) : "<p>Nothing left</p>")}`;
}
function look(e) {
  const b = e.target.closest?.(".specimen[data-type]");
  if (!b) return;
  const v = b.dataset.value, t = b.dataset.type;
  const info = t === "race" ? Object.entries(DATA.races[v]?.fixed || {}).map(x => `${x[0]} +${x[1]}`) :
    t === "className" ? [`Hit die d${DATA.classReference[v].hitDie}`, `Saves ${DATA.classes[v].saves.join(", ")}`, C[v][4].split(";")[0].slice(2)] :
    t === "background" ? DATA.backgroundSkills[v] || [] : null;
  if (info) { peek = `<div class="peek"><h3>${escapeHtml(v)}</h3>${items(info)}</div>`; preview(); }
}
document.addEventListener("mouseover", look);
document.addEventListener("focusin", look);
document.addEventListener("mouseout", e => { if (peek && e.target.closest(".specimen")) { peek = ""; preview(); } });
document.addEventListener("input", preview);
document.addEventListener("change", e => {
  const t = e.target, v = t.value, k = t.dataset.k;
  if (t.dataset.score) {
    const a = t.dataset.score, other = A.find(x => x !== a && Number(S.assign[x]) === +v), old = S.assign[a];
    if (other) old ? S.assign[other] = old : delete S.assign[other];
    v ? S.assign[a] = +v : delete S.assign[a];
  }
  else if (t.hasAttribute("data-add")) { (S.multi ||= []).push({ name: v, lv: 1 }); S.level++; }
  else if (t.dataset.sub) +t.dataset.sub ? S.multi[t.dataset.sub - 1].sub = v : S.subclass = v;
  else if (t.dataset.m) S.multi[t.dataset.m].skill = v;
  else if (t.dataset.choice) ((S.choice ||= {})[t.dataset.choice] ||= [])[t.dataset.i] = v;
  else if (t.dataset.asi) ((S.asi ||= {})[t.dataset.asi] ||= {})[k] = v;
  else return;
  render();
});
document.addEventListener("click", e => {
  const d = e.target.closest("[data-drop]"), x = e.target.closest('[data-type="xp"]'), step = e.target.closest("[data-lv]"), first = e.target.closest("[data-first]");
  if (x) { e.stopImmediatePropagation(); toggleLimited(S.expertise, x.dataset.value, xpMax()); }
  else if (d) { S.level -= S.multi[d.dataset.drop].lv; S.multi.splice(d.dataset.drop, 1); }
  else if (step) { const n = +step.dataset.lv, i = +step.dataset.i; S.level += n; if (i) S.multi[i - 1].lv += n; }
  else if (first) {
    const i = +first.dataset.first, [main] = classes(), m = S.multi[i];
    S.multi[i] = { name: main.name, lv: main.lv, sub: main.sub };
    S.className = m.name; S.subclass = m.sub || ""; S.classSkills = [];
  }
  else return;
  render();
}, true);
const baseSave = buildSaveData;
buildSaveData = () => { const out = baseSave(); out.characterSheet.progression = derived(); return out; };
const baseRender = window.render;
window.render = () => {
  peek = "";
  baseRender();
  const rack = document.querySelector('[data-type="subclass"]')?.closest(".specimen-rack");
  if (rack) { let n = rack.previousElementSibling; if (n.matches(".rack-search")) { const p = n.previousElementSibling; n.remove(); n = p; } n.remove(); rack.remove(); }
  if (S.step === 2 && S.className) document.querySelector(".discipline-grid").insertAdjacentHTML("afterend", board());
  S.expertise = S.expertise.slice(0, xpMax());
  if (S.step === 6) return $(".hull").classList.add("final");
  const side = document.createElement("aside");
  side.className = "preview"; side.setAttribute("aria-label", "Character preview");
  side.innerHTML = `<div class="preview-body"></div>`;
  $(".hull").append(side);
  preview();
};
})();
