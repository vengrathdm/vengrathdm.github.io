# Vengrath

Vengrath is a static website published at <https://vengrathdm.github.io/>. Public pages live directly in the repository root and use root-level slug URLs.

## Repository layout

```text
.
├── index.html              # Voronoi home page at /
├── core/                   # Shared home assets and canonical data
├── <slug>/                 # Campaigns, tools, archives, and draft templates
├── desktop-tools/           # Sources for Windows desktop applications
├── scripts/                 # Pages artifact assembly
└── .github/workflows/       # Publishing and desktop build workflows
```

For example, `the-dragons-due/index.html` is served at `/the-dragons-due/`, and `playlist-transcriber/index.html` at `/playlist-transcriber/`. Public pages do not use `page/`, `Tools/`, `pages/`, or `home/` URL prefixes.

## Home catalogue and canonical data

- `core/data/site-pages.json` controls the order, labels, tags, visibility, URL, and Voronoi artwork for home cards.
- `core/graphics/voronoi/` contains the card artwork.
- `core/data/characters.json` is the canonical character catalogue.
- `core/data/achievements.json` is the canonical achievement catalogue.
- `core/portraits/` contains character portraits.

Keep campaign-specific presentation, styles, scripts, content, and assets with their slug. Shared core files are available for site-wide data and reusable behavior; page-specific visual design belongs to the page.

## Adding a slug

1. Add a lowercase kebab-case directory in the repository root.
2. Keep the page's files and local assets inside that directory.
3. Use `/core/...` for shared core data or assets and `/<slug>/...` for links to the page's own public route.
4. Add or update a record in `core/data/site-pages.json` when the page should appear on the Voronoi home page.

The home page is the root `index.html`. Keep tool pages and `draft-templates` at the same level as campaigns.

## GitHub Pages publishing

`.github/workflows/pages.yml` assembles a deploy artifact from the root website folders. It excludes repository documentation, build scripts, and desktop application sources. In repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

The `dist/` folder is generated for deployment and is ignored by Git. The source of truth remains the root pages and `core/` data.
