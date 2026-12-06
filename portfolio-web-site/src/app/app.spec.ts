import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Workspace } from './state';
import { routes } from './app.routes';

describe('Private portfolio (US1–US4)', () => {
  const token = 'a'.repeat(64);
  let auth: Workspace;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    auth = TestBed.inject(Workspace);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.lang = 'en';
  });
  it.each(['/about', '/education', '/projects', '/missing'])(
    'redirects guests from %s without fetching content',
    async (path) => {
      const http = vi.fn();
      vi.stubGlobal('fetch', http);
      const view = await RouterTestingHarness.create(path);
      expect(TestBed.inject(Router).url).toBe('/');
      expect(view.routeNativeElement?.querySelector('input[type=password]')).toBeTruthy();
      expect(http).not.toHaveBeenCalled();
    },
  );
  it.each([400, 401, 429, 503])('stays signed out on HTTP %s', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })));
    expect(await auth.login('fixture', 'fictional')).toBe(status);
    expect(auth.signedIn()).toBe(false);
  });
  it('retains only in-memory access across language changes and revokes on logout', async () => {
    const http = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ token }))
      .mockResolvedValue(Response.json({}));
    vi.stubGlobal('fetch', http);
    await auth.login('fixture', 'fictional');
    for (const lang of ['en', 'ru', 'kz'] as const) {
      auth.choose(lang);
      expect(auth.signedIn()).toBe(true);
      expect(document.documentElement.lang).toBe(lang === 'kz' ? 'kk' : lang);
    }
    await auth.logout();
    expect(http).toHaveBeenLastCalledWith(
      '/api/index.php?action=logout',
      expect.objectContaining({ headers: { Authorization: 'Bearer ' + token } }),
    );
    expect(auth.signedIn()).toBe(false);
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
  it('clears expired sessions on API rejection', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ token }))
        .mockResolvedValueOnce(new Response('{}', { status: 401 })),
    );
    await auth.login('fixture', 'fictional');
    await expect(auth.request('content&lang=en')).rejects.toThrow();
    expect(auth.signedIn()).toBe(false);
  });
  it('translates the image description without downloading the photo again (AC6/AC13)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ token })));
    await auth.login('fixture', 'fictional');
    const request = vi.spyOn(auth, 'request').mockImplementation(async (action) => {
      if (action.startsWith('media')) return new Response(new Uint8Array([1]));
      return Response.json({
        title: 'Fixture',
        sections: [
          { heading: 'First topic', text: 'First detail' },
          { heading: 'Next topic', text: 'Next detail' },
        ],
        alt: 'Illustration ' + auth.language(),
      });
    });
    // jsdom has no real image store. Exercise the same URL lifecycle as a browser.
    class BrowserUrl extends URL {
      static override createObjectURL() { return 'blob:fixture'; }
      static override revokeObjectURL() { /* No resource allocated in this test. */ }
    }
    vi.stubGlobal('URL', BrowserUrl);
    const view = await RouterTestingHarness.create('/about');
    await view.fixture.whenStable();
    await vi.waitFor(() => expect(view.routeNativeElement?.querySelector('img')?.alt).toBe('Illustration en'));
    const cards = view.routeNativeElement?.querySelectorAll('article') ?? [];
    expect(Array.from(cards, (card) => card.querySelector('h2')?.textContent)).toEqual([
      'First topic',
      'Next topic',
    ]);
    expect(Array.from(cards, (card) => card.querySelector('p')?.textContent)).toEqual([
      'First detail',
      'Next detail',
    ]);
    auth.choose('ru');
    await view.fixture.whenStable();
    await vi.waitFor(() => expect(view.routeNativeElement?.querySelector('img')?.alt).toBe('Illustration ru'));
    expect(request.mock.calls.filter(([action]) => action.startsWith('media'))).toHaveLength(1);
  });
});
