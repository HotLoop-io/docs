// Old heading anchors that the HotLoop Glass rename changed. A link to the old anchor still lands on the
// heading: the page scrolls to the new one and the address is updated. Generated from the heading slugs
// before and after the rename; the two pages are the HTTP API and the roadmap, in every language.
(function () {
  var A = {
 "/ar/iot/api/": {
  "لوحات-المعلومات": "glass"
 },
 "/ar/roadmap/": {
  "المرحلة-3-لوحات-المعلومات": "المرحلة-3-شاشات-glass"
 },
 "/bg/iot/api/": {
  "табла": "glass"
 },
 "/bg/roadmap/": {
  "фаза-3-табла": "фаза-3-екрани-glass"
 },
 "/de/iot/api/": {
  "dashboards": "glass"
 },
 "/de/roadmap/": {
  "phase-3-dashboards": "phase-3-glass-bildschirmseiten"
 },
 "/el/iot/api/": {
  "πίνακες-ελέγχου": "glass"
 },
 "/el/roadmap/": {
  "φάση-3-πίνακες-ελέγχου": "φάση-3-οθόνες-glass"
 },
 "/es/iot/api/": {
  "paneles": "glass"
 },
 "/es/roadmap/": {
  "fase-3-paneles": "fase-3-pantallas-glass"
 },
 "/fr/iot/api/": {
  "tableaux-de-bord": "glass"
 },
 "/fr/roadmap/": {
  "phase-3--tableaux-de-bord": "phase-3--écrans-glass"
 },
 "/hi/iot/api/": {
  "डैशबोर्ड": "glass"
 },
 "/hi/roadmap/": {
  "चरण-3-डैशबोर्ड": "चरण-3-glass-स्क्रीन"
 },
 "/iot/api/": {
  "dashboards": "glass"
 },
 "/it/iot/api/": {
  "dashboard": "glass"
 },
 "/it/roadmap/": {
  "fase-3-dashboard": "fase-3-schermate-glass"
 },
 "/ja/iot/api/": {
  "ダッシュボード": "glass"
 },
 "/ja/roadmap/": {
  "フェーズ-3ダッシュボード": "フェーズ-3glass画面"
 },
 "/ko/iot/api/": {
  "대시보드": "glass"
 },
 "/ko/roadmap/": {
  "3단계-대시보드": "3단계-glass-화면"
 },
 "/nb/iot/api/": {
  "dashbord": "glass"
 },
 "/nb/roadmap/": {
  "fase-3-dashbord": "fase-3-glass-skjermbilder"
 },
 "/roadmap/": {
  "phase-3-dashboards": "phase-3-glass-screens"
 },
 "/vi/iot/api/": {
  "bảng-điều-khiển": "glass"
 },
 "/vi/roadmap/": {
  "giai-đoạn-3-bảng-điều-khiển": "giai-đoạn-3-màn-hình-glass"
 },
 "/zh-hans/iot/api/": {
  "仪表板": "glass"
 },
 "/zh-hans/roadmap/": {
  "第-3-阶段仪表板": "第-3-阶段glass-画面"
 }
};
  function go() {
    var path = location.pathname.replace(/^\/docs(?=\/|$)/, '').replace(/\/?$/, '/') || '/';
    var map = A[path];
    if (!map || !location.hash) return;
    var old;
    try { old = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    var next = map[old];
    if (!next || document.getElementById(old)) return;
    var el = document.getElementById(next);
    if (!el) return;
    el.scrollIntoView();
    try { history.replaceState(null, '', path + location.search + '#' + encodeURIComponent(next)); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('hashchange', go);
})();
