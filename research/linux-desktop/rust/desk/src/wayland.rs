//! What applications can ask of the desktop, answered by Smithay.
use crate::shell::{Desk, scale};
use smithay::{
    backend::renderer::utils::on_commit_buffer_handler,
    delegate_compositor, delegate_data_device, delegate_fractional_scale, delegate_input_method_manager,
    delegate_output, delegate_primary_selection, delegate_seat, delegate_shm, delegate_text_input_manager,
    delegate_viewporter, delegate_xdg_decoration, delegate_xdg_shell,
    desktop::{PopupKind, PopupManager, Window},
    input::{Seat, SeatHandler, SeatState, pointer::CursorImageStatus},
    reexports::{
        calloop::{EventLoop, Interest, Mode, PostAction, generic::Generic},
        wayland_protocols::xdg::decoration::zv1::server::zxdg_toplevel_decoration_v1::Mode as Decoration,
        wayland_server::{
            Client, Display, Resource,
            backend::{ClientData, ClientId, DisconnectReason},
            protocol::{wl_buffer::WlBuffer, wl_seat::WlSeat, wl_surface::WlSurface},
        },
    },
    utils::{Logical, Rectangle, Serial, Transform},
    wayland::{
        buffer::BufferHandler,
        compositor::{
            CompositorClientState, CompositorHandler, CompositorState, get_parent, is_sync_subsurface,
            send_surface_state, with_states,
        },
        fractional_scale::{FractionalScaleHandler, FractionalScaleManagerState, with_fractional_scale},
        input_method::{InputMethodHandler, InputMethodManagerState, PopupSurface as InputPopup},
        output::{OutputHandler, OutputManagerState},
        selection::{
            SelectionHandler,
            data_device::{
                ClientDndGrabHandler, DataDeviceHandler, DataDeviceState, ServerDndGrabHandler, set_data_device_focus,
            },
            primary_selection::{PrimarySelectionHandler, PrimarySelectionState, set_primary_focus},
        },
        shell::xdg::{
            PopupSurface, PositionerState, ToplevelSurface, XdgShellHandler, XdgShellState, XdgToplevelSurfaceData,
            decoration::{XdgDecorationHandler, XdgDecorationState},
        },
        shm::{ShmHandler, ShmState},
        socket::ListeningSocketSource,
        text_input::TextInputManagerState,
        viewporter::ViewporterState,
    },
};
use std::{ffi::OsString, sync::Arc};

pub struct Wayland {
    pub seat: Seat<Desk>,
    seats: SeatState<Desk>,
    compositor: CompositorState,
    shell: XdgShellState,
    shm: ShmState,
    clipboard: DataDeviceState,
    primary: PrimarySelectionState,
}

#[derive(Default)]
struct Connection(CompositorClientState);
impl ClientData for Connection {
    fn initialized(&self, _: ClientId) {}
    fn disconnected(&self, _: ClientId, _: DisconnectReason) {}
}

impl Wayland {
    pub fn new(events: &EventLoop<Desk>, display: Display<Desk>) -> (Self, OsString) {
        let dh = display.handle();
        let mut seats = SeatState::new();
        let mut seat = seats.new_wl_seat(&dh, "seat0");
        seat.add_keyboard(Default::default(), 300, 30).expect("a keymap");
        seat.add_pointer();
        XdgDecorationState::new::<Desk>(&dh);
        FractionalScaleManagerState::new::<Desk>(&dh);
        ViewporterState::new::<Desk>(&dh);
        TextInputManagerState::new::<Desk>(&dh);
        InputMethodManagerState::new::<Desk, _>(&dh, |_| true);
        OutputManagerState::new_with_xdg_output::<Desk>(&dh);
        let this = Self {
            seat,
            seats,
            compositor: CompositorState::new_v6::<Desk>(&dh),
            shell: XdgShellState::new::<Desk>(&dh),
            shm: ShmState::new::<Desk>(&dh, vec![]),
            clipboard: DataDeviceState::new::<Desk>(&dh),
            primary: PrimarySelectionState::new::<Desk>(&dh),
        };
        let listener = ListeningSocketSource::new_auto().expect("a socket for applications");
        let socket = listener.socket_name().to_os_string();
        let handle = events.handle();
        let accept = |stream, _: &mut (), desk: &mut Desk| {
            desk.display.insert_client(stream, Arc::new(Connection::default())).ok();
        };
        handle.insert_source(listener, accept).expect("a listener");
        let source = Generic::new(display, Interest::READ, Mode::Level);
        let dispatch = |_, display: &mut _, desk: &mut Desk| {
            let display: &mut smithay::reexports::calloop::generic::NoIoDrop<Display<Desk>> = display;
            // SAFETY: the display is never dropped while the loop runs.
            unsafe { display.get_mut().dispatch_clients(desk)? };
            Ok(PostAction::Continue)
        };
        handle.insert_source(source, dispatch).expect("a display");
        (this, socket)
    }
}

pub fn title(surface: &WlSurface) -> String {
    with_states(surface, |s| {
        let data = s.data_map.get::<XdgToplevelSurfaceData>();
        data.and_then(|d| d.lock().unwrap().title.clone()).unwrap_or_default()
    })
}

impl CompositorHandler for Desk {
    fn compositor_state(&mut self) -> &mut CompositorState {
        &mut self.wayland.compositor
    }
    fn client_compositor_state<'a>(&self, client: &'a Client) -> &'a CompositorClientState {
        &client.get_data::<Connection>().expect("a client of ours").0
    }
    fn commit(&mut self, surface: &WlSurface) {
        on_commit_buffer_handler::<Self>(surface);
        self.output.enter(surface);
        with_states(surface, |data| {
            send_surface_state(surface, data, scale(), Transform::Normal);
            with_fractional_scale(data, |f| f.set_preferred_scale(scale() as f64));
        });
        self.popups.commit(surface);
        self.stale = true;
        if let Some(PopupKind::Xdg(popup)) = self.popups.find_popup(surface) {
            if !popup.is_initial_configure_sent() {
                popup.send_configure().ok();
            }
            return;
        }
        if is_sync_subsurface(surface) {
            return;
        }
        let mut root = surface.clone();
        while let Some(parent) = get_parent(&root) {
            root = parent;
        }
        let owner = self
            .programs
            .iter_mut()
            .find(|p| p.window.toplevel().is_some_and(|t| *t.wl_surface() == root));
        if let Some(p) = owner {
            p.window.on_commit();
            p.grow();
            if let Some(t) = p.window.toplevel().filter(|t| !t.is_initial_configure_sent()) {
                t.send_configure();
            }
        }
    }
}

impl XdgShellHandler for Desk {
    fn xdg_shell_state(&mut self) -> &mut XdgShellState {
        &mut self.wayland.shell
    }
    fn new_toplevel(&mut self, surface: ToplevelSurface) {
        self.open(Window::new_wayland_window(surface));
    }
    fn toplevel_destroyed(&mut self, surface: ToplevelSurface) {
        self.closed(surface.wl_surface());
    }
    fn new_popup(&mut self, surface: PopupSurface, positioner: PositionerState) {
        surface.with_pending_state(|s| s.geometry = positioner.get_geometry());
        self.popups.track_popup(PopupKind::Xdg(surface)).ok();
    }
    fn reposition_request(&mut self, surface: PopupSurface, positioner: PositionerState, token: u32) {
        surface.with_pending_state(|s| {
            s.geometry = positioner.get_geometry();
            s.positioner = positioner;
        });
        surface.send_repositioned(token);
    }
    fn grab(&mut self, _: PopupSurface, _: WlSeat, _: Serial) {}
}

impl XdgDecorationHandler for Desk {
    fn new_decoration(&mut self, toplevel: ToplevelSurface) {
        toplevel.with_pending_state(|s| s.decoration_mode = Some(Decoration::ServerSide));
    }
    fn request_mode(&mut self, _: ToplevelSurface, _: Decoration) {}
    fn unset_mode(&mut self, _: ToplevelSurface) {}
}

impl SeatHandler for Desk {
    type KeyboardFocus = WlSurface;
    type PointerFocus = WlSurface;
    type TouchFocus = WlSurface;
    fn seat_state(&mut self) -> &mut SeatState<Desk> {
        &mut self.wayland.seats
    }
    fn focus_changed(&mut self, seat: &Seat<Self>, focused: Option<&WlSurface>) {
        let client = focused.and_then(|s| self.display.get_client(s.id()).ok());
        set_data_device_focus(&self.display, seat, client.clone());
        set_primary_focus(&self.display, seat, client);
    }
    fn cursor_image(&mut self, _: &Seat<Self>, _: CursorImageStatus) {}
}

impl InputMethodHandler for Desk {
    fn new_popup(&mut self, popup: InputPopup) {
        self.popups.track_popup(PopupKind::InputMethod(popup)).ok();
    }
    fn dismiss_popup(&mut self, popup: InputPopup) {
        if let Some(parent) = popup.get_parent() {
            let _ = PopupManager::dismiss_popup(&parent.surface, &PopupKind::InputMethod(popup.clone()));
        }
    }
    fn popup_repositioned(&mut self, _: InputPopup) {}
    fn parent_geometry(&self, _: &WlSurface) -> Rectangle<i32, Logical> {
        Rectangle::default()
    }
}

impl BufferHandler for Desk {
    fn buffer_destroyed(&mut self, _: &WlBuffer) {}
}
impl ShmHandler for Desk {
    fn shm_state(&self) -> &ShmState {
        &self.wayland.shm
    }
}
impl SelectionHandler for Desk {
    type SelectionUserData = ();
}
impl DataDeviceHandler for Desk {
    fn data_device_state(&self) -> &DataDeviceState {
        &self.wayland.clipboard
    }
}
impl PrimarySelectionHandler for Desk {
    fn primary_selection_state(&self) -> &PrimarySelectionState {
        &self.wayland.primary
    }
}
impl ClientDndGrabHandler for Desk {}
impl ServerDndGrabHandler for Desk {}
impl OutputHandler for Desk {}
impl FractionalScaleHandler for Desk {}

delegate_compositor!(Desk);
delegate_shm!(Desk);
delegate_xdg_shell!(Desk);
delegate_xdg_decoration!(Desk);
delegate_seat!(Desk);
delegate_data_device!(Desk);
delegate_primary_selection!(Desk);
delegate_output!(Desk);
delegate_fractional_scale!(Desk);
delegate_viewporter!(Desk);
delegate_text_input_manager!(Desk);
delegate_input_method_manager!(Desk);
