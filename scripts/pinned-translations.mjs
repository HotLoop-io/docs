// A pinned translation is src/pinned/<lang>/<page>.md, the translation of the hand-written English src/pinned/<page>.md.
// When the English page is generated from a product repo instead (cascade/running, cascade/status), its translation lives in
// src/content/docs/<lang>/<page>.md and nothing pinned may stand for it: the sync writes every pinned file over the content
// file of the same path, so an old pinned copy put an old translation (and the release before the latest) back on the site.
export const LANG_FOLDERS = ['es', 'fr', 'it', 'de', 'nb', 'bg', 'el', 'ko', 'ja', 'vi', 'hi', 'zh-hans', 'ar'];

// rel is a path under src/pinned. exists(path) says whether a path under src/pinned exists.
export function orphanTranslation(rel, exists) {
  const [lang, ...rest] = rel.split('/');
  if (!LANG_FOLDERS.includes(lang) || !rest.length) return false;
  return !exists(rest.join('/'));
}
