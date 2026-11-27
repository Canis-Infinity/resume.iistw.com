import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWorks, safeLink } from '../lib/works.mjs';
test('only explicitly selected works are shown and API ordering is preserved', () => {
  const items = [
    { _id: 'b', showOnResume: true, tags: '["React"]' },
    { _id: 'x', showOnResume: false },
    { _id: 'a', showOnResume: true },
    { _id: 'legacy' },
  ];
  assert.deepEqual(
    normalizeWorks(items).map((item) => item.id),
    ['b', 'a'],
  );
  assert.deepEqual(normalizeWorks(items)[0].tags, ['React']);
});
test('untrusted URLs and malformed tags do not become active content', () => {
  assert.equal(safeLink('javascript:alert(1)'), '');
  const [work] = normalizeWorks([
    {
      _id: 'a',
      showOnResume: true,
      tags: '{',
      cover: '//evil.test/a.png',
      link: {
        demo: 'javascript:alert(1)',
        github: 'https://github.com/Canis-Infinity',
        preview: 'https://example.com',
      },
    },
  ]);
  assert.equal(work.cover, '');
  assert.deepEqual(work.tags, []);
  assert.equal(work.links.length, 1);
});
