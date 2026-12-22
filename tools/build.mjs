#!/usr/bin/env node
/*
  Gerador do site da RSAP.
  Lê content/site.json e content/noticias.json e escreve páginas HTML estáticas em site-rsap-novo/.
  Uso:
    node tools/build.mjs            -> versão de produção (links limpos: /servicos)
    node tools/build.mjs --preview  -> versão para abrir direto no navegador (links: servicos.html)
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'site-rsap-novo');
const PREVIEW = process.argv.includes('--preview');
const S = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8'));
/* Notícias: as marcadas com "fixo": true ficam no topo; o resto vai da mais nova para a mais antiga */
const NEWS = JSON.parse(readFileSync(join(ROOT, 'content/noticias.json'), 'utf8'))
  .sort((a, b) => (b.fixo ? 1 : 0) - (a.fixo ? 1 : 0) || b.data.localeCompare(a.data));
const ULTIMA = NEWS.reduce((m, n) => n.data > m ? n.data : m, '');

/* ---------- utilidades ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataCurta = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MESES[m - 1]} ${y}`; };
const dataLonga = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MESES_LONGOS[m - 1]} de ${y}`; };
const today = new Date();
const hoje = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const anos = today.getFullYear() - S.fundacao;
const wa = (texto) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(texto)}`;
const WA_GERAL = wa('Olá! Vim pelo site e gostaria de falar com a RSAP.');
const WA_ORC = wa('Olá! Gostaria de um orçamento para a folha de pagamento da minha empresa.');
const TEL = `tel:+${S.whatsapp}`;
const totalServicos = S.servicos.reduce((n, g) => n + g.itens.length, 0);

const PAGES = {
  inicio: { file: 'index.html', path: '/', nav: null },
  servicos: { file: 'servicos.html', path: '/servicos', nav: 'Serviços' },
  calculadora: { file: 'calculadora-rescisao.html', path: '/calculadora-rescisao', nav: 'Calculadora' },
  noticias: { file: 'noticias.html', path: '/noticias', nav: 'Notícias' },
  sobre: { file: 'sobre.html', path: '/sobre', nav: 'Sobre' },
  contato: { file: 'contato.html', path: '/contato', nav: 'Contato' }
};
const href = key => PREVIEW ? PAGES[key].file : PAGES[key].path;
const url = key => S.siteUrl.replace(/\/$/, '') + (PAGES[key].path === '/' ? '/' : PAGES[key].path);
const ICON_CHAT = '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.5 20.5l1.4-4.2A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c.3 2.2 2.3 4.2 4.5 4.6l1-1.1 1.8.8-.4 1.7c-3.6.2-7.6-3.6-7.6-7.3l1.7-.4.8 1.8z" fill="currentColor" stroke="none"/></svg>';
const ICON_TEL = '<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .7-.2 1z"/></svg>';
/* Fotos: só entram se o arquivo existir; senão a arte azul fica no lugar */
const FOTOS_DIR = join(OUT, 'assets/img/fotos');
const temFoto = f => !!(f && existsSync(join(FOTOS_DIR, f.arquivo + '.webp')));
const foto = (f, { sizes = '100vw', eager = false } = {}) => temFoto(f)
  ? `<img src="assets/img/fotos/${f.arquivo}.webp" srcset="assets/img/fotos/${f.arquivo}-800.webp ${f.w2 || 800}w, assets/img/fotos/${f.arquivo}.webp ${f.w || 1600}w" sizes="${sizes}" alt="${esc(f.alt)}" width="${f.w || 1600}" height="${f.h || 1067}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  : '';
const svg = d => `<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
/* Ícones dos segmentos desenhados no próprio HTML (aparecem mesmo sem o serviço de ícones) */
const segSvg = d => `<svg viewBox="0 0 24 24" width="72" height="72" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const SEG_ICONS = {
  'fa-scissors': segSvg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>'),
  'fa-utensils': segSvg('<path d="M5 2v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V2M7 2v20"/><path d="M17 15V2c-2.2 1-4 3.6-4 7v4a2 2 0 0 0 2 2h2zm0 0v7"/>'),
  'fa-screwdriver-wrench': segSvg('<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L2 10l8-8 2.3 2.3"/><path d="M9.5 9.5l5 5"/>'),
  'fa-industry': segSvg('<path d="M2 21V10l6 4V10l6 4V6l4-3v18z"/><path d="M6 17h2M11 17h2M16 17h2"/>'),
  'fa-store': segSvg('<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9M10 21v-5h4v5"/>')
};
const TABS = [
  ['inicio', 'Início', svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>')],
  ['servicos', 'Serviços', svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')],
  ['calculadora', 'Calcular', svg('<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" stroke-width="2.6"/>')],
  ['noticias', 'Notícias', svg('<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v9a2 2 0 0 1-2 2"/><path d="M7.5 9h6M7.5 12.5h6M7.5 16h4"/>')]
];
function tabbar(active) {
  return `<nav class="tabbar" aria-label="Atalhos">${TABS.map(([k, l, ic]) => `<a href="${href(k)}"${k === active ? ' aria-current="page"' : ''}>${k === active ? '<span class="tpill" aria-hidden="true"></span>' : ''}${ic}<span class="tl-l">${l}</span></a>`).join('')}<a class="t-wa" href="${WA_GERAL}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp">${ICON_CHAT}</a></nav>`;
}
const ld = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

/* ---------- ilustrações (SVG próprio, cores da marca) ---------- */
const N = '#0C2340', R = '#1E4FC2', G = '#C49A2C', W = '#fff', L = '#B9CBF2';
const ART = {
  folha: `<svg viewBox="0 0 320 170" aria-hidden="true" focusable="false"><rect x="70" y="34" width="120" height="112" rx="10" fill="${W}" stroke="${L}" stroke-width="2" transform="rotate(-6 130 90)"/><rect x="92" y="26" width="120" height="120" rx="10" fill="${W}" stroke="${L}" stroke-width="2"/><rect x="92" y="26" width="120" height="28" rx="10" fill="${N}"/><rect x="92" y="44" width="120" height="10" fill="${N}"/><circle cx="110" cy="40" r="5" fill="${G}"/>${[70, 86, 102, 118].map((y, i) => `<rect x="106" y="${y}" width="${[56, 44, 60, 38][i]}" height="6" rx="3" fill="${L}"/><rect x="176" y="${y}" width="24" height="6" rx="3" fill="${i == 3 ? R : '#8FA8E0'}"/>`).join('')}<g transform="translate(218 92)"><ellipse cx="30" cy="56" rx="30" ry="9" fill="#A8821F"/><rect x="0" y="34" width="60" height="22" fill="${G}"/><ellipse cx="30" cy="34" rx="30" ry="9" fill="#E2BE5A"/><rect x="0" y="16" width="60" height="18" fill="${G}"/><ellipse cx="30" cy="16" rx="30" ry="9" fill="#F0D27E"/><text x="30" y="20" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="11" fill="#8A6A12">R$</text></g><circle cx="58" cy="128" r="16" fill="${R}"/><path d="M50 128l6 6 11-12" stroke="${W}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  pessoas: `<svg viewBox="0 0 320 170" aria-hidden="true" focusable="false"><path d="M160 20v130" stroke="${L}" stroke-width="2" stroke-dasharray="4 6"/><g transform="translate(70 40)"><circle cx="30" cy="22" r="18" fill="${N}"/><path d="M0 100c0-30 13-48 30-48s30 18 30 48z" fill="${R}"/><rect x="14" y="66" width="32" height="20" rx="3" fill="${W}"/><rect x="19" y="72" width="22" height="3" rx="1.5" fill="${L}"/><rect x="19" y="78" width="14" height="3" rx="1.5" fill="${L}"/></g><path d="M124 92h26m-8-8l8 8-8 8" stroke="${G}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(190 40)"><circle cx="30" cy="22" r="18" fill="${N}" opacity=".55"/><path d="M0 100c0-30 13-48 30-48s30 18 30 48z" fill="#8FA8E0"/><rect x="40" y="58" width="34" height="42" rx="4" fill="${W}" stroke="${L}" stroke-width="2"/><path d="M48 70h18M48 78h18M48 86h10" stroke="${L}" stroke-width="3" stroke-linecap="round"/></g><path d="M262 92h26m-8-8l8 8-8 8" stroke="${G}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/></svg>`,
  revisao: `<svg viewBox="0 0 320 170" aria-hidden="true" focusable="false"><rect x="96" y="28" width="104" height="128" rx="10" fill="${W}" stroke="${L}" stroke-width="2"/><rect x="124" y="18" width="48" height="20" rx="6" fill="${N}"/>${[56, 80, 104].map((y, i) => `<rect x="112" y="${y}" width="16" height="16" rx="4" fill="${i < 2 ? R : '#E6ECF8'}"/>${i < 2 ? `<path d="M115 ${y + 8}l4 4 7-8" stroke="${W}" stroke-width="2.5" fill="none" stroke-linecap="round"/>` : ''}<rect x="136" y="${y + 5}" width="${[48, 40, 44][i]}" height="6" rx="3" fill="${L}"/>`).join('')}<rect x="112" y="128" width="72" height="6" rx="3" fill="${L}"/><g transform="translate(178 74)"><circle cx="34" cy="34" r="26" fill="rgba(255,255,255,.7)" stroke="${G}" stroke-width="7"/><path d="M53 53l22 22" stroke="${G}" stroke-width="10" stroke-linecap="round"/><rect x="22" y="30" width="24" height="8" rx="4" fill="${R}"/></g></svg>`,
  calculadora: `<svg viewBox="0 0 320 170" aria-hidden="true" focusable="false"><rect x="104" y="18" width="112" height="140" rx="14" fill="${N}"/><rect x="118" y="32" width="84" height="30" rx="6" fill="#DCE6FA"/><text x="196" y="53" text-anchor="end" font-family="Archivo,sans-serif" font-weight="800" font-size="15" fill="${N}">8.436,50</text>${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${118 + c * 30}" y="${72 + r * 26}" width="24" height="20" rx="5" fill="${r == 2 && c == 2 ? G : '#2B4A73'}"/>`).join('')).join('')}<g transform="translate(222 96)"><rect width="58" height="40" rx="8" fill="${W}" stroke="${L}" stroke-width="2"/><path d="M12 14h34M12 24h22" stroke="${L}" stroke-width="4" stroke-linecap="round"/></g><circle cx="78" cy="56" r="18" fill="${R}"/><path d="M70 56l6 6 11-12" stroke="${W}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  noticias: `<svg viewBox="0 0 320 170" aria-hidden="true" focusable="false"><rect x="70" y="30" width="170" height="118" rx="12" fill="${W}" stroke="${L}" stroke-width="2"/><rect x="86" y="46" width="90" height="12" rx="4" fill="${N}"/><rect x="86" y="66" width="62" height="52" rx="6" fill="#DCE6FA"/><path d="M96 108l14-16 10 10 8-6 12 12z" fill="${R}" opacity=".7"/>${[66, 78, 90, 102, 114].map((y, i) => `<rect x="158" y="${y}" width="${[66, 56, 66, 48, 60][i]}" height="5" rx="2.5" fill="${L}"/>`).join('')}<rect x="86" y="128" width="138" height="5" rx="2.5" fill="${L}"/><g transform="translate(222 22)"><circle cx="22" cy="22" r="22" fill="${G}"/><text x="22" y="28" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="16" fill="${N}">!</text></g></svg>`
};
const ARTS_GRUPOS = [ART.folha, ART.pessoas, ART.revisao];

/* ---------- partes comuns ---------- */
function header(active) {
  const links = Object.entries(PAGES).filter(([, p]) => p.nav)
    .map(([k, p]) => `<a href="${href(k)}"${k === active ? ' aria-current="page"' : ''}>${k === active ? '<span class="cpill" aria-hidden="true"></span>' : ''}<span class="nl">${p.nav}</span></a>`).join('');
  const mlinks = [['inicio', { nav: 'Início' }], ...Object.entries(PAGES).filter(([, p]) => p.nav)]
    .map(([k, p]) => `<a href="${href(k)}"${k === active ? ' aria-current="page"' : ''}>${p.nav}</a>`).join('');
  return `<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="hdr">
  <div class="wrap bar">
    <a class="brand" href="${href('inicio')}" aria-label="RSAP Assessoria e Consultoria, página inicial"><img src="assets/img/logo-3d-sm.png" alt="" width="63" height="44"><div><b>RSAP</b><span>Assessoria e Consultoria</span></div></a>
    <nav class="nav" aria-label="Principal"><span class="hpill" aria-hidden="true"></span>${links}</nav>
    <a class="btn btn-primary" href="${WA_GERAL}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Falar no WhatsApp</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Menu</span></button>
  </div>
  <nav class="mnav" id="mnav" aria-label="Menu do celular">${mlinks}</nav>
</header>`;
}

function cta(titulo = 'Vamos conversar sobre a sua folha?', texto = 'Conte como está o departamento pessoal da sua empresa. Respondemos de segunda a sexta, das 8h às 17h24.') {
  return `<section class="cta" aria-labelledby="cta-t"><div class="wrap"><div class="box">
  <div><h2 id="cta-t">${titulo}</h2><p>${texto}</p></div>
  <div class="btns"><a class="btn btn-primary" href="${WA_ORC}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Pedir orçamento</a><a class="btn btn-line" href="${href('contato')}">Outras formas de contato</a></div>
</div></div></section>`;
}

function footer() {
  const pag = Object.entries(PAGES).map(([k]) => `<li><a href="${href(k)}">${k === 'inicio' ? 'Início' : PAGES[k].nav === 'Calculadora' ? 'Calculadora de rescisão' : PAGES[k].nav}</a></li>`).join('');
  const svc = S.servicos.map(g => `<li><a href="${href('servicos')}#${g.id}">${esc(g.titulo)}</a></li>`).join('');
  return `<footer class="ftr">
  <div class="wrap">
    <div class="fgrid">
      <div><a class="brand" href="${href('inicio')}"><img src="assets/img/logo-3d-sm.png" alt="" width="63" height="44" loading="lazy"><div><b>RSAP</b><span>Assessoria e Consultoria</span></div></a>
        <p class="about-f">Folha de pagamento e departamento pessoal para empresas de todos os segmentos, desde ${S.fundacao}.</p></div>
      <nav aria-label="Páginas"><h2>Páginas</h2><ul>${pag}</ul></nav>
      <nav aria-label="Serviços"><h2>Serviços</h2><ul>${svc}</ul></nav>
      <div><h2>Contato</h2><ul>
        <li><a href="${WA_GERAL}" target="_blank" rel="noopener">WhatsApp ${S.telefoneExibicao}</a></li>
        <li><a href="mailto:${S.email}">${S.email}</a></li>
        <li>${S.horario}</li>
        <li>${esc(S.atendimento)}</li>
      </ul></div>
    </div>
    <p class="copy">© ${today.getFullYear()} ${esc(S.razaoSocial)}${S.cnpj ? ` · CNPJ ${esc(S.cnpj)}` : ''}. Folha de pagamento e departamento pessoal desde ${S.fundacao}.</p>
  </div>
</footer>`;
}

function phOpen(fotoKey) {
  const f = S.fotos[fotoKey];
  return temFoto(f) ? `<section class="ph has-photo" aria-labelledby="h1"><div class="ph-photo">${foto(f, { eager: true, sizes: '(max-width: 900px) 100vw, 50vw' })}</div><div class="wrap">` : `<section class="ph" aria-labelledby="h1"><div class="wrap">`;
}
/* Trilha "Início / Página" não aparece mais na tela; o Google continua recebendo pelos dados estruturados (crumbsLd) */
/* No lugar da trilha, um selo pequeno do emblema que gira para dentro ao abrir a página */
const crumbs = () => `<img class="ph-badge" src="assets/img/logo-3d.webp" alt="" width="720" height="502" aria-hidden="true">`;
const PH_EMB = '';
function crumbsLd(key, label) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: url('inicio') },
    { '@type': 'ListItem', position: 2, name: label, item: url(key) }] };
}
function faqHtml(list) {
  return `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}<i class="fa-solid fa-plus" aria-hidden="true"></i></summary><p>${esc(a)}</p></details>`).join('')}</div>`;
}
const faqLd = list => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const business = {
  '@context': 'https://schema.org', '@type': 'AccountingService', '@id': url('inicio') + '#empresa',
  name: S.nome, legalName: S.razaoSocial, url: url('inicio'),
  logo: S.siteUrl + '/assets/img/logo-3d.webp', image: S.siteUrl + '/assets/img/og-image.jpg',
  description: `Assessoria em folha de pagamento e departamento pessoal desde ${S.fundacao}: admissão, férias, rescisão, folha, eSocial, INSS/FGTS, pró-labore, estagiários, jovem aprendiz e revisão de rubricas.`,
  telephone: '+' + S.whatsapp, email: S.email, foundingDate: String(S.fundacao),
  address: { '@type': 'PostalAddress', addressLocality: 'São Paulo', addressRegion: 'SP', addressCountry: 'BR' },
  areaServed: [{ '@type': 'City', name: 'São Paulo' }, { '@type': 'Country', name: 'Brasil' }],
  openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: S.horarioSchema.dias, opens: S.horarioSchema.abre, closes: S.horarioSchema.fecha },
  ...(S.cnpj ? { taxID: S.cnpj } : {})
};

function layout({ key, title, desc, body, schema = [], scripts = [], bodyClass = 'has-mbar', search }) {
  const canonical = url(key);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="claude:search" content="${esc(search)}">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0C2340">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(S.nome)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${S.siteUrl}/assets/img/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.png">
<script>(function(d){d.classList.add('js');try{if(!sessionStorage.getItem('rsap-intro')){d.classList.add('intro');sessionStorage.setItem('rsap-intro','1')}}catch(e){}})(document.documentElement)</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="assets/css/site.css">
${schema.map(ld).join('\n')}
</head>
<body class="${bodyClass}" data-wa="${S.whatsapp}">
${header(key)}
<main id="conteudo">
${body}
</main>
${footer()}
<aside aria-label="Atalho de contato">
<a class="wa" href="${WA_GERAL}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i></a>
</aside>
${bodyClass.includes('has-mbar') ? tabbar(key) : ''}
<script src="assets/js/site.js" defer></script>
${scripts.map(s => `<script src="${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}

const tagHtml = n => `<span class="tag">${esc(n.tema)}</span>`;

/* ---------- páginas ---------- */
const pages = {};

pages.inicio = layout({
  key: 'inicio',
  title: 'RSAP | Folha de pagamento e departamento pessoal em SP',
  desc: `Assessoria em folha de pagamento desde ${S.fundacao}. Admissão, férias, rescisão, eSocial e encargos para empresas de todos os segmentos. São Paulo e todo o Brasil.`,
  search: 'Página inicial de uma assessoria de folha de pagamento e departamento pessoal em São Paulo, atuando desde 1989. Mostra o emblema da empresa, números de confiança e três atalhos grandes para serviços, calculadora de rescisão e notícias trabalhistas. Visual azul-marinho e azul royal com detalhes dourados.',
  schema: [business, { '@context': 'https://schema.org', '@type': 'WebSite', name: S.nome, url: url('inicio'), inLanguage: 'pt-BR' }],
  body: `<section class="hero${temFoto(S.fotos.hero) ? ' has-photo' : ''}" aria-labelledby="h1">
  <div class="hero-sticky">
    <div class="hero-bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
    ${temFoto(S.fotos.hero) ? `<div class="hero-photo">${foto(S.fotos.hero, { eager: true, sizes: '100vw' })}</div>` : ''}
    <div class="hero-white" aria-hidden="true"></div>
    <div class="wrap hero-c">
      <div class="hero-txt">
        <h1 id="h1"><span class="ln">Folha de pagamento em dia,</span> <em class="ln">desde ${S.fundacao}.</em></h1>
        <p class="lead">A RSAP cuida do departamento pessoal da sua empresa: folha, admissões, férias, rescisões, eSocial e encargos, conferidos antes de cada fechamento.</p>
        <div class="btns">
          <a class="btn btn-light" href="${WA_ORC}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Pedir orçamento</a>
          <a class="btn btn-line-light" href="${href('calculadora')}">Calcular uma rescisão</a>
        </div>
        <span class="scroll-hint" aria-hidden="true"><i></i></span>
      </div>
      <div class="stage"><div class="emb"><img class="emblem" src="assets/img/logo-3d.webp" alt="Emblema da RSAP Assessoria e Consultoria" width="720" height="502" fetchpriority="high"><span class="shine" aria-hidden="true"></span></div></div>
    </div>
  </div>
</section>

<section class="proof-sec" aria-label="A RSAP em números">
  <div class="wrap proof">
    <div><strong>Desde ${S.fundacao}</strong><span><span data-count="${anos}">${anos}</span> anos cuidando da folha de pagamento</span></div>
    <div><strong><span data-count="${S.empresasAtendidas}">${S.empresasAtendidas}</span> empresas</strong><span>atendidas hoje, de vários segmentos</span></div>
    <div><strong>SP e todo o Brasil</strong><span>presencial em São Paulo e remoto para outras cidades</span></div>
  </div>
</section>

<section class="sec" aria-labelledby="portas">
  <div class="wrap">
    <div class="sec-head"><h2 id="portas">Por onde você quer começar?</h2><p class="lead">Escolha o que precisa agora. Em qualquer página, o WhatsApp está a um toque.</p></div>
    <div class="doors">
      <a class="door rv glare" href="${href('servicos')}"><div class="art">${ART.folha}</div><div class="body"><h3>Serviços</h3><p>Folha, admissões, férias, rescisões, eSocial e encargos, com conferência em cada etapa.</p><span class="meta">${totalServicos} serviços, da admissão ao eSocial</span><span class="go">Ver os serviços <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div></a>
      <a class="door rv glare" href="${href('calculadora')}"><div class="art">${ART.calculadora}</div><div class="body"><h3>Calculadora de rescisão</h3><p>Uma estimativa das verbas de um desligamento, para você saber quanto separar.</p><span class="meta">Resultado na hora, sem cadastro</span><span class="go">Calcular agora <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div></a>
      <a class="door rv glare" href="${href('noticias')}"><div class="art">${ART.noticias}</div><div class="body"><h3>Notícias trabalhistas</h3><p>O que mudou na lei e afeta a folha da sua empresa, em poucas linhas e com a fonte.</p><span class="meta">Atualizado em ${dataLonga(ULTIMA)}</span><span class="go">Ler as notícias <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div></a>
    </div>
  </div>
</section>

<section class="segs" aria-labelledby="segs-t">
  <div class="wrap"><div class="sec-head"><h2 id="segs-t">Quem a RSAP atende</h2><p class="lead">Empresas de todos os portes e segmentos, do salão de beleza à indústria.</p></div></div>
  <div class="mq"><div class="marquee"><ul class="track">${S.fotos.segmentos.map(g => `<li class="seg">${temFoto(g) ? foto(g, { sizes: '320px' }) : `<div class="seg-art">${SEG_ICONS[g.icone] || ''}</div>`}<span>${esc(g.nome)}</span></li>`).join('')}</ul><ul class="track" aria-hidden="true">${S.fotos.segmentos.map(g => `<li class="seg">${temFoto(g) ? foto(g, { sizes: '320px' }) : `<div class="seg-art">${SEG_ICONS[g.icone] || ''}</div>`}<span>${esc(g.nome)}</span></li>`).join('')}</ul></div></div>
</section>

<section class="sec alt" aria-labelledby="ult">
  <div class="wrap">
    <div class="sec-head"><h2 id="ult">Últimas mudanças na lei</h2></div>
    <ul class="mini-news">${NEWS.slice(0, 3).map(n => `<li class="rv"><a href="${esc(n.url)}" target="_blank" rel="noopener"><time datetime="${n.data}">${dataCurta(n.data)}</time><h3>${esc(n.titulo)}</h3>${tagHtml(n)}</a></li>`).join('')}</ul>
    <a class="more" href="${href('noticias')}">Ver todas as notícias</a>
  </div>
</section>
${cta()}`
});

pages.servicos = layout({
  key: 'servicos',
  title: 'Serviços de folha de pagamento e DP | RSAP',
  desc: `Folha, admissão, férias, 13º, rescisão, eSocial, INSS/FGTS, pró-labore, estagiários e jovem aprendiz. Atendimento em SP e em todo o Brasil.`,
  search: 'Página de serviços de uma assessoria de folha de pagamento: três grupos de serviços com ilustrações, segmentos atendidos, os quatro passos para começar e perguntas frequentes. Visual claro com topo azul-marinho.',
  schema: [crumbsLd('servicos', 'Serviços'), faqLd(S.faqServicos), {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Serviços da RSAP',
    itemListElement: S.servicos.flatMap(g => g.itens).map(([t, d], i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: t, description: d, provider: { '@id': url('inicio') + '#empresa' }, areaServed: 'BR' } }))
  }],
  body: `${phOpen('servicos')}
  ${crumbs('servicos', 'Serviços')}
  <h1 id="h1">Tudo o que envolve seus funcionários, em um só lugar</h1>
  <p class="lead">Da contratação ao desligamento, cada etapa é calculada, conferida e enviada dentro do prazo.</p>
  <p class="fact"><b>${totalServicos}</b> serviços de departamento pessoal</p>
  ${PH_EMB}
</div></section>

<section class="sec" aria-labelledby="grupos">
  <div class="wrap">
    <h2 id="grupos" class="sr">Grupos de serviços</h2>
    <nav class="jump" aria-label="Ir para o grupo">${S.servicos.map(g => `<a href="#${g.id}">${esc(g.titulo)}</a>`).join('')}</nav>
    <div class="groups">${S.servicos.map((g, i) => `<article class="group rv glare" id="${g.id}"><div class="art">${ARTS_GRUPOS[i]}</div><div class="in"><h2>${esc(g.titulo)}</h2><p class="sum">${esc(g.resumo)}</p><ul>${g.itens.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul></div></article>`).join('')}</div>
    <div class="trust" style="margin-top:36px"><b>Atendemos todos os segmentos:</b>${S.segmentos.map(s => `<span>${esc(s)}</span>`).join('')}<span>e muitos outros</span></div>
  </div>
</section>

<section class="sec alt" aria-labelledby="passos">
  <div class="wrap">
    <div class="sec-head"><h2 id="passos">Como é começar com a RSAP</h2><p class="lead">Sem complicação para trocar de assessoria ou organizar o departamento pessoal pela primeira vez.</p></div>
    <ol class="steps">${S.passos.map(([t, d]) => `<li class="rv"><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="sec" aria-labelledby="faq-t">
  <div class="wrap">
    <div class="sec-head"><h2 id="faq-t">Perguntas frequentes</h2></div>
    ${faqHtml(S.faqServicos)}
  </div>
</section>
${cta()}`
});

pages.calculadora = layout({
  key: 'calculadora',
  title: 'Calculadora de rescisão trabalhista grátis | RSAP',
  desc: 'Calcule na hora uma estimativa da rescisão: saldo de salário, aviso prévio, 13º, férias e multa do FGTS. Sem cadastro. Veja como cada verba é calculada.',
  search: 'Calculadora de rescisão trabalhista: formulário com salário, datas, motivo do desligamento e aviso prévio, com painel de resultado ao vivo, explicação de cada verba e perguntas frequentes. Visual claro com topo azul-marinho.',
  bodyClass: 'has-mbar has-totalbar',
  scripts: ['assets/js/calculadora.js'],
  schema: [crumbsLd('calculadora', 'Calculadora de rescisão'), faqLd(S.faqRescisao), {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Calculadora de rescisão trabalhista da RSAP', url: url('calculadora'),
    applicationCategory: 'FinanceApplication', operatingSystem: 'Qualquer navegador', inLanguage: 'pt-BR',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' }, provider: { '@id': url('inicio') + '#empresa' }
  }],
  body: `<section class="ph" aria-labelledby="h1"><div class="wrap">
  ${crumbs('calculadora', 'Calculadora de rescisão')}
  <h1 id="h1">Calculadora de rescisão trabalhista</h1>
  <p class="lead">Preencha os dados e veja na hora uma estimativa das verbas do desligamento. Sem cadastro.</p>
  ${PH_EMB}
</div></section>

<section class="sec alt" aria-labelledby="sim">
  <div class="wrap">
    <h2 id="sim" class="sr">Simulação</h2>
    <div class="calc">
      <form class="card" id="calc-form" novalidate>
        <div class="f"><label for="c-sal">Salário bruto mensal (R$)</label><input id="c-sal" inputmode="decimal" autocomplete="off" value="2.500,00" aria-describedby="c-sal-h"><small id="c-sal-h">O valor da carteira, antes dos descontos.</small></div>
        <div class="two">
          <div class="f"><label for="c-adm">Data de admissão</label><input id="c-adm" type="date" value="2023-03-01"></div>
          <div class="f"><label for="c-sai">Último dia de trabalho</label><input id="c-sai" type="date"></div>
        </div>
        <div class="f"><label for="c-tipo">Motivo do desligamento</label>
          <select id="c-tipo"><option value="sjc">Demissão sem justa causa</option><option value="pedido">Pedido de demissão</option><option value="acordo">Acordo entre as partes</option><option value="jc">Demissão por justa causa</option></select></div>
        <div class="f" id="f-aviso"><label for="c-aviso">Aviso prévio</label><select id="c-aviso"></select></div>
        <label class="check" id="f-13pago" hidden><input type="checkbox" id="c-13pago"> <span id="l-13pago">O 13º salário deste ano já foi pago integralmente</span></label>
        <label class="check"><input type="checkbox" id="c-venc"> O funcionário tem um período de férias vencidas que ainda não tirou</label>
        <label class="check"><input type="checkbox" id="c-semreg"> O funcionário trabalhou sem registro em carteira</label>
      </form>
      <div class="card res" id="resultado" aria-labelledby="res-t">
        <h3 id="res-t">Estimativa da rescisão</h3>
        <div aria-live="polite">
          <table><caption class="sr">Verbas rescisórias estimadas</caption><tbody id="c-lines"></tbody></table>
          <div class="total"><span>Total estimado (bruto)</span><strong id="c-total">R$ 0,00</strong></div>
          <p class="err" id="c-err" hidden></p>
        </div>
        <p class="est">Estimativa sem descontos de INSS e IR. Não substitui o cálculo oficial.</p>
        <div class="fgts" id="c-fgts"></div>
        <div class="alert" id="c-alert" hidden><b>Funcionário sem registro?</b> Antes do acerto, o vínculo precisa ser regularizado, com registro e recolhimento de INSS e FGTS do período. Pagar só em dinheiro pode gerar um passivo trabalhista maior depois. A RSAP orienta esse processo.</div>
        <a class="btn btn-primary" id="c-wa" href="${WA_GERAL}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Conferir este cálculo com a RSAP</a>
      </div>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="regras">
  <div class="wrap">
    <div class="sec-head"><h2 id="regras">Como cada verba é calculada</h2><p class="lead">A calculadora segue as regras gerais da CLT. Convenções coletivas podem mudar alguns valores.</p></div>
    <table class="rules">
      <thead><tr><th scope="col">Verba</th><th scope="col">Regra</th></tr></thead>
      <tbody>
        <tr><td>Saldo de salário</td><td>Salário dividido por 30, vezes os dias trabalhados no mês da saída.</td></tr>
        <tr><td>Aviso prévio</td><td>30 dias, mais 3 por ano completo de empresa, até 90 dias. No acordo, metade do indenizado. Se o funcionário pede demissão e não cumpre o aviso, pode haver desconto de 30 dias.</td></tr>
        <tr><td>13º proporcional</td><td>1/12 do salário por mês com 15 dias ou mais trabalhados no ano, contando o aviso indenizado.</td></tr>
        <tr><td>Férias proporcionais + 1/3</td><td>1/12 do salário por mês desde o último aniversário de admissão, mais um terço.</td></tr>
        <tr><td>Férias vencidas + 1/3</td><td>Um salário mais um terço por período de férias completo que não foi tirado.</td></tr>
        <tr><td>Multa do FGTS</td><td>40% sobre os depósitos na demissão sem justa causa e 20% no acordo. É depositada na conta do FGTS, fora do valor da rescisão.</td></tr>
        <tr><td>Justa causa</td><td>Só saldo de salário e férias vencidas com 1/3. Sem aviso, 13º proporcional, férias proporcionais ou multa.</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="sec alt" aria-labelledby="faq-t">
  <div class="wrap">
    <div class="sec-head"><h2 id="faq-t">Dúvidas sobre rescisão</h2></div>
    ${faqHtml(S.faqRescisao)}
  </div>
</section>
${cta('Quer fechar essa rescisão com segurança?', 'A RSAP calcula o valor exato, com descontos, médias e todos os documentos do desligamento.')}
<div class="totalbar" aria-hidden="true"><div><small>Total estimado</small><strong id="tb-total">R$ 0,00</strong></div><a href="#resultado" tabindex="-1">Ver detalhes</a></div>`
});

/* Notícias: filtros só aparecem quando há pelo menos 2 temas com 2 ou mais notícias */
const temas = Object.entries(NEWS.reduce((m, n) => (m[n.tema] = (m[n.tema] || 0) + 1, m), {})).filter(([, c]) => c >= 2).map(([t]) => t);
const chipsHtml = temas.length >= 2
  ? `<div class="chips" role="group" aria-label="Filtrar por tema"><button type="button" data-tema="*" aria-pressed="true">Todas</button>${temas.map(t => `<button type="button" data-tema="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div><p class="sr" id="news-count" aria-live="polite"></p>`
  : '';
pages.noticias = layout({
  key: 'noticias',
  title: 'Notícias trabalhistas para empresas | RSAP',
  desc: 'As mudanças na lei trabalhista que afetam a folha de pagamento da sua empresa, com resumo curto e link para a fonte oficial.',
  search: 'Página de notícias trabalhistas de uma assessoria de folha de pagamento: uma notícia em destaque e cards com tema, data, título, resumo e link para a fonte. Visual claro com topo azul-marinho.',
  schema: [crumbsLd('noticias', 'Notícias'), {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Notícias trabalhistas',
    itemListElement: NEWS.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: n.url, name: n.titulo }))
  }],
  body: `<section class="ph" aria-labelledby="h1"><div class="wrap">
  ${crumbs('noticias', 'Notícias')}
  <h1 id="h1">Notícias trabalhistas</h1>
  <p class="lead">O que mudou na lei e afeta a folha da sua empresa, em poucas linhas e com o link da fonte.</p>
  ${PH_EMB}
</div></section>
<section class="sec" aria-label="Lista de notícias">
  <div class="wrap">
    ${chipsHtml}
    <div class="news">${NEWS.map((n, i) => `<a class="nc rv glare${i === 0 ? ' top' : ''}" data-tema="${esc(n.tema)}" href="${esc(n.url)}" target="_blank" rel="noopener"><div class="meta">${tagHtml(n)}<time datetime="${n.data}">${dataCurta(n.data)}</time></div><h2>${esc(n.titulo)}</h2>${n.resumo ? `<p>${esc(n.resumo)}</p>` : ''}<div class="src"><span>${esc(n.fonte)}</span><b>Ler na fonte <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="sr"> (abre em nova aba)</span></b></div></a>`).join('')}</div>
    <p class="updated">Atualizado em ${dataLonga(ULTIMA)}. Ficou com dúvida sobre como alguma mudança afeta a sua empresa? <a href="${wa('Olá! Tenho uma dúvida sobre uma mudança na lei trabalhista.')}" target="_blank" rel="noopener">Pergunte pelo WhatsApp</a>.</p>
  </div>
</section>
${cta()}`
});

pages.sobre = layout({
  key: 'sobre',
  title: `Sobre a RSAP | Assessoria de folha desde ${S.fundacao}`,
  desc: `Conheça a RSAP Assessoria e Consultoria: ${anos} anos cuidando da folha de pagamento, ${S.empresasAtendidas} empresas atendidas e atendimento direto em São Paulo e em todo o Brasil.`,
  search: 'Página sobre uma assessoria de folha de pagamento fundada em 1989: um cartão com o número de anos de atuação e uma linha do tempo, texto sobre o método de trabalho e quatro valores. Visual claro com topo azul-marinho.',
  schema: [crumbsLd('sobre', 'Sobre'), { ...business, '@type': 'AccountingService' }],
  body: `${phOpen('sobre')}
  ${crumbs('sobre', 'Sobre')}
  <h1 id="h1">Mais de três décadas cuidando de pessoas e de prazos</h1>
  <p class="fact"><b>${S.empresasAtendidas}</b> empresas atendidas hoje</p>
  ${PH_EMB}
</div></section>
<section class="sec" aria-labelledby="hist">
  <div class="wrap about">
    <div class="years rv"><strong data-count="${anos}">${anos}</strong><span>anos de folha de pagamento</span><div class="tl" aria-hidden="true"><i style="left:0"></i><i></i></div><div class="marks"><div><b>${S.fundacao}</b>início da RSAP</div><div><b>Hoje</b>${S.empresasAtendidas} empresas atendidas</div></div></div>
    <div>
      <h2 id="hist">Uma assessoria que conhece sua empresa pelo nome</h2>
      <div class="prose" style="margin-top:18px">
        <p>A RSAP Assessoria e Consultoria trabalha com folha de pagamento desde ${S.fundacao}. Hoje atende ${S.empresasAtendidas} empresas de segmentos diferentes, de estúdios de beleza e restaurantes a oficinas, indústrias e comércio.</p>
        <p>O método é o mesmo desde o começo: levantar as informações, calcular com conferência em etapas e explicar o resultado em linguagem clara, para que o fechamento do mês nunca seja uma surpresa.</p>
      </div>
      <ul class="vals">${S.valores.map(([t, d], i) => `<li><b><i class="fa-solid ${['fa-user-check', 'fa-calendar-check', 'fa-lock', 'fa-comments'][i]}" aria-hidden="true"></i> ${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
    </div>
  </div>
  <!-- DEPOIMENTOS: quando os clientes enviarem (nome, empresa e texto reais, com autorização), adicionar aqui. -->
</section>
${cta('Quer conhecer a RSAP de perto?', 'Em São Paulo, o atendimento pode ser presencial. Para outras cidades, tudo é feito de forma remota.')}`
});

pages.contato = layout({
  key: 'contato',
  title: 'Contato e orçamento | RSAP Assessoria e Consultoria',
  desc: `Fale com a RSAP pelo WhatsApp ${S.telefoneExibicao}, pelo e-mail ou pelo formulário. ${S.horario}. Atendimento em São Paulo e em todo o Brasil.`,
  search: 'Página de contato de uma assessoria de folha de pagamento: lista de canais (WhatsApp, e-mail, horário e área de atendimento) e um formulário de orçamento que abre a conversa no WhatsApp. Visual claro com topo azul-marinho.',
  schema: [crumbsLd('contato', 'Contato'), business],
  body: `${phOpen('contato')}
  ${crumbs('contato', 'Contato')}
  <h1 id="h1">Fale com a RSAP</h1>
  <p class="lead">Conte como está o departamento pessoal da sua empresa. Retornamos com o escopo e os próximos passos.</p>
  ${PH_EMB}
</div></section>
<section class="sec" aria-label="Canais e formulário">
  <div class="wrap contact">
    <ul class="ways">
      <li><i class="fa-brands fa-whatsapp" aria-hidden="true"></i><div><small>WhatsApp e telefone</small><a href="${WA_GERAL}" target="_blank" rel="noopener">${S.telefoneExibicao}</a></div></li>
      <li><i class="fa-solid fa-envelope" aria-hidden="true"></i><div><small>E-mail</small><a href="mailto:${S.email}">${S.email}</a></div></li>
      <li><i class="fa-solid fa-clock" aria-hidden="true"></i><div><small>Horário de atendimento</small><b>${S.horario}</b></div></li>
      <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i><div><small>Onde atendemos</small><b>${esc(S.atendimento)}</b></div></li>
    </ul>
    <form class="card form" id="form-contato" novalidate>
      <h2>Pedir orçamento</h2>
      <p>Preencha e a mensagem abre pronta no WhatsApp.</p>
      <div class="two">
        <div class="f"><label for="nome">Seu nome</label><input id="nome" autocomplete="name" required aria-describedby="form-erro"></div>
        <div class="f"><label for="empresa">Empresa (opcional)</label><input id="empresa" autocomplete="organization"></div>
      </div>
      <div class="two">
        <div class="f"><label for="func">Nº de funcionários (opcional)</label><input id="func" inputmode="numeric"></div>
        <div class="f"><label for="assunto">Assunto</label><select id="assunto"><option>Orçamento de folha de pagamento</option><option>Rescisão</option><option>Admissão</option><option>Férias e 13º</option><option>eSocial e encargos</option><option>Revisão de folha</option><option>Outro assunto</option></select></div>
      </div>
      <div class="f"><label for="msg">Mensagem (opcional)</label><textarea id="msg"></textarea></div>
      <p class="err" id="form-erro" hidden>Informe seu nome para continuar.</p>
      <button class="btn btn-primary" type="submit"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Enviar pelo WhatsApp</button>
      <a class="btn btn-line fallback" id="form-fallback" href="${WA_GERAL}" target="_blank" rel="noopener">Abrir conversa no WhatsApp</a>
    </form>
  </div>
</section>`
});

const notFound = layout({
  key: 'inicio', title: 'Página não encontrada | RSAP', desc: 'A página que você procurou não existe.', search: 'Página de erro 404 do site da RSAP, com atalhos para as páginas principais.',
  body: `<section class="ph" aria-labelledby="h1"><div class="wrap"><h1 id="h1">Esta página não existe</h1><p class="lead">O endereço pode ter mudado. Escolha uma das páginas abaixo ou fale com a RSAP.</p>
  <div class="btns"><a class="btn btn-light" href="${href('inicio')}">Ir para o início</a><a class="btn btn-line-light" href="${href('calculadora')}">Calculadora de rescisão</a></div></div></section>`
}).replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="noindex">');

/* ---------- gravação ---------- */
/* Ícones de contato desenhados no próprio HTML: aparecem mesmo se o serviço de ícones externo falhar */
const icons = h => h.replaceAll('<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>', ICON_CHAT).replaceAll('<i class="fa-solid fa-phone" aria-hidden="true"></i>', ICON_TEL);
for (const [k, html] of Object.entries(pages)) writeFileSync(join(OUT, PAGES[k].file), icons(html));
writeFileSync(join(OUT, '404.html'), icons(notFound));

if (!PREVIEW) {
  const lastmod = { noticias: ULTIMA, inicio: ULTIMA };
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(PAGES).map(k => `  <url><loc>${url(k)}</loc><lastmod>${lastmod[k] || hoje}</lastmod></url>`).join('\n')}
</urlset>
`);
  const bots = ['ClaudeBot', 'GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *
Allow: /

${bots.map(b => `User-agent: ${b}\nAllow: /`).join('\n\n')}

Sitemap: ${S.siteUrl}/sitemap.xml
`);
  writeFileSync(join(OUT, 'llms.txt'), `# ${S.nome}
> Assessoria em folha de pagamento e departamento pessoal para empresas, em São Paulo/SP, desde ${S.fundacao}. Atende ${S.empresasAtendidas} empresas de vários segmentos.

## O que fazemos
${S.servicos.flatMap(g => g.itens).map(([t, d]) => `- ${t}: ${d}`).join('\n')}

## Quem atendemos
Empresas de todos os segmentos e portes, como ${S.segmentos.join(', ').toLowerCase()}.

## Onde atendemos
${S.atendimento}

## Horário
${S.horario}.

## Contato
WhatsApp e telefone: ${S.telefoneExibicao}
E-mail: ${S.email}

## Páginas principais
${Object.keys(PAGES).map(k => `- ${k === 'inicio' ? 'Início' : PAGES[k].nav}: ${url(k)}`).join('\n')}
`);
}
console.log(`Site gerado (${PREVIEW ? 'prévia' : 'produção'}): ${Object.keys(pages).length} páginas + 404${PREVIEW ? '' : ', sitemap.xml, robots.txt, llms.txt'}.`);
