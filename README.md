# Vengrath

Vengrath is a static website published with GitHub Pages at <https://vengrathdm.github.io/>. The repository is the source of truth; the publishing workflow assembles the public files and deploys them through GitHub Actions.

## Repository map

Source folders are grouped by category while `scripts/build-pages.mjs` flattens each category's child folders into the root of `dist/` so every public URL stays short (for example, `campaigns/the-dragons-due/` publishes at `/the-dragons-due/`):

```text
.
├── index.html                     # Public home page shell
├── home/                          # Home page script, styles, catalog, and rendering modules
├── core/                          # Shared site data, templates, vendor assets, cursor, and media
│   └── media/                     # Shared character portraits, wide portraits, and chibi art
├── campaigns/                     # Campaign and adventure page slugs (published at /<slug>/)
├── lore/                          # Lore, wikis, and worldbuilding collections (published at /<slug>/)
├── archives/                      # Legacy versions and themed adaptations (published at /<slug>/)
├── tools/                         # Standalone browser tools and templates (published at /<slug>/)
├── vengrath-ui/                   # UI library source, build, and demos
├── desktop-tools/                 # Windows desktop application sources (excluded from Pages)
├── experiments/                   # Prototypes and exploratory pages
├── scripts/                       # Site assembly and repository automation
├── .github/workflows/             # Build, deployment, and automation workflows
├── README.md                      # Project conventions and deployment guide
└── FILE-MAP.md                    # Detailed repository navigation index
```

`core/data/site-pages.json` controls which entries appear in the home catalog. Its `visibility` field only controls catalog visibility; it does not make a copied file private.

The Pages build injects one shared cursor runtime on every HTML page: Heartwell is the default, and Red Hand opts into its own cursor with `data-cursor-theme="red-hand"` on `<body>`.

Every slug directory under `campaigns/`, `lore/`, `archives/`, and `tools/` is published at the root path `/<slug>/` (and the build throws an error if two categories define the same slug). The root `index.html` is the home page at `/`.

## Home page data

- `core/data/site-pages.json` defines the home page cards, including their order, labels, tags, visibility, URL, and artwork.
- `core/graphics/voronoi/` contains the home page card images.
- `core/data/characters.json` and `core/data/achievements.json` are canonical character and achievement data.
- `core/media/portraits/`, `core/media/portraits_wide/`, and `core/media/chibi/` contain shared character artwork.

Keep campaign-specific markup, styling, scripts, and assets inside that campaign's slug. Shared assets should live in `core/` only when multiple pages actually use them.

## Heartwell

The main Książęta Heartwell campaign page is `campaigns/ksiazeta-heartwell/index.html`. Its six campaign views are sections of one page, addressed by URL fragments such as `#page-overview`, `#page-factions`, `#page-case`, `#page-sessions`, `#page-map`, and `#page-relationships`. Character profiles and the interactive map tools remain separate pages under the same slug.

## Adding a public page

1. Create a lowercase, kebab-case directory inside `campaigns/`, `lore/`, `archives/`, or `tools/`.
2. Add an `index.html` for a page that should open at `/<slug>/`.
3. Keep the page's unique assets and code within its slug; link to site-wide shared files using `/core/...` URLs.
4. Add a record to `core/data/site-pages.json` if the page should appear on the home page.
5. Check that internal links use the published root-level slug paths (`/<slug>/`, `/core/...`).

## GitHub Pages deployment

The `Publish Vengrath site` workflow runs on pushes to `main` and manual dispatch. It invokes `scripts/build-pages.mjs` to assemble a temporary `dist/` artifact, flatten categorized slug folders into `dist/<slug>/`, and audit local references and the campaign registry. Findings are written to the generated `build-reports/pages-audit.json` file and uploaded as the `pages-audit-report` workflow artifact; findings do not block deployment. Desktop application sources and repository-only files are excluded from the public artifact. The generated `dist/` and `build-reports/` directories are ignored by Git.

In the repository's GitHub settings, configure **Pages → Build and deployment → Source** as **GitHub Actions**. The build uses Node.js built-ins and does not require installing project packages.

**Do not add smoke tests to this repository.** Do not introduce browser-based smoke tests, Playwright checks, or other smoke-test scripts into the site build or GitHub Actions workflows. Keep the publishing workflow focused on assembling and deploying the site; the existing reference and campaign-registry audit may remain.

## Relationship and map data automation

The `Update relationship map data` and `Update map data` workflows accept a `repository_dispatch` event with a base64-encoded JSON payload and an optional `target_path`. Both legacy root-relative targets (for example `arcanum/Notatki/data/relationships.json`) and categorized targets (`lore/arcanum/Notatki/data/relationships.json`) are allow-listed and mapped to the repository's categorized file paths before validating, writing, and deploying.
