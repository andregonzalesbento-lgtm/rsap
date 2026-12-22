#!/usr/bin/env node
/*
  Robô de notícias da RSAP.
  Lê os feeds de content/fontes-noticias.json, filtra por palavras trabalhistas e coloca as novas no topo de content/noticias.json.

  O que ele guarda de cada notícia: data, tema, manchete, fonte e link. O resumo fica vazio ("") até a revisão semanal.
  O que ele NUNCA mexe: notícias com resumo já escrito, notícias "fixo": true e notícias com "manual": true.

  Uso:
    node tools/fetch-news.mjs                 -> busca nos feeds e grava
    node tools/fetch-news.mjs --dry           -> mostra o que faria, sem gravar
    node tools/fetch-news.mjs --file a.xml    -> usa um arquivo XML local no lugar dos feeds (para teste)
  Sai com código 0 sempre que der para continuar; se nenhum feed responder, não altera nada.
*/
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CFG = JSON.parse(readFileSync(join(ROOT, 'content/fontes-noticias.json'), 'utf8'));
const NEWS_FILE = join(ROOT, 'content/noticias.json');
const DRY = process.argv.includes('--dry');
const fileArg = process.argv.indexOf('--file');
const LOCAL = fileArg > -1 ? process.argv[fileArg + 1] : null;

/* ---------- leitura de RSS sem dependências ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ENT[e]);
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? decode(m[1]).trim() : ''; };
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function parseFeed(xml, nomeFeed) {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return items.map(it => {
    let titulo = strip(tag(it, 'title'));
    let link = tag(it, 'link');
    if (!link) { const m = it.match(/<link[^>]*href="([^"]+)"/i); link = m ? decode(m[1]) : ''; }
    const quando = tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated') || tag(it, 'dc:date');
    let fonte = strip(tag(it, 'source'));
    /* No Google Notícias a manchete termina em " - Nome do site" */
    if (/news\.google\./.test(link) && / - [^-]+$/.test(titulo)) {
      const i = titulo.lastIndexOf(' - ');
      fonte = fonte || titulo.slice(i + 3).trim();
      titulo = titulo.slice(0, i).trim();
    }
    const texto = strip(tag(it, 'description') || tag(it, 'summary'));
    const d = new Date(quando);
    return { titulo, url: link.trim(), fonte: fonte || nomeFeed.replace(/\s*\(.*\)$/, ''), data: isNaN(d) ? null : d.toISOString().slice(0, 10), texto };
  }).filter(n => n.titulo && /^https?:\/\//.test(n.url) && n.data);
}

/* ---------- filtro e tema ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* palavra inteira (evita "bet" casar com "alfabeto"); termos terminados em "-" valem como prefixo */
const has = (txt, w) => { const k = norm(w); const re = new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${k.endsWith('-') ? '' : '(?![a-z0-9])'}`); return re.test(txt); };
const relevante = n => { const t = norm(n.titulo + ' ' + n.texto); return CFG.palavras.some(w => has(t, w)) && !CFG.bloqueadas.some(w => has(t, w)); };
const temaDe = n => { const t = norm(n.titulo + ' ' + n.texto); for (const [tema, ws] of Object.entries(CFG.temas)) if (ws.some(w => has(t, w))) return tema; return CFG.temaPadrao; };
const chave = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- busca ---------- */
async function baixar(feed) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(feed.url, { signal: ctrl.signal, headers: { 'user-agent': 'RSAP-noticias/1.0 (+site da RSAP Assessoria e Consultoria)', accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}

const atuais = JSON.parse(readFileSync(NEWS_FILE, 'utf8'));
let candidatas = [], feedsOk = 0;
if (LOCAL) { candidatas = parseFeed(readFileSync(LOCAL, 'utf8'), 'Arquivo local'); feedsOk = 1; }
else for (const f of CFG.feeds) {
  try { const lista = parseFeed(await baixar(f), f.nome); candidatas.push(...lista); feedsOk++; console.log(`✓ ${f.nome}: ${lista.length} itens`); }
  catch (e) { console.log(`✗ ${f.nome}: ${e.message} (seguindo sem ele)`); }
}
if (!feedsOk) { console.log('Nenhum feed respondeu. Nada foi alterado.'); process.exit(0); }

const hoje = new Date();
const limite = new Date(hoje - CFG.diasMax * 864e5).toISOString().slice(0, 10);
const vistas = new Set(atuais.flatMap(n => [n.url, chave(n.titulo)]));
const novas = [];
for (const n of candidatas.sort((a, b) => b.data.localeCompare(a.data))) {
  if (n.data < limite || n.data > hoje.toISOString().slice(0, 10)) continue;
  if (vistas.has(n.url) || vistas.has(chave(n.titulo))) continue;
  if (!relevante(n)) continue;
  vistas.add(n.url); vistas.add(chave(n.titulo));
  novas.push({ data: n.data, tema: temaDe(n), titulo: n.titulo.slice(0, 160), resumo: '', fonte: n.fonte.slice(0, 60), url: n.url, auto: true });
  if (novas.length >= CFG.maxNovasPorDia) break;
}

/* Junta, ordena e corta: as protegidas (fixo, manual ou com resumo) nunca saem por limite de quantidade */
const protegida = n => n.fixo || n.manual || (n.resumo && !n.auto);
let todas = [...novas, ...atuais].sort((a, b) => b.data.localeCompare(a.data));
let sobra = CFG.maxTotal - todas.filter(protegida).length;
todas = todas.filter(n => protegida(n) || (n.data >= limite && sobra-- > 0));

console.log(novas.length ? `Novas notícias (${novas.length}):\n` + novas.map(n => `  + [${n.tema}] ${n.titulo} (${n.fonte})`).join('\n') : 'Nenhuma notícia nova relevante.');
const mudou = JSON.stringify(todas) !== JSON.stringify(atuais);
if (mudou && !DRY) writeFileSync(NEWS_FILE, JSON.stringify(todas, null, 2) + '\n');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `mudou=${mudou && !DRY}\n`);
console.log(mudou ? (DRY ? '(simulação: nada gravado)' : 'content/noticias.json atualizado.') : 'Arquivo sem mudanças.');
