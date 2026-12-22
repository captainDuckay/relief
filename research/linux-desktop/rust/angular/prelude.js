// What Angular expects of any JavaScript host and V8 alone does not have. The rest comes from Stage.
globalThis.performance ??= { now: native.now, mark() {}, measure() {} };
globalThis.queueMicrotask ??= (f) => void Promise.resolve().then(f);
