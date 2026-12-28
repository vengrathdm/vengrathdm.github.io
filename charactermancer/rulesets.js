/* PAGE OWNER FILE. One entry per ruleset shown on the start screen.
   books:  "*" or a list of book codes (see content.js)
   hide:   exact option names to remove
   tasha:  false removes free ability allocation (and races that need it)
   optional: maxLevel: 10, multiclass: false, feats: false */
window.RULESETS = [
  { id: "all", name: "Everything official", note: "All 2014-rules books in this file.", books: "*", hide: {}, tasha: true },
  { id: "core", name: "Player's Handbook only", note: "The classic core, fixed racial bonuses.", books: ["PHB"], hide: {}, tasha: false },
  { id: "vengrath", name: "Vengrath", note: "Example house rules. Edit me.", books: ["PHB","XGE","TCE","VGM","VRGR"],
    hide: { races: ["Kobold"], subraces: [], classes: [], subclasses: ["Twilight Domain"], backgrounds: ["Custom"] }, tasha: true },
];
