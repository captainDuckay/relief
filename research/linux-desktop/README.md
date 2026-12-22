# Relief as a Linux desktop

Can this Angular library be the shell of a real Linux desktop? Research from 22 December 2026, with
prototypes in this folder.

**Yes, and without a browser.** The unmodified Angular desktop from `src/app/os` compiles to one
7.9 MB native program with no JavaScript engine in it. Together with a small C library on wlroots it
is a working Wayland compositor. Real Linux programs run in Relief windows.

![The Relief desktop on Linux, with the foot terminal in a Relief window](pictures/linux.png)

This is a real screenshot, taken over Wayland by `grim`. The process list in the terminal is the
whole desktop: `relief-desk`, `foot` and a shell. No file in `src/` was changed.

**A [second round](rust/README.md) the same day looked at Rust, and recommends another way:** one Rust
program on Smithay that runs these same Angular components, with the options measured against each other.
What follows is the first round.

**The pictures and scores below are from before the library kept the space between tiles at normal
density.** That is not how it should look; see [the space between the pixels](rust/README.md#the-space-between-the-pixels).

The goal is a desktop for daily use. For that, the [recommendation](#recommendation) is to let the
River compositor do the display server's work and have Relief draw the desktop.

This is a prototype. It ran in a container without a monitor, GPU or physical input devices. See
[what is missing](#what-is-missing).

## Why it works

Angular is less tied to the browser than it looks, and Relief even less so.

- Every Relief component is a pure function from state to a 1-bit bitmap. Of 17,605 lines in the
  library, 157 files (7,494 lines) never touch Angular or the DOM.
- One file, `core/painter.ts`, knows about Canvas. Replacing it replaces the graphics system.
- Compiled, the whole demo desktop uses 47 different Ivy instructions. Angular has already compiled
  the templates to a small instruction set.
- Angular documents rendering "to something other than DOM" as a supported use of `Renderer2`
  (`@angular/core` typings, `RendererFactory2`). [NativeScript](https://github.com/NativeScript/angular)
  ships Angular on native mobile views with its own renderer.

So the missing piece is not Angular. It is the small part of a browser that Relief uses.

## The routes

| Route                                               | Verdict                                             | Evidence                                                |
| --------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------- |
| A. Browser engine as the shell                      | Works today, about 6 times the memory               | Measured in Chromium and WPE WebKit; Domicile not tried |
| B. Own mini browser ("Stage") on a JS engine        | Works, 99.18% of pixels like Chromium               | Built, scored, run on Linux in Node                     |
| **C. Stage, compiled ahead of time**                | **Works. The way to draw the shell**                | Built, run on Linux as a Wayland compositor             |
| D. Stage in WebAssembly                             | Works, too slow for the shell, good for plug-ins    | Ran the whole desktop in Wasm                           |
| E. Own compiler for the pixel loops                 | Works, small, large gain                            | Built: TypeScript to C and to Wasm, same pixels         |
| F. Own compiler for Angular templates               | Possible, not needed yet                            | Counted the instructions, not built                     |
| G. Bake Relief's bitmaps into GTK, Qt and cursors   | Not a shell, but how foreign apps would come to fit | Not built                                               |
| **H. River as the compositor, Relief as its shell** | **Recommended for daily use**                       | Protocol read, not built                                |

### A. A browser engine as the shell

The most direct precedent is [Domicile](https://www.domicile-desktop.com/): a Wayland desktop whose
shell is a web page in a modified Chromium, where "native apps become DOM elements" laid out with
CSS. Relief's app could in principle be such a shell as it is. Domicile
[runs on x86_64 only](https://www.domicile-desktop.com/docs/install), so it could not be tried on
this ARM Mac. [webOS OSE](https://www.webosose.org/docs/guides/core-topics/architecture/architecture-overview/)
has long paired its own compositor with Chromium for apps.

Smaller engines to embed: WPE WebKit, whose new
[platform API](https://blogs.igalia.com/llepage/the-wpe-platform-api/) lets the host supply display
and buffers, and [Servo](https://servo.org/blog/2026/04/13/servo-0.1.0-release/), a Rust crate since
April 2026 that announces regular breaking changes. [Blitz](https://github.com/DioxusLabs/blitz) has
HTML and CSS but no JavaScript, so Angular cannot run in it.

Choose this route for a desktop to use every day soon. It brings text input, accessibility, video and
real websites. It costs memory, and the desktop is then a browser.

### B. Stage: only the browser that Relief needs

`stage/` is about 4,100 lines: a DOM, a CSS engine, layout and a compositor that knows tiles. Angular
runs on it unchanged. It was improved in rounds against Chromium, over 13 scenes at 1280 by 800:

| Round                               | Pixels like Chromium |
| ----------------------------------- | -------------------- |
| First picture                       | 89.43%               |
| Flex sizing                         | 98.79%               |
| Harder scenes added                 | 97.94%               |
| True Gaussian shadows, hover, focus | **99.18%**           |

"Like" means every colour channel within 6 of 255. No pixel in any scene is far off (more than 40),
and every tile element is where Chromium puts it. At double density the score is 99.14%.

| Stage                                                 | Chromium                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------- |
| ![System Settings drawn by Stage](pictures/stage.png) | ![System Settings drawn by Chromium](pictures/chromium.png) |

### C. The whole desktop as one native program

[Porffor](https://github.com/CanadaHonk/porffor) compiles JavaScript to C ahead of time. It compiles
Angular, Relief, the app and Stage in about 40 seconds. In a test with a fixed clock, the program
draws exactly the same pixels as Node in all three scenes.

`linux/desk.c` (about 370 lines on wlroots 0.18) owns outputs, input and applications.
`linux/host.mjs` calls it over FFI. `linux/shell.ts` extends the demo's `Os` component; an
application is an ordinary `<rl-window>` whose content another program draws.

Memory with the same lock screen, on Debian 13, arm64, software rendering (proportional set size,
mean of two runs that differ by at most 3%):

| Shell                                 | Memory     | Processes |
| ------------------------------------- | ---------- | --------- |
| **Compiled by Porffor**               | **102 MB** | 1         |
| The same bundle in Node 26            | 277 MB     | 1         |
| Chromium 156 in the `cage` compositor | 585 MB     | 13        |
| WPE WebKit 2.48 (`cog`) in `cage`     | 624 MB     | 5         |

The browsers would use less main memory with a GPU, and they do much more. The first frame takes
1.2 s compiled and 0.5 s in Node, whose JIT is faster.

Other compilers: [Perry](https://github.com/PerryTS/perry) compiled the drawing core correctly but
ran it more than 5 times slower than Porffor. Static Hermes was not tried: its
[README](https://github.com/facebook/hermes/blob/static_h/README.md) calls the typed mode not ready
for use.

### D. WebAssembly

It does the trick, but does not help the shell itself. The whole desktop ran inside
[QuickJS-ng](https://github.com/quickjs-ng/quickjs/releases/tag/v0.18.0) compiled to Wasm, in 42 MB,
with the same pixels as native QuickJS. It took 10.4 s for a session that Node does in 0.7 s and
Porffor in 2.4 s. A shell still needs native code for Wayland and devices, so Wasm adds a layer there.

Its place is around the shell: third-party panels and desk accessories, sandboxed, that hand Relief a
bitmap. A Relief component is already just that.

### E. The compiler we got as a by-product

After Porffor, dragging a window took 37 ms of work per frame, most of it in pixel loops.
`kernels/compile.mjs` (about 280 lines) turns ordinary TypeScript into C. Its language is whole
numbers, doubles and typed arrays; anything else is an error with a line number.

The point is that `kernels/kernels.ts` stays normal TypeScript. It runs as it is in a browser or
Node, and that run is the test for the compiled one. TypeScript, C and Wasm (with and without SIMD)
give the same hash over all 47 frames of the 13 scenes. A build with `-ffast-math` does not, so the
test can tell.

| Dragging the terminal, work per frame on Linux | Style | Layout | Paint | Total      |
| ---------------------------------------------- | ----- | ------ | ----- | ---------- |
| Repainting only what changed                   | 4.3   | 5.9    | 26.5  | 36.7 ms    |
| Pixel loops through our compiler               | 4.3   | 5.8    | 9.6   | 19.7 ms    |
| Moving a window no longer lays out the page    | 0.0   | 0.1    | 9.2   | **9.3 ms** |

Before the first row, every frame repainted the whole screen, with about 47 ms of painting alone.
A frame at 60 Hz has 16.7 ms. The scripted drag showed a frame every 21 ms, about half of it
waiting; Node had the same pace. Smooth 60 Hz on a real screen is not shown yet.

Typing in the terminal costs about 1 ms of painting.

### F. The larger compiler

The 47 Ivy instructions could be compiled to direct calls on Stage's nodes, with styles resolved at
build time. This would shorten the 1.2 s start and remove most of the CSS engine. It also ties the
project to Angular's private instruction set, which changes between versions. Do this only if start
time or memory turns out to matter; the public route through a renderer is safer.

### G. Making foreign programs fit

A terminal in a Relief window still looks foreign inside. The `draw*` functions can be run at build
time to make a cursor theme, an icon theme, GTK and Qt themes, and a bitmap font.

### H. River as the compositor, Relief as its shell

A desktop for daily use needs much that has nothing to do with Relief: X11 programs, clipboard,
several screens, touch, screen locking. Writing that in `desk.c` would be most of the work.

[River](https://codeberg.org/river/river) is a compositor that leaves "window position/size,
pointer/keyboard bindings, focus management, window decorations, desktop shell graphics, and more" to
another program, over a protocol it calls stable. That program can be Relief:

| Relief needs to                     | [The protocol](https://codeberg.org/river/river/src/branch/main/protocol/river-window-management-v1.xml) has |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Draw a window's frame               | `get_decoration_above`, `get_decoration_below`                                                               |
| Draw the menu bar, dock and dialogs | `get_shell_surface`                                                                                          |
| Place and stack windows             | `set_position`, `place_top`, `place_above`                                                                   |
| Resize, roll up and minimize        | `propose_dimensions`, `set_clip_box`, `hide`, `show`                                                         |
| Know that the screen is locked      | `session_locked`, `session_unlocked`                                                                         |

River says it is meant to let window managers be written in garbage-collected languages without
slowing the compositor, and that a crash of the window manager
[does not end the session](https://isaacfreund.com/blog/river-window-management/).

The cost: Relief no longer paints one picture of the whole screen. Every frame, panel and menu
becomes a surface of its own, so Stage must be able to paint parts of its page into separate buffers.
Accessibility of the shell itself is still ours to solve. River also refuses contributions made with
AI, bug reports included.

## Recommendation

For daily use, take route H, with the shell built as in route C. River does the display server's
work, and Relief decides how everything looks and behaves. The compiled shell is small, and the same
bundle runs in Node, so Porffor, which is an alpha, is an optimisation and not a dependency.

`desk.c` has done its job, which was to prove that the shell runs. It should not grow into a
compositor.

Route A is the one to beat. Domicile already has input methods, X11 programs and a lock held by the
compositor, and Relief may run in it nearly as it is. It calls itself an experiment, needs a modified
Chromium, and uses more memory. If accessibility of the shell must be there from the start, it is the
better choice.

This is a judgement from reading. Neither H nor Domicile has been tried with Relief. Next steps:

1. Build the smallest version of H: River, one terminal, a Relief window frame, the dock. Do it on
   real hardware, since screen, GPU and input devices are untested so far.
2. Run the demo desktop as a Domicile shell on an x86_64 machine, and compare the two: memory, frame
   rate, and what is missing after a day of real use.
3. Choose. Then move Stage into its own package, with the 13 scenes as its test and `core/painter.ts`
   as an official seam.
4. Replace the demo's data with the real thing: programs, files, network, battery, notifications.

## What is missing

In the prototype, with `desk.c` as the compositor. River takes care of much under the first three points.

- **Applications:** pop-up menus, subsurfaces, clipboard, X11 programs, resizing from the
  application's side. Any program that opens a menu will show the gap.
- **Input:** no visible cursor, no input methods, one keyboard layout.
- **Screens:** one screen at normal density. Animations are off, since Stage reports reduced motion.
- **Accessibility:** none. In a browser Relief gets it from the DOM. Here the same roles and labels
  exist in Stage, but have to be passed on to AT-SPI.
- **Security:** the lock screen is the demo's. Its passwords are in the source, and it protects nothing.
- **Data:** files, battery, network and users are the demo's inventions.
- **Stage:** it supports the CSS that Relief uses today. New CSS in a component can need work there;
  the score against Chromium shows it.

Porffor surprises met on the way, all worked around: it ignores globals replaced with
`Object.defineProperty`, ignores a subclass put in place of `Date`, and its FFI refuses `Float64Array`
(alpha 28 checks type codes 80 to 90, and that array is 91). The last looks like a plain bug to
report.

## Try it

Needs Docker, and Porffor for Linux from its
[releases](https://github.com/CanadaHonk/porffor/releases/tag/alpha-28). Run from this folder.

```sh
docker build -t relief-desk linux
PORF=/path/to/linux/porf linux/build.sh dist
linux/run.sh dist        # plays a session; pictures land in dist/
```

Score Stage against Chromium:

```sh
npx ng build --output-path "$PWD/dist/ng-dist"
node score/chromium.mjs dist/ng-dist/browser dist/ref
./climb.sh               # CHECK=1 also compares each frame with a full repaint
```

Stage only works out again what a change can reach. These test that, on the bundle that `node build.mjs dist/plain`
makes:

```sh
node score/speed.mjs dist/plain/desk.js            # what each movement of the mouse costs; FULL=1 without shortcuts
LOCKED=1 node score/monkey.mjs dist/plain/desk.js  # uses the desktop at random, and compares with the long way
EDIT=1 node score/monkey.mjs dist/plain/desk.js    # changes the page at random instead
```

| Folder     | What it is                                                                 |
| ---------- | -------------------------------------------------------------------------- |
| `stage/`   | The mini browser. `painter.ts` takes the place of the library's own        |
| `kernels/` | The pixel loops, and the compiler to C                                     |
| `linux/`   | The Wayland library, the Angular shell and the main loop                   |
| `score/`   | The 13 scenes, and the comparison with Chromium                            |
| `aot/`     | Node, QuickJS and Porffor running the same desktop, compared by pixel hash |
