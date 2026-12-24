// 숭숭 월드 - 생일 단체 사진: 포즈/닉네임 고르기 → 폴라로이드로 꾸며서 저장
(function () {
  const $ = (id) => document.getElementById(id);
  const POSES = [['skill', T('필살기 포즈', 'Special move')], ['candle', T('촛불 부는 척', 'Blowing candles')], ['cheer', T('만세!', 'Hooray!')], ['jump', T('점프샷', 'Jump shot')], ['heart', T('하트 뿅', 'Hearts')]];
  // ---------- 포즈 고르기 패널 ----------
  let sDone = null, sPose = 'skill', sOn = null;
  function renderSetup() {
    const box = $('poseOpts'); box.innerHTML = '';
    POSES.forEach(([v, l]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opt opt-pose-' + v; b.textContent = l;
      b.setAttribute('aria-pressed', sPose === v ? 'true' : 'false');
      b.addEventListener('click', () => { sPose = v; renderSetup(); if (sOn) sOn(v); if (window.Sound) Sound.sfx('select'); });
      box.appendChild(b);
    });
  }
  window.PhotoSetup = {
    isOpen() { return $('photoSetup').classList.contains('on'); },
    open(pose, name, onPose) {
      sPose = pose || 'skill'; sOn = onPose; $('nickInput').value = name || '';
      renderSetup(); $('photoSetup').classList.add('on');
      setTimeout(() => { const f = document.querySelector('#poseOpts .opt'); if (f) f.focus(); }, 50);
      return new Promise((res) => { sDone = res; });
    },
  };
  $('nickInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') $('shootBtn').click(); });
  $('shootBtn').addEventListener('click', () => {
    if (!sDone) return; $('photoSetup').classList.remove('on'); if (window.IN) IN.clear();
    const d = sDone; sDone = null; d({ pose: sPose, name: $('nickInput').value.trim().slice(0, 12) });
  });
  // ---------- 폴라로이드 ----------
  let done = null, openedAt = 0;
  async function draw(src, name) {
    const cv = $('photoCanvas'); const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
    const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    try { await document.fonts.load('40px "Galmuri11 Bold"'); await document.fonts.load('20px Galmuri11'); } catch (e) {}
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#2a1c40'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.012); g.translate(-W / 2, -H / 2);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(34, 30, W - 56, H - 50);
    g.fillStyle = '#fbf6ea'; g.fillRect(26, 22, W - 56, H - 50);
    const px = 56, py = 52, pw = W - 116, ph = Math.round(pw * 9 / 16);
    g.fillStyle = '#1a1026'; g.fillRect(px - 3, py - 3, pw + 6, ph + 6);
    if (img) g.drawImage(img, px, py, pw, ph);
    g.textAlign = 'center';
    g.font = '40px "Galmuri11 Bold", Galmuri11, sans-serif'; g.fillStyle = '#c0306a'; g.fillText('HAPPY BIRTHDAY!', W / 2, py + ph + 66);
    g.font = '20px Galmuri11, sans-serif'; g.fillStyle = '#7a6a8a'; g.fillText(T('2026. 12. 20 · 유나네 집에서, 다 같이', 'Dec 20, 2026 · All together at Yuna\'s place'), W / 2, py + ph + 102);
    if (name) { g.font = '24px "Galmuri11 Bold", Galmuri11, sans-serif'; g.fillStyle = '#4a3a6a'; g.fillText('with ' + name, W / 2, py + ph + 142); }
    g.restore();
    const tape = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(255,214,90,0.75)'; g.fillRect(-60, -16, 120, 32); g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = -56; i < 60; i += 12) g.fillRect(i, -16, 4, 32); g.restore(); };
    tape(120, 30, -0.35); tape(W - 120, 30, 0.35);
    try { $('photoImg').src = cv.toDataURL('image/png'); } catch (e) {}
  }
  function close(act) { if (!done) return; $('photo').classList.remove('on'); if (window.IN) IN.clear(); const d = done; done = null; d(act); }
  window.Photo = {
    isOpen() { return $('photo').classList.contains('on'); },
    open(src, name) {
      return new Promise((res) => { done = res; openedAt = Date.now(); $('photoMsg').textContent = ''; draw(src, name).then(() => { $('photo').classList.add('on'); setTimeout(() => $('photoSave').focus(), 50); }); });
    },
  };
  let shotNo = 0;
  $('photoSave').addEventListener('click', () => {
    try { shotNo += 1; const a = document.createElement('a'); a.download = T('숭숭월드_생일사진_', 'SoongSoongWorld_birthday_photo_') + shotNo + '.png'; a.href = $('photoCanvas').toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); $('photoMsg').textContent = T('사진을 저장했어요!', 'Photo saved!'); }
    catch (e) { $('photoMsg').textContent = T('사진을 길게 눌러 저장해 주세요.', 'Press and hold the photo to save it.'); }
  });
  $('photoAgain').addEventListener('click', () => close('again'));
  $('photoNext').addEventListener('click', () => close('next'));
  window.addEventListener('keydown', (e) => {
    const t = e.target && e.target.tagName === 'INPUT';
    if (window.PhotoSetup.isOpen() && !t) { e.stopImmediatePropagation(); return; }
    if (!window.Photo.isOpen()) return;
    e.stopImmediatePropagation();
    if (Date.now() - openedAt < 700) { e.preventDefault(); return; }
    if (e.code === 'Escape') close('next');
  }, true);
})();
