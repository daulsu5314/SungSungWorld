// 숭숭 월드 - 생일 파티 꾸미기 (탭으로 종류를 고르고, 옵션을 누르면 방에 바로 반영)
(function () {
  const $ = (id) => document.getElementById(id);
  const TABS = [
    ['theme', T('테마', 'Theme'), [['pink', T('분홍', 'Pink')], ['sky', T('하늘', 'Sky')], ['yellow', T('노랑', 'Yellow')], ['purple', T('보라', 'Purple')], ['mint', T('민트', 'Mint')], ['rainbow', T('무지개', 'Rainbow')]]],
    ['cake', T('케이크', 'Cake'), [['berry', T('딸기', 'Strawberry')], ['banana', T('바나나', 'Banana')], ['choco', T('초코', 'Chocolate')], ['matcha', T('말차', 'Matcha')], ['blueberry', T('블루베리', 'Blueberry')], ['mango', T('망고', 'Mango')], ['rainbow', T('반반', 'Half & half')]]],
    ['banner', T('현수막', 'Banner'), null, 'banner'],
  ];
  const BANNER_PRESETS = T(['HAPPY BIRTHDAY', '생일 축하해요!', '오늘의 주인공 ★', '♥ 사랑해요 ♥', '숭숭~ 생일 축하!'], ['HAPPY BIRTHDAY', 'Happy birthday!', '★ Star of the day', '♥ Love you ♥', 'Soong~ Happy bday!']);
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
      inp.placeholder = T('현수막 문구 (16자)', 'Banner text (16 chars)'); inp.value = cur.bannerText; inp.setAttribute('aria-label', T('현수막 문구', 'Banner text'));
      inp.addEventListener('input', () => { cur.bannerText = inp.value; emit(); });
      inp.addEventListener('keydown', (e) => e.stopPropagation());
      ol.appendChild(inp);
      BANNER_PRESETS.forEach((p) => btn(ol, 'opt-banner-preset', p, cur.bannerText === p, () => { cur.bannerText = p; }));
      btn(ol, 'opt-banner-none', T('없음', 'None'), !cur.bannerText, () => { cur.bannerText = ''; });
      return;
    }
    const multi = t[3] === 'multi';
    t[2].forEach(([v, label]) => {
      if (multi) btn(ol, 'opt-' + tab + '-' + v, label, cur[tab].includes(v), () => { cur[tab] = cur[tab].includes(v) ? cur[tab].filter((x) => x !== v) : cur[tab].concat(v); });
      else btn(ol, 'opt-' + tab + '-' + v, label, cur[tab] === v, () => { cur[tab] = v; });
    });
    if (multi) { btn(ol, 'opt-' + tab + '-all', T('전부!', 'All!'), cur[tab].length === t[2].length, () => { cur[tab] = t[2].map((o) => o[0]); });
      btn(ol, 'opt-' + tab + '-none', T('없음', 'None'), cur[tab].length === 0, () => { cur[tab] = []; }); }
    if (t[3] === 'light') {
      const lab = document.createElement('label'); lab.className = 'opt colorpick' + (cur.light === 'custom' ? ' on' : ''); lab.textContent = T('직접 고르기 ', 'Custom ');
      const ci = document.createElement('input'); ci.type = 'color'; ci.value = cur.lightColor; ci.setAttribute('aria-label', T('조명 색 직접 고르기', 'Pick a custom light color'));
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
