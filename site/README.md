# N.V.J.K Kartik: the desk

The personal site of N.V.J.K Kartik. The home page opens on a desk of chips, one for each thing he has built or studied. Hover a chip to see what it is. Click it and it lifts off the desk, and the four screens that explain it rise out of it. Under the desk the same works are a plain list, then the papers, the writing, and who he is.

## Run it

Requires Node 20.11 or newer (tested on 22).

```bash
cd site
npm install
npm run dev          # http://localhost:3000
```

Production build (static export to `out/`) and checks:

```bash
npm run build
npm run check        # internal links, anchors, titles, descriptions, OG images on every page
npm run lint
npx serve out        # preview the exact files that get deployed
```

## Deploy

Netlify builds `master` from `netlify.toml` at the repo root, which also holds the redirects for old URLs.

## Where things live

| Want to change…                                     | Edit                                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A work or paper: its words, its four screens, links | `content/works.ts`. The desk, the lists and the work pages all read it              |
| Name, about text, links                             | `content/profile.ts`                                                                |
| Jobs, dates and interests                           | `content/experience.ts`                                                             |
| Writing                                             | `npm run snapshot:writing` (pulls DEV and Medium into `content/writing/posts.json`) |
| Where each chip sits, and its colours               | `ROWS` and `HUES` in `components/desk/engine.ts`                                    |
| The desk's text and controls                        | `components/desk/Desk.tsx`                                                          |
| How a drawn screen looks                            | `lib/screens.ts`, and `.screen` in `app/globals.css`                                |
| A work's own page                                   | `components/work/WorkPage.tsx`                                                      |
| Sources for the facts                               | `docs/SOURCES.md`                                                                   |

The screens are drawings with made-up examples, and every place that shows them says so. They are never data.

`npm run brand` (with the site running on :3000, or pass a URL) renders the social image and the icons, in installed Chrome. `media-src/` holds original captures of older projects; nothing on the site uses them now.

## Stack

Next.js 16 (App Router, static export), React 19 and three.js. three.js loads only for the desk.

## Accessibility and motion

- The desk is an extra way in. Every work is also a link in the list below it. Without WebGL or JavaScript the desk is not shown.
- Keyboard: Tab reaches every chip, Enter opens it, Escape puts it back.
- `prefers-reduced-motion`: chips and screens change place at once, with no travel and no camera sway.
- The desk draws only while something on it is moving and it is on screen.
