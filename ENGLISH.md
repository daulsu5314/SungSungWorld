# English translation

This adds an English version of 숭숭 월드 SOONG SOONG WORLD. **Korean stays the default**, so nothing changes for players who don't pick English.

## Switching language

- On the title screen, choose **Language**, then **English** or **한국어**. The current language has a ✔. Picking the other one reloads the page in that language.
- Or open the game with `?lang=en` (for example `https://soongsoongworld.vercel.app/?lang=en`) to share an English link. `?lang=ko` switches back.

The choice is saved in the browser (`localStorage` key `ssw_lang`). Game saves (`ssw_save`) are not affected.

## How it works

- `js/i18n.js` is loaded first. It defines `LANG` (`'ko'` or `'en'`), `T(korean, english)` which returns the text for the current language, and `setLang()`.
- In the JS files, on-screen text is written as `T('한국어', 'English')`, so both languages sit side by side. The Korean text is unchanged.
- `js/data.js` keeps the Korean dialogue in `D` and adds the English dialogue in `D_EN`, with the same scene keys, speakers and number of lines. The Soongs' lines keep their cry (`'숭숭!'`), which `cry()` shows as "Soong soong!" in English, with the meaning underneath as "(Translation: …)".
- The HTML screens (controls, photo, decoration, dress-up) carry their English text in `data-en`, `data-en-aria`, `data-en-ph` and `data-en-alt` attributes. `i18n.js` swaps them in only when English is selected.

**Adding or changing text:** write new text as `T('한국어', 'English')`. To fix an English line, edit the second argument of its `T(...)` call, or the line in `D_EN`. If English isn't filled in yet, `T('한국어', '한국어')` keeps it Korean in both languages.

## Other changes

- **Controls screen:** the Q W E R keys overlapped their label (in Korean too). The key column now grows to fit (`#keys .caps` in `index.html`).
- **Skill unlock card:** 12 px taller in English only, so two-line skill descriptions fit (`T(108, 120)` in `js/ui.js`). Korean is unchanged.
- **Title menu:** a fifth item, **Language**, and the menu box grows to fit it.

The 숭숭 월드 logo is kept in Korean in both languages. `js/cert.js` isn't loaded by `index.html`, so it isn't translated.

## Files changed

`index.html`, `js/i18n.js` (new), `js/data.js`, `js/core.js`, `js/ui.js`, `js/world.js`, `js/deco.js`, `js/dress.js`, `js/photo.js`, and this file.
