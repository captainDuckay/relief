# Relief

**Every pixel is a place.** Relief is a design language of one bit, and an Angular component library that draws everything in tiles.

Every glyph, icon and control is a real 1-bit bitmap. Each lit pixel is painted as a tile with a gap and a soft shadow, tinted by blending into the plane beneath it, so tiles always come out as a deeper shade of the plane's hue.

## Run it

```sh
npm install
npm run storybook        # brand guide, components and showcase, at http://localhost:6006
# npm start, then /?page=os opens a whole desktop built from the components
# and /?page=play a playground of things a tile could be
npm start                # the showcase at http://localhost:4200, the settings app at /?page=settings
```

## What's here

| Path                               | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/brand/*.mdx`                  | The brand guide: principles, colour, grid and scale, typography, iconography, motion, depth, voice, engineering notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/lib/relief/core`              | The engine: 1-bit `Bitmap`, Relief Sans, Relief Icons, the tile painter and its resolution tiers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/lib/relief/*`                 | Components: surface, text, icon, button, icon button, FAB, checkbox, radio group, switch, slider, segmented button, text field, chip, progress, tabs, card, list item, dialog, snackbar, menu, tooltip, badge, navigation rail and bar, top app bar, date picker (day, range or year), time picker (dial or typed), search bar and search view, bottom and side sheets, full-screen dialog, carousel, split button, FAB menu, toolbars (docked, floating), navigation drawer, loading indicator, button group, and for a whole desktop: window, desktop, menu bar, desktop icons, dock, text area, scroll area, file list, tree, context menu, alert, notifications, popover, lock screen with sign-in, app switcher, file dialogs, drag and drop, clipboard and its viewer, keyboard shortcuts and their help sheet, preferences; divider, sketch |
| `src/lib/relief/styles/relief.css` | Design tokens: planes, tone, contrast, motion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/app/showcase`                 | The showcase page: the hero reel (six scripted scenes on a tilted plane, driven by a tiled pointer; `?scene=mail` starts at one), a control panel that changes the brand itself, windows showing the components at work (profile form, activity, inbox, gallery, alarm, paint, notes) and a type specimen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/app/settings`                 | A settings app on a Pale plane: Relief as everyday interface, with search, sheets, a holiday range and a wallpaper carousel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/app/os`                       | A whole desktop at `?page=os`: windows, menu bar, dock, lock screen and the other desktop components working together                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/app/play`                     | A playground at `?page=play`: eight toys that ask what else a tile could be. Bricks that rebuild themselves, sand, a town on a word, an island of stacked sheets, a lens (with your camera, if you like), a music box, moss, and a workshop that saves a 3D model or a knitting pattern. The rules of each toy are plain TypeScript in its `functions.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Checks

```sh
npx ng build                      # app
npx ng test --watch=false         # unit tests for the raster, font, tile geometry and the pages' pure functions
npx storybook tools test run      # every story, its play function and accessibility checks
```

Build Storybook with `npm run build-storybook` (the Angular builder), not `npx storybook build`: only the builder adds the app's global styles.

## Package

The library is published as [`@captainduckay/relief`](https://github.com/captainDuckay/relief/pkgs/npm/relief) on GitHub Packages. [How to install and use it](src/lib/README.md).

```sh
vp run build:package              # builds it to dist/package
git tag v0.2.0 && git push origin v0.2.0
```

Pushing a tag runs [`.github/workflows/publish.yml`](.github/workflows/publish.yml), which publishes the package with the version of the tag. The version in `src/lib/package.json` stays at 0.0.0.

## Performance report

Alongside the quality gate, CI measures every story in Chromium (1280×800 at DPR 2) and compares it with the last run on `main`. It never fails the build. It writes a table to the run's summary and adds a warning annotation for each story that is out of the ordinary.

For each story it records:

- paint time: total, average and slowest
- tiles on screen
- canvas memory
- which components took the most paint time

`<rl-tiles>` times each paint only when `globalThis.__reliefPaintLog` is an array, so production pays nothing.

A metric is flagged only when it rises past both a ratio and an absolute amount; the rules are `RULES` in [`scripts/perf/constants.ts`](scripts/perf/constants.ts):

- Memory and tiles on screen are exact, so they are flagged at a small rise.
- Times come from a shared runner, so they are flagged only at a large one.
- Stories that never stop painting (`(animates)` in the report) are compared on average and slowest paint only.
- A flagged story is measured again, up to twice; only a rise that every attempt shows is reported.

Run it locally:

```sh
npm run build-storybook
npm run perf:measure                                   # writes dist/perf/report.json
npm run perf:compare -- --baseline path/to/report.json # prints the summary
```

`main` saves its report as the baseline in the Actions cache; every branch compares with the latest one. A cache entry expires after 7 days unused, so after a quiet week the next run on `main` starts a fresh baseline. Each run's report is also uploaded as the `perf-report` artifact.

## CI and deployment

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to any branch. The quality gate runs `vp check` (format, lint, type check), the unit tests, the story tests, the production build and the package build.

When the gate passes, the build deploys to Cloudflare Pages under `/relief/`. Every branch gets a preview at `<branch>.<project>.pages.dev/relief/`. On `main`, the Pages production deployment is served at [captains-chest.com/relief](https://captains-chest.com/relief/) by the proxy Worker in [`deploy/relief-proxy`](deploy/relief-proxy), which CI deploys from `main`. Deployment is skipped until you configure the repository:

- Variable `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID
- Secret `CLOUDFLARE_API_TOKEN`: an API token with **Account › Cloudflare Pages: Edit**, **Account › Workers Scripts: Edit** and **Zone › Workers Routes: Edit** on `captains-chest.com`
- Variable `CLOUDFLARE_PAGES_PROJECT` (optional): the Pages project name, `relief` by default. The workflow creates it on first deploy. If you change it, also update `PAGES_ORIGIN` in [`deploy/relief-proxy/wrangler.jsonc`](deploy/relief-proxy/wrangler.jsonc).

## Licence

[MIT](LICENSE)
