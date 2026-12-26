# Relief

**Every pixel is a place.** Relief is a design language of one bit, and an Angular component library that draws everything in tiles.

Every glyph, icon and control is a real 1-bit bitmap. Each lit pixel is painted as a tile with a gap and a soft shadow, tinted by blending into the plane beneath it, so tiles always come out as a deeper shade of the plane's hue.

## Run it

```sh
vp install
vp run storybook         # brand guide and components, at http://localhost:6006
```

## What's here

| Path                               | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/brand/*.mdx`                  | The brand guide: principles, colour, grid and scale, typography, iconography, motion, depth, voice, engineering notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/lib/relief/core`              | The engine: 1-bit `Bitmap`, Relief Sans, Relief Icons, the tile painter and its resolution tiers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/lib/relief/*`                 | Components: surface, text, icon, button, icon button, FAB, checkbox, radio group, switch, slider, segmented button, text field, chip, progress, tabs, card, list item, dialog, snackbar, menu, tooltip, badge, navigation rail and bar, top app bar, date picker (day, range or year), time picker (dial or typed), search bar and search view, bottom and side sheets, full-screen dialog, carousel, split button, FAB menu, toolbars (docked, floating), navigation drawer, loading indicator, button group, and for a whole desktop: window, desktop, menu bar, desktop icons, dock, text area, scroll area, file list, tree, context menu, alert, notifications, popover, lock screen with sign-in, app switcher, file dialogs, drag and drop, clipboard and its viewer, keyboard shortcuts and their help sheet, preferences; divider, sketch |
| `src/lib/relief/styles/relief.css` | Design tokens: planes, tone, contrast, motion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Built with Relief

- [Relief Showcase](https://github.com/captainDuckay/relief-showcase): the hero reel, live brand control panel, component windows and type specimen
- [Relief OS](https://github.com/captainDuckay/relief-os): a whole desktop in the browser, with the desktop components working together
- [Relief Settings](https://github.com/captainDuckay/relief-settings): a settings app on a Pale plane, with search, sheets, a holiday range and a wallpaper carousel
- [Relief Play](https://github.com/captainDuckay/relief-play): a playground of eight toys built from tiles
- [Pip](https://github.com/captainDuckay/pip): a learning game for a child of about three

## Checks

```sh
vp check                          # format, lint and type check
vp run test --watch=false         # unit tests for the raster, font and tile geometry
vp test run                       # every story, its play function and accessibility checks
vp run build:package              # library package to dist/package
vp run build-storybook            # static Storybook to storybook-static
```

Build Storybook with `vp run build-storybook` (the Angular builder), not `vp exec storybook build`: only the builder adds the app's global styles.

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
vp run build-storybook
vp run perf:measure                                   # writes dist/perf/report.json
vp run perf:compare -- --baseline path/to/report.json # prints the summary
```

`main` saves its report as the baseline in the Actions cache; every branch compares with the latest one. A cache entry expires after 7 days unused, so after a quiet week the next run on `main` starts a fresh baseline. Each run's report is also uploaded as the `perf-report` artifact.

## CI and deployment

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push to any branch. The quality gate runs `vp check` (format, lint, type check), the unit tests, the story tests, the package build and the Storybook build.

On `main`, when the gate passes, Storybook is deployed as a Cloudflare Worker with static assets (configured in [`wrangler.jsonc`](wrangler.jsonc)) to [relief.captains-chest.com](https://relief.captains-chest.com). Deployment is skipped until you configure the repository:

- Variable `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID
- Secret `CLOUDFLARE_API_TOKEN`: an API token with **Account › Workers Scripts: Edit** and **Zone › Workers Routes: Edit** (plus **Zone › DNS: Edit** for custom domain provisioning) on `captains-chest.com`

## Licence

[MIT](LICENSE)
