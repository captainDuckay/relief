// The same moment and the same wish for stillness that the Chromium reference has.
{
  const Real = Date,
    base = new Real('2026-12-22T10:00:00').getTime(),
    born = performance.now();
  const now = () => base + performance.now() - born;
  globalThis.Date = class extends Real {
    constructor(...a) {
      if (a.length) super(...a);
      else super(now());
    }
    static now() {
      return now();
    }
  };
  const media = globalThis.matchMedia.bind(globalThis);
  globalThis.matchMedia = (q) => media(/prefers-reduced-motion:\s*reduce/.test(q) ? 'all' : q);
}
Object.defineProperty(Navigator.prototype, 'platform', { get: () => 'MacIntel' });
