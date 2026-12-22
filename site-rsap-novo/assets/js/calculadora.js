/* RSAP — calculadora de rescisão (estimativa bruta, regras gerais da CLT) */
{
  const $ = id => document.getElementById(id);
  const WA = document.body.dataset.wa;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  /* o total "rola" do valor anterior até o novo */
  let mostrado = 0, raf = 0;
  const rolar = alvo => {
    cancelAnimationFrame(raf);
    const de = mostrado, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;
    const tick = t => { const p = dur ? Math.min(1, (t - t0) / dur) : 1; mostrado = de + (alvo - de) * (1 - Math.pow(1 - p, 3)); if (p === 1) mostrado = alvo; $('c-total').textContent = brl(mostrado); $('tb-total').textContent = brl(mostrado); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
  const parseMoney = s => {
    const t = String(s).replace(/[^\d,.]/g, '');
    const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/\.(?=\d{3}(\D|$))/g, ''));
    return isFinite(n) ? n : 0;
  };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const fullYears = (a, b) => {
    let y = b.getFullYear() - a.getFullYear();
    if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) y--;
    return Math.max(0, y);
  };
  const daysBetween = (a, b) => Math.round((b - a) / 864e5) + 1;

  /* 13º: 1/12 por mês do ano com 15 dias ou mais trabalhados */
  function avos13(start, end) {
    const y = end.getFullYear();
    const from = start > new Date(y, 0, 1) ? start : new Date(y, 0, 1);
    let n = 0;
    for (let m = from.getMonth(); m <= end.getMonth(); m++) {
      const a = m === from.getMonth() ? from : new Date(y, m, 1);
      const b = m === end.getMonth() ? end : new Date(y, m + 1, 0);
      if (daysBetween(a, b) >= 15) n++;
    }
    return n;
  }
  /* Férias proporcionais: 1/12 por mês desde o último aniversário de admissão */
  function avosFerias(adm, end) {
    let ann = new Date(end.getFullYear(), adm.getMonth(), adm.getDate());
    if (ann > end) ann = new Date(end.getFullYear() - 1, adm.getMonth(), adm.getDate());
    if (ann < adm) ann = adm;
    let m = 0;
    while (m < 12) {
      const nx = new Date(ann.getFullYear(), ann.getMonth() + m + 1, ann.getDate());
      if (nx > addDays(end, 1)) break;
      m++;
    }
    const rest = new Date(ann.getFullYear(), ann.getMonth() + m, ann.getDate());
    if (m < 12 && daysBetween(rest, end) >= 15) m++;
    return Math.min(12, m);
  }

  const opts = {
    sjc: [['indenizado', 'Indenizado (funcionário dispensado de cumprir)'], ['trabalhado', 'Trabalhado']],
    acordo: [['indenizado', 'Indenizado (metade do aviso)'], ['trabalhado', 'Trabalhado']],
    pedido: [['cumprido', 'Cumprido pelo funcionário'], ['dispensado', 'Dispensado pela empresa'], ['nao', 'Não cumprido (desconto de 30 dias)']],
    jc: []
  };
  function fillAviso() {
    const o = opts[$('c-tipo').value];
    $('f-aviso').hidden = !o.length;
    $('c-aviso').innerHTML = o.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  }

  let last = null;
  function calc() {
    const sal = parseMoney($('c-sal').value), adm = parseD($('c-adm').value), sai = parseD($('c-sai').value);
    const tipo = $('c-tipo').value, aviso = $('c-aviso').value, venc = $('c-venc').checked, semreg = $('c-semreg').checked;
    $('c-alert').hidden = !semreg;
    const err = $('c-err');
    const fail = msg => {
      err.hidden = false; err.textContent = msg;
      $('c-lines').innerHTML = ''; cancelAnimationFrame(raf); mostrado = 0; $('c-total').textContent = brl(0); $('tb-total').textContent = brl(0); $('c-fgts').textContent = '';
    };
    if (!sal) return fail('Informe o salário bruto mensal.');
    if (!adm || !sai) return fail('Informe as datas de admissão e de saída.');
    if (sai < adm) return fail('A data de saída precisa ser depois da admissão.');
    err.hidden = true;

    const dia = sal / 30, anos = fullYears(adm, sai);
    const avisoTotal = Math.min(90, 30 + 3 * anos);
    let pago = 0, desconto = 0;
    if (tipo === 'sjc') pago = aviso === 'indenizado' ? avisoTotal : avisoTotal - 30;
    if (tipo === 'acordo') pago = (aviso === 'indenizado' ? avisoTotal : avisoTotal - 30) / 2;
    if (tipo === 'pedido' && aviso === 'nao') desconto = 30 * dia;
    const fim = addDays(sai, Math.round(pago));
    const diasMes = Math.min(sai.getDate(), 30);
    const saldo = dia * diasMes;
    const vira = fim.getFullYear() > sai.getFullYear();
    const anoSai = sai.getFullYear();
    /* 13º do ano da saída: pergunta se já foi pago quando a saída é em dezembro ou o aviso vira o ano */
    const perg13 = tipo !== 'jc' && (sai.getMonth() === 11 || vira);
    const f13 = $('f-13pago');
    f13.hidden = !perg13;
    if (perg13 && f13.dataset.ano !== String(anoSai)) {
      f13.dataset.ano = anoSai; $('l-13pago').textContent = `O 13º salário de ${anoSai} já foi pago integralmente`;
      $('c-13pago').checked = sai.getMonth() === 11 && sai.getDate() >= 20;
    }
    const pago13 = perg13 && $('c-13pago').checked;
    const a13ano = tipo === 'jc' ? 0 : avos13(adm, vira ? new Date(anoSai, 11, 31) : fim);
    const a13novo = tipo === 'jc' || !vira ? 0 : avos13(adm, fim);
    const a13prev = vira ? a13ano : 0;
    const a13 = (pago13 ? 0 : a13ano) + a13novo;
    const aFer = tipo === 'jc' ? 0 : avosFerias(adm, fim);
    const v13 = sal / 12 * a13, vFer = sal / 12 * aFer, vVenc = venc ? sal : 0, terco = (vFer + vVenc) / 3, vAviso = pago * dia;
    const d13 = vira
      ? (pago13 ? `${a13novo}/12 de ${fim.getFullYear()} (o aviso avança para o ano seguinte)` : `${a13prev}/12 de ${anoSai} + ${a13novo}/12 de ${fim.getFullYear()}`)
      : (pago13 ? `já pago em ${anoSai}` : `${a13}/12 avos`);
    const fmtDias = n => (n % 1 ? n.toFixed(1).replace('.', ',') : n);
    const rows = [
      ['Saldo de salário', `${diasMes} dias trabalhados no mês`, saldo],
      vAviso ? ['Aviso prévio indenizado', `${fmtDias(pago)} dias (${avisoTotal} dias de direito)`, vAviso] : null,
      tipo !== 'jc' ? ['13º salário proporcional', d13, v13] : null,
      vVenc ? ['Férias vencidas', '1 período completo', vVenc] : null,
      tipo !== 'jc' ? ['Férias proporcionais', `${aFer}/12 avos`, vFer] : null,
      (vFer + vVenc) ? ['1/3 constitucional de férias', 'sobre as férias acima', terco] : null,
      desconto ? ['Desconto do aviso não cumprido', '30 dias', -desconto] : null
    ].filter(Boolean);
    const total = Math.max(0, rows.reduce((s, r) => s + r[2], 0));
    $('c-lines').innerHTML = rows.map(([t, d, v]) =>
      `<tr class="${v < 0 ? 'neg' : ''}"><td>${t}<small>${d}</small></td><td>${v < 0 ? '− ' : ''}${brl(Math.abs(v))}</td></tr>`).join('');
    rolar(total);
    if (last !== null && last !== total) { const t = $('c-total').parentElement; t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }
    last = total;

    const meses = Math.max(1, Math.round((sai - adm) / (864e5 * 30.44)));
    const deps = 0.08 * sal * meses * 13 / 12;
    const multa = tipo === 'sjc' ? 0.4 : tipo === 'acordo' ? 0.2 : 0;
    $('c-fgts').innerHTML = multa
      ? `<b>Multa do FGTS (${multa * 100}%):</b> cerca de ${brl(deps * multa)}, sobre depósitos estimados de ${brl(deps)}. Ela é depositada na conta do FGTS do funcionário, fora do total acima.`
      : `<b>FGTS:</b> neste tipo de desligamento não há multa rescisória${tipo === 'pedido' ? ' e o saque do saldo não é liberado' : ''}.`;

    const msg = `Olá! Fiz uma simulação de rescisão no site da RSAP e gostaria de conferir:\nSalário: ${brl(sal)}\nAdmissão: ${adm.toLocaleDateString('pt-BR')}\nSaída: ${sai.toLocaleDateString('pt-BR')}\nMotivo: ${$('c-tipo').selectedOptions[0].text}\nEstimativa: ${brl(total)}${semreg ? '\nObs.: funcionário sem registro' : ''}`;
    $('c-wa').href = `https://wa.me/${WA}?text=` + encodeURIComponent(msg);
  }

  if (!$('c-sai').value) $('c-sai').value = iso(new Date());
  $('c-sai').addEventListener('change', () => { delete $('f-13pago').dataset.ano; });
  $('c-tipo').addEventListener('change', () => { fillAviso(); calc(); });
  const form = $('calc-form');
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);
  form.addEventListener('submit', e => e.preventDefault());
  $('c-sal').addEventListener('blur', () => { const v = parseMoney($('c-sal').value); if (v) $('c-sal').value = v.toLocaleString('pt-BR', { minimumFractionDigits: 2 }); });
  fillAviso(); calc();

  /* Barra do total no celular: some quando o painel de resultado está visível */
  const bar = document.querySelector('.totalbar'), res = $('resultado');
  if (bar && res && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(([e]) => bar.classList.toggle('hide', e.isIntersecting), { threshold: .25 });
    obs.observe(res);
  }
}
