import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initialInbox, parseInboxState, pilotInboxItems, visibleInbox, unreadInbox,
  markInboxRead, markAllInboxRead, toggleInboxCategory,
} from './model.ts';

test('the three bundled notices are shown newest-first and initially unread', () => {
  const state = initialInbox();
  assert.equal(unreadInbox(state), 3);
  assert.deepEqual(visibleInbox(state).map(x => x.date), ['2026-12-06', '2026-12-04', '2026-11-26']);
  assert.equal(pilotInboxItems[0].action.kind, 'guide');
  for (const item of pilotInboxItems.filter(x => x.action.kind === 'external')) {
    const url = new URL(item.action.url);
    assert.equal(url.origin, 'https://tobixfuoye.com.ng');
    assert.equal(url.pathname, '/news');
  }
});

test('opening and marking read is idempotent and immutable', () => {
  const before = initialInbox();
  const id = pilotInboxItems[0].id;
  const read = markInboxRead(before, id);
  assert.equal(unreadInbox(before), 3);
  assert.equal(unreadInbox(read), 2);
  assert.deepEqual(read.readIds, [id]);
  assert.equal(markInboxRead(read, id), read);
  assert.equal(markInboxRead(read, 'not-a-real-id'), read);
});

test('turning off a category affects feed and count but preserves its read history', () => {
  const opened = markInboxRead(initialInbox(), pilotInboxItems[1].id);
  const paused = toggleInboxCategory(opened, 'school');
  assert.equal(visibleInbox(paused).length, 1);
  assert.equal(unreadInbox(paused), 1);
  const allRead = markAllInboxRead(paused);
  assert.equal(unreadInbox(allRead), 0);
  const resumed = toggleInboxCategory(allRead, 'school');
  assert.equal(visibleInbox(resumed).length, 3);
  assert.equal(unreadInbox(resumed), 1);
  assert.equal(unreadInbox(markAllInboxRead(resumed)), 0);
});

test('everyone can pause every category and retain their local preference on reopen', () => {
  const paused = ['exams', 'school', 'study'].reduce(toggleInboxCategory, initialInbox());
  assert.deepEqual(visibleInbox(paused), []);
  assert.equal(unreadInbox(paused), 0);
  assert.deepEqual(parseInboxState(JSON.stringify(paused)), paused);
});

test('storage validates versions, categories, read IDs and malformed JSON', () => {
  for (const value of [null, {}, '{broken', [], 12, JSON.stringify({ version: 2 })]) {
    assert.deepEqual(parseInboxState(value), initialInbox());
  }

  const known = pilotInboxItems[0].id;
  assert.deepEqual(parseInboxState({
    version: 1,
    readIds: [null, known, 12, 'wrong', known],
    categories: { school: false, study: 'yes', noSuchCategory: true },
  }), { version: 1, categories: { exams: true, school: false, study: true }, readIds: [known] });
});
