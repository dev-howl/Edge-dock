const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const SNOOZE_MS = 15 * 60_000;
const LATE_ALERT_MS = 60_000;
const DELETED_RETENTION_MS = 30 * 24 * 60 * 60_000;
const DEFAULTS = {
  notify: true, sound: true, allDisplays: true,
  morning: true, morningTime: '08:00',
  week: true, weekTime: '08:00',
  evening: true, eveningTime: '20:00',
};

function localDay(date) {
  return [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
}

const validTime = at => Number.isFinite(at) && Math.abs(at) <= 8e15;
const alarmTimes = item => [item.dueAt, ...item.alarms];
const repeatModes = ['none', 'weekdays', 'weekly', 'monthly'];

function nextOccurrence(item, now) {
  const date = new Date(item.dueAt);
  const current = new Date(now);
  const day = item.repeatDay ?? date.getDate();
  if (item.repeat === 'monthly') {
    const months = (current.getFullYear() - date.getFullYear()) * 12 + current.getMonth() - date.getMonth();
    if (months > 1) {
      date.setDate(1);
      date.setMonth(date.getMonth() + months - 1);
    }
  } else {
    const period = item.repeat === 'weekly' ? 7 : 1;
    const elapsed = Math.floor((now - item.dueAt) / (period * 86_400_000));
    if (elapsed > 1) date.setDate(date.getDate() + (elapsed - 1) * period);
  }
  do {
    if (item.repeat === 'monthly') {
      date.setDate(1);
      date.setMonth(date.getMonth() + 1);
      const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      date.setDate(Math.min(last, day));
    } else {
      date.setDate(date.getDate() + (item.repeat === 'weekly' ? 7 : 1));
    }
  } while (+date <= now || item.repeat === 'weekdays' && [0, 6].includes(date.getDay()));
  return +date;
}

function recentSchedules(now, settings = DEFAULTS) {
  const today = new Date(now);
  const setTime = (date, time) => {
    const [hour, minute] = time.split(':').map(Number);
    date.setHours(hour, minute, 0, 0);
  };
  const latestDaily = time => {
    const date = new Date(today);
    setTime(date, time);
    if (+date > now) date.setDate(date.getDate() - 1);
    return +date;
  };
  const monday = new Date(today);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  setTime(monday, settings.weekTime);
  if (+monday > now) monday.setDate(monday.getDate() - 7);
  return [
    { kind: 'week', at: +monday },
    { kind: 'morning', at: latestDaily(settings.morningTime) },
    { kind: 'evening', at: latestDaily(settings.eveningTime) },
  ].filter(schedule => settings[schedule.kind]).sort((a, b) => a.at - b.at);
}

class Reminders {
  constructor(file, now = Date.now()) {
    this.file = file;
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!Array.isArray(saved.items) || !Array.isArray(saved.queue) || !Number.isFinite(saved.checkedAt)) {
        throw new Error('Invalid reminders file');
      }
      this.state = saved;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      this.state = { items: [], queue: [], checkedAt: now };
    }
    this.state.preferences = { ...DEFAULTS, ...this.state.preferences };
    this.state.reportDays ??= {};
    for (const item of this.state.items) {
      item.alarms ??= [];
      if (item.color === '#fa5368') delete item.color; // old default red
      item.notifiedTimes ??= item.notifiedFor === item.dueAt || validTime(item.snoozedUntil) ? [item.dueAt] : [];
      item.snoozes ??= validTime(item.snoozedUntil) && item.snoozedUntil !== item.notifiedFor
        ? [{ at: item.snoozedUntil, origin: item.dueAt }]
        : [];
      delete item.notifiedFor;
      delete item.snoozedUntil;
    }
    for (const alert of this.state.queue) {
      if (alert.kind !== 'due' || alert.origin !== undefined) continue;
      const item = this.state.items.find(record => record.id === alert.reminderId);
      if (item) {
        alert.origin = item.dueAt;
        alert.snoozed = alert.at !== item.dueAt;
      }
    }
  }

  persist() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.state, null, 2));
    fs.renameSync(this.file + '.tmp', this.file);
  }

  list(includePaused = false) {
    return this.state.items.filter(item => !item.deletedAt && (includePaused || !item.paused)).sort((a, b) => Boolean(a.completedAt) - Boolean(b.completedAt) || a.dueAt - b.dueAt);
  }

  deleted() { return this.state.items.filter(item => item.deletedAt && !item.deletedWithNote); }

  expireDeleted(now) {
    const count = this.state.items.length;
    this.state.items = this.state.items.filter(item => !item.deletedAt || item.deletedAt + DELETED_RETENTION_MS > now);
    return this.state.items.length !== count;
  }

  preferences() { return this.state.preferences; }

  preference(key, value) {
    if (!Object.hasOwn(DEFAULTS, key)) return;
    if (typeof DEFAULTS[key] === 'boolean' && typeof value !== 'boolean') return;
    if (typeof DEFAULTS[key] === 'string' &&
      (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))) return;
    this.state.preferences[key] = value;
    if (['morning', 'week', 'evening'].includes(key) && value === false) {
      this.state.queue = this.state.queue.filter(alert => alert.kind !== key);
    }
    this.persist();
  }

  save(input) {
    const title = typeof input?.title === 'string' ? input.title.trim() : '';
    if (!title || title.length > 120 || !validTime(input.dueAt)) {
      throw new Error('Enter a name and a valid date and time.');
    }
    let item = input.id ? this.state.items.find(record => record.id === input.id) : null;
    if (input.id && !item) throw new Error('This reminder no longer exists.');
    const alarms = input.alarms ?? item?.alarms ?? [];
    if (!Array.isArray(alarms) || !alarms.every(validTime)) throw new Error('Enter a date and time for each alarm.');
    const extra = [...new Set(alarms)].filter(at => at !== input.dueAt).sort((a,b) => a-b);
    if (!item) {
      item = { id: randomUUID(), completedAt: null, alarms: [], notifiedTimes: [], snoozes: [] };
      this.state.items.push(item);
    }
    const previous = alarmTimes(item);
    if (item.dueAt !== input.dueAt) {
      item.repeatDay = new Date(input.dueAt).getDate();
      item.scheduledAt = Date.now();
    }
    if (repeatModes.includes(input.repeat)) item.repeat = input.repeat;
    Object.assign(item, { title, details: String(input.details ?? '').slice(0, 2000), dueAt: input.dueAt, alarms: extra });
    if (/^#[0-9a-f]{6}$/i.test(input.color)) item.color = input.color;
    if (typeof input.icon === 'string' && /^[a-z0-9-]{1,40}$/.test(input.icon)) item.icon = input.icon;
    const active = new Set(alarmTimes(item));
    item.notifiedTimes = item.notifiedTimes.filter(at => active.has(at));
    item.snoozes = item.snoozes.filter(entry => active.has(entry.origin));
    this.state.queue = this.state.queue.filter(alert =>
      alert.reminderId !== item.id || active.has(alert.origin ?? alert.at));
    if (previous.some(at => !active.has(at))) {
      for (const alert of this.state.queue) {
        if (alert.kind === 'catchup') alert.reminderIds = alert.reminderIds.filter(id => id !== item.id || item.notifiedTimes.some(at => at <= alert.at));
      }
    }
    this.persist();
    return item;
  }

  change(id, action, now = Date.now()) {
    if (action === 'purge-deleted') {
      this.state.items = this.state.items.filter(record => !record.deletedAt);
      this.state.queue = this.state.queue.filter(alert => this.rows(alert).length);
      this.persist();
      return;
    }
    const expired = this.expireDeleted(now);
    const item = this.state.items.find(record => record.id === id);
    if (item && !item.deletedAt && ['pause', 'resume'].includes(action)) {
      if (action === 'resume' && !item.completedAt && item.dueAt <= now) {
        throw new Error('Choose a future date and time to resume this reminder.');
      }
      const seriesId = item.seriesId ?? item.id;
      for (const occurrence of this.state.items) {
        if (occurrence.deletedAt || (occurrence.seriesId ?? occurrence.id) !== seriesId) continue;
        occurrence.paused = action === 'pause';
        occurrence.snoozes = [];
        if (!occurrence.paused) {
          occurrence.notifiedTimes = [...new Set([...occurrence.notifiedTimes, ...alarmTimes(occurrence).filter(at => at <= now)])];
        }
      }
      this.state.queue = this.state.queue.filter(alert => this.rows(alert).length);
      this.persist();
      return;
    }
    if (!item || !['complete', 'delete', 'delete-with-note', 'restore', 'restore-with-note'].includes(action)) {
      if (expired) this.persist();
      return;
    }
    if (action === 'delete-with-note' || action === 'restore-with-note') {
      const seriesId = item.seriesId ?? item.id;
      for (const occurrence of this.state.items.filter(record => (record.seriesId ?? record.id) === seriesId)) {
        if (action === 'delete-with-note' && !occurrence.deletedAt) {
          occurrence.deletedAt = now;
          occurrence.deletedWithNote = true;
        } else if (action === 'restore-with-note' && occurrence.deletedWithNote) {
          delete occurrence.deletedAt;
          delete occurrence.deletedWithNote;
        }
      }
    } else if (action === 'restore') {
      delete item.deletedAt;
      delete item.deletedWithNote;
    } else if (action === 'complete' && !item.deletedAt) {
      this.advance(item, now);
      item.completedAt = now;
    } else if (action !== 'complete' && !item.deletedAt) {
      item.deletedAt = now;
    }
    this.state.queue = this.state.queue.filter(alert => this.rows(alert).length);
    this.persist();
  }

  advance(item, now) {
    if (item.nextOccurrenceId || !item.repeat || item.repeat === 'none') return false;
    const dueAt = nextOccurrence(item, now);
    if (!validTime(dueAt)) return false;
    const id = randomUUID();
    item.nextOccurrenceId = id;
    this.state.items.push({
      ...item, id, dueAt, scheduledAt: now, completedAt: null, nextOccurrenceId: undefined, seriesId: item.seriesId ?? item.id,
      alarms: item.alarms.map(at => dueAt + (at - item.dueAt)),
      notifiedTimes: [], snoozes: [],
    });
    return true;
  }

  rows(alert) {
    const pending = this.list().filter(item => !item.completedAt);
    if (alert.kind === 'due') return pending.filter(item => item.id === alert.reminderId);
    if (alert.kind === 'catchup') return pending.filter(item => alert.reminderIds.includes(item.id));
    if (alert.kind === 'week') return pending;
    const start = new Date(alert.at);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return pending.filter(item => item.dueAt >= +start && item.dueAt < +end
      && (alert.kind !== 'evening' || item.dueAt <= alert.at));
  }

  tick(now = Date.now()) {
    const { queue, checkedAt } = this.state;
    const preferences = this.preferences();
    let changed = this.expireDeleted(now);
    if (!preferences.notify) {
      if (changed) this.persist();
      return changed;
    }
    for (const item of this.list()) {
      if (!item.completedAt && item.dueAt <= now && this.advance(item, now)) changed = true;
    }
    for (const schedule of recentSchedules(now, preferences)) {
      const day = localDay(new Date(schedule.at));
      if (schedule.at > checkedAt && this.state.reportDays[schedule.kind] !== day
        && this.rows(schedule).length) {
        queue.push({ ...schedule, id: randomUUID() });
        this.state.reportDays[schedule.kind] = day;
        changed = true;
      }
    }
    const missed = new Set();
    const due = [];
    for (const item of this.list()) {
      if (item.completedAt) continue;
      const scheduled = alarmTimes(item).filter(at => at <= now && !item.notifiedTimes.includes(at));
      item.notifiedTimes.push(...scheduled);
      const snoozed = item.snoozes.filter(entry => entry.at <= now);
      item.snoozes = item.snoozes.filter(entry => entry.at > now);
      for (const entry of [
        ...scheduled.map(at => ({ at, origin: at, snoozed: false })),
        ...snoozed.map(entry => ({ ...entry, snoozed: true })),
      ]) {
        if (now - entry.at >= LATE_ALERT_MS) missed.add(item.id);
        else due.push({ ...entry, id: randomUUID(), kind: 'due', reminderId: item.id });
        changed = true;
      }
    }
    queue.push(...due.sort((a,b) => a.at-b.at));
    if (missed.size) queue.push({ id: randomUUID(), kind: 'catchup', at: now, reminderIds: [...missed] });
    // Persist a periodic checkpoint, and never rewind it if the clock changes.
    if (now > checkedAt && (changed || now - checkedAt >= 60_000)) {
      this.state.checkedAt = now;
      changed = true;
    }
    if (changed) this.persist();
    return changed;
  }

  // When the next alarm, snooze or daily/weekly summary is due, so the app can sleep until then.
  nextWakeAt(now = Date.now()) {
    const preferences = this.preferences();
    const times = this.state.items.filter(item => item.deletedAt).map(item => item.deletedAt + DELETED_RETENTION_MS);
    if (!preferences.notify) return times.length ? Math.min(...times) : null;
    for (const item of this.list()) {
      if (item.completedAt) continue;
      for (const at of alarmTimes(item)) if (validTime(at) && at > now && !item.notifiedTimes.includes(at)) times.push(at);
      for (const entry of item.snoozes) if (entry.at > now) times.push(entry.at);
    }
    for (const schedule of recentSchedules(now, preferences)) {
      times.push(schedule.at + (schedule.kind === 'week' ? 7 : 1) * 86_400_000);
    }
    return times.length ? Math.min(...times) : null;
  }

  next() {
    if (!this.preferences().notify) return null;
    for (const alert of this.state.queue) {
      const items = this.rows(alert);
      if (items.length) return { ...alert, items };
    }
    return null;
  }

  answer(id, action, itemId, now = Date.now()) {
    const alert = this.next();
    if (!alert || alert.id !== id) return;
    const [first] = alert.items;
    const batch = alert.kind === 'evening' || alert.kind === 'catchup';
    let dismiss = false;
    if (action === 'close') dismiss = true;
    else if (alert.kind === 'due' && action === 'snooze') {
      const at = now + SNOOZE_MS, origin = alert.origin ?? first.dueAt;
      if (!first.snoozes.some(entry => entry.at === at && entry.origin === origin)) first.snoozes.push({ at, origin });
      dismiss = true;
    } else if (alert.kind === 'due' && action === 'complete') {
      this.advance(first, now);
      first.completedAt = now;
      dismiss = true;
    } else if (batch && action === 'complete-all') {
      for (const item of alert.items) { this.advance(item, now); item.completedAt = now; }
      dismiss = true;
    } else if (batch && action === 'complete-item') {
      const item = alert.items.find(record => record.id === itemId);
      if (!item) return;
      this.advance(item, now);
      item.completedAt = now;
      dismiss = this.rows(alert).length === 0;
    } else return;
    this.state.queue = this.state.queue.filter(entry => (!dismiss || entry.id !== id) && this.rows(entry).length);
    this.persist();
  }
}

module.exports = { Reminders, recentSchedules };
