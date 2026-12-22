# Relief as a Linux desktop, in Rust

Second round of research, 22 December 2026. The [first round](../README.md) got the Angular desktop
running on Linux and recommended the River compositor with a compiled Angular shell. This round looks
in other directions, with two preferences: Rust over other languages, and newer systems over older.

**The Angular library can stay the only source of Relief, inside a Rust desktop.** One Rust program is
the Wayland compositor. It runs the real, unmodified Angular components in V8, and draws them with a
shader. A change to a component is on the Linux desktop after a rebuild of the bundle. A change to how the
library paints a tile has to be [followed by hand](#following-the-library-measured).

![The Angular desktop in the Rust compositor, with a terminal in a Relief window](../pictures/rust-angular.png)

This is a real screenshot of a screen at double density. The terminal is the ordinary Linux program
`foot`, in an `<rl-window>`.

That one ran in a container, with software rendering. Option 1 has since also run
[on a real Linux machine](#on-a-real-machine), as its only desktop and on its GPU. **What nobody has seen yet is
the picture on a real monitor:** none could be reached there, so Linux was told that one was plugged in.

## Three options, measured

All three were built, at least in part, and measured:

1. **Angular is the only source.** The Rust program runs the library. ([`angular/`](angular))
2. **Shared drawing.** The drawing code is Rust, on Linux as is and in the browser as WebAssembly.
   Components' behaviour is still written twice. ([`shared/`](shared))
3. **Two versions.** The Linux desktop is written again in Rust. ([`desk/`](desk))

**The [recommendation](#recommendation) is option 1.** It is the only one where the components cannot
drift apart, and it looks the most like Relief. Its price is memory, and about a second to start.

### Is it still Relief?

| Measure                                              | 1. Angular          | 2. Shared drawing | 3. Two versions |
| ---------------------------------------------------- | ------------------- | ----------------- | --------------- |
| Scenes of the desktop demo it can play               | 13 of 13            | not a desktop yet | 1 of 13         |
| Pixels like Chromium, mean of those scenes           | 99.67%              |                   | 96.06%          |
| Pixels like Chromium, lock screen only               | 98.70%              |                   | 96.06%          |
| Pixels like Chromium at normal density, mean         | 99.97%              |                   | not measured    |
| Brightness of the gap between tiles (Chromium: 212)  | 213                 |                   | 186             |
| Drawing functions of the library that it has         | 40 of 40            | 7 of 40           | 7 of 40         |
| Components' behaviour (focus, dialogs, menus, forms) | The library's       | Written twice     | Written twice   |
| One line changed in the library's window             | On Linux in seconds | Written in Rust   | Nothing happens |

The last row is an experiment: the space between the stripes in a window's title bar went from 2 to 3.
Option 1 at the top, option 3 below, before and after:

![Title bars before and after a change in the library](../pictures/rust-change.png)

Building the bundle for option 1 took 2.3 seconds. For option 3, the parity test reported 60 of 372
drawings as different, and somebody would then have to change the Rust by hand.

New components arrive the same way. The showcase page had never run outside a browser. In option 1's engine,
112 of its 122 drawings are where Chromium has them, with 99.7% of their pixels the same. 20 of 23 kinds
of component are all in place, such as tabs, sliders, chips, text fields and the time picker. The other
10 drawings are in the tilted picture at the top, which needs a 3D transform that Stage does not have.
**That is the limit of option 1:** a new component works if it uses only the CSS and DOM that Stage knows.

### Following the library, measured

The same day, the library got its gaps back on every screen
([#36](https://github.com/captainDuckay/relief/issues/36)) and a new, softer shadow. That was a real test of
"the library is the only source":

| Change in the library                      | Option 1                       | Option 3           |
| ------------------------------------------ | ------------------------------ | ------------------ |
| A tile is at least 4 pixels, 1 of it space | Came by itself                 | Had its own rule   |
| Full brightness at start                   | Came by itself                 | No such setting    |
| The dock no longer hides windows           | Came by itself                 | Has its own dock   |
| One soft shadow, in the library's painter  | By hand: 73 lines in, 137 out  | Not done           |
| Lock screen, before and after              | 97.81% to 98.70%, once by hand | 98.29% to 96.06%   |
| How you find out                           | The bundle does not build      | Only by scoring it |

The shadow is the exception because Stage and the shader stand in for one file of the library,
[`core/painter.ts`](../../../src/lib/relief/core/painter.ts). **What a component draws arrives by itself; how a
tile is painted does not.** The parity test of option 3 still says that all 372 drawings are the same, since it
compares which tiles are on and not how they look.

The menu bar of option 1 at normal density, before and after:

![The menu bar at normal density: flat before, tiles with space between them after](../pictures/rust-normal.png)

### What it costs

The same session was played to each program three times: unlock, open a terminal, type in it, drag its
window, move over the dock, use a menu. These are medians, at 2560 by 1600.

| Measure                              | 1. Angular | 3. Two versions |
| ------------------------------------ | ---------- | --------------- |
| Program size                         | 53 MB      | 4.7 MB          |
| First frame                          | 1.3 s      | 0.32 s          |
| Memory at the lock screen            | 310 MB     | 170 MB          |
| Memory at the end                    | 360 MB     | 176 MB          |
| CPU at rest                          | 3.2%       | 0%              |
| Dragging: the shell's work per frame | 1.8 ms     | 0.03 ms         |
| Dragging: drawing per frame          | 9.1 ms     | 20 ms           |
| Dock: the shell's work per frame     | 18 ms      | 0.7 ms          |
| Dock: drawing per frame              | 18 ms      | 108 ms          |

- **Drawing is not a fair race.** Option 1 keeps tiles it has drawn and copies them; option 3 does not yet, but
  could. Without that, option 1 took 167 ms per frame while dragging,
  before the new shadow. A GPU changes all these numbers.
- **The shell's work was the real difference.** 18 ms of JavaScript on the dock is over the 16.7 ms that a frame has
  at 60 Hz. That is [fixed since](#the-dock-and-the-menus); this table is from before.
- **Two thirds of the CPU at rest comes from the library.** A drawing that is created but not yet on the page
  [asks for a new frame, 60 times a second](../../../src/lib/relief/tiles/tiles.ts), for as long as it takes.
  The lock screen has such drawings. It happens in browsers too. With that line off, an earlier 3.4% became 1.1%.
- **Memory:** V8 with its usual settings took about 80 MB more.

Compared with the browser, with the same page and no terminal, since a page cannot host one:

| Measure                   | 1. Angular | Chromium in `cage` |
| ------------------------- | ---------- | ------------------ |
| Processes                 | 1          | 9                  |
| Memory at the lock screen | 320 MB     | 984 MB             |
| CPU at rest               | 3.2%       | 7.5%               |
| CPU time, dragging        | 8.2 s      | 3.5 s              |
| CPU time, along the dock  | 2.4 s      | 2.0 s              |
| CPU time, in a menu       | 3.3 s      | 0.6 s              |

Chromium is better at drawing without a GPU. The shader is made for a GPU, and here it runs on the CPU.
[With a GPU](#on-a-real-machine) it is the other way round.

On a screen of normal density (1707 by 1067, the same desktop with tiles of 4 pixels) option 1 used 273 MB at the
lock screen, and 1.7 ms of work and 6.8 ms of drawing per frame while dragging. Before the update, at the first
round's 1280 by 800, it used 252 MB and option 3 134 MB. The first round's compiled Angular shell used 102 MB
there, painting on the CPU without OpenGL.

### On a real machine

A small PC with an Intel Core Ultra 5 225H, its built-in GPU and Debian 13. First the session from above, still in
another compositor but drawn by the GPU, at 2560 by 1600. Medians of three runs, at low priority since the machine
has other work:

| Measure                              | 1. Angular   | 1, page only | Chromium, page only | 3. Two versions |
| ------------------------------------ | ------------ | ------------ | ------------------- | --------------- |
| Memory at the lock screen            | 145 MB       | 142 MB       | 539 MB              | 70 MB           |
| CPU at rest                          | 3.0%         | 2.8%         | 7.5%                | 0%              |
| CPU time, dragging                   | 0.71 s       | 0.73 s       | 2.24 s              | 0.07 s          |
| CPU time, along the dock             | 0.23 s       | 0.31 s       | 1.26 s              | 0.07 s          |
| CPU time, in a menu                  | 0.15 s       | 0.11 s       | 0.48 s              | 0.04 s          |
| Dragging: the shell's work, drawing  | 3.2, 2.6 ms  | 3.3, 2.7 ms  |                     | 0.05 ms, \*     |
| Dock: the shell's work, drawing      | 8.9, 2.8 ms  | 10.4, 2.7 ms |                     | 1.8 ms, \*      |
| In a menu: the shell's work, drawing | 12.2, 3.5 ms | 11.9, 3.3 ms |                     | 1.1 ms, \*      |

\* Option 3 does not wait for the GPU when it measures, so its drawing times cannot be compared. Chromium did not
say whether it used the GPU. Option 1 is from after the dock and the menus were made faster, the other two from before.
The shell's work counts everything since the last frame that was drawn, also what moved nothing.

- **The GPU draws the same picture.** All 13 scenes are the same as with software rendering, by the rule above.
- **Drawing is solved.** Without a GPU, Chromium needed less CPU than option 1. With one, option 1 needs less.

Then without another compositor: started from the text console, with the graphics card, the mouse and the keyboard
to itself, at 60 Hz. The monitor was a description of one on an empty HDMI port, and the mouse and keyboard were
made by the kernel's `uinput`, so everything but the glass and the hand was real. One run of about 120 frames for
dragging and for the dock, and 80 for the menu. While the mouse keeps moving:

| Movement       | JavaScript, median | Slowest 5% take at least | Slowest | Drawing, mean | Frames over 16.7 ms |
| -------------- | ------------------ | ------------------------ | ------- | ------------- | ------------------- |
| Dragging       | 1.9 ms             | 2.5 ms                   | 3.2 ms  | 2.3 ms        | 0                   |
| Along the dock | 0.5 ms             | 5.3 ms                   | 10.1 ms | 1.9 ms        | 0                   |
| In a menu      | 0.5 ms             | 3.6 ms                   | 5.1 ms  | 2.0 ms        | 0                   |

Four frames came a refresh or more late. All four are where the pretend hand waits 50 ms between two movements. The
first frame after a rest of 1.8 s counted 27 to 33 ms, with all the work done during that rest in it. How much of it
is the first movement itself was not measured. The first frame of all came after 0.8 s, and memory was 162 MB at the
lock screen.

The 13 scenes had 99.91% of their pixels like those of the nested runs. The mouse pointer, which only this version
draws, is about as large as the difference.

### The dock and the menus

The first version was too slow in one place: whatever changed, Stage worked out all 836 styles again and placed every
box. Now it asks the selectors which elements a change can reach, lays nothing out when only paint changed, and
otherwise stays inside the nearest box that floats free, such as a window or the dock, if there is one. The same machine and screen,
while the mouse keeps moving:

| JavaScript in a frame            | Before    | Now      |
| -------------------------------- | --------- | -------- |
| Dock, slowest 5% take at least   | 16.3 ms   | 5.3 ms   |
| Dock, slowest                    | 23.9 ms   | 10.1 ms  |
| Dock, frames over 16.7 ms in all | 12 of 109 | 0 of 117 |
| Menu, slowest 5% take at least   | 7.5 ms    | 3.6 ms   |
| Menu, slowest                    | 11.7 ms   | 5.1 ms   |

- **The picture is the same.** Against Chromium the scores did not move, and on the pretend monitor all 13 scenes are
  the same to the last pixel. In another compositor one calculator button differs by 1 in 255, which nobody can see.
- **Shortcuts like these go wrong quietly,** so [a test](../score/monkey.mjs) uses the desktop at random, or changes the
  page at random, and compares every style and box with the long way. It has no differences left. It also found
  that a right click on the desktop crashed the shell.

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

The cause was not the rendering engine. The library picks a tile's look by its size in device pixels,
and below 5 it drew no gap. The tests ran at normal
density, where a tile was 3 pixels: the first strip. On a screen of double density it is 6, with a gap
of 1: the last strip. Chromium did the same, so a picture without gaps could still score 98%.

**This is fixed in the library now** ([#36](https://github.com/captainDuckay/relief/issues/36)), and
[its rules](../../../src/brand/03-grid-and-scale.mdx) promise the gap on every screen. So option 1 has it at
normal density too. The rules for a desktop:

1. **A tile is never flat.** It has at least 1 pixel of space, and is at least 4 pixels wide (the
   middle strip). On a 1080p screen that gives 480 by 270 tiles, more than the 427 by 267 of the
   demo at 1280 by 800. The tile grows with the screen's density: 6 pixels at double.
2. **A tile is a whole number of device pixels, and its picture is never scaled.** The compositor
   owns the pixels, so it can promise this. A browser has to live with the page's zoom.
3. **Large tiles keep their craft:** rounded corners, a light top edge and a dark bottom edge. The
   first version of the shader lacked the edges.
4. **Judge and score at double density,** and look at a part of the picture enlarged.

The settings and the dock four times enlarged, with Chromium on the left and option 1 on the right:

![Tiles in Chromium and in the Angular desktop in Rust](../pictures/rust-angular-tiles.png)

The large tiles of the lock screen, with Chromium on the left and option 3 on the right. Both have the library's
old shadow, which made the gaps darker:

![Tiles of the lock screen in Chromium and in the Rust desktop](../pictures/rust-tiles.png)

An ordinary 1080p screen with tiles of 4 pixels, in option 3:

![The Rust desktop at 1920 by 1080](../pictures/rust-1080p.png)

At 4 pixels the
ink covers 56% of its tile, against 69% at 6, so text looks lighter. It has not been judged on a real 1080p screen.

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

**The screen was nearly the same** before the library's new shadow, and is at 96.1% since. The rest of this part is
from before. At double density, the lock screen had 98.3% of its pixels like Chromium's, by the same rule as the first round (every channel within 6 of 255), and no channel is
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
- **`angular/src/screen.rs`** takes the screen when no other desktop runs: Smithay's DRM, libinput and libseat
  backends. It draws the library's own mouse pointer, on paper of its own, so that its tiles keep their gaps over
  anything.
- **`angular/src/shell.rs`** gives input to the page, and does what the page asks: start a program, focus it,
  resize it, close it.

It is about 2,220 lines of Rust, shaders and JavaScript, plus Stage (4,838 lines). Option 3 is
2,304 lines, with 7 of the 40 drawing functions and hardly any behaviour. Option 1's code grows with the
CSS that the library uses and with its painter, option 3's with every component.

Known faults: the lock and sign-in screens sit one pixel (half a logical one) higher than in Chromium, because
Stage rounds a centred column differently. That is why those two scenes score 98.7% and 98.1%, and the rest 99.7% or more. At normal density all 13 have
99.8% or more.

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
| State                         | Built, ran on a real GPU             | Not built                                |

Choose option 3 only if 150 MB of memory and a second at start matter more than one Relief. The two can also be mixed:
option 3's port is a way to make a slow part fast later, and `parity.sh` tells when it draws other tiles.

Newest over oldest, concretely:

- **X11** stays out of the compositor.
  [xwayland-satellite](https://github.com/Supreeeme/xwayland-satellite), in Rust, can run old programs
  from the outside. Not tried here.
- **Accessibility:** [AccessKit](https://github.com/AccessKit/accesskit), in Rust, connects a program
  to Linux screen readers. It has to be designed in from the start. Not tried here.

Next steps, in order. Each one can stop the plan cheaply:

1. **A shell that survives.** Split it in two programs, compositor and shell, or decide that a crash
   may end the session. This is hard to change later.
2. **A monitor that is there,** with a mouse and a keyboard, and somebody to look at the gaps.
3. **A week of real use** in place of the current desktop.

## What is missing

- **Screens:** one, and none that somebody has looked at. Scales between 1 and 2, a second screen, unplugging, and
  sleep are not tried. Only an Intel GPU was.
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
./angular/scenes.sh       # then: the 13 scenes in option 1, or `scenes.sh 1` at normal density. Score them
                          # with ../score/pictures.mjs
./run.sh                  # option 3: builds it and plays a session; pictures land in dist/
DESK_SCALE=1 MODE=1920x1080 ./run.sh   # the same on an ordinary screen
./compare/machine.sh      # on Linux: measures with the GPU, without a screen. Needs only Docker
sudo env PRETEND=HDMI-A-1 ./angular/screen.sh ../dist out   # on Linux: takes the screen for some minutes, plays the
                          # session, and gives it back. Without PRETEND it wants a real monitor.
                          # Read its first lines before you use it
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
