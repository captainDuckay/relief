# Relief as a Linux desktop, in Rust

Second round of research, 22 December 2026. The [first round](../README.md) got the Angular desktop
running on Linux and recommended the River compositor with a compiled Angular shell. This round looks
in other directions, with two preferences: Rust over other languages, and newer systems over older.

**Relief works as a desktop in one Rust program, with no JavaScript and no browser.** The program is
a Wayland compositor on [Smithay](https://github.com/Smithay/smithay). It draws with a Rust port of
Relief's drawing code, and a shader for tiles, shadows and colour.

![The Rust desktop with a terminal in a Relief window](../pictures/rust.png)

This is a real screenshot of a screen at double density. The terminal is the ordinary Linux program `foot`; `desk` is the desktop.

The [recommendation](#recommendation) is to go this way, if you accept writing the shell again
instead of reusing the Angular components. It ran nested in another compositor, in a container, with
software rendering. **No real screen, GPU or input device has been tried on Linux.**

## The space between the pixels

A tile with space round it is what makes Relief. The first screenshots of both rounds had lost it, and
the scores did not notice.

![The menu bar enlarged: flat tiles, then tiles of 4 and 6 pixels with their gap](../pictures/tile-gap.png)

The cause is not the rendering engine. The library picks a tile's look by its size in device pixels,
and [below 5 it draws no gap](../../../src/brand/03-grid-and-scale.mdx). The tests ran at normal
density, where a tile is 3 pixels: the first strip. On a screen of double density it is 6, with a gap
of 1: the last strip. Chromium does the same, so a picture without gaps could still score 98%.

The Rust desktop now follows these rules, and any other direction should too:

1. **A tile is never flat.** It has at least 1 pixel of space, and is at least 4 pixels wide (the
   middle strip). On a 1080p screen that gives 480 by 270 tiles, more than the 427 by 267 of the
   demo at 1280 by 800. The tile grows with the screen's density: 6 pixels at double.
2. **A tile is a whole number of device pixels, and its picture is never scaled.** The compositor
   owns the pixels, so it can promise this. A browser has to live with the page's zoom.
3. **Large tiles keep their craft:** rounded corners, a light top edge, a dark bottom edge, and a
   shadow for each tile. The first version of the shader lacked the edges.
4. **Judge and score at double density,** and look at a part of the picture enlarged.

The lock screen enlarged, with Chromium on the left and Rust on the right:

![Tiles of the lock screen in Chromium and in the Rust desktop](../pictures/rust-tiles.png)

An ordinary 1080p screen, with tiles of 4 pixels:

![The Rust desktop at 1920 by 1080](../pictures/rust-1080p.png)

Rule 1 departs from the library, which is flat on such a screen in the browser too. At 4 pixels the
ink covers 56% of its tile, against 69% at 6, so text looks lighter. The everyday ink, darker than the
demo's ambient ink, makes up for some of it. It has not been judged on a real 1080p screen.

## The directions

| Direction                                           | Verdict                                 | Evidence                              |
| --------------------------------------------------- | --------------------------------------- | ------------------------------------- |
| **I. A Rust desktop: Smithay and a port of Relief** | **Works. Recommended**                  | Built, scored, ran real programs      |
| J. Servo shows the Angular app                      | Nearly right, but uses the most memory  | Ran all 13 scenes, scored             |
| K. Stage in V8, inside a Rust program               | Works. The way to keep Angular          | Ran the bundle; not joined to Smithay |
| L. Stage in a JavaScript engine written in Rust     | Not ready                               | Boa and Nova both failed              |
| M. Start from an existing Rust compositor           | Good to learn from; the licence decides | Read, not built                       |
| N. Blitz draws HTML and CSS, Rust does the rest     | Possible, little gain for Relief        | Read, not built                       |
| O. A newer kernel than Linux                        | Not for daily use                       | News reports only                     |

### I. A Rust desktop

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

| Measured (2560 by 1600, software rendering) | Result                      |
| ------------------------------------------- | --------------------------- |
| Program size                                | 4.7 MB                      |
| First frame                                 | about 0.33 s after start    |
| Memory at the lock screen                   | 169 MB                      |
| Memory with a terminal                      | 176 MB                      |
| CPU at rest, 10 seconds                     | none that could be measured |
| A frame while dragging or resizing          | 17 to 21 ms                 |

At 1280 by 800 it was 131 to 133 MB and 5 to 7 ms. That is the size at which the compiled Angular shell
used 102 MB, but that one painted on the CPU and used no OpenGL. Here, 65 MB of the 131 was the
software OpenGL (52 MB LLVM, 13 MB Mesa), and 42 MB the heap, which includes its buffers. A real GPU
will change this; how much is not known.

**The shader's cost.** On an M4 Pro GPU, repainting the whole screen with half of all tiles lit takes
2.2 ms at 1080p, 4.4 ms at 2560 by 1600 and 8.8 ms at 4K. A frame at 60 Hz has 16.7 ms. A desktop has
less ink and repaints only what changed, but a weaker GPU on a dense screen will struggle, and dense
screens are where Relief looks best. The fix is known and should come early: run the shader once per
plane, keep the result, and copy it pixel for pixel afterwards.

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

### K and L. Keep Angular, on a JavaScript engine from Rust

The whole-desktop bundle from the first round, run for the same session on the M4 Pro:

| Engine                                                              | Written in | Time   | Result                                |
| ------------------------------------------------------------------- | ---------- | ------ | ------------------------------------- |
| Node 26, for comparison                                             | C++        | 0.62 s |                                       |
| **V8 through [rusty_v8](https://github.com/denoland/rusty_v8)**     | C++        | 0.58 s | The same pixels as Node               |
| QuickJS-ng through [rquickjs](https://github.com/DelSkayn/rquickjs) | C          | 8.8 s  | Runs; dates differ (no `Intl`)        |
| [Boa](https://github.com/boa-dev/boa) 0.22                          | Rust       |        | An error after 15 to 24 s, no picture |
| [Nova](https://github.com/trynova/nova) 1.0                         | Rust       |        | An error at once                      |

So a Rust compositor can hold the Angular shell today, but the engine inside is V8. That costs 220 MB
at its peak and a 60 MB program. Joining it to Smithay is not built.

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

Take direction I, in place of River and the compiled Angular shell.

|                               | I. Rust desktop                        | H. River and Angular (first round)       |
| ----------------------------- | -------------------------------------- | ---------------------------------------- |
| Languages                     | Rust and one shader                    | Zig, C, TypeScript, and Porffor's output |
| Components                    | Written again; drawings can be checked | The library's own                        |
| Who draws                     | One program, whole screen, GPU         | Stage paints a buffer per surface        |
| If the shell crashes          | The programs lose their screen         | River keeps the session                  |
| Screens, GPUs, sleep, sharing | Ours, with Smithay's help              | River's                                  |
| Experimental parts            | Smithay is before version 1.0          | Porffor, or 277 MB with Node             |
| State                         | Built, nested                          | Not built                                |

If you want one shell for web and Linux, or the desktop soon, choose H or K instead. Direction I is
more work: the components' behaviour, such as focus, dialogs, menus and text fields, has to be
written again. The first round counted 7,494 lines in the library that do not touch Angular or the
DOM, and the port covers a small part of them.

What makes the rewrite safe is that Relief is drawn by pure functions. TypeScript stays the design,
and `parity.sh` tells when Rust draws something else. It can later be turned round: `relief/` also
compiles to WebAssembly, so the Angular library could draw with the same Rust code. That has only
been compiled, not used.

Newest over oldest, concretely:

- **X11** stays out of the compositor.
  [xwayland-satellite](https://github.com/Supreeeme/xwayland-satellite), in Rust, can run old programs
  from the outside. Not tried here.
- **Accessibility:** [AccessKit](https://github.com/AccessKit/accesskit), in Rust, connects a program
  to Linux screen readers. It has to be designed in from the start. Not tried here.

Next steps, in order. Each one can stop the plan cheaply:

1. **Real hardware.** Swap the nested backend for Smithay's
   [DRM backend](https://docs.rs/smithay/latest/smithay/backend/drm/index.html), and start it from a
   text console on a Linux machine. Measure frame rate, memory and sleep. This is the largest risk.
2. **A shell that survives.** Split it in two programs, compositor and shell, or decide that a crash
   may end the session. This is hard to change later.
3. **One full component with behaviour:** the file dialog, in Rust, with keyboard and AccessKit. It
   shows what a component costs, and the rest can be estimated from it.
4. **A week of real use** in place of the current desktop.

## What is missing

- **Screens:** one, in a window of another compositor. Scales between 1 and 2 are not tried.
- **Shell:** only the clock, dock, File menu, windows and lock screen do anything. Collapse, zoom and
  minimize are missing. A window larger than the screen can hide its own resize corner.
- **Security:** the lock screen protects nothing; a click or a key opens it. Smithay has the
  [lock protocol](https://docs.rs/smithay/latest/smithay/wayland/session_lock/index.html), so a
  separate program can do it properly.
- **Not tested, though the code asks Smithay for it:** clipboard and input methods.
- **Programs:** only `foot` and GTK 4's demo were tried. No browser, no Qt, no X11, no GPU buffers.

## Try it

From this folder. The first needs Docker, the second Node and Rust, the third Node.

```sh
./run.sh          # builds the desktop and plays a session at double density; pictures land in dist/
DESK_SCALE=1 MODE=1920x1080 ./run.sh   # the same on an ordinary screen
./parity.sh       # draws 372 things in TypeScript and Rust, and compares them
node gpu.mjs      # times the shader on this machine's GPU
```

| Folder      | What it is                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| `desk/`     | The compositor and shell. `DESK_TILE` sets a tile's size, `DESK_PROGRAM` what the dock's terminal starts |
| `relief/`   | The port of the drawing code. `art.mjs` generates its glyphs and icons                                   |
| `hand/`     | A scripted mouse and keyboard, for the session                                                           |
| `engines/`  | The Angular bundle in V8, Boa and QuickJS. Needs a `queueMicrotask` put in front of it                   |
| `../servo/` | Plays and scores the 13 scenes in Servo. The app needs the change to `index.html` above                  |
