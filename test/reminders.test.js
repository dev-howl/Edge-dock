const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Reminders } = require('../reminders');

const store = () => new Reminders(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'noted-')), 'reminders.json'));

test('paused reminders preserve their schedule and require a future due date to resume', () => {
  const reminders = store();
  const now = Date.now();
  const dueAt = now + 60_000;
  const item = reminders.save({ title: 'Paused', dueAt });
  reminders.change(item.id, 'pause', now);
  assert.deepEqual(reminders.list(), []);
  assert.equal(new Reminders(reminders.file).list(true)[0].dueAt, dueAt);
  assert.throws(() => reminders.change(item.id, 'resume', dueAt), /future date/);
  reminders.change(item.id, 'resume', now);
  assert.equal(reminders.list()[0].dueAt, dueAt);
});

test('deleted reminders expire after 30 days with notifications disabled', () => {
  const reminders = store();
  const now = Date.now();
  const item = reminders.save({ title: 'Deleted', dueAt: now });
  reminders.change(item.id, 'delete', now);
  reminders.preference('notify', false);
  const expiry = now + 30 * 24 * 60 * 60_000;
  assert.equal(reminders.nextWakeAt(now), expiry);
  reminders.tick(expiry - 1);
  assert.equal(reminders.deleted().length, 1);
  reminders.tick(expiry);
  reminders.change(item.id, 'restore', expiry);
  assert.deepEqual(reminders.list(), []);
  assert.deepEqual(new Reminders(reminders.file).deleted(), []);
});

test('nextWakeAt returns the earliest upcoming alarm so the app can sleep until then', () => {
  const reminders = store();
  const now = Date.now();
  reminders.preference('morning', false);
  reminders.preference('evening', false);
  reminders.preference('week', false);
  assert.equal(reminders.nextWakeAt(now), null);
  reminders.save({ title: 'Later', dueAt: now + 3_600_000, alarms: [] });
  reminders.save({ title: 'Soon', dueAt: now + 120_000, alarms: [now + 60_000] });
  assert.equal(reminders.nextWakeAt(now), now + 60_000);
});

test('nextWakeAt is null when notifications are off', () => {
  const reminders = store();
  reminders.save({ title: 'Quiet', dueAt: Date.now() + 60_000, alarms: [] });
  reminders.preference('notify', false);
  assert.equal(reminders.nextWakeAt(), null);
});

test('recurrence keeps snooze and completion on the original occurrence', () => {
  const reminders = store();
  for (const key of ['morning', 'evening', 'week']) reminders.preference(key, false);
  const friday = +new Date(2027, 0, 8, 9);
  const item = reminders.save({ title: 'Check in', repeat: 'weekdays', dueAt: friday });
  reminders.tick(friday);
  const monday = reminders.list().find(entry => entry.id !== item.id);
  assert.equal(monday.dueAt, +new Date(2027, 0, 11, 9));
  reminders.answer(reminders.next().id, 'snooze', null, friday);
  assert.equal(monday.snoozes.length, 0);
  reminders.tick(friday + 15 * 60_000);
  reminders.answer(reminders.next().id, 'complete', null, friday + 15 * 60_000);
  assert.equal(monday.completedAt, null);
  assert.equal(reminders.list().length, 2);
});

test('monthly recurrence restores the original day after a shorter month', () => {
  const reminders = store();
  const january = +new Date(2027, 0, 31, 9);
  const item = reminders.save({ title: 'Month end', repeat: 'monthly', dueAt: january });
  reminders.change(item.id, 'complete', january);
  const february = reminders.list()[0];
  assert.equal(february.dueAt, +new Date(2027, 1, 28, 9));
  reminders.change(february.id, 'complete', february.dueAt);
  assert.equal(reminders.list()[0].dueAt, +new Date(2027, 2, 31, 9));
});

test('restoring a note restores its reminder series and preserves its schedule', () => {
  const reminders = store();
  const now = Date.now();
  const item = reminders.save({ title: 'Review', dueAt: now, repeat: 'weekly', alarms: [now + 60_000] });
  reminders.tick(now);
  reminders.change(item.id, 'delete-with-note');
  assert.deepEqual(reminders.list(), []);
  assert.deepEqual(reminders.deleted(), []);
  reminders.change(item.id, 'restore-with-note');
  assert.equal(reminders.list().length, 2);
  assert.deepEqual(reminders.list()[0].alarms, [now + 60_000]);
  assert.equal(reminders.list()[0].repeat, 'weekly');
});
