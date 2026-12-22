//! The Angular desktop in V8. Calls go in through `Js::call`; what the page asks for comes back as `Ask`s.
use smithay::reexports::rustix::time::{ClockId, clock_gettime};
use std::cell::RefCell;

/// What the page wants from the display server.
pub enum Ask {
    Bitmap {
        id: u32,
        w: i32,
        h: i32,
        data: Vec<u8>,
    },
    Scene(Vec<f64>),
    /// The mouse pointer, as steps like those of a scene, with its tip at 0,0.
    Pointer(Vec<f64>),
    Spawn(String),
    Close(u32),
    Focus(u32),
    Resize(u32, i32, i32),
    Shot(String),
    Quit,
}

thread_local!(static ASKS: RefCell<Vec<Ask>> = const { RefCell::new(vec![]) });
pub fn asks() -> Vec<Ask> {
    ASKS.take()
}
fn ask(a: Ask) {
    ASKS.with_borrow_mut(|all| all.push(a));
}

pub enum Arg<'a> {
    Number(f64),
    Text(&'a str),
}

pub struct Setup {
    pub width: i32,
    pub height: i32,
    pub scale: i32,
    pub scenes: bool,
    /// Nobody else draws the mouse pointer.
    pub pointer: bool,
}

pub struct Js {
    isolate: v8::OwnedIsolate,
    context: v8::Global<v8::Context>,
}

pub fn now() -> f64 {
    let t = clock_gettime(ClockId::Monotonic);
    t.tv_sec as f64 * 1e3 + t.tv_nsec as f64 / 1e6
}

type Args<'a> = v8::FunctionCallbackArguments<'a>;

fn number(scope: &v8::PinScope, args: &Args, i: i32) -> f64 {
    args.get(i).number_value(scope).unwrap_or(0.0)
}
fn text(scope: &mut v8::PinScope, args: &Args, i: i32) -> String {
    args.get(i).to_rust_string_lossy(scope)
}

impl Js {
    pub fn new(source: &str, setup: Setup) -> Self {
        // V8 plans for web pages that make garbage fast. This page does not, and 16 MB halves would stay in memory.
        let flags = std::env::var("DESK_V8").unwrap_or("--max-semi-space-size=2 --min-semi-space-size=1".into());
        v8::V8::set_flags_from_string(&flags);
        v8::V8::initialize_platform(v8::new_default_platform(0, false).make_shared());
        v8::V8::initialize();
        let mut isolate = v8::Isolate::new(Default::default());
        let context = {
            v8::scope!(let scope, &mut isolate);
            let context = v8::Context::new(scope, Default::default());
            let scope = &mut v8::ContextScope::new(scope, context);
            let global = context.global(scope);
            let console = v8::Object::new(scope);
            let native = v8::Object::new(scope);
            for (name, object) in [("console", console), ("native", native)] {
                let key = v8::String::new(scope, name).unwrap();
                global.set(scope, key.into(), object.into());
            }
            macro_rules! function {
                ($on:expr, $name:expr, $f:expr) => {{
                    let f = v8::Function::new(scope, $f).unwrap();
                    let key = v8::String::new(scope, $name).unwrap();
                    $on.set(scope, key.into(), f.into());
                }};
            }
            for name in ["log", "warn", "error", "debug", "info"] {
                function!(
                    console,
                    name,
                    |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                        println!("{}", text(scope, &args, 0));
                    }
                );
            }
            function!(
                native,
                "now",
                |_: &mut v8::PinScope, _: Args, mut rv: v8::ReturnValue| rv.set_double(now())
            );
            function!(
                native,
                "bitmap",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    let view: v8::Local<v8::ArrayBufferView> = args.get(3).try_into().expect("a bitmap");
                    let mut data = vec![0; view.byte_length()];
                    view.copy_contents(&mut data);
                    let [id, w, h] = [0, 1, 2].map(|i| number(scope, &args, i) as i32);
                    ask(Ask::Bitmap {
                        id: id as u32,
                        w,
                        h,
                        data,
                    });
                }
            );
            function!(
                native,
                "scene",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    let view: v8::Local<v8::ArrayBufferView> = args.get(0).try_into().expect("a scene");
                    let mut bytes = vec![0; number(scope, &args, 1) as usize * 8];
                    view.copy_contents(&mut bytes);
                    let numbers = bytes.as_chunks().0.iter().map(|b| f64::from_ne_bytes(*b));
                    ask(Ask::Scene(numbers.collect()));
                }
            );
            function!(
                native,
                "pointer",
                |_: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    let view: v8::Local<v8::ArrayBufferView> = args.get(0).try_into().expect("a pointer");
                    let mut bytes = vec![0; view.byte_length()];
                    view.copy_contents(&mut bytes);
                    let numbers = bytes.as_chunks().0.iter().map(|b| f64::from_ne_bytes(*b));
                    ask(Ask::Pointer(numbers.collect()));
                }
            );
            function!(
                native,
                "spawn",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    ask(Ask::Spawn(text(scope, &args, 0)));
                }
            );
            function!(
                native,
                "shot",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    ask(Ask::Shot(text(scope, &args, 0)));
                }
            );
            function!(
                native,
                "close",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    ask(Ask::Close(number(scope, &args, 0) as u32));
                }
            );
            function!(
                native,
                "focus",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    ask(Ask::Focus(number(scope, &args, 0) as u32));
                }
            );
            function!(
                native,
                "resize",
                |scope: &mut v8::PinScope, args: Args, _: v8::ReturnValue| {
                    let [id, w, h] = [0, 1, 2].map(|i| number(scope, &args, i) as i32);
                    ask(Ask::Resize(id as u32, w, h));
                }
            );
            function!(native, "quit", |_: &mut v8::PinScope, _: Args, _: v8::ReturnValue| ask(
                Ask::Quit
            ));
            let fixed = std::env::var_os("DESK_NOW").is_some() as i32;
            let facts = [
                ("width", setup.width / setup.scale),
                ("height", setup.height / setup.scale),
                ("scale", setup.scale),
                ("scenes", setup.scenes as i32),
                ("pointed", setup.pointer as i32),
                ("fixed", fixed),
            ];
            for (name, value) in facts {
                let key = v8::String::new(scope, name).unwrap();
                let value = v8::Number::new(scope, value as f64);
                native.set(scope, key.into(), value.into());
            }
            v8::tc_scope!(let scope, scope);
            let code = v8::String::new(scope, source).expect("a program");
            if v8::Script::compile(scope, code, None)
                .and_then(|s| s.run(scope))
                .is_none()
            {
                report(scope);
            }
            scope.perform_microtask_checkpoint();
            v8::Global::new(scope, context)
        };
        Self { isolate, context }
    }

    /// Calls a function on `host`. Microtasks have run when it returns.
    pub fn call(&mut self, name: &str, args: &[Arg]) -> f64 {
        v8::scope!(let scope, &mut self.isolate);
        let context = v8::Local::new(scope, &self.context);
        let scope = &mut v8::ContextScope::new(scope, context);
        let key = v8::String::new(scope, "host").unwrap();
        let Some(host) = context
            .global(scope)
            .get(scope, key.into())
            .and_then(|h| h.to_object(scope))
        else {
            return 1000.0;
        };
        let key = v8::String::new(scope, name).unwrap();
        let Some(Ok(f)) = host.get(scope, key.into()).map(v8::Local::<v8::Function>::try_from) else {
            return 1000.0;
        };
        let args: Vec<v8::Local<v8::Value>> = args
            .iter()
            .map(|a| match a {
                Arg::Number(n) => v8::Number::new(scope, *n).into(),
                Arg::Text(s) => v8::String::new(scope, s).unwrap().into(),
            })
            .collect();
        v8::tc_scope!(let scope, scope);
        let done = f
            .call(scope, host.into(), &args)
            .map(|v| v.number_value(scope).unwrap_or(0.0));
        if done.is_none() {
            report(scope);
        }
        scope.perform_microtask_checkpoint();
        done.unwrap_or(0.0)
    }
}

fn report(scope: &mut v8::PinnedRef<v8::TryCatch<v8::HandleScope>>) {
    let trace = scope.stack_trace().or(scope.exception());
    let words = trace.map(|e| e.to_rust_string_lossy(scope));
    println!("the page failed: {}", words.unwrap_or_default());
}
