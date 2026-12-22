//! The whole desktop in QuickJS-ng, through rquickjs. usage: quickjs <whole.js>
use rquickjs::{Coerced, Context, Function, Object, Runtime};
use std::time::{SystemTime, UNIX_EPOCH};

fn main() {
    let source = std::fs::read(std::env::args().nth(1).unwrap()).unwrap();
    let rt = Runtime::new().unwrap();
    rt.set_max_stack_size(4 << 20);
    let cx = Context::full(&rt).unwrap();
    cx.with(|cx| {
        let console = Object::new(cx.clone()).unwrap();
        for name in ["log", "warn", "error"] {
            console
                .set(
                    name,
                    Function::new(cx.clone(), |s: Coerced<String>| println!("{}", s.0)).unwrap(),
                )
                .unwrap();
        }
        cx.globals().set("console", console).unwrap();
        let performance = Object::new(cx.clone()).unwrap();
        let now = || SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs_f64() * 1e3;
        performance.set("now", Function::new(cx.clone(), now).unwrap()).unwrap();
        cx.globals().set("performance", performance).unwrap();
        if cx.eval::<(), _>(source).is_err() {
            println!("failed: {:?}", cx.catch());
        }
        let _ = cx.drain_jobs();
    });
}
