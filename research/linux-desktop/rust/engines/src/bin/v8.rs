//! The whole desktop in V8, embedded in Rust. usage: v8 <whole.js>
use std::time::{SystemTime, UNIX_EPOCH};

fn log(scope: &mut v8::PinScope, args: v8::FunctionCallbackArguments, _: v8::ReturnValue) {
    println!("{}", args.get(0).to_rust_string_lossy(scope));
}
fn now(_: &mut v8::PinScope, _: v8::FunctionCallbackArguments, mut rv: v8::ReturnValue) {
    rv.set_double(SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs_f64() * 1e3);
}

fn main() {
    let source = std::fs::read_to_string(std::env::args().nth(1).unwrap()).unwrap();
    v8::V8::initialize_platform(v8::new_default_platform(0, false).make_shared());
    v8::V8::initialize();
    let isolate = &mut v8::Isolate::new(Default::default());
    v8::scope!(let scope, isolate);
    let context = v8::Context::new(scope, Default::default());
    let scope = &mut v8::ContextScope::new(scope, context);
    let global = context.global(scope);
    let console = v8::Object::new(scope);
    let f = v8::Function::new(scope, log).unwrap();
    for name in ["log", "warn", "error"] {
        let k = v8::String::new(scope, name).unwrap();
        console.set(scope, k.into(), f.into());
    }
    let k = v8::String::new(scope, "console").unwrap();
    global.set(scope, k.into(), console.into());
    let performance = v8::Object::new(scope);
    let f = v8::Function::new(scope, now).unwrap();
    let k = v8::String::new(scope, "now").unwrap();
    performance.set(scope, k.into(), f.into());
    let k = v8::String::new(scope, "performance").unwrap();
    global.set(scope, k.into(), performance.into());
    v8::tc_scope!(let scope, scope);
    let code = v8::String::new(scope, &source).unwrap();
    let done = v8::Script::compile(scope, code, None).and_then(|s| s.run(scope));
    if done.is_none() {
        let e = scope.exception().unwrap();
        println!("failed: {}", e.to_rust_string_lossy(scope));
    }
    scope.perform_microtask_checkpoint();
}
