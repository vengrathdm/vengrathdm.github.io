# Vengrath — Repository File Map

> **Purpose:** Navigation index for developers, AI assistants, code agents, search systems and other crawlers.
> **Repository:** [vengrathdm/vengrathdm.github.io](https://github.com/vengrathdm/vengrathdm.github.io)
> **Published site:** [https://vengrathdm.github.io/](https://vengrathdm.github.io/)
> **Branch mapped:** `main`
> **Snapshot date:** 2026-12-27

For architecture and deployment conventions, start with [README.md](./README.md).

## Key entry points

| Purpose | Path |
|---|---|
| Public home page | [`index.html`](./index.html) |
| Home page script | [`home/home.js`](./home/home.js) |
| Home page styles | [`home/home.css`](./home/home.css) |
| Main project and deployment guide | [`README.md`](./README.md) |
| AI and crawler discovery instructions | [`llms.txt`](./llms.txt) |
| Canonical home-page card registry | [`core/data/site-pages.json`](./core/data/site-pages.json) |
| Canonical character data | [`core/data/characters.json`](./core/data/characters.json) |
| Canonical achievement data | [`core/data/achievements.json`](./core/data/achievements.json) |
| Shared site assets and utilities | [`core/`](./core/) |
| Vengrath UI component library | [`vengrath-ui/`](./vengrath-ui/) |
| GitHub Pages build/deploy workflow | [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) |
| Pages build/assembly script | [`scripts/build-pages.mjs`](./scripts/build-pages.mjs) |

## Root directory overview

| Path | Role | Files |
|---|---|---:|
| [`.github/`](./.github/) | GitHub Actions workflows and automation | 8 |
| [`archives/`](./archives/) | Legacy versions and themed adaptations (flattened to `/<slug>/`) | 33 |
| [`campaigns/`](./campaigns/) | Campaign and adventure sites (flattened to `/<slug>/`) | 781 |
| [`core/`](./core/) | Shared site data, templates, vendor assets, cursor, and `core/media/` | 1034 |
| [`desktop-tools/`](./desktop-tools/) | Windows desktop app sources (excluded from Pages) | 6 |
| [`experiments/`](./experiments/) | Prototypes and exploratory pages | 30 |
| [`home/`](./home/) | Home page script, styles, catalog, and rendering modules | 6 |
| [`lore/`](./lore/) | Lore, wikis, and worldbuilding collections (flattened to `/<slug>/`) | 164 |
| [`scripts/`](./scripts/) | Site build and audit scripts | 3 |
| [`tools/`](./tools/) | Standalone browser tools and templates (flattened to `/<slug>/`) | 32 |
| [`vengrath-ui/`](./vengrath-ui/) | Vengrath UI component library source, build, and demos | 73 |

## Shared assets (`core/`)

| Subdirectory | Files |
|---|---:|
| [`core/cursor/`](./core/cursor/) | 5 |
| [`core/data/`](./core/data/) | 3 |
| [`core/graphics/`](./core/graphics/) | 68 |
| [`core/media/`](./core/media/) | 895 |
| [`core/mypictures/`](./core/mypictures/) | 20 |
| [`core/templates/`](./core/templates/) | 32 |
| [`core/vendor/`](./core/vendor/) | 11 |

Shared character artwork now lives under `core/media/` (`portraits/`, `portraits_wide/`, and `chibi/`).

## Campaigns (50)

| Folder | Published URL | Files |
|---|---|---:|
| [`campaigns/adventure-of-arcane-collapse/`](./campaigns/adventure-of-arcane-collapse/) | `/adventure-of-arcane-collapse/` | 6 |
| [`campaigns/assault-on-castle-blackrose/`](./campaigns/assault-on-castle-blackrose/) | `/assault-on-castle-blackrose/` | 6 |
| [`campaigns/barber-of-silverymoon/`](./campaigns/barber-of-silverymoon/) | `/barber-of-silverymoon/` | 6 |
| [`campaigns/blood-red-snow-white/`](./campaigns/blood-red-snow-white/) | `/blood-red-snow-white/` | 23 |
| [`campaigns/cemetery-of-dragons/`](./campaigns/cemetery-of-dragons/) | `/cemetery-of-dragons/` | 6 |
| [`campaigns/curse-of-strahd/`](./campaigns/curse-of-strahd/) | `/curse-of-strahd/` | 31 |
| [`campaigns/darkon/`](./campaigns/darkon/) | `/darkon/` | 68 |
| [`campaigns/descent-into-avernus/`](./campaigns/descent-into-avernus/) | `/descent-into-avernus/` | 6 |
| [`campaigns/dom-malowanych-luster/`](./campaigns/dom-malowanych-luster/) | `/dom-malowanych-luster/` | 6 |
| [`campaigns/dragon-of-dampen-depths/`](./campaigns/dragon-of-dampen-depths/) | `/dragon-of-dampen-depths/` | 6 |
| [`campaigns/dragon-of-icespire-peak/`](./campaigns/dragon-of-icespire-peak/) | `/dragon-of-icespire-peak/` | 6 |
| [`campaigns/drakkenheim/`](./campaigns/drakkenheim/) | `/drakkenheim/` | 24 |
| [`campaigns/dungeons-of-drakkenheim/`](./campaigns/dungeons-of-drakkenheim/) | `/dungeons-of-drakkenheim/` | 39 |
| [`campaigns/forge-of-fury/`](./campaigns/forge-of-fury/) | `/forge-of-fury/` | 6 |
| [`campaigns/ghoul-hour/`](./campaigns/ghoul-hour/) | `/ghoul-hour/` | 7 |
| [`campaigns/gold-for-fools-and-princes/`](./campaigns/gold-for-fools-and-princes/) | `/gold-for-fools-and-princes/` | 7 |
| [`campaigns/hand-of-glory/`](./campaigns/hand-of-glory/) | `/hand-of-glory/` | 7 |
| [`campaigns/heroes-of-baldurs-gate/`](./campaigns/heroes-of-baldurs-gate/) | `/heroes-of-baldurs-gate/` | 11 |
| [`campaigns/heroes-of-drakkenheim/`](./campaigns/heroes-of-drakkenheim/) | `/heroes-of-drakkenheim/` | 20 |
| [`campaigns/hof/`](./campaigns/hof/) | `/hof/` | 14 |
| [`campaigns/irensberg/`](./campaigns/irensberg/) | `/irensberg/` | 21 |
| [`campaigns/ksiazeta-heartwell/`](./campaigns/ksiazeta-heartwell/) | `/ksiazeta-heartwell/` | 37 |
| [`campaigns/ku-chwale-tyra/`](./campaigns/ku-chwale-tyra/) | `/ku-chwale-tyra/` | 6 |
| [`campaigns/legends-of-barovia/`](./campaigns/legends-of-barovia/) | `/legends-of-barovia/` | 70 |
| [`campaigns/lost-mine-of-phandelver/`](./campaigns/lost-mine-of-phandelver/) | `/lost-mine-of-phandelver/` | 12 |
| [`campaigns/mayhem-in-earthspur-mines/`](./campaigns/mayhem-in-earthspur-mines/) | `/mayhem-in-earthspur-mines/` | 6 |
| [`campaigns/menaces-of-gloomforest/`](./campaigns/menaces-of-gloomforest/) | `/menaces-of-gloomforest/` | 7 |
| [`campaigns/menaces-of-irensberg/`](./campaigns/menaces-of-irensberg/) | `/menaces-of-irensberg/` | 8 |
| [`campaigns/mythic-odyssey-of-the-dragonlords/`](./campaigns/mythic-odyssey-of-the-dragonlords/) | `/mythic-odyssey-of-the-dragonlords/` | 9 |
| [`campaigns/neverwinter-intrygi-polnocnego-wybrzeza-mieczy/`](./campaigns/neverwinter-intrygi-polnocnego-wybrzeza-mieczy/) | `/neverwinter-intrygi-polnocnego-wybrzeza-mieczy/` | 6 |
| [`campaigns/odyssey/`](./campaigns/odyssey/) | `/odyssey/` | 90 |
| [`campaigns/raiders-of-the-serpent-sea/`](./campaigns/raiders-of-the-serpent-sea/) | `/raiders-of-the-serpent-sea/` | 3 |
| [`campaigns/red-hand-of-doom/`](./campaigns/red-hand-of-doom/) | `/red-hand-of-doom/` | 6 |
| [`campaigns/rime-of-the-frostmaiden/`](./campaigns/rime-of-the-frostmaiden/) | `/rime-of-the-frostmaiden/` | 7 |
| [`campaigns/rise-of-the-drow/`](./campaigns/rise-of-the-drow/) | `/rise-of-the-drow/` | 3 |
| [`campaigns/rise-of-tiamat/`](./campaigns/rise-of-tiamat/) | `/rise-of-tiamat/` | 28 |
| [`campaigns/sala-chwaly/`](./campaigns/sala-chwaly/) | `/sala-chwaly/` | 7 |
| [`campaigns/samotnie-przeciw-jednosci/`](./campaigns/samotnie-przeciw-jednosci/) | `/samotnie-przeciw-jednosci/` | 7 |
| [`campaigns/sands-of-doom/`](./campaigns/sands-of-doom/) | `/sands-of-doom/` | 8 |
| [`campaigns/shadow-of-the-sword-coast/`](./campaigns/shadow-of-the-sword-coast/) | `/shadow-of-the-sword-coast/` | 6 |
| [`campaigns/shards-of-the-past/`](./campaigns/shards-of-the-past/) | `/shards-of-the-past/` | 8 |
| [`campaigns/sons-of-azalin/`](./campaigns/sons-of-azalin/) | `/sons-of-azalin/` | 28 |
| [`campaigns/swiatynia-pierwotnego-zla/`](./campaigns/swiatynia-pierwotnego-zla/) | `/swiatynia-pierwotnego-zla/` | 27 |
| [`campaigns/the-dragon-and-the-kraken/`](./campaigns/the-dragon-and-the-kraken/) | `/the-dragon-and-the-kraken/` | 6 |
| [`campaigns/the-dragons-due/`](./campaigns/the-dragons-due/) | `/the-dragons-due/` | 23 |
| [`campaigns/the-sunless-citadel/`](./campaigns/the-sunless-citadel/) | `/the-sunless-citadel/` | 6 |
| [`campaigns/tomb-of-annihilation/`](./campaigns/tomb-of-annihilation/) | `/tomb-of-annihilation/` | 10 |
| [`campaigns/trouble-below-the-mountains-of-ash/`](./campaigns/trouble-below-the-mountains-of-ash/) | `/trouble-below-the-mountains-of-ash/` | 6 |
| [`campaigns/turn-back-the-endless-night/`](./campaigns/turn-back-the-endless-night/) | `/turn-back-the-endless-night/` | 6 |
| [`campaigns/turn-of-fortunes-wheel/`](./campaigns/turn-of-fortunes-wheel/) | `/turn-of-fortunes-wheel/` | 9 |

## Lore, wikis & settings (5)

| Folder | Published URL | Files |
|---|---|---:|
| [`lore/arcanum/`](./lore/arcanum/) | `/arcanum/` | 27 |
| [`lore/echtra-lore/`](./lore/echtra-lore/) | `/echtra-lore/` | 12 |
| [`lore/echtra-midst-the-sidhe/`](./lore/echtra-midst-the-sidhe/) | `/echtra-midst-the-sidhe/` | 51 |
| [`lore/echtra-zima-irgaeli/`](./lore/echtra-zima-irgaeli/) | `/echtra-zima-irgaeli/` | 13 |
| [`lore/heartwellwiki/`](./lore/heartwellwiki/) | `/heartwellwiki/` | 61 |

## Archives & adaptations (2)

| Folder | Published URL | Files |
|---|---|---:|
| [`archives/curse-of-strahd-muppet-show/`](./archives/curse-of-strahd-muppet-show/) | `/curse-of-strahd-muppet-show/` | 27 |
| [`archives/menaces-of-gloomforest-legacy/`](./archives/menaces-of-gloomforest-legacy/) | `/menaces-of-gloomforest-legacy/` | 6 |

## Browser tools & templates (6)

| Folder | Published URL | Files |
|---|---|---:|
| [`tools/charactermancer/`](./tools/charactermancer/) | `/charactermancer/` | 11 |
| [`tools/chibi/`](./tools/chibi/) | `/chibi/` | 5 |
| [`tools/draft-templates/`](./tools/draft-templates/) | `/draft-templates/` | 3 |
| [`tools/grimoire/`](./tools/grimoire/) | `/grimoire/` | 6 |
| [`tools/lulupdfprep/`](./tools/lulupdfprep/) | `/lulupdfprep/` | 1 |
| [`tools/playlist-transcriber/`](./tools/playlist-transcriber/) | `/playlist-transcriber/` | 6 |
