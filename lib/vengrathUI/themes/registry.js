/** Canonical theme metadata supported by Vengrath Interface Kit. */
export const THEMES = Object.freeze([
  Object.freeze({ id: "arcane-dark-academia", name: "Arcane Dark Academia" }),
  Object.freeze({ id: "flowery-garden", name: "Flowery Garden" }),
  Object.freeze({ id: "rich-art-deco", name: "Rich Art Deco" }),
  Object.freeze({ id: "blood-red-snow-white", name: "Blood Red Snow White" }),
  Object.freeze({ id: "vengrath-editorial", name: "Vengrath Editorial" }),
  Object.freeze({ id: "vice-city-after-dark", name: "Vice City After Dark" }),
  Object.freeze({ id: "cyberpunk-terminal", name: "Cyberpunk Terminal" }),
  Object.freeze({ id: "odyssey", name: "Odyssey" }),
  Object.freeze({ id: "opera-des-ombres", name: "Opéra des Ombres" }),
  Object.freeze({ id: "ghoul-hour", name: "Ghoul Hour" }),
  Object.freeze({ id: "bal-szeptanych-masek", name: "Bal Szeptanych Masek" }),
  Object.freeze({ id: "lost-mine-of-phandelver", name: "Lost Mine of Phandelver" }),
  Object.freeze({ id: "dwarven-runes", name: "Dwarven Runes" }),
  Object.freeze({ id: "icespire-peak", name: "Icespire Peak" }),
  Object.freeze({ id: "masks-of-nyarlathotep", name: "Masks of Nyarlathotep" }),
  Object.freeze({ id: "orient-express", name: "Horror w Orient Expresie" }),
  Object.freeze({ id: "curse-of-strahd", name: "Curse of Strahd" }),
  Object.freeze({ id: "zlota-herezja", name: "Złota Herezja" }),
  Object.freeze({ id: "belle-epoque-romana", name: "Belle Époque Romana" }),
  Object.freeze({ id: "orbital-wall", name: "Orbital Wall" }),
  Object.freeze({ id: "modular-rack", name: "Modular Rack" }),
  Object.freeze({ id: "rise-of-the-drow", name: "Rise of the Drow" })
]);
export const THEME_IDS = Object.freeze(THEMES.map(theme => theme.id));
