import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { type Env } from './worker';

describe('Cloudflare API proxy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards API calls to the Render servlet context', async () => {
    const upstreamFetch = vi.fn().mockResolvedValue(
      new Response('[{"id_producto":1}]', {
        headers: { 'Content-Type': 'application/json' }
      })
    );
    vi.stubGlobal('fetch', upstreamFetch);

    const assetsFetch = vi.fn();
    const env: Env = { ASSETS: { fetch: assetsFetch } };
    const response = await worker.fetch(
      new Request('https://trabajoaurum.pages.dev/api/productos?id=1', {
        headers: { Cookie: 'JSESSIONID=abc' }
      }),
      env
    );

    expect(String(upstreamFetch.mock.calls[0][0])).toBe(
      'https://trabajoaurum.onrender.com/tranajo/api/productos?id=1'
    );
    expect(new Headers(upstreamFetch.mock.calls[0][1]?.headers).get('cookie'))
      .toBe('JSESSIONID=abc');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id_producto: 1 }]);
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it('rewrites the session cookie path for same-origin API calls', async () => {
    const upstreamFetch = vi.fn().mockResolvedValue(
      new Response(null, {
        headers: { 'Set-Cookie': 'JSESSIONID=abc; Path=/tranajo; HttpOnly' }
      })
    );
    vi.stubGlobal('fetch', upstreamFetch);

    const env: Env = { ASSETS: { fetch: vi.fn() } };
    const response = await worker.fetch(
      new Request('https://trabajoaurum.pages.dev/api/login', {
        method: 'POST',
        body: '{}',
        headers: { 'Content-Type': 'application/json' }
      }),
      env
    );

    expect(response.headers.get('set-cookie')).toBe(
      'JSESSIONID=abc; Path=/; HttpOnly'
    );
  });

  it('serves non-API paths from the existing static assets', async () => {
    const assetsResponse = new Response('Angular app');
    const assetsFetch = vi.fn().mockResolvedValue(assetsResponse);
    const env: Env = { ASSETS: { fetch: assetsFetch } };
    const request = new Request('https://trabajoaurum.pages.dev/producto?id=1');

    const response = await worker.fetch(request, env);

    expect(assetsFetch).toHaveBeenCalledWith(request);
    expect(await response.text()).toBe('Angular app');
  });
});
