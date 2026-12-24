// 숭숭 월드 - 언어 설정 (English / 한국어)
// Korean by default. Pick with ?lang=en or ?lang=ko, or from the title menu. The choice is kept in localStorage.
const LANG = (function () {
  let q = null;
  try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
  if (q === 'en' || q === 'ko') { try { localStorage.setItem('ssw_lang', q); } catch (e) {} return q; }
  try { const s = localStorage.getItem('ssw_lang'); if (s === 'en' || s === 'ko') return s; } catch (e) {}
  return 'ko';
})();

// T('한국어', 'English') → the text for the current language.
function T(ko, en) { return LANG === 'en' ? en : ko; }

// Switch language: saved, then the page reloads so every screen is rebuilt in the new language.
function setLang(l) {
  try { localStorage.setItem('ssw_lang', l); } catch (e) {}
  try { const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); } catch (e) { location.reload(); }
}

// Static HTML: elements carry their English text in data-en (innerHTML), data-en-aria, data-en-ph, data-en-alt.
(function applyHtml() {
  if (LANG !== 'en') return;
  document.documentElement.lang = 'en';
  document.querySelectorAll('[data-en]').forEach((e) => { e.innerHTML = e.getAttribute('data-en'); });
  document.querySelectorAll('[data-en-aria]').forEach((e) => { e.setAttribute('aria-label', e.getAttribute('data-en-aria')); });
  document.querySelectorAll('[data-en-ph]').forEach((e) => { e.setAttribute('placeholder', e.getAttribute('data-en-ph')); });
  document.querySelectorAll('[data-en-alt]').forEach((e) => { e.setAttribute('alt', e.getAttribute('data-en-alt')); });
})();
