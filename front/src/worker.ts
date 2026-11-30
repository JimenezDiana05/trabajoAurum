interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
}

const API_PREFIX = '/api/';
const API_BASE = new URL(
  'https://trabajoaurum.onrender.com/tranajo/api/'
);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestUrl = new URL(request.url);

    if (!requestUrl.pathname.startsWith(API_PREFIX)) {
      return env.ASSETS.fetch(request);
    }

    const endpoint = requestUrl.pathname.slice(API_PREFIX.length);
    const upstreamUrl = new URL(`${endpoint}${requestUrl.search}`, API_BASE);
    if (
      upstreamUrl.origin !== API_BASE.origin ||
      !upstreamUrl.pathname.startsWith(API_BASE.pathname)
    ) {
      return new Response('Invalid API path', { status: 400 });
    }

    const headers = new Headers(request.headers);
    headers.delete('host');
    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: 'manual'
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    const upstreamResponse = await fetch(upstreamUrl, init);
    const responseHeaders = new Headers(upstreamResponse.headers);
    const sessionCookie = responseHeaders.get('set-cookie');
    if (sessionCookie) {
      responseHeaders.set(
        'set-cookie',
        sessionCookie.replace(/;\s*Path=\/tranajo(?=;|$)/i, '; Path=/')
      );
    }
    responseHeaders.set('Cache-Control', 'no-store');

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders
    });
  }
};
