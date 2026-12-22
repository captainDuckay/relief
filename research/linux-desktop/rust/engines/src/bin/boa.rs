//! The whole desktop in Boa, a JavaScript engine written in Rust. usage: boa <whole.js>
use boa_engine::{
    Context, JsResult, JsValue, NativeFunction, Source, js_string, object::ObjectInitializer, property::Attribute,
};
use std::time::{SystemTime, UNIX_EPOCH};

fn log(_: &JsValue, args: &[JsValue], cx: &mut Context) -> JsResult<JsValue> {
    println!("{}", args[0].to_string(cx)?.to_std_string_escaped());
    Ok(JsValue::undefined())
}
fn now(_: &JsValue, _: &[JsValue], _: &mut Context) -> JsResult<JsValue> {
    Ok((SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs_f64() * 1e3).into())
}

fn main() {
    let source = std::fs::read(std::env::args().nth(1).unwrap()).unwrap();
    let mut cx = Context::default();
    let console = ObjectInitializer::new(&mut cx)
        .function(NativeFunction::from_fn_ptr(log), js_string!("log"), 1)
        .function(NativeFunction::from_fn_ptr(log), js_string!("warn"), 1)
        .function(NativeFunction::from_fn_ptr(log), js_string!("error"), 1)
        .build();
    let performance = ObjectInitializer::new(&mut cx)
        .function(NativeFunction::from_fn_ptr(now), js_string!("now"), 0)
        .build();
    cx.register_global_property(js_string!("console"), console, Attribute::all())
        .unwrap();
    cx.register_global_property(js_string!("performance"), performance, Attribute::all())
        .unwrap();
    if let Err(e) = cx.eval(Source::from_bytes(&source)) {
        println!("failed: {e}");
    }
    if let Err(e) = cx.run_jobs() {
        println!("failed: {e}");
    }
}
