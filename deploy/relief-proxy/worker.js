export default {
  /**
   * Serves captains-chest.com/relief from the Pages production deployment, which keeps the app under /relief/.
   * @param {Request} request
   * @param {{ PAGES_ORIGIN: string }} env
   */
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const target = new URL(incoming.pathname + incoming.search, env.PAGES_ORIGIN);
    const response = await fetch(new Request(target, request), { redirect: 'manual' });

    const location = response.headers.get('location');
    if (!location) return response;

    const redirect = new URL(location, target);
    if (redirect.origin !== target.origin) return response;

    const headers = new Headers(response.headers);
    headers.set('location', redirect.pathname + redirect.search + redirect.hash);
    return new Response(response.body, { status: response.status, headers });
  },
};
