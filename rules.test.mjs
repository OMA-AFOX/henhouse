// Run with: node --test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from './design/bots.mjs';
import { PLACES, play, raid } from './rules.js';

const SHY = { react: 0.24, spread: 0.06, tap: 0.9, eggs: 1, dog: 0.9, slip: 0.05 };

test('never moving ends at dawn with nothing', () => assert.equal(play(5, []), 0));
test('running straight in gets you caught', () => { for (let i = 1; i < 60; i++) { const s = raid(i); while (s.mode !== 'over') s.step(1); assert.ok(s.hens < 4); } });
test('every place can be got through, all the way round and on again', () => { let most = 0; for (let i = 0; i < 120; i++) most = Math.max(most, run(SHY, i).hens); assert.ok(most > PLACES.length); });
test('eggs never sit inside a bush, and there is always one to go for', () => { for (let i = 0; i < 300; i++) { const s = raid(i); assert.ok(s.eggs.length); for (const e of s.eggs) for (const c of s.covers) assert.ok(Math.abs(e.x - c) > 0.07); } });
