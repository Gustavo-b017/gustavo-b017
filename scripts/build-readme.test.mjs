import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duration, period, eduState, checkVersion, render } from './build-readme.mjs';

const now = new Date('2026-12-15T00:00:00Z');

test('duração derivada de start/end (inclusiva)', () => {
  assert.equal(duration('2026-02', '2026-08', 'pt', now), '7 meses');
  assert.equal(duration('2024-07', '2024-10', 'en', now), '4 months');
  assert.equal(duration('2023-01', '2024-03', 'pt', now), '1 ano e 3 meses');
});

test('end ausente/null = atual', () => {
  assert.equal(duration('2026-01', null, 'pt', now), '1 ano');
  assert.equal(duration('2026-01', undefined, 'pt', new Date('2027-02-01T00:00:00Z')), '1 ano e 2 meses');
  assert.equal(period('2026-01', null, 'pt'), 'jan/2026 – atual');
});

test('formação: previsão vs concluído', () => {
  assert.equal(eduState('2027-07', 'pt', now), 'previsão');
  assert.equal(eduState('2026-06', 'pt', now), 'concluído');
});

test('recusa outra versão', () => {
  assert.throws(() => checkVersion({ version: 4 }), /não suportada/);
  assert.throws(() => checkVersion({}), /não suportada/);
  assert.doesNotThrow(() => checkVersion({ version: 3 }));
});

test('render tolera campos opcionais ausentes e ignora chaves novas', () => {
  const p = { name: 'N', role: 'R', bio: 'B', skills: {}, learning: [], languages: [], extra: 1,
    projects: [{ name: 'P', status: 'S', summary: 'sum', details: {}, novo: 1 }],
    experience: [{ role: 'r', org: 'o', kind: 'k', start: '2026-01', end: null }],
    education: { course: 'c', school: 's', start: '2023-08', end: '2027-07' } };
  const md = render({ contact: { site: 'https://x', email: 'e@x', linkedin: 'l' }, pt: p }, 'pt', now);
  assert.match(md, /### P · S/);
  assert.doesNotMatch(md, /Para quem/);
});
