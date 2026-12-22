// Canonical home of the HotLoop docs. The marketing site serves this build at /docs/,
// so every absolute URL is https://hotloop.io/docs/... and every root-relative asset
// or link is prefixed with /docs.
export const SITE_ORIGIN = 'https://hotloop.io';
export const BASE_PATH = '/docs';
export const SITE = SITE_ORIGIN;
export const DOCS_HOME = `${SITE_ORIGIN}${BASE_PATH}/`;

export function withBase(path) {
  if (!path || /^(https?:|mailto:|tel:|#|\/\/)/.test(path)) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return path === '/' ? `${BASE_PATH}/` : `${BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`;
}

export function stripBase(pathname) {
  if (!pathname) return '/';
  if (pathname === BASE_PATH || pathname === `${BASE_PATH}/`) return '/';
  if (pathname.startsWith(`${BASE_PATH}/`)) return pathname.slice(BASE_PATH.length) || '/';
  return pathname;
}
