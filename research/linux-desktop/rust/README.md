# Relief as a Linux desktop, in Rust

Second round of research, 22 December 2026. The [first round](../README.md) got the Angular desktop
running on Linux and recommended the River compositor with a compiled Angular shell. This round looks
in other directions, with two preferences: Rust over other languages, and newer systems over older.

**The Angular library can stay the only source of Relief, inside a Rust desktop.** One Rust program is
the Wayland compositor. It runs the real, unmodified Angular components in V8, and draws them with a
shader. A change in the library is on the Linux desktop after a rebuild of the bundle, with no work on the
Linux side.

![The Angular desktop in the Rust compositor, with a terminal in a Relief window](../pictures/rust-angular.png)

This is a real screenshot of a screen at double density. The terminal is the ordinary Linux program
`foot`, in an `<rl-window>`.

It ran nested in another compositor, in a container, with software rendering. **No real screen, GPU or
input device has been tried on Linux.**

## Three options, measured

All three were built, at least in part, and measured:

1. **Angular is the only source.** The Rust program runs the library. ([`angular/`](angular))
2. **Shared drawing.** The drawing code is Rust, on Linux as is and in the browser as WebAssembly.
   Components' behaviour is still written twice. ([`shared/`](shared))
3. **Two versions.** The Linux desktop is written again in Rust. ([`desk/`](desk))

**The [recommendation](#recommendation) is option 1.** It is the only one where the two cannot drift
apart, and it looks the most like Relief. Its price is memory, and about a second to start.

### Is it still Relief?

| Measure                                              | 1. Angular          | 2. Shared drawing | 3. Two versions |
| ---------------------------------------------------- | ------------------- | ----------------- | --------------- |
| Scenes of the desktop demo it can play               | 13 of 13            | not a desktop yet | 1 of 13         |
| Pixels like Chromium, mean of those scenes           | 99.13%              |                   | 98.29%          |
| Pixels like Chromium, lock screen only               | 97.81%              |                   | 98.29%          |
| Brightness of the gap between tiles (Chromium: 193)  | 194                 |                   | 186             |
| Drawing functions of the library that it has         | 40 of 40            | 7 of 40           | 7 of 40         |
| Components' behaviour (focus, dialogs, menus, forms) | The library's       | Written twice     | Written twice   |
| One line changed in the library's window             | On Linux in seconds | Written in Rust   | Nothing happens |

The last row is an experiment: the space between the stripes in a window's title bar went from 2 to 3.
Option 1 at the top, option 3 below, before and after:

![Title bars before and after a change in the library](../pictures/rust-change.png)

Building the bundle for option 1 took 2.3 seconds. For option 3, the parity test reported 60 of 372
drawings as different, and somebody would then have to change the Rust by hand.

New components arrive the same way. The showcase page had never run outside a browser. In option 1's engine,
112 of its 122 drawings are where Chromium has them, with 98.9% of their pixels the same. 20 of 23 kinds
of component are all in place, such as tabs, sliders, chips, text fields and the time picker. The other
10 drawings are in the tilted picture at the top, which needs a 3D transform that Stage does not have.
**That is the limit of option 1:** a new component works if it uses only the CSS and DOM that Stage knows.

### What it costs

The same session was played to each program three times: unlock, open a terminal, type in it, drag its
window, move over the dock, use a menu. These are medians, at 2560 by 1600.

| Measure                              | 1. Angular | 3. Two versions |
| ------------------------------------ | ---------- | --------------- |
| Program size                         | 53 MB      | 4.7 MB          |
| First frame                          | 1.2 s      | 0.33 s          |
| Memory at the lock screen            | 324 MB     | 174 MB          |
| Memory at the end                    | 354 MB     | 200 MB          |
| CPU at rest                          | 3.4%       | 0%              |
| Dragging: the shell's work per frame | 1.9 ms     | 0.03 ms         |
| Dragging: drawing per frame          | 9.5 ms     | 20 ms           |
| Dock: the shell's work per frame     | 19 ms      | 0.7 ms          |
| Dock: drawing per frame              | 19 ms      | 110 ms          |

- **Drawing is not a fair race.** Option 1 keeps tiles it has drawn and copies them; option 3 does not yet, but
  could. Without that, option 1 took 167 ms per frame while dragging. A GPU changes all these numbers.
- **The shell's work is the real difference.** Moving over the dock is the slowest thing found: 19 ms of
  JavaScript is over the 16.7 ms that a frame has at 60 Hz, so it would drop frames on a GPU too.
  Dragging is well inside.
- **Two thirds of the CPU at rest comes from the library.** A drawing that is created but not yet on the page
  [asks for a new frame, 60 times a second](../../../src/lib/relief/tiles/tiles.ts), for as long as it takes.
  The lock screen has such drawings. It happens in browsers too. With that line off, 3.4% became 1.1%.
- **Memory:** V8 with its usual settings took about 80 MB more.

Compared with the browser, with the same page and no terminal, since a page cannot host one:

| Measure                   | 1. Angular | Chromium in `cage` |
| ------------------------- | ---------- | ------------------ |
| Processes                 | 1          | 9                  |
| Memory at the lock screen | 334 MB     | 1,011 MB           |
| CPU at rest               | 3.6%       | 7.8%               |
| CPU time, dragging        | 8.7 s      | 3.5 s              |
| CPU time, along the dock  | 2.6 s      | 2.2 s              |
| CPU time, in a menu       | 3.8 s      | 0.6 s              |

Chromium is better at drawing without a GPU. The shader is made for a GPU, and here it runs on the CPU.

At the first round's size (1280 by 800, normal density) option 1 used 252 MB at the lock screen and option 3 134 MB.
The first round's compiled Angular shell used 102 MB there, painting on the CPU without OpenGL.

### What sharing the drawing code would give

The 269 of the 372 drawings that are not single characters, drawn on an M4 Pro: the first two in Node, the last in
a Linux container. All three give the same result.

| Drawn by                       | All of them | One window |
| ------------------------------ | ----------- | ---------- |
| The library, in TypeScript     | 13.8 ms     | 67 µs      |
| The Rust port, as WebAssembly  | 2.4 ms      | 4.2 µs     |
| The Rust port, without browser | 2.3 ms      | 3.6 µs     |

Rust is 6 to 16 times faster, but a drawing takes 0.05 ms on average as it is, so nobody would see it. The
price is 38 KB more to download (compressed) for the 7 functions done so far, and 33 more to port. So option 2
is not worth it for speed. It may be later, if drawing ever shows up in a measurement.

## The space between the pixels

A tile with space round it is what makes Relief. The first screenshots of both rounds had lost it, and
the scores did not notice.

![The menu bar enlarged: flat tiles, then tiles of 4 and 6 pixels with their gap](../pictures/tile-gap.png)

The cause is not the rendering engine. The library picks a tile's look by its size in device pixels,
and [below 5 it draws no gap](../../../src/brand/03-grid-and-scale.mdx). The tests ran at normal
density, where a tile is 3 pixels: the first strip. On a screen of double density it is 6, with a gap
of 1: the last strip. Chromium does the same, so a picture without gaps could still score 98%.

These are the rules now. Option 3 follows them all. Option 1 shows what the library decides, so it has its gaps
at double density, but **is flat on a screen of normal density until
[#36](https://github.com/captainDuckay/relief/issues/36) is fixed** in the library:

1. **A tile is never flat.** It has at least 1 pixel of space, and is at least 4 pixels wide (the
   middle strip). On a 1080p screen that gives 480 by 270 tiles, more than the 427 by 267 of the
   demo at 1280 by 800. The tile grows with the screen's density: 6 pixels at double.
2. **A tile is a whole number of device pixels, and its picture is never scaled.** The compositor
   owns the pixels, so it can promise this. A browser has to live with the page's zoom.
3. **Large tiles keep their craft:** rounded corners, a light top edge, a dark bottom edge, and a
   shadow for each tile. The first version of the shader lacked the edges.
4. **Judge and score at double density,** and look at a part of the picture enlarged.

The settings and the dock four times enlarged, with Chromium on the left and option 1 on the right:

![Tiles in Chromium and in the Angular desktop in Rust](../pictures/rust-angular-tiles.png)

The large tiles of the lock screen, with Chromium on the left and option 3 on the right:

![Tiles of the lock screen in Chromium and in the Rust desktop](../pictures/rust-tiles.png)

An ordinary 1080p screen with tiles of 4 pixels, in option 3:

![The Rust desktop at 1920 by 1080](../pictures/rust-1080p.png)

Rule 1 departs from the library, which is flat on such a screen in the browser too. At 4 pixels the
ink covers 56% of its tile, against 69% at 6, so text looks lighter. The everyday ink, darker than the
demo's ambient ink, makes up for some of it. It has not been judged on a real 1080p screen.

## The directions

| Direction                                       | Verdict                                  | Evidence                         |
| ----------------------------------------------- | ---------------------------------------- | -------------------------------- |
| I. A Rust desktop: Smithay and a port of Relief | Works, but is a second Relief (option 3) | Built, scored, ran real programs |
| J. Servo shows the Angular app                  | Nearly right, but uses much memory       | Ran all 13 scenes, scored        |
| **K. Smithay, with Angular in V8**              | **Works. Recommended (option 1)**        | Built, scored, ran real programs |
| L. Stage in a JavaScript engine written in Rust | Not ready                                | Boa and Nova both failed         |
| M. Start from an existing Rust compositor       | Good to learn from; the licence decides  | Read, not built                  |
| N. Blitz draws HTML and CSS, Rust does the rest | Possible, little gain for Relief         | Read, not built                  |
| O. A newer kernel than Linux                    | Not for daily use                        | News reports only                |

### I. A Rust desktop, written again (option 3)

It has three parts:

- **`relief/`** is a port of the drawing code, about 650 lines plus generated glyphs and icons. It
  has no dependencies. It covers window frames, dock, menus, desktop icons, lock-screen users, text
  and most icons, and not the other components.
- **`desk/tiles.frag`** is one shader of about 120 lines. The CPU makes a bitmap with one texel per
  tile, and the shader makes the tiles, both shadows and the paper's gradient from it.
- **`desk/`** is the compositor, about 1,377 lines with formatting. Smithay supplies the protocols.

**The port draws the same.** A script draws 372 things in TypeScript and in Rust and compares them,
and every bitmap is the same.

**The screen is nearly the same.** At double density, the lock screen has 98.3% of its pixels like
Chromium's, by the same rule as the first round (every channel within 6 of 255), and no channel is
more than 36 off. What differs is mostly shadow, which the library approximates and the shader
computes exactly. Parts of the desktop, in the demo's ambient ink:

| Part                              | Pixels like Chromium |
| --------------------------------- | -------------------- |
| Menu titles                       | 97.1%                |
| Clock                             | 95.4%                |
| A desktop icon                    | 96.8%                |
| Dock, where the shadows are dense | 88.7%                |

**Real programs work.** In a scripted session with a mouse and a keyboard, a terminal opened, took
typing, and could be dragged and resized; the menu and the lock screen worked too. GTK 4's widget
demo opened, and its drop-down menu could be used. Pop-ups were a gap in the first round's prototype.

![GTK 4's demo in a Relief window, with a menu open](../pictures/rust-gtk.png)

Its size and speed are in [the tables above](#what-it-costs). At 1280 by 800 it used 131 to 133 MB, of
which 65 MB was the software OpenGL (52 MB LLVM, 13 MB Mesa). A real GPU will change this for both options;
how much is not known.

**The shader's cost.** On an M4 Pro GPU, repainting the whole screen with half of all tiles lit takes
2.2 ms at 1080p, 4.4 ms at 2560 by 1600 and 8.8 ms at 4K. A frame at 60 Hz has 16.7 ms. A desktop has
less ink and repaints only what changed, but a weaker GPU on a dense screen will struggle, and dense
screens are where Relief looks best. The answer is to run the shader once per plane, keep the result, and
copy it pixel for pixel afterwards. Option 1 does this.

### J. Servo shows the Angular app

[Servo](https://servo.org/blog/2026/12/11/servo-0.9.0-release/) is the browser engine in Rust.
Version 0.9.0 runs the unmodified desktop: all 13 scenes play, with clicks, typing and dialogs.

![The Relief desktop in Servo 0.9](../pictures/servo.png)

This picture and the score are at normal density, so the tiles have no gaps here.

The score is 90.3%. Stage's first picture was at 89.4%, so this is a good start. What is wrong:

- Blend modes are lost on some canvases. The icons and the clock above should be dark.
- The dock sits about 4 px too high, and the lock screen's clock is off centre.
- The app does not start from the built `index.html`: Servo did not run its module script. Loading
  the script with `import()` works.

Memory at the lock screen is 667 MB in `cage` (mean of two runs), more than Chromium (585 MB) and WPE
WebKit (624 MB) in the first round. Servo's project also says that each monthly release may break
its users. Screen reader support is behind a setting and unfinished.

[WEFT OS](https://github.com/marcoallegretti/WEFT_OS) is an experiment with this very design: a
Smithay compositor whose panel is a page in Servo. Worth watching, too early to build on.

### K. Angular in V8, inside the Rust compositor (option 1)

- **`angular/src/js.rs`** runs the bundle of the first round's shell in V8, through
  [rusty_v8](https://github.com/denoland/rusty_v8). Stage, also from the first round, stands in for the browser: DOM, CSS and layout.
- **`stage/paint.ts`** used to paint pixels. It can now also hand each frame over as a list: this paper here, these
  tiles there, that application's window at this depth. `angular/host.mjs` turns that into numbers.
- **`angular/src/scene.rs`** draws the list with a shader. What did not change keeps its identity, so only
  the rest is drawn again.
- **`angular/src/shell.rs`** gives input to the page, and does what the page asks: start a program, focus it,
  resize it, close it.

It is about 1,745 lines of Rust, shaders and JavaScript, plus Stage (4,434 lines). Option 3 is
2,304 lines, with 7 of the 40 drawing functions and hardly any behaviour. Option 1's code grows with the
CSS that the library uses, option 3's with every component.

Known faults: the lock and sign-in screens sit one pixel (half a logical one) higher than in Chromium, because
Stage rounds a centred column differently. That is why those two scenes score 97.8% and 97.1%, and the rest 99.2% or more.

### L. A JavaScript engine written in Rust

V8 is C++. The whole-desktop bundle, run for the same session on the M4 Pro:

| Engine                                                              | Written in | Time   | Result                                |
| ------------------------------------------------------------------- | ---------- | ------ | ------------------------------------- |
| Node 26, for comparison                                             | C++        | 0.62 s |                                       |
| **V8 through rusty_v8**                                             | C++        | 0.58 s | The same pixels as Node               |
| QuickJS-ng through [rquickjs](https://github.com/DelSkayn/rquickjs) | C          | 8.8 s  | Runs; dates differ (no `Intl`)        |
| [Boa](https://github.com/boa-dev/boa) 0.22                          | Rust       |        | An error after 15 to 24 s, no picture |
| [Nova](https://github.com/trynova/nova) 1.0                         | Rust       |        | An error at once                      |

The engine sits behind one file, `js.rs`, so it can be changed when one in Rust is ready.

The Angular compiler is moving to Rust, but does not remove the need for an engine: both the
[Angular team's work](https://infoq.com/news/2026/11/angular-compiler-rust-typescript) and VoidZero's
[Oxc compiler](https://voidzero.dev/posts/oxc-angular-compiler) still produce JavaScript.

### M. Start from an existing Rust compositor

[niri](https://github.com/niri-wm/niri) and [cosmic-comp](https://github.com/pop-os/cosmic-comp) are
in daily use and built on Smithay. They have solved screens, GPUs, sleep and screen sharing. Both are
GPL-3, so code copied from them makes our compositor GPL-3 too. Smithay is MIT.

Neither lets another program draw its window frames the way River does. I found no Rust compositor
that speaks River's window-management protocol.

### N. Blitz

[Blitz](https://github.com/DioxusLabs/blitz) is an HTML and CSS engine in Rust, with no JavaScript.
It would replace Stage's CSS and layout, for a shell written in Rust. But Relief's look is bitmaps,
and what is left is boxes in a row. [Taffy](https://github.com/DioxusLabs/taffy), the layout library
under it, is probably enough.

### O. A newer kernel

Reports from this autumn say that Redox OS, in Rust, got Wayland support with software rendering, and
that Asterinas, also Rust, could start X.Org. Both are experiments. Linux stays the base. What can be
new is how it is delivered: [bootc](https://github.com/bootc-dev/bootc), partly Rust, ships a whole
system as a container image that can be rolled back.

## Recommendation

Take option 1: Smithay, with the Angular library in V8, in place of River and the compiled Angular shell.

|                               | 1. Smithay and Angular in V8         | River and Angular (first round)          |
| ----------------------------- | ------------------------------------ | ---------------------------------------- |
| Languages                     | Rust, a shader and TypeScript        | Zig, C, TypeScript, and Porffor's output |
| Components                    | The library's own                    | The library's own                        |
| Who draws                     | One program, whole screen, GPU       | Stage paints a buffer per surface        |
| If the shell crashes          | The programs lose their screen       | River keeps the session                  |
| Screens, GPUs, sleep, sharing | Ours, with Smithay's help            | River's                                  |
| Experimental parts            | Smithay is before version 1.0; Stage | Porffor, or 277 MB with Node; Stage      |
| State                         | Built, nested                        | Not built                                |

Choose option 3 only if 150 MB of memory and a second at start matter more than one Relief. The two can also be mixed:
option 3's port is a way to make a slow part fast later, and `parity.sh` tells when it draws something else.

Newest over oldest, concretely:

- **X11** stays out of the compositor.
  [xwayland-satellite](https://github.com/Supreeeme/xwayland-satellite), in Rust, can run old programs
  from the outside. Not tried here.
- **Accessibility:** [AccessKit](https://github.com/AccessKit/accesskit), in Rust, connects a program
  to Linux screen readers. It has to be designed in from the start. Not tried here.

Next steps, in order. Each one can stop the plan cheaply:

1. **[#36](https://github.com/captainDuckay/relief/issues/36), in the library:** no tile without a gap. Linux gets it by itself.
2. **Real hardware.** Swap the nested backend for Smithay's
   [DRM backend](https://docs.rs/smithay/latest/smithay/backend/drm/index.html), and start it from a
   text console on a Linux machine. Run `compare/session.sh` there. This is the largest risk.
3. **A shell that survives.** Split it in two programs, compositor and shell, or decide that a crash
   may end the session. This is hard to change later.
4. **The dock under 16 ms.** When the pointer enters an icon, Stage works out all styles and places
   everything again.
5. **A week of real use** in place of the current desktop.

## What is missing

- **Screens:** one, in a window of another compositor. Scales between 1 and 2 are not tried.
- **Shell:** in option 1, the demo's files, mail and calculator are still demos. In option 3, only the clock, dock, File
  menu, windows and lock screen do anything, and there is no password.
- **Stage:** no 3D transforms, and nothing for screen readers.
- **Security:** the lock screen protects nothing; any password opens it. Smithay has the
  [lock protocol](https://docs.rs/smithay/latest/smithay/wayland/session_lock/index.html), so a
  separate program can do it properly.
- **Not tested, though the code asks Smithay for it:** clipboard and input methods.
- **Programs:** only `foot` (both options) and GTK 4's demo (option 3) were tried. No browser, no Qt, no X11, no GPU buffers.

## Try it

From this folder. The first four need Docker and Node; `<page>` is what `ng build` makes.

```sh
./compare/run.sh <page>   # builds everything, and measures it as above in about 15 minutes
./angular/scenes.sh       # then: the 13 scenes in option 1. Score them with ../score/pictures.mjs
./run.sh                  # option 3: builds it and plays a session; pictures land in dist/
DESK_SCALE=1 MODE=1920x1080 ./run.sh   # the same on an ordinary screen
./parity.sh               # draws 372 things in TypeScript and Rust, and compares them (needs Rust)
node gpu.mjs              # times option 3's shader on this machine's GPU
```

For option 2: `cargo build --release --lib --target wasm32-unknown-unknown` in `shared/`, then
`vpx compare/drawing.mjs <shared.wasm>`.

For the showcase page, from the folder above:
`node build.mjs dist/showcase --showcase && node score/coverage.mjs dist/showcase/desk.js <page> dist/coverage`.

| Folder      | What it is                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `angular/`  | Option 1: the compositor that runs the library. `DESK_SCALE` sets the density, `DESK_V8` V8's flags     |
| `shared/`   | Option 2: the port as WebAssembly. `compare/drawing.mjs` times it                                       |
| `desk/`     | Option 3: compositor and shell. `DESK_TILE` sets a tile's size, `DESK_PROGRAM` what the terminal starts |
| `relief/`   | The port of the drawing code. `art.mjs` generates its glyphs and icons                                  |
| `compare/`  | The session that measures the options, and the table of its medians                                     |
| `hand/`     | A scripted mouse and keyboard, for the sessions                                                         |
| `engines/`  | The Angular bundle in V8, Boa and QuickJS. Needs `angular/prelude.js` put in front of it                |
| `../servo/` | Plays and scores the 13 scenes in Servo. The app needs the change to `index.html` above                 |
