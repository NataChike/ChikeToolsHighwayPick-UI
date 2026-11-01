import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const source = readFileSync(new URL('../src/api/search-level.ts', import.meta.url), 'utf8');
const code = stripTypeScriptTypes(source);
const { SEARCH_LEVELS, nextSearchLevel, refinementRequest, searchLevelLabel } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

const result = { origin: { lat: 35.7, lng: 139.8 }, destination: { lat: 36.5, lng: 140 }, search_level: 'standard' };
test('four user-facing levels progress in order and stop at all', () => {
  assert.deepEqual(SEARCH_LEVELS.map(x => x.value), ['fast', 'standard', 'detailed', 'all']);
  assert.equal(nextSearchLevel('fast'), 'standard');
  assert.equal(nextSearchLevel('standard'), 'detailed');
  assert.equal(nextSearchLevel('detailed'), 'all');
  assert.equal(nextSearchLevel('all'), null);
  assert.equal(searchLevelLabel('standard'), '標準');
});
test('refinement reuses successful coordinates and original address labels', () => {
  const previous = { origin: '東京駅', destination: '宇都宮駅', search_level: 'standard', origin_lat: 1, origin_lng: 2 };
  assert.deepEqual(refinementRequest(previous, result), {
    origin: '東京駅', destination: '宇都宮駅', search_level: 'detailed',
    origin_lat: 35.7, origin_lng: 139.8, destination_lat: 36.5, destination_lng: 140,
  });
  assert.equal(previous.origin_lat, 1);
});
test('legacy result without metadata still refines from submitted level', () => {
  assert.equal(refinementRequest({ origin: 'a', destination: 'b', search_level: 'fast' },
    { ...result, search_level: undefined }).search_level, 'standard');
});
test('maximum search has no further refinement request', () => {
  assert.equal(refinementRequest({ origin: 'a', destination: 'b' }, { ...result, search_level: 'all' }), null);
});
test('form renders accessible four-way choice with standard selected and busy state disabled', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { default: RouteForm } = await vite.ssrLoadModule('/src/components/layout/route_form/RouteForm.tsx');
    const props = { loading: false, onSubmit() {}, searchLevel: 'standard', onSearchLevelChange() {} };
    const html = renderToStaticMarkup(React.createElement(RouteForm, props));
    assert.equal((html.match(/name="search-level"/g) ?? []).length, 4);
    assert.match(html, /検索の詳しさ/);
    assert.match(html, /checked=""[^>]*value="standard"|value="standard"[^>]*checked=""/);
    assert.match(html, /aria-describedby="search-level-help"/);
    assert.match(html, /お得なルートを見つけやすく/);
    const busy = renderToStaticMarkup(React.createElement(RouteForm, { ...props, loading: true }));
    assert.match(busy, /<fieldset[^>]*disabled/);
    assert.match(busy, /コース検索中/);
  } finally { await vite.close(); }
});
