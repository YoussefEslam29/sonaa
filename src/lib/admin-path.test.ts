import { describe, expect, it } from 'vitest';
import { adminHref, adminSlug, hiddenRoute } from './admin-path';

const env = { ADMIN_PATH: 'test-door' };

describe('adminSlug', () => {
  it('is admin until another word is set', () => {
    expect(adminSlug({})).toBe('admin');
    expect(adminSlug({ ADMIN_PATH: '' })).toBe('admin');
    expect(adminSlug(env)).toBe('test-door');
  });

  it('refuses a word that would not work as an address', () => {
    for (const bad of ['/test-door', 'Test-Door', 'a b', 'api', 'en', 'menu', 'cart', 'abc']) {
      expect(() => adminSlug({ ADMIN_PATH: bad }), bad).toThrow('ADMIN_PATH');
    }
  });

  it('builds links to the dashboard', () => {
    expect(adminHref('', env)).toBe('/test-door');
    expect(adminHref('/products/new', env)).toBe('/test-door/products/new');
  });
});

describe('hiddenRoute', () => {
  it('serves the dashboard under the secret word in both languages', () => {
    expect(hiddenRoute('/test-door', env)).toBe('/ar/admin');
    expect(hiddenRoute('/test-door/products/new', env)).toBe('/ar/admin/products/new');
    expect(hiddenRoute('/en/test-door/away', env)).toBe('/en/admin/away');
    expect(hiddenRoute('/ar/test-door', env)).toBe('/ar/admin');
  });

  it('answers the old address like any page that does not exist', () => {
    for (const path of ['/admin', '/admin/products', '/en/admin', '/ar/admin/products/a.b', '/Admin', '/%61dmin', '/%61r/adm%69n/x.y', '//admin']) {
      expect(hiddenRoute(path, env), path).toMatch(/^\/(ar|en)\/_missing$/);
    }
  });

  it('leaves every other page alone, and everything when no word is set', () => {
    for (const path of ['/', '/menu', '/en/p/peas', '/test-doors', '/p/admin']) expect(hiddenRoute(path, env), path).toBeNull();
    expect(hiddenRoute('/admin', {})).toBeNull();
  });
});
