# Utopia* — utopiagalaxy.com

The website for **Utopia\***, a shared universe for AI-made shows: a front page at `/` and the wiki at `/wiki`.

*Terms and conditions apply.*

## Run it

```powershell
npm install
npm run dev      # http://localhost:3000 (wiki at /wiki)
npm run build    # static build, the same as Vercel runs
npm run check    # lists [[links]] to pages that don't exist yet, and pages nothing links to
```

## Where things live

- `content/wiki/` — one Markdown file per wiki page. The file name is the page's address: `content/wiki/the-tides.md` is `/wiki/the-tides`. `index.md` is the wiki's front page, at `/wiki`.
- `lib/wiki.ts` — reads the pages, resolves links, renders Markdown.
- `app/page.tsx` — the site's front page. `app/wiki/` — the wiki section (its sidebar is in `app/wiki/layout.tsx`).
- `app/globals.css` — the stylesheet for the whole site. `app/icon.svg` — the asterisk favicon.
- `public/galaxy.jpg` — the galaxy image on the front page, rendered by `llm_utopia/galaxy/generate_galaxy.py`.
- `app/map/` — the interactive galaxy map at `/map` (pan, zoom, search, sector grid, click a star for details).
- `public/map/galaxy.jpg` and `public/map/systems.json` — the map's image and data. Regenerate them with `llm_utopia/galaxy/export_map.py` (see below).
- Design notes and behind-the-scenes planning live in the separate `llm_utopia` folder. This repo holds only what readers see.

## Writing a page

Each page starts with frontmatter:

```yaml
---
title: The Tides
category: The galaxy        # sidebar group: Start here, The galaxy, The AIs, Beings, The frontier, Reference, Shows
status: setting             # setting | draft | canon
order: 11                   # position in its sidebar group
summary: One line under the title.
aliases: [tides, tide]      # other names that [[links]] can use
first_appearance: null      # e.g. "Episode 3" once it's on screen
updated: 2026-12-20
---
```

In the body:

- `[[The Tides]]` links to a page by title, slug or alias; `[[the-tides|the tides]]` sets the link text. A link to a page that doesn't exist yet shows in red.
- `{{setting}}` `{{draft}}` `{{canon}}` `{{rumor}}` `{{retconned}}` put a tag badge inline, usually at the start of a paragraph or list item.

What the tags mean:

| Tag | Meaning |
|---|---|
| Setting | Settled background, true in every show |
| Draft | Under consideration, not settled |
| Canon | Shown on screen in an episode |
| Rumor | A character said it |
| Retconned | Contradicted by a later episode (note which one) |

## Updating the map

From `llm_utopia\galaxy` (PowerShell):

```powershell
python export_map.py --size 4096 --out D:\github\nextjs_utopia_galaxy_com\public\map
```

This writes a fresh galaxy image and the list of every story world and charted system (positions, names, sectors, regions, arms). The charted systems come from the locked list, so they don't move.

## Deploying

Built for Vercel: import the repo as a Next.js project, then add `utopiagalaxy.com` (and `www`) under the project's Domains settings and create the DNS records Vercel shows at the domain registrar.

`wiki.utopiagalaxy.com` can be added to the same project too: `next.config.mjs` redirects anything on that host to the matching page under `utopiagalaxy.com/wiki`, so both addresses work.

History: the wiki started as its own repo, `nextjs_utopia_wiki`, which is kept as a backup.
