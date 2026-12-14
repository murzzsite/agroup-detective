const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/2SYUS75XV4';
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cookie = document.getElementById('cookie');
  if (cookie) {
    let seen = false; try { seen = localStorage.getItem('ag_cookie') === '1'; } catch (e) {}
    // на главной показываем после первого экрана, чтобы не закрывать кнопки
    const show = () => { if (!seen && (!document.getElementById('coast') || document.getElementById('coast').getBoundingClientRect().bottom < innerHeight * .5)) { cookie.hidden = false; removeEventListener('scroll', show); } };
    addEventListener('scroll', show, { passive: true }); show();
    cookie.querySelector('button').onclick = () => { seen = true; cookie.hidden = true; try { localStorage.setItem('ag_cookie', '1'); } catch (e) {} };
  }

  /* форма */
  const form = document.getElementById('lead');
  if (form) {
    const select = form.elements.topic;
    document.querySelectorAll('[data-topic]').forEach(a => {
      select.add(new Option(a.dataset.topic, a.dataset.topic));
      a.addEventListener('click', () => { select.value = a.dataset.topic; });
    });
    const status = document.getElementById('status');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = form.elements;
      const bad = [f.name, f.phone, f.agree].filter(el => {
        const wrong = el.type === 'checkbox' ? !el.checked : el.value.trim().length < 2;
        el.setAttribute('aria-invalid', wrong); return wrong;
      });
      if (bad.length) { status.textContent = 'Заполните имя, контакт и отметьте согласие.'; bad[0].focus(); return; }
      const btn = form.querySelector('button'); btn.disabled = true; status.textContent = 'Отправляем...';
      try {
        const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: f.name.value.trim(), phone: f.phone.value.trim(), topic: f.topic.value, message: f.message.value.trim(), consent: 'да', _gotcha: f._gotcha.value }) });
        if (!r.ok) throw new Error(r.status);
        form.reset(); status.textContent = 'Заявка отправлена. С вами свяжутся.';
      } catch (err) {
        status.innerHTML = 'Форма не отправилась. Позвоните: <a href="tel:+79879887232">+7 (987) 988-72-32</a>';
      }
      btn.disabled = false;
    });
  }

  /* линия этапов заполняется по мере прокрутки */
  const way = document.getElementById('way');
  if (way && !reduce) {
    const upd = () => { const r = way.getBoundingClientRect(); way.style.setProperty('--p', Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .55)))); };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* ---------- сцена: карта побережья ---------- */
  const cv = document.getElementById('chart');
  if (!cv) return;
  const coast = document.getElementById('coast'), steps = [...coast.querySelectorAll('.step')];
  const ctx = cv.getContext('2d');
  const K = Math.cos(44.3 * Math.PI / 180);
  const W = (lon, lat, z = 0) => [(lon - 38.7) * K, lat - 44.4, z];
  // упрощённая береговая линия: Азов, Тамань, затем Чёрное море до Адлера
  const shore = [[38.5,46.4],[38.1,46.1],[37.75,45.65],[37.4,45.36],[36.95,45.43],[36.62,45.31],[36.66,45.14],[36.95,45.01],[37.2,45.0],[37.31,44.9],[37.4,44.78],[37.54,44.68],[37.72,44.66],[37.8,44.73],[37.86,44.66],[37.97,44.62],[38.08,44.56],[38.22,44.47],[38.45,44.37],[38.7,44.31],[38.9,44.2],[39.07,44.09],[39.25,43.97],[39.33,43.91],[39.47,43.81],[39.6,43.69],[39.72,43.58],[39.86,43.47],[39.93,43.42],[40.01,43.38],[40.3,43.2],[40.9,42.95],[41.5,42.7]];
  const land = shore.concat([[43.5,43],[44,47.5],[39,47.5]]).map(p => W(p[0], p[1]));
  const sea = shore.slice(9, 30);               // от Анапы до Адлера
  const city = [
    { n: 'Краснодар', p: W(38.98, 45.04), dx: 14, dy: -10 },
    { n: 'Анапа', p: W(37.32, 44.89), dx: -14, dy: -8 },
    { n: 'Новороссийск', p: W(37.77, 44.72), dx: 10, dy: -16 },
    { n: 'Геленджик', p: W(38.08, 44.56), dx: -14, dy: 20 },
    { n: 'Туапсе', p: W(39.07, 44.10), dx: -14, dy: 16 },
    { n: 'Сочи', p: W(39.72, 43.58), dx: -14, dy: 12 },
    { n: 'Красная Поляна', p: W(40.21, 43.68), dx: 10, dy: -16 }
  ];
  const active = [[], [0], [1, 2], [3, 4], [5], [6]];
  const views = [null, [38.9,44.93,1.7], [37.6,44.76,2.6], [38.55,44.33,1.8], [39.6,43.68,2.4], [39.98,43.68,2.6]];
  // горы: линии вдоль берега, чем дальше от моря, тем выше
  const ridges = [1,2,3,4,5].map(i => sea.slice(1).map((p, j) => {
    const fade = Math.min(1, j / 6), d = i * .085 * (.35 + .65 * fade), n = Math.sin(j * 2.3 + i * 1.7) * .025;
    return W(p[0] + d * .75 + n, p[1] + d * .7 + n, i * .026 * fade + Math.abs(n));
  }));
  const inPoly = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const waves = [];
  for (let r = 0; r < 24; r++) for (let c = 0; c < 22; c++) {
    const x = -2.1 + c * .2 + (r % 2) * .1, y = -1.7 + r * .14;
    if (!inPoly(x, y, land) && !inPoly(x + .08, y, land)) waves.push([x, y, (r * 7 + c * 3) % 11]);
  }

  let w = 0, h = 0, cam, pos = 0, shown = 0, visible = true, raf = 0, idx = -1;
  const pinned = () => coast.classList.contains('is-pinned');
  const ease = t => t * t * (3 - 2 * t);
  const mobile = () => w < 900;
  // часть кадра, свободная от текста
  const frame = i => {
    if (!pinned()) return [w * .04, 20, w * .92, h - 40];
    if (mobile()) { const textH = steps[i].offsetHeight + 20; return [8, 6, w - 16, Math.max(140, h - textH)]; }
    const left = Math.max(20, (w - 1180) / 2) + Math.min(470, w * .44) + 30;
    return [left, 20, w - left - 20, h - 40];
  };
  function view(i) {
    const [fx, fy, fw, fh] = frame(i);
    const fit = Math.min(fw / 2.6, fh / 1.95);
    const cx = fx + fw / 2, cy = fy + fh / 2;
    if (!i) { const t = W(38.75, 44.36); return { tx: t[0], ty: t[1], s: fit, a: .38, cx, cy }; }
    const [lon, lat, z] = views[i], t = W(lon, lat);
    return { tx: t[0], ty: t[1], s: Math.max(fit, mobile() ? 150 : 210) * z * (mobile() ? .85 : 1), a: .8, cx, cy };
  }
  const P = p => {
    const dx = p[0] - cam.tx, dy = p[1] - cam.ty, z = p[2] || 0, D = 4.5;
    const yv = dy * Math.cos(cam.a) + z * Math.sin(cam.a), depth = Math.max(.6, D + dy * Math.sin(cam.a) - z * Math.cos(cam.a));
    return [cam.cx + cam.s * D * dx / depth, cam.cy - cam.s * D * yv / depth];
  };
  const path = (pts, close) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); if (close) ctx.closePath(); };

  function draw(now) {
    if (!w || !h) return;
    const n = pinned() ? views.length - 1 : 0;
    const i = Math.min(n, Math.floor(shown)), j = Math.min(n, i + 1), t = ease(Math.min(1, Math.max(0, (shown - i - .2) / .6)));
    const a = view(i), b = view(j); cam = {};
    for (const k in a) cam[k] = a[k] + (b[k] - a[k]) * t;
    ctx.fillStyle = '#d5e8ee'; ctx.fillRect(0, 0, w, h);
    // волны
    ctx.strokeStyle = '#9dc0cd'; ctx.lineWidth = 1.2;
    waves.forEach(([x, y, ph]) => {
      const s = reduce ? 0 : Math.sin(now / 900 + ph) * .012;
      const p = P([x + s, y]), q = P([x + .035 + s, y + .012]), r = P([x + .07 + s, y]);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(q[0], q[1], r[0], r[1]); ctx.stroke();
    });
    // мелководье и суша
    ctx.lineJoin = 'round';
    [[26, 'rgba(255,255,255,.35)'], [12, 'rgba(255,255,255,.7)']].forEach(([lw, c]) => { path(land, true); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); });
    path(land, true); ctx.fillStyle = '#f4eedc'; ctx.fill(); ctx.strokeStyle = '#102a3c'; ctx.lineWidth = 1.6; ctx.stroke();
    ridges.forEach((r, k) => { path(r); ctx.strokeStyle = `rgba(139,116,72,${.55 - k * .07})`; ctx.lineWidth = 1.1; ctx.stroke(); });
    // пройденный участок берега
    const cur = Math.round(shown), act = pinned() ? active[cur] : [];
    const prog = pinned() ? [0, 0, .1, .5, .93, 1] : null;
    if (prog) {
      const f = Math.floor(shown), v = prog[f] + ((prog[Math.min(5, f + 1)] - prog[f]) * (shown - f));
      if (v > 0) {
        const m = v * (sea.length - 1), k = Math.floor(m), pts = sea.slice(0, k + 1).map(p => W(p[0], p[1]));
        if (k < sea.length - 1) pts.push(W(sea[k][0] + (sea[k+1][0] - sea[k][0]) * (m - k), sea[k][1] + (sea[k+1][1] - sea[k][1]) * (m - k)));
        path(pts); ctx.strokeStyle = '#b3204f'; ctx.lineWidth = 4; ctx.stroke();
      }
    }
    // подпись моря
    ctx.textBaseline = 'middle';
    ctx.font = `italic 400 ${mobile() ? 14 : 20}px Literata, serif`; ctx.fillStyle = '#3f6c7d';
    const bs = P(W(38.0, 43.85)); ctx.fillText('Чёрное море', bs[0] - 40, bs[1]);
    // города
    const boxes = [], order = city.map((c, k) => k).sort((x, y) => act.includes(y) - act.includes(x));
    ctx.font = `600 ${mobile() ? 13 : 15}px "Golos Text", sans-serif`;
    order.forEach(k => {
      const c = city[k], on = act.includes(k), base = P(c.p), head = P([c.p[0], c.p[1], on ? .09 : .05]);
      if (on) {
        // огонь маяка, как на морских картах
        const pulse = reduce ? 0 : Math.sin(now / 420) * 3;
        ctx.save(); ctx.translate(head[0], head[1]); ctx.rotate(reduce ? 2.4 : 2.4 + Math.sin(now / 1500) * .35);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(50, -26, 66 + pulse * 2, 0); ctx.quadraticCurveTo(50, 26, 0, 0); ctx.fillStyle = 'rgba(179,32,79,.26)'; ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.arc(head[0], head[1], 14 + pulse, 0, 7); ctx.strokeStyle = '#b3204f'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(head[0], head[1]); ctx.strokeStyle = '#102a3c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(head[0], head[1], on ? 7 : 5, 0, 7); ctx.fillStyle = on ? '#b3204f' : '#102a3c'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      if (head[0] < -10 || head[0] > w + 10) return;
      const tw = ctx.measureText(c.n).width;
      let x = head[0] + c.dx - (c.dx < 0 ? tw : 0);
      const y = head[1] + c.dy;
      x = Math.min(Math.max(x, 6), w - tw - 6);
      if (boxes.some(r => x < r[0] + r[2] + 4 && x + tw + 4 > r[0] && Math.abs(y - r[1]) < 17)) return;
      boxes.push([x, y, tw]);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.strokeText(c.n, x, y);
      ctx.fillStyle = on ? '#b3204f' : '#102a3c'; ctx.fillText(c.n, x, y);
    });
  }

  function tick(now) {
    raf = 0;
    shown += (pos - shown) * (reduce ? 1 : .12);
    if (Math.abs(pos - shown) < .002) shown = pos;
    draw(now);
    if (visible && !reduce) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function onScroll() {
    if (pinned()) {
      const r = coast.getBoundingClientRect(), total = r.height - coast.querySelector('.stage').offsetHeight;
      const p = Math.min(1, Math.max(0, (68 - r.top) / total));
      pos = p * (views.length - 1);
      const k = Math.round(pos);
      if (k !== idx) { idx = k; steps.forEach((s, i) => s.classList.toggle('is-on', i === k)); }
    }
    wake();
  }
  function resize() {
    // сцену закрепляем только если текст помещается в экран
    coast.classList.toggle('is-pinned', !reduce && innerHeight >= 540);
    if (!pinned()) { pos = shown = 0; }
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onScroll(); draw(performance.now());
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', resize);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(coast);
  if (document.fonts) document.fonts.ready.then(resize);
  resize();
})();
