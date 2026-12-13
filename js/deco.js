// 숭숭 월드 - 생일 파티 꾸미기 (탭으로 종류를 고르고, 옵션을 누르면 방에 바로 반영)
(function () {
  const $ = (id) => document.getElementById(id);
  const TABS = [
    ['theme', '테마', [['pink', '분홍'], ['sky', '하늘'], ['yellow', '노랑'], ['purple', '보라'], ['mint', '민트'], ['rainbow', '무지개']]],
    ['cake', '케이크', [['berry', '딸기'], ['banana', '바나나'], ['choco', '초코'], ['matcha', '말차'], ['blueberry', '블루베리'], ['mango', '망고'], ['rainbow', '반반']]],
    ['banner', '현수막', null, 'banner'],
  ];
  const BANNER_PRESETS = ['HAPPY BIRTHDAY', '생일 축하해요!', '오늘의 주인공 ★', '♥ 사랑해요 ♥', '숭숭~ 생일 축하!'];
  const DEF = { theme: 'pink', cake: 'berry', bannerText: 'HAPPY BIRTHDAY' };
  let cur = null, tab = 'cake', onChange = null, done = null;
  const emit = () => { if (onChange) onChange(Object.assign({}, cur)); };
  const click = () => { if (window.Sound) Sound.sfx('select'); };
  function btn(parent, cls, label, pressed, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'opt ' + cls; b.textContent = label;
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false'); b.addEventListener('click', () => { fn(); render(); emit(); click(); }); parent.appendChild(b); return b;
  }
  function render() {
    const tl = $('decoTabs'); tl.innerHTML = '';
    TABS.forEach(([k, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.textContent = label;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k ? 'true' : 'false');
      b.addEventListener('click', () => { tab = k; render(); click(); });
      tl.appendChild(b);
    });
    const ol = $('decoOpts'); ol.innerHTML = '';
    const t = TABS.find((x) => x[0] === tab);
    if (t[3] === 'banner') {
      const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 16; inp.id = 'bannerInput'; inp.className = 'txtin';
      inp.placeholder = '현수막 문구 (16자)'; inp.value = cur.bannerText; inp.setAttribute('aria-label', '현수막 문구');
      inp.addEventListener('input', () => { cur.bannerText = inp.value; emit(); });
      inp.addEventListener('keydown', (e) => e.stopPropagation());
      ol.appendChild(inp);
      BANNER_PRESETS.forEach((p) => btn(ol, 'opt-banner-preset', p, cur.bannerText === p, () => { cur.bannerText = p; }));
      btn(ol, 'opt-banner-none', '없음', !cur.bannerText, () => { cur.bannerText = ''; });
      return;
    }
    const multi = t[3] === 'multi';
    t[2].forEach(([v, label]) => {
      if (multi) btn(ol, 'opt-' + tab + '-' + v, label, cur[tab].includes(v), () => { cur[tab] = cur[tab].includes(v) ? cur[tab].filter((x) => x !== v) : cur[tab].concat(v); });
      else btn(ol, 'opt-' + tab + '-' + v, label, cur[tab] === v, () => { cur[tab] = v; });
    });
    if (multi) { btn(ol, 'opt-' + tab + '-all', '전부!', cur[tab].length === t[2].length, () => { cur[tab] = t[2].map((o) => o[0]); });
      btn(ol, 'opt-' + tab + '-none', '없음', cur[tab].length === 0, () => { cur[tab] = []; }); }
    if (t[3] === 'light') {
      const lab = document.createElement('label'); lab.className = 'opt colorpick' + (cur.light === 'custom' ? ' on' : ''); lab.textContent = '직접 고르기 ';
      const ci = document.createElement('input'); ci.type = 'color'; ci.value = cur.lightColor; ci.setAttribute('aria-label', '조명 색 직접 고르기');
      ci.addEventListener('input', () => { cur.light = 'custom'; cur.lightColor = ci.value; lab.classList.add('on'); ol.querySelectorAll('button.opt').forEach((b) => b.setAttribute('aria-pressed', 'false')); emit(); });
      lab.appendChild(ci); ol.appendChild(lab);
    }
  }
  window.Deco = {
    TABS,
    isOpen() { return $('deco').classList.contains('on'); },
    open(start, cb) {
      cur = Object.assign({}, DEF, start || {}); onChange = cb; tab = 'cake';
      render(); $('deco').classList.add('on'); emit();
      setTimeout(() => { const f = document.querySelector('#decoTabs .tab'); if (f) f.focus(); }, 50);
      return new Promise((res) => { done = res; });
    },
  };
  $('decoRandom').addEventListener('click', () => {
    TABS.forEach(([k, , opts, kind]) => {
      if (kind === 'multi') { cur[k] = opts.map((o) => o[0]).filter(() => Math.random() < 0.6); return; }
      if (kind === 'banner') { cur.bannerText = BANNER_PRESETS[Math.floor(Math.random() * BANNER_PRESETS.length)]; return; }
      const pool = opts.filter((o) => o[0] !== 'none' || k === 'floor'); cur[k] = pool[Math.floor(Math.random() * pool.length)][0];
    });
    render(); emit(); if (window.Sound) Sound.sfx('poof');
  });
  $('decoDone').addEventListener('click', () => {
    if (!done) return; $('deco').classList.remove('on'); if (window.IN) IN.clear();
    const d = done; done = null; d(Object.assign({}, cur));
  });
  window.addEventListener('keydown', (e) => { if (window.Deco.isOpen() && !(e.target && e.target.tagName === 'INPUT')) e.stopImmediatePropagation(); }, true);
})();
