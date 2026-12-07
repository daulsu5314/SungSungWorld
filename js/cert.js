// 숭숭이 대모험 - 게임 클리어 인증서 (캔버스로 그려서 이미지 저장 / 인증 문구 복사)
(function () {
  const $ = (id) => document.getElementById(id);
  let stats = null;
  const imgs = {};
  function loadImg(k, src) {
    return imgs[k] ? Promise.resolve(imgs[k]) : new Promise((res) => { const i = new Image(); i.onload = () => { imgs[k] = i; res(i); }; i.onerror = () => res(null); i.src = src; });
  }
  // 기록으로 만드는 인증 코드 (같은 기록이면 같은 코드)
  function code(s, name) {
    const str = [name, s.level, Math.floor(s.playMs / 1000), s.kills, s.skillsUsed, s.date].join('|') + '|SSW';
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    let h2 = h ^ 0x5bd1e995; h2 = Math.imul(h2 ^ (h2 >>> 15), 2246822507) >>> 0;
    const a = h.toString(36).toUpperCase().padStart(7, '0').slice(-4), b = h2.toString(36).toUpperCase().padStart(7, '0').slice(-4);
    return 'SSW-' + a + '-' + b;
  }
  function timeStr(ms) { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return m + '분 ' + String(s).padStart(2, '0') + '초'; }
  function name() { const v = ($('certName').value || '').trim(); return v || '전설의 분신술사'; }

  async function draw() {
    const cv = $('certCanvas'); const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
    g.imageSmoothingEnabled = false;
    const [bg, yuna, soong] = await Promise.all([loadImg('bg', 'assets/bg/forest.png'), loadImg('yuna', 'assets/sprites/yuna.png'), loadImg('soong', 'assets/sprites/soong.png')]);
    try { await document.fonts.load('32px "Galmuri11 Bold"'); await document.fonts.load('20px Galmuri11'); } catch (e) {}
    const s = stats; const nm = name();
    // 배경
    if (bg) g.drawImage(bg, 330, 0, 1080, 540, 0, 0, W, H); else { g.fillStyle = '#2a6a3a'; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(16,8,28,0.45)'; g.fillRect(0, 0, W, H);
    // 테두리 (픽셀)
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    px(14, 14, W - 28, H - 28, '#1a1026'); px(18, 18, W - 36, H - 36, '#ffd23a'); px(24, 24, W - 48, H - 48, '#1a1026'); px(28, 28, W - 56, H - 56, 'rgba(42,28,64,0.9)');
    for (const [x, y] of [[28, 28], [W - 44, 28], [28, H - 44], [W - 44, H - 44]]) { px(x, y, 16, 16, '#ffd23a'); px(x + 4, y + 4, 8, 8, '#c07aff'); }
    // 제목
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const T = (t, x, y, size, color, bold, stroke) => {
      g.font = size + 'px ' + (bold ? '"Galmuri11 Bold", Galmuri11' : 'Galmuri11') + ', sans-serif';
      if (stroke) { g.lineWidth = Math.max(4, size / 5); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(t, x, y); }
      g.fillStyle = color; g.fillText(t, x, y);
    };
    T('GAME CLEAR 인증서', W / 2, 92, 44, '#ffe14a', true, '#4a1f6b');
    T('숭숭이 대모험  SOONG SOONG WORLD', W / 2, 128, 20, '#e6d6ff', false, '#1a1026');
    // 이름
    T(nm + ' 님', W / 2, 186, 33, '#ffffff', true, '#1a1026');
    T('위 사람은 숭숭월드를 구하고 현실 세계로 귀환한', W / 2, 218, 18, '#f0d8ff', false, '#1a1026');
    T('전설의 분신술사임을 인증합니다.', W / 2, 242, 18, '#f0d8ff', false, '#1a1026');
    // 기록 표
    const rows = [['최종 레벨', 'Lv.' + s.level], ['플레이 시간', timeStr(s.playMs)], ['처치한 몬스터', s.kills + '마리'], ['사용한 분신술', s.skillsUsed + '회'], ['초능력 결정', '3 / 3']];
    const bx = 330, by = 268, bw = 300;
    px(bx - 4, by - 4, bw + 8, rows.length * 30 + 16, '#1a1026'); px(bx, by, bw, rows.length * 30 + 8, 'rgba(34,22,54,0.95)');
    rows.forEach((r, i) => {
      g.textAlign = 'left'; T(r[0], bx + 16, by + 28 + i * 30, 18, '#c9b4ff');
      g.textAlign = 'right'; T(r[1], bx + bw - 16, by + 28 + i * 30, 18, '#ffffff', true);
    });
    // 캐릭터: 유나 승리 포즈 + 숭숭이 4마리
    const gy = 470;
    if (yuna) g.drawImage(yuna, 18 * 112, 0, 112, 84, 110, gy - 82 * 2.2, 112 * 2.2, 84 * 2.2);
    if (soong) [[640, 18], [710, 19], [780, 20], [850, 19]].forEach(([x, f]) => g.drawImage(soong, f * 72, 0, 72, 64, x, gy - 62 * 1.7, 72 * 1.7, 64 * 1.7));
    // 날짜 · 코드
    g.textAlign = 'center';
    T(s.date + '  ·  인증 코드 ' + code(s, nm), W / 2, 478, 16, '#ffe14a', true, '#1a1026');
    T('비공식 팬메이드 게임 · ICONIC POWER RACE 모티브', W / 2, 500, 11, '#bfb0dc');
    // 미리보기 이미지 (모바일은 길게 눌러 저장)
    try { $('certImg').src = cv.toDataURL('image/png'); } catch (e) {}
  }

  function shareText() {
    const s = stats; const nm = name();
    return '[숭숭이 대모험 클리어 인증]\n' + nm + ' 님, 숭숭월드를 구하고 현실 세계로 귀환 성공!\n' +
      'Lv.' + s.level + ' · ' + timeStr(s.playMs) + ' · 몬스터 ' + s.kills + '마리 · 분신술 ' + s.skillsUsed + '회\n' +
      s.date + ' · 인증 코드 ' + code(s, nm) + '\n#숭숭이대모험 #SOONGSOONGWORLD';
  }
  function msg(t) { $('certMsg').textContent = t; }

  window.Cert = {
    isOpen() { return $('cert').classList.contains('on'); },
    open(s) {
      const d = new Date();
      stats = { level: s.level, playMs: s.playMs || 0, kills: s.kills || 0, skillsUsed: s.skillsUsed || 0, date: d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') };
      try { $('certName').value = localStorage.getItem('ssw_name') || ''; } catch (e) {}
      $('cert').classList.add('on'); msg(''); draw();
      setTimeout(() => $('certName').focus(), 50);
    },
    close() { $('cert').classList.remove('on'); if (window.IN) IN.clear(); },
  };

  $('certName').addEventListener('input', () => { try { localStorage.setItem('ssw_name', $('certName').value); } catch (e) {} draw(); });
  $('certSave').addEventListener('click', () => {
    const cv = $('certCanvas');
    try {
      const a = document.createElement('a'); a.download = '숭숭이대모험_클리어인증.png'; a.href = cv.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      msg('저장이 안 되면 위 인증서 이미지를 길게 누르거나 오른쪽 클릭해서 저장하세요.');
    } catch (e) { msg('위 인증서 이미지를 길게 누르거나 오른쪽 클릭해서 저장하세요.'); }
  });
  $('certCopy').addEventListener('click', () => {
    const t = shareText();
    const done = () => msg('인증 문구를 복사했어요! SNS에 붙여 넣어 자랑해 보세요.');
    try { navigator.clipboard.writeText(t).then(done, () => { $('certText').value = t; $('certText').hidden = false; $('certText').select(); msg('아래 문구를 직접 복사해 주세요.'); }); }
    catch (e) { $('certText').value = t; $('certText').hidden = false; $('certText').select(); msg('아래 문구를 직접 복사해 주세요.'); }
  });
  $('certClose').addEventListener('click', () => window.Cert.close());
  window.addEventListener('keydown', (e) => {
    if (!window.Cert.isOpen()) return;
    if (e.target && e.target.id === 'certName') { if (e.code === 'Escape') window.Cert.close(); e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation();
    if (e.code === 'Escape') window.Cert.close();
  }, true);
})();
