// A Wayland compositor with no opinion on how anything looks. It speaks to the
// outputs, the input devices and the applications; the shell calls in over FFI,
// polls for what happened, and hands back one finished frame of pixels.
#define WLR_USE_UNSTABLE
#define _GNU_SOURCE
#include <assert.h>
#include <drm_fourcc.h>
#include <stdlib.h>
#include <string.h>
#include <signal.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
#include <wayland-server-core.h>
#include <wlr/backend.h>
#include <wlr/backend/headless.h>
#include <wlr/interfaces/wlr_buffer.h>
#include <wlr/interfaces/wlr_keyboard.h>
#include <wlr/render/allocator.h>
#include <wlr/render/wlr_renderer.h>
#include <wlr/render/wlr_texture.h>
#include <wlr/types/wlr_compositor.h>
#include <wlr/types/wlr_cursor.h>
#include <wlr/types/wlr_data_device.h>
#include <wlr/types/wlr_input_device.h>
#include <wlr/types/wlr_keyboard.h>
#include <wlr/types/wlr_output.h>
#include <wlr/types/wlr_output_layout.h>
#include <wlr/types/wlr_pointer.h>
#include <wlr/types/wlr_scene.h>
#include <wlr/types/wlr_screencopy_v1.h>
#include <wlr/types/wlr_seat.h>
#include <wlr/types/wlr_subcompositor.h>
#include <wlr/types/wlr_xdg_decoration_v1.h>
#include <wlr/types/wlr_xdg_output_v1.h>
#include <wlr/types/wlr_xdg_shell.h>
#include <wlr/util/log.h>
#include <xkbcommon/xkbcommon.h>

enum { EV_MAP = 1, EV_UNMAP, EV_COMMIT, EV_TITLE, EV_MOTION, EV_BUTTON, EV_KEY, EV_AXIS, EV_OUTPUT };
#define EVENT_INTS 5
#define MAX_EVENTS 512

static int32_t queue[MAX_EVENTS * EVENT_INTS];
static int queued;
static void push(int type, int a, int b, int c, int d) {
  if (queued == MAX_EVENTS) return;
  int32_t *e = queue + EVENT_INTS * queued++;
  e[0] = type; e[1] = a; e[2] = b; e[3] = c; e[4] = d;
}

struct frame {
  struct wlr_buffer base;
  uint8_t *pixels;
};
static void frame_destroy(struct wlr_buffer *b) {
  struct frame *f = wl_container_of(b, f, base);
  free(f->pixels);
  free(f);
}
static bool frame_begin(struct wlr_buffer *b, uint32_t flags, void **data, uint32_t *format, size_t *stride) {
  struct frame *f = wl_container_of(b, f, base);
  *data = f->pixels;
  *format = DRM_FORMAT_XBGR8888;
  *stride = b->width * 4;
  return true;
}
static void frame_end(struct wlr_buffer *b) {}
static const struct wlr_buffer_impl frame_impl = {
  .destroy = frame_destroy, .begin_data_ptr_access = frame_begin, .end_data_ptr_access = frame_end,
};

struct window {
  int id;
  struct wlr_xdg_toplevel *top;
  struct wl_listener map, unmap, commit, destroy, title;
  struct wl_list link;
};

static struct wl_display *display;
static struct wlr_backend *backend;
static struct wlr_renderer *renderer;
static struct wlr_allocator *allocator;
static struct wlr_scene *scene;
static struct wlr_scene_buffer *screen;
static struct wlr_output *output;
static struct wlr_output_layout *layout;
static struct wlr_seat *seat;
static struct wlr_cursor *cursor;
static struct wlr_keyboard typed;
static struct wl_list windows;
static struct wl_listener on_toplevel, on_frame, on_output, on_input, on_motion, on_motion_abs, on_button, on_axis, on_deco;
static int next_id = 1;
static int want_w, want_h;

static uint32_t now_ms(void) {
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  return t.tv_sec * 1000 + t.tv_nsec / 1000000;
}
static struct window *find(int id) {
  struct window *w;
  wl_list_for_each(w, &windows, link) if (w->id == id) return w;
  return NULL;
}

// ------------------------------------------------------------ applications

static void window_map(struct wl_listener *l, void *data) {
  struct window *w = wl_container_of(l, w, map);
  struct wlr_surface *s = w->top->base->surface;
  push(EV_MAP, w->id, s->current.width, s->current.height, 0);
}
static void window_unmap(struct wl_listener *l, void *data) {
  struct window *w = wl_container_of(l, w, unmap);
  push(EV_UNMAP, w->id, 0, 0, 0);
}
static void window_commit(struct wl_listener *l, void *data) {
  struct window *w = wl_container_of(l, w, commit);
  if (w->top->base->initial_commit) {
    wlr_xdg_toplevel_set_size(w->top, 0, 0);
    return;
  }
  struct wlr_surface *s = w->top->base->surface;
  if (s->mapped) push(EV_COMMIT, w->id, s->current.width, s->current.height, 0);
}
static void window_title(struct wl_listener *l, void *data) {
  struct window *w = wl_container_of(l, w, title);
  push(EV_TITLE, w->id, 0, 0, 0);
}
static void window_destroy(struct wl_listener *l, void *data) {
  struct window *w = wl_container_of(l, w, destroy);
  wl_list_remove(&w->map.link);
  wl_list_remove(&w->unmap.link);
  wl_list_remove(&w->commit.link);
  wl_list_remove(&w->title.link);
  wl_list_remove(&w->destroy.link);
  wl_list_remove(&w->link);
  free(w);
}
static void new_toplevel(struct wl_listener *l, void *data) {
  struct window *w = calloc(1, sizeof *w);
  w->id = next_id++;
  w->top = data;
  struct wlr_surface *s = w->top->base->surface;
  w->map.notify = window_map; wl_signal_add(&s->events.map, &w->map);
  w->unmap.notify = window_unmap; wl_signal_add(&s->events.unmap, &w->unmap);
  w->commit.notify = window_commit; wl_signal_add(&s->events.commit, &w->commit);
  w->title.notify = window_title; wl_signal_add(&w->top->events.set_title, &w->title);
  w->destroy.notify = window_destroy; wl_signal_add(&w->top->events.destroy, &w->destroy);
  wl_list_insert(&windows, &w->link);
}
// Relief draws every window's frame, so applications are told not to.
static void new_decoration(struct wl_listener *l, void *data) {
  struct wlr_xdg_toplevel_decoration_v1 *d = data;
  if (d->toplevel->base->initialized) wlr_xdg_toplevel_decoration_v1_set_mode(d, WLR_XDG_TOPLEVEL_DECORATION_V1_MODE_SERVER_SIDE);
}

// ------------------------------------------------------------ devices

static void cursor_moved(void) { push(EV_MOTION, cursor->x * 256, cursor->y * 256, 0, 0); }
static void motion(struct wl_listener *l, void *data) {
  struct wlr_pointer_motion_event *e = data;
  wlr_cursor_move(cursor, &e->pointer->base, e->delta_x, e->delta_y);
  cursor_moved();
}
static void motion_abs(struct wl_listener *l, void *data) {
  struct wlr_pointer_motion_absolute_event *e = data;
  wlr_cursor_warp_absolute(cursor, &e->pointer->base, e->x, e->y);
  cursor_moved();
}
static void button(struct wl_listener *l, void *data) {
  struct wlr_pointer_button_event *e = data;
  push(EV_BUTTON, e->button, e->state == WL_POINTER_BUTTON_STATE_PRESSED, cursor->x * 256, cursor->y * 256);
}
static void axis(struct wl_listener *l, void *data) {
  struct wlr_pointer_axis_event *e = data;
  push(EV_AXIS, e->orientation, e->delta * 256, cursor->x * 256, cursor->y * 256);
}
struct board { struct wlr_keyboard *kb; struct wl_listener key; };
static void key(struct wl_listener *l, void *data) {
  struct board *b = wl_container_of(l, b, key);
  struct wlr_keyboard_key_event *e = data;
  xkb_keysym_t sym = xkb_state_key_get_one_sym(b->kb->xkb_state, e->keycode + 8);
  push(EV_KEY, sym, e->keycode, e->state == WL_KEYBOARD_KEY_STATE_PRESSED, wlr_keyboard_get_modifiers(b->kb));
}
static void use_keymap(struct wlr_keyboard *kb) {
  struct xkb_context *c = xkb_context_new(XKB_CONTEXT_NO_FLAGS);
  struct xkb_keymap *m = xkb_keymap_new_from_names(c, NULL, XKB_KEYMAP_COMPILE_NO_FLAGS);
  wlr_keyboard_set_keymap(kb, m);
  xkb_keymap_unref(m);
  xkb_context_unref(c);
}
static void new_input(struct wl_listener *l, void *data) {
  struct wlr_input_device *d = data;
  if (d->type == WLR_INPUT_DEVICE_POINTER) wlr_cursor_attach_input_device(cursor, d);
  if (d->type != WLR_INPUT_DEVICE_KEYBOARD) return;
  struct board *b = calloc(1, sizeof *b);
  b->kb = wlr_keyboard_from_input_device(d);
  use_keymap(b->kb);
  b->key.notify = key;
  wl_signal_add(&b->kb->events.key, &b->key);
}

static void output_frame(struct wl_listener *l, void *data) {
  struct wlr_scene_output *so = wlr_scene_get_scene_output(scene, output);
  if (so) wlr_scene_output_commit(so, NULL);
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  struct window *w;
  wl_list_for_each(w, &windows, link) {
    struct wlr_surface *s = w->top->base->surface;
    if (s->mapped) wlr_surface_send_frame_done(s, &t);
  }
}
static void new_output(struct wl_listener *l, void *data) {
  if (output) return;
  output = data;
  wlr_output_init_render(output, allocator, renderer);
  struct wlr_output_state st;
  wlr_output_state_init(&st);
  wlr_output_state_set_enabled(&st, true);
  struct wlr_output_mode *mode = wlr_output_preferred_mode(output);
  if (mode) wlr_output_state_set_mode(&st, mode);
  else if (want_w) wlr_output_state_set_custom_mode(&st, want_w, want_h, 0);
  wlr_output_commit_state(output, &st);
  wlr_output_state_finish(&st);
  on_frame.notify = output_frame;
  wl_signal_add(&output->events.frame, &on_frame);
  wlr_output_layout_add_auto(layout, output);
  wlr_scene_output_create(scene, output);
  push(EV_OUTPUT, output->width, output->height, 0, 0);
}

// ------------------------------------------------------------ what the shell calls

static void no_led(struct wlr_keyboard *kb, uint32_t leds) {}
static const struct wlr_keyboard_impl typed_impl = { .name = "relief", .led_update = no_led };

const char *desk_start(int w, int h) {
  wlr_log_init(getenv("DESK_DEBUG") ? WLR_DEBUG : WLR_ERROR, NULL);
  signal(SIGCHLD, SIG_IGN);
  want_w = w;
  want_h = h;
  display = wl_display_create();
  struct wl_event_loop *loop = wl_display_get_event_loop(display);
  bool headless = getenv("DESK_HEADLESS") != NULL;
  backend = headless ? wlr_headless_backend_create(loop) : wlr_backend_autocreate(loop, NULL);
  if (!backend) return NULL;
  renderer = wlr_renderer_autocreate(backend);
  wlr_renderer_init_wl_display(renderer, display);
  allocator = wlr_allocator_autocreate(backend, renderer);
  wlr_compositor_create(display, 5, renderer);
  wlr_subcompositor_create(display);
  wlr_data_device_manager_create(display);
  wlr_screencopy_manager_v1_create(display);
  layout = wlr_output_layout_create(display);
  wlr_xdg_output_manager_v1_create(display, layout);
  scene = wlr_scene_create();
  screen = wlr_scene_buffer_create(&scene->tree, NULL);
  wl_list_init(&windows);
  struct wlr_xdg_shell *shell = wlr_xdg_shell_create(display, 3);
  on_toplevel.notify = new_toplevel;
  wl_signal_add(&shell->events.new_toplevel, &on_toplevel);
  struct wlr_xdg_decoration_manager_v1 *deco = wlr_xdg_decoration_manager_v1_create(display);
  on_deco.notify = new_decoration;
  wl_signal_add(&deco->events.new_toplevel_decoration, &on_deco);
  seat = wlr_seat_create(display, "seat0");
  wlr_seat_set_capabilities(seat, WL_SEAT_CAPABILITY_POINTER | WL_SEAT_CAPABILITY_KEYBOARD);
  wlr_keyboard_init(&typed, &typed_impl, "relief");
  use_keymap(&typed);
  wlr_seat_set_keyboard(seat, &typed);
  cursor = wlr_cursor_create();
  wlr_cursor_attach_output_layout(cursor, layout);
  on_motion.notify = motion; wl_signal_add(&cursor->events.motion, &on_motion);
  on_motion_abs.notify = motion_abs; wl_signal_add(&cursor->events.motion_absolute, &on_motion_abs);
  on_button.notify = button; wl_signal_add(&cursor->events.button, &on_button);
  on_axis.notify = axis; wl_signal_add(&cursor->events.axis, &on_axis);
  on_output.notify = new_output; wl_signal_add(&backend->events.new_output, &on_output);
  on_input.notify = new_input; wl_signal_add(&backend->events.new_input, &on_input);
  const char *socket = wl_display_add_socket_auto(display);
  if (!socket || !wlr_backend_start(backend)) return NULL;
  if (headless) wlr_headless_add_output(backend, w, h);
  setenv("WAYLAND_DISPLAY", socket, true);
  return socket;
}

int desk_begin(int w, int h) { return desk_start(w, h) != NULL; }

/** Waits up to `ms` for something to happen; returns how many events were written. */
int desk_poll(int ms, int32_t *out, int max) {
  wl_display_flush_clients(display);
  if (!queued) wl_event_loop_dispatch(wl_display_get_event_loop(display), ms);
  wl_display_flush_clients(display);
  int n = queued < max ? queued : max;
  memcpy(out, queue, n * EVENT_INTS * sizeof *out);
  memmove(queue, queue + n * EVENT_INTS, (queued - n) * EVENT_INTS * sizeof *queue);
  queued -= n;
  return n;
}

/** Shows a frame, of which only the rectangle x0, y0, x1, y1 is new. */
void desk_present(const uint8_t *rgba, int w, int h, int x0, int y0, int x1, int y1) {
  struct frame *f = calloc(1, sizeof *f);
  wlr_buffer_init(&f->base, &frame_impl, w, h);
  f->pixels = malloc((size_t)w * h * 4);
  memcpy(f->pixels, rgba, (size_t)w * h * 4);
  pixman_region32_t fresh;
  pixman_region32_init_rect(&fresh, x0, y0, x1 - x0, y1 - y0);
  wlr_scene_buffer_set_buffer_with_damage(screen, &f->base, &fresh);
  pixman_region32_fini(&fresh);
  wlr_buffer_drop(&f->base);
  if (output) wlr_output_schedule_frame(output);
}

/** Copies an application's current picture. Returns 0 when it has none that fits. */
int desk_surface(int id, uint8_t *rgba, int w, int h) {
  struct window *win = find(id);
  if (!win || !win->top->base->surface->buffer) return 0;
  struct wlr_texture *t = win->top->base->surface->buffer->texture;
  if (!t || (int)t->width != w || (int)t->height != h) return 0;
  return wlr_texture_read_pixels(t, &(struct wlr_texture_read_pixels_options){
    .data = rgba, .format = DRM_FORMAT_ABGR8888, .stride = w * 4 });
}
int desk_title(int id, uint8_t *out, int max) {
  struct window *w = find(id);
  const char *t = w && w->top->title ? w->top->title : "";
  int n = strnlen(t, max);
  memcpy(out, t, n);
  return n;
}
void desk_resize(int id, int w, int h) {
  struct window *win = find(id);
  if (win) wlr_xdg_toplevel_set_size(win->top, w, h);
}
void desk_focus(int id) {
  struct window *w, *to = find(id);
  wl_list_for_each(w, &windows, link) wlr_xdg_toplevel_set_activated(w->top, w == to);
  if (to) wlr_seat_keyboard_notify_enter(seat, to->top->base->surface, NULL, 0, &typed.modifiers);
  else wlr_seat_keyboard_notify_clear_focus(seat);
}
void desk_close(int id) {
  struct window *w = find(id);
  if (w) wlr_xdg_toplevel_send_close(w->top);
}
void desk_pointer(int id, int x256, int y256, int button, int pressed) {
  struct window *w = find(id);
  if (!w) return wlr_seat_pointer_clear_focus(seat);
  double sx, sy;
  struct wlr_surface *s = wlr_xdg_surface_surface_at(w->top->base, x256 / 256.0, y256 / 256.0, &sx, &sy);
  if (!s) return;
  wlr_seat_pointer_notify_enter(seat, s, sx, sy);
  if (button) wlr_seat_pointer_notify_button(seat, now_ms(), button, pressed ? WL_POINTER_BUTTON_STATE_PRESSED : WL_POINTER_BUTTON_STATE_RELEASED);
  else wlr_seat_pointer_notify_motion(seat, now_ms(), sx, sy);
  wlr_seat_pointer_notify_frame(seat);
}
void desk_key(int code, int pressed, int mods) {
  struct wlr_keyboard_modifiers m = { .depressed = mods };
  wlr_seat_keyboard_notify_modifiers(seat, &m);
  wlr_seat_keyboard_notify_key(seat, now_ms(), code, pressed);
}
void desk_spawn(const char *command) {
  if (fork() == 0) {
    setsid();
    execl("/bin/sh", "sh", "-c", command, (char *)NULL);
    _exit(127);
  }
}
