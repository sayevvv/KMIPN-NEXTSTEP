import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractKeywordSeeds } from '../lib/quizServer';

test('extractKeywordSeeds collects unique trimmed seeds and hints', () => {
  const materials = [
    {
      title: 'Mengenal Event Loop',
      points: ['Event loop: mekanisme eksekusi asynchronous', 'Callback Queue - antrean tugas siap dijalankan'],
    },
    {
      title: 'Modul dan NPM',
      points: ['Package.json - metadata project', 'Dependency Management'],
    },
    {
      title: 'Mengenal Event Loop', // duplicate title should be deduped
      points: [],
    },
  ];

  const { seeds, contextHints } = extractKeywordSeeds(materials);
  assert.ok(seeds.includes('Mengenal Event Loop'), 'should keep first title as seed');
  assert.ok(seeds.includes('Modul dan NPM'), 'should include second title');
  assert.equal(seeds.filter((s) => s === 'Mengenal Event Loop').length, 1, 'duplicate titles should not repeat');
  assert.ok(seeds.some((s) => s.startsWith('Event loop')), 'should include point-derived keyword');
  assert.ok(contextHints.length >= 2, 'should produce descriptive hints');
});
