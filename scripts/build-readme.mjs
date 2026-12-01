#!/usr/bin/env node
// Gera README.md (PT) e README.en.md (EN) a partir de gusslab.com/perfil.json.
// Uso: node scripts/build-readme.mjs [--from arquivo.json] [--out dir]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

export const URL_PERFIL = 'https://gusslab.com/perfil.json';
export const MAJOR = 3;

const L = {
  pt: {
    months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    now: 'atual', year: ['ano', 'anos'], month: ['mês', 'meses'], and: 'e',
    other: 'English', site: 'Site',
    projects: 'Projetos', forWho: 'Para quem', stack: 'Stack', exp: 'Experiência',
    skills: 'Skills', learning: 'Estudando', edu: 'Formação', planned: 'previsão', done: 'concluído',
    langs: 'Idiomas', foot: 'Gerado a partir de',
    sell: ['## Por que falar comigo', '',
      '- **Do zero à produção:** levo a ideia até o sistema no ar, passando por produto, arquitetura, código e deploy.',
      '- **Penso como dono do produto:** começo pelo problema de quem usa e meço pelo que resolve, não pela tecnologia que usa.',
      '- **Dado seguro por padrão:** isolamento entre clientes (RLS, multi-tenant), dinheiro em centavos e trilha de auditoria.',
      '- **Automatizo o trabalho manual:** integrações por API, WhatsApp e IA (MCP) para tirar planilha e retrabalho do caminho.'],
    cta: '**Tem um projeto, uma vaga ou conhece alguém que precisa de um sistema assim?** [Fale comigo](mailto:contato@gusslab.com) ou veja tudo em [gusslab.com](https://gusslab.com).',
  },
  en: {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    now: 'present', year: ['year', 'years'], month: ['month', 'months'], and: 'and',
    other: 'Português', site: 'Site',
    projects: 'Projects', forWho: 'For whom', stack: 'Stack', exp: 'Experience',
    skills: 'Skills', learning: 'Learning', edu: 'Education', planned: 'expected', done: 'completed',
    langs: 'Languages', foot: 'Generated from',
    sell: ['## Why work with me', '',
      '- **Zero to production:** I take an idea to a live system, covering product, architecture, code and deploy.',
      "- **Product-owner mindset:** I start from the user's problem and measure by what it solves, not by the tech it uses.",
      '- **Safe data by default:** tenant isolation (RLS, multi-tenant), money in integer cents and audit trails.',
      '- **I automate manual work:** API integrations, WhatsApp and AI (MCP) that take spreadsheets and rework out of the way.'],
    cta: '**Have a project, a role, or know someone who needs a system like this?** [Talk to me](mailto:contato@gusslab.com) or see everything at [gusslab.com](https://gusslab.com).',
  },
};

const ym = (s) => { const [y, m] = s.split('-').map(Number); return y * 12 + (m - 1); };
const nowYm = (now) => now.getUTCFullYear() * 12 + now.getUTCMonth();

// Duração inclusiva em meses (jan->ago = 8 meses). end ausente/null = hoje.
export function months(start, end, now = new Date()) {
  return Math.max(1, (end ? ym(end) : nowYm(now)) - ym(start) + 1);
}

export function duration(start, end, lang = 'pt', now = new Date()) {
  const t = L[lang], n = months(start, end, now), y = Math.floor(n / 12), m = n % 12;
  const part = (v, w) => `${v} ${w[v === 1 ? 0 : 1]}`;
  if (!y) return part(m, t.month);
  return m ? `${part(y, t.year)} ${t.and} ${part(m, t.month)}` : part(y, t.year);
}

export function period(start, end, lang = 'pt') {
  const t = L[lang], f = (s) => `${t.months[+s.slice(5, 7) - 1]}/${s.slice(0, 4)}`;
  return `${f(start)} – ${end ? f(end) : t.now}`;
}

// end no futuro = previsão; mês corrente ou passado = concluído.
export const eduState = (end, lang = 'pt', now = new Date()) =>
  L[lang][end && ym(end) > nowYm(now) ? 'planned' : 'done'];

export function checkVersion(data) {
  const major = Number(String(data?.version).split('.')[0]);
  if (major !== MAJOR) throw new Error(`perfil.json version ${data?.version} não suportada (esperado major ${MAJOR}). README não alterado.`);
}

const esc = (s) => String(s).replace(/\|/g, '\\|');
const badge = (label, msg, color, href) =>
  `[![${label}](https://img.shields.io/badge/${encodeURIComponent(label)}-${encodeURIComponent(msg.replaceAll('-', '--'))}-${color}?style=flat-square)](${href})`;

export function render(data, lang = 'pt', now = new Date()) {
  const t = L[lang], p = data[lang], c = data.contact, o = [];
  const other = lang === 'pt' ? 'README.en.md' : 'README.md';
  o.push(`<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="${p.name} · gusslab.com" src="assets/banner-light.svg" width="100%">
</picture>`, '');
  o.push(`**${p.role}** · [${t.other}](${other})`, '', p.bio, '');
  o.push([
    badge(t.site, 'gusslab.com', '1558C9', c.site),
    badge('LinkedIn', 'perfil', '0A66C2', c.linkedin),
    badge('E-mail', c.email, '590907', `mailto:${c.email}`),
  ].join(' '), '');

  o.push(...t.sell, '');
  o.push(`## ${t.projects}`, '');
  for (const pr of p.projects) {
    const d = pr.details ?? {};
    o.push(`### ${pr.name} · ${pr.status}`, '', `**${d.hook ?? pr.summary}**`, '');
    if (d.audience) o.push(`*${t.forWho}:* ${d.audience}`, '');
    for (const x of (d.decisions ?? []).slice(0, 6)) o.push(`- **${x.title}**: ${x.why}`);
    if (d.decisions?.length) o.push('');
    if (d.stats?.length) o.push(d.stats.map((s) => `**${s.value}** ${s.label}`).join(' · '), '');
    if (pr.stack?.length) o.push(`<sub>${t.stack}: ${pr.stack.join(' · ')}</sub>`, '');
  }

  o.push(`## ${t.exp}`, '');
  for (const j of p.experience) {
    o.push(`**${j.role}** · ${j.org} (${j.kind})  `,
      `${period(j.start, j.end, lang)} · ${duration(j.start, j.end, lang, now)}`);
    if (j.stack?.length) o.push(`<sub>${j.stack.join(' · ')}</sub>`);
    o.push('');
  }

  o.push(`## ${t.skills}`, '', '| | |', '|---|---|');
  for (const [k, v] of Object.entries(p.skills)) o.push(`| **${esc(k)}** | ${v.join(' · ')} |`);
  if (p.learning?.length) o.push(`| **${t.learning}** | ${p.learning.join(' · ')} |`);
  o.push('');

  const e = p.education;
  o.push(`## ${t.edu}`, '', `**${e.course}** · ${e.school}  `,
    `${period(e.start, e.end, lang)} (${eduState(e.end, lang, now)})`, '');
  if (p.languages?.length) o.push(`**${t.langs}:** ${p.languages.map((l) => `${l.name}: ${l.level}`).join(' · ')}`, '');

  o.push(t.cta, '');
  o.push('---', `<sub>${t.foot} [gusslab.com/perfil.json](${c.site}/perfil.json)</sub>`, '');
  return o.join('\n');
}

async function load(from) {
  if (from) return JSON.parse(readFileSync(from, 'utf8'));
  const r = await fetch(URL_PERFIL);
  if (!r.ok) throw new Error(`fetch ${URL_PERFIL}: HTTP ${r.status}`);
  return r.json();
}

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const data = await load(arg('--from'));
    checkVersion(data);
    const out = arg('--out') ?? join(dirname(fileURLToPath(import.meta.url)), '..');
    writeFileSync(join(out, 'README.md'), render(data, 'pt'));
    writeFileSync(join(out, 'README.en.md'), render(data, 'en'));
    console.log('README.md + README.en.md gerados');
  } catch (e) {
    console.error(`ERRO: ${e.message}`);
    process.exit(1);
  }
}
