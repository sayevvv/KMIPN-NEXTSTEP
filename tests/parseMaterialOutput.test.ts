import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMaterialOutput, sanitizeReference } from '../app/api/roadmaps/[id]/prepare-materials/route';

test('parseMaterialOutput splits body and points correctly', () => {
  const input = `Body:\nNode.js adalah runtime JavaScript berbasis V8 yang memungkinkan eksekusi di sisi server.\n\nPoin:\n- Menyediakan event loop non-blocking.\n- Memanfaatkan ekosistem npm yang luas.\n- cocok untuk aplikasi realtime.`;
  const result = parseMaterialOutput(input);
  assert.equal(result.body.includes('Node.js'), true, 'body should include narrative text');
  assert.equal(result.points.length, 3, 'should extract three bullet points');
  assert.ok(result.points[0].startsWith('Menyediakan'), 'first point should be trimmed text');
});

test('sanitizeReference enforces title and https URL', () => {
  const valid = sanitizeReference({
    title: 'Dokumentasi Node.js',
    url: 'https://nodejs.org/en/docs',
    snippet: 'Dok resmi API Node.js',
  });
  assert.ok(valid, 'valid reference should remain');
  assert.equal(valid?.title, 'Dokumentasi Node.js');

  const invalid = sanitizeReference({ title: 'Blog', url: 'ftp://example.com/resource' });
  assert.equal(invalid, null, 'non-http URL should be rejected');
});
