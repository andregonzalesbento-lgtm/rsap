#!/usr/bin/env node
/*
  Robô de notícias da RSAP.
  Lê os feeds de content/fontes-noticias.json, pontua cada notícia por termos trabalhistas,
  descarta as repetidas (mesmo assunto nos últimos dias) e coloca as novas no topo de content/noticias.json.
  A cada rodada ele também faz uma limpeza nas notícias automáticas que já estão no arquivo
  (tira as que não passam no filtro atual e as repetidas, e preenche fonte vazia).

  O que ele guarda de cada notícia: data, tema, manchete, fonte e link. O resumo fica vazio ("") até a revisão semanal.
  O que ele NUNCA mexe: notícias com "fixo": true, com "manual": true ou com resumo escrito (sem "auto": true).

  Uso:
    node tools/fetch-news.mjs                 -> busca nos feeds, limpa e grava
    node tools/fetch-news.mjs --so-limpar     -> só faz a limpeza, sem internet
    node tools/fetch-news.mjs --dry           -> mostra o que faria, sem gravar (combina com as outras opções)
    node tools/fetch-news.mjs --file a.xml    -> usa um arquivo XML local no lugar dos feeds (para teste)
  Variável NEWS_FILE troca o arquivo de notícias (para teste).
  Se nenhum feed responder, ainda faz a limpeza.
*/
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CFG = JSON.parse(readFileSync(join(ROOT, 'content/fontes-noticias.json'), 'utf8'));
const NEWS_FILE = process.env.NEWS_FILE || join(ROOT, 'content/noticias.json');
const DRY = process.argv.includes('--dry');
const SO_LIMPAR = process.argv.includes('--so-limpar');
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

/* Nome da fonte pelo endereço, quando o feed não informa */
const SITES = { 'agenciabrasil.ebc.com.br': 'Agência Brasil', 'agenciagov.ebc.com.br': 'Agência Gov', 'gov.br': 'Governo Federal', 'g1.globo.com': 'G1', 'oglobo.globo.com': 'O Globo', 'valor.globo.com': 'Valor Econômico', 'folha.uol.com.br': 'Folha de S.Paulo', 'estadao.com.br': 'Estadão', 'cnnbrasil.com.br': 'CNN Brasil', 'contabeis.com.br': 'Portal Contábeis', 'tst.jus.br': 'TST', 'stf.jus.br': 'STF', 'senado.leg.br': 'Senado', 'camara.leg.br': 'Câmara dos Deputados' };
function fontePeloLink(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    if (h.endsWith('news.google.com')) return '';
    const k = Object.keys(SITES).find(d => h === d || h.endsWith('.' + d));
    return k ? SITES[k] : h;
  } catch { return ''; }
}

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
    fonte = fonte || fontePeloLink(link.trim()) || nomeFeed.replace(/\s*\(.*\)$/, '');
    return { titulo, url: link.trim(), fonte, data: isNaN(d) ? null : d.toISOString().slice(0, 10), texto };
  }).filter(n => n.titulo && /^https?:\/\//.test(n.url) && n.data);
}

/* ---------- filtro, tema e repetição ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/* palavra inteira (evita "bet" casar com "alfabeto"); termos terminados em "-" valem como prefixo */
const has = (txt, w) => { const k = norm(w); const re = new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${k.endsWith('-') ? '' : '(?![a-z0-9])'}`); return re.test(txt); };
const textoDe = n => norm(n.titulo + ' ' + (n.texto || ''));
const pontos = n => { const t = textoDe(n); return CFG.fortes.filter(w => has(t, w)).length * 2 + CFG.fracos.filter(w => has(t, w)).length; };
const bloqueada = n => CFG.bloqueadas.some(w => has(textoDe(n), w));
/* a manchete precisa ter pelo menos 1 ponto sozinha; o texto do feed só soma (evita notícia que cita o tema de passagem) */
const relevante = n => !bloqueada(n) && pontos({ titulo: n.titulo }) >= 1 && pontos(n) >= CFG.pontosMinimos;
const temaDe = n => { const t = textoDe(n); for (const [tema, ws] of Object.entries(CFG.temas)) if (ws.some(w => has(t, w))) return tema; return CFG.temaPadrao; };
const chave = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();

/* Palavras que contam para comparar assuntos: sem acentos, sem palavras vazias, números juntos ("1.743" = "1743") */
const VAZIAS = new Set('a o as os de da do das dos e em no na nos nas um uma para por com sem que se ao aos sua seu suas seus mais menos ja nao sim como sobre entre ate apos pelo pela pelos pelas sera serao veja muda mudam novo nova novos novas diz dizem tem ter vai vao foi sao ser esta estao isso essa esse r rs br'.split(' '));
const palavras = s => new Set(norm(s).replace(/(\d)[.,](\d)/g, '$1$2').split(/[^a-z0-9%]+/).filter(w => w && !VAZIAS.has(w) && (w.length > 2 || /\d/.test(w))));
function parecidas(a, b) {
  const A = palavras(a), B = palavras(b);
  if (!A.size || !B.size) return false;
  let comum = 0; for (const w of A) if (B.has(w)) comum++;
  if (comum / Math.min(A.size, B.size) >= CFG.parecido) return true;
  /* mesmo número marcante (3+ dígitos, sem ser ano) e pelo menos mais 2 palavras em comum */
  const nums = [...A].filter(w => /^\d{3,}$/.test(w) && !/^20\d\d$/.test(w) && B.has(w));
  return nums.length > 0 && comum >= 3;
}
const perto = (d1, d2) => Math.abs(new Date(d1) - new Date(d2)) <= CFG.diasRepeticao * 864e5;
const protegida = n => !!(n.fixo || n.manual || (n.resumo && !n.auto));

/* ---------- limpeza das automáticas que já estão no arquivo ---------- */
function limpar(lista) {
  const removidas = [], ficam = [];
  /* da mais antiga para a mais nova: protegidas primeiro, assim a primeira de cada assunto fica */
  const ordem = [...lista].sort((a, b) => (protegida(b) - protegida(a)) || a.data.localeCompare(b.data));
  for (const n of ordem) {
    if (protegida(n)) { ficam.push(n); continue; }
    if (!relevante(n)) { removidas.push([n, 'fora do tema']); continue; }
    const igual = ficam.find(m => perto(m.data, n.data) && parecidas(m.titulo, n.titulo));
    if (igual) { removidas.push([n, `repete "${igual.titulo.slice(0, 50)}…"`]); continue; }
    if (!n.fonte) n.fonte = fontePeloLink(n.url) || 'Fonte não informada';
    n.tema = temaDe(n);
    ficam.push(n);
  }
  return { ficam, removidas };
}

/* ---------- busca ---------- */
async function baixar(feed) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(feed.url, { signal: ctrl.signal, headers: { 'user-agent': 'RSAP-noticias/1.1 (+site da RSAP Assessoria e Consultoria)', accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}

const original = readFileSync(NEWS_FILE, 'utf8');
const atuais = JSON.parse(original);
const { ficam, removidas } = limpar(atuais.map(n => ({ ...n })));
if (removidas.length) console.log(`Limpeza (${removidas.length}):\n` + removidas.map(([n, por]) => `  - ${n.titulo} (${por})`).join('\n'));

let candidatas = [];
if (!SO_LIMPAR) {
  if (LOCAL) candidatas = parseFeed(readFileSync(LOCAL, 'utf8'), 'Arquivo local');
  else for (const f of CFG.feeds) {
    try { const lista = parseFeed(await baixar(f), f.nome); candidatas.push(...lista); console.log(`✓ ${f.nome}: ${lista.length} itens`); }
    catch (e) { console.log(`✗ ${f.nome}: ${e.message} (seguindo sem ele)`); }
  }
}

const hojeISO = new Date().toISOString().slice(0, 10);
const limite = new Date(Date.now() - CFG.diasMax * 864e5).toISOString().slice(0, 10);
const vistas = new Set(atuais.flatMap(n => [n.url, chave(n.titulo)]));
const novas = [];
/* da mais antiga para a mais nova, para que a primeira notícia de cada assunto seja a que fica */
for (const n of candidatas.sort((a, b) => a.data.localeCompare(b.data))) {
  if (n.data < limite || n.data > hojeISO) continue;
  if (vistas.has(n.url) || vistas.has(chave(n.titulo))) continue;
  if (!relevante(n)) continue;
  if ([...ficam, ...novas].some(m => perto(m.data, n.data) && parecidas(m.titulo, n.titulo))) continue;
  vistas.add(n.url); vistas.add(chave(n.titulo));
  novas.push({ data: n.data, tema: temaDe(n), titulo: n.titulo.slice(0, 160), resumo: '', fonte: n.fonte.slice(0, 60), url: n.url, auto: true });
}
/* no máximo X novas por rodada: ficam as mais recentes */
novas.sort((a, b) => b.data.localeCompare(a.data)).splice(CFG.maxNovasPorDia);

/* Junta, ordena e corta: as protegidas nunca saem por limite de quantidade */
let todas = [...novas, ...ficam].sort((a, b) => b.data.localeCompare(a.data));
let sobra = CFG.maxTotal - todas.filter(protegida).length;
todas = todas.filter(n => protegida(n) || (n.data >= limite && sobra-- > 0));

console.log(novas.length ? `Novas notícias (${novas.length}):\n` + novas.map(n => `  + [${n.tema}] ${n.titulo} (${n.fonte})`).join('\n') : 'Nenhuma notícia nova relevante.');
const saida = JSON.stringify(todas, null, 2) + '\n';
const mudou = saida !== original;
if (mudou && !DRY) writeFileSync(NEWS_FILE, saida);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `mudou=${mudou && !DRY}\n`);
console.log(mudou ? (DRY ? '(simulação: nada gravado)' : 'Arquivo de notícias atualizado.') : 'Arquivo sem mudanças.');
