/* RSAP — comportamento compartilhado: menu, cabeçalho, filtro de notícias, formulário de contato */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const WA = document.body.dataset.wa;

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Pílula do menu que desliza até o link sob o mouse */
  const nav = $('.nav'), hp = $('.hpill');
  if (nav && hp) {
    const go = a => { nav.style.setProperty('--x', a.offsetLeft + 'px'); nav.style.setProperty('--w', a.offsetWidth + 'px'); nav.classList.add('hovering'); };
    $$('a', nav).forEach(a => { a.addEventListener('pointerenter', () => go(a)); a.addEventListener('focus', () => go(a)); });
    nav.addEventListener('pointerleave', () => nav.classList.remove('hovering'));
    nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) nav.classList.remove('hovering'); });
  }

  /* Entrada suave ao rolar: o que já está na tela aparece direto, o resto entra uma vez */
  const rv = $$('.rv');
  if (rv.length && 'IntersectionObserver' in window && !calmo) {
    const parents = new Map();
    rv.forEach(el => {
      const i = parents.get(el.parentElement) || 0; parents.set(el.parentElement, i + 1);
      el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
    });
    document.documentElement.classList.add('rv-on');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.filter(el => !el.classList.contains('in')).forEach(el => io.observe(el));
  }

  /* Números que contam até o valor quando aparecem */
  const nums = $$('[data-count]');
  if (nums.length && 'IntersectionObserver' in window && !calmo) {
    const run = el => {
      const fim = +el.dataset.count, t0 = performance.now(), dur = 1300;
      const tick = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fim * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); io2.unobserve(e.target); } }), { threshold: .6 });
    nums.forEach(el => io2.observe(el));
  }

  /* Reflexo que segue o mouse nos cards (só com mouse) */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calmo) {
    $$('.glare').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* Página inicial: o topo fica preso enquanto o emblema sobe devagar e o azul vira branco */
  const hero = $('.hero'), clamp = v => Math.min(1, Math.max(0, v));
  if (hero && !calmo) {
    document.documentElement.classList.add('stage-on');
    let pend = false;
    const upd = () => {
      pend = false;
      const r = hero.getBoundingClientRect(), sticky = $('.hero-sticky', hero).offsetHeight;
      const p = clamp(-r.top / Math.max(1, r.height - sticky));      /* 0 no topo, 1 quando o topo solta */
      hero.style.setProperty('--t', clamp(p / .35).toFixed(3));         /* texto sai primeiro */
      const e = clamp((p - .08) / .62);
      hero.style.setProperty('--e', (1 - Math.pow(1 - e, 3)).toFixed(3)); /* emblema sobe e cresce */
      hero.style.setProperty('--w', clamp((p - .55) / .4).toFixed(3));  /* azul vira branco */
    };
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  }
  /* Páginas internas: o texto do topo sobe e some de leve */
  const ph = $('.ph');
  if (ph && !calmo) {
    let pend2 = false;
    const upd2 = () => { pend2 = false; ph.style.setProperty('--p', clamp(scrollY / ph.offsetHeight).toFixed(3)); };
    addEventListener('scroll', () => { if (!pend2) { pend2 = true; requestAnimationFrame(upd2); } }, { passive: true }); upd2();
  }

  /* Menu do celular */
  const btn = $('.menu-btn'), panel = $('#mnav');
  if (btn && panel) {
    const set = open => {
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.querySelector('span').textContent = open ? 'Fechar' : 'Menu';
    };
    btn.addEventListener('click', () => set(!panel.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) { set(false); btn.focus(); } });
  }

  /* Sombra no cabeçalho ao rolar */
  const hdr = $('.hdr');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 40);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* Filtro de notícias por tema */
  const chips = $('.chips');
  if (chips) {
    chips.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', chips).forEach(x => x.setAttribute('aria-pressed', x === b));
      const t = b.dataset.tema;
      $$('.nc').forEach(c => { c.hidden = t !== '*' && c.dataset.tema !== t; });
      const n = $$('.nc:not([hidden])').length;
      const out = $('#news-count'); if (out) out.textContent = `${n} ${n === 1 ? 'notícia' : 'notícias'}`;
    });
  }

  /* Formulário de contato: monta a mensagem e abre o WhatsApp */
  const form = $('#form-contato');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = id => $('#' + id).value.trim();
      if (!v('nome')) { $('#nome').focus(); $('#form-erro').hidden = false; return; }
      $('#form-erro').hidden = true;
      let msg = `Olá! Vim pelo site da RSAP.\nNome: ${v('nome')}\nEmpresa: ${v('empresa') || '-'}\nFuncionários: ${v('func') || '-'}\nAssunto: ${v('assunto')}`;
      if (v('msg')) msg += `\nMensagem: ${v('msg')}`;
      const url = `https://wa.me/${WA}?text=` + encodeURIComponent(msg);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) { const fb = $('#form-fallback'); fb.href = url; fb.classList.add('show'); fb.focus(); }
    });
  }
}
