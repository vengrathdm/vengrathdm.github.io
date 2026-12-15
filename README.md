# Vengrath

Vengrath is a static website published with GitHub Pages at <https://vengrathdm.github.io/>. The repository is the source of truth; the publishing workflow assembles the public files and deploys them through GitHub Actions.

## Repository map

Root-level page folders are intentional: GitHub Pages serves a folder such as
`the-dragons-due/` at `/the-dragons-due/`. Grouping those folders under a new
`campaigns/` or `tools/` directory would change their URLs unless the build adds
an explicit path-mapping layer. Use this map to understand the root without
changing the URL layout:

```text
.
├── index.html, home.js, home.css  # Home page shell and presentation
├── home/                          # Home page catalog and rendering modules
├── core/                          # Shared site data, assets, templates, utilities
├── <page-slug>/                   # Campaigns, lore, archives, maps, and browser tools
├── vengrath-ui/                   # UI library source, build, and demos
├── VVNovelMaker/                  # Novel authoring application source
├── CoupleApp/, supabase/          # Couple application and its backend project
├── desktop-tools/                 # Windows desktop application sources
├── experiments/                   # Prototypes and exploratory pages
├── scripts/                       # Site assembly and repository automation
├── .github/workflows/             # Build, deployment, and automation workflows
├── README.md                      # Project conventions and deployment guide
└── FILE-MAP.md                    # Detailed repository navigation index
```

The root-level page folders are grouped by purpose in [FILE-MAP.md](./FILE-MAP.md),
whose detailed tree is a dated snapshot. This README describes the current
organizational conventions; the page registry and current files determine what
is active. `core/data/site-pages.json` controls which entries appear in the home
catalog. Its `visibility` field only controls catalog visibility; it does not
make a copied file private.

The Pages build injects one shared cursor runtime on every HTML page: Heartwell is the default, and Red Hand opts into its own cursor with `data-cursor-theme="red-hand"` on `<body>`.

Every public slug directory is published at the same path. For example, `the-dragons-due/index.html` is available at `/the-dragons-due/`. The root `index.html` is the home page at `/`.

## Home page data

- `core/data/site-pages.json` defines the home page cards, including their order, labels, tags, visibility, URL, and artwork.
- `core/graphics/voronoi/` contains the home page card images.
- `core/data/characters.json` and `core/data/achievements.json` are canonical character and achievement data.
- `core/portraits/` contains shared character portraits.

Keep campaign-specific markup, styling, scripts, and assets inside that campaign's slug. Shared assets should live in `core/` only when multiple pages actually use them.

## Heartwell

The main Książęta Heartwell campaign page is `ksiazeta-heartwell/index.html`. Its six campaign views are sections of one page, addressed by URL fragments such as `#page-overview`, `#page-factions`, `#page-case`, `#page-sessions`, `#page-map`, and `#page-relationships`. Character profiles and the interactive map tools remain separate pages under the same slug.

## Adding a public page

1. Create a lowercase, kebab-case directory at the repository root.
2. Add an `index.html` for a page that should open at `/<slug>/`.
3. Keep the page's unique assets and code within its slug; link to site-wide shared files using `/core/...` URLs.
4. Add a record to `core/data/site-pages.json` if the page should appear on the home page.
5. Check that internal links use the published root-level slug paths.

## GitHub Pages deployment

The `Publish Vengrath site` workflow runs on pushes to `main` and manual dispatch. It invokes `scripts/build-pages.mjs` to assemble a temporary `dist/` artifact and audit local references and the campaign registry. Findings are written to the generated `build-reports/pages-audit.json` file and uploaded as the `pages-audit-report` workflow artifact; findings do not block deployment. Desktop application sources and repository-only files are excluded from the public artifact. The generated `dist/` and `build-reports/` directories are ignored by Git.

In the repository's GitHub settings, configure **Pages → Build and deployment → Source** as **GitHub Actions**. The build uses Node.js built-ins and does not require installing project packages.

**Do not add smoke tests to this repository.** Do not introduce browser-based smoke tests, Playwright checks, or other smoke-test scripts into the site build or GitHub Actions workflows. Keep the publishing workflow focused on assembling and deploying the site; the existing reference and campaign-registry audit may remain.

## Relationship data automation

The `Update relationship map data` workflow accepts a `repository_dispatch` event with a base64-encoded JSON payload and an optional `target_path`. The target must exactly match one of the relationship data files allow-listed in `.github/workflows/update-relationships.yml`; the workflow validates the JSON structure before writing it and deploying the update.
