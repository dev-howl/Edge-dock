const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the renderer entry point ends at the HTML closing tag', () => {
  assert.match(html, /<\/html>\s*$/i, 'Content after the closing tag can be rendered as text');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0);
  for (const [, source] of scripts) new vm.Script(source);
});

test('a five-minute reminder fills its ring over those five minutes', () => {
  const source = html.match(/const reminderRingPercent=[\s\S]*?\n};/)[0];
  const context = vm.createContext({ reminder: { scheduledAt: 1000, dueAt: 301000 } });
  const percent = vm.runInContext(source + '\nreminderRingPercent(reminder, 151000)', context);
  assert.equal(percent, 50);
  assert.equal(vm.runInContext('reminderRingPercent(reminder, 301000)', context), 100);
});

test('empty and populated folders render panel contents with a drag control', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/i)[1];
  const panelSource = script.slice(script.indexOf('function panel()'), script.indexOf('let pingAudio;'));
  const dragSource = script.match(/^const dragButton=.*$/m)?.[0];
  assert.ok(dragSource, 'Drag control must be defined inside the renderer script');
  const folder = { id: 'projects', title: 'Projects' };
  const panel = { dataset: {}, contains: () => false, querySelector: () => null };
  const data = { notes: [], set: {} };
  const context = vm.createContext({
    $: () => panel,
    ui: { v: 'folder', fid: folder.id },
    D: data,
    fold: () => folder,
    document: { activeElement: null },
    setSurface: () => {},
    checklistProgress: () => ({ done: 0 }),
    folderToolsButton: () => '',
    folderNameControl: item => item.title,
    itemColorDot: () => '',
    ic: () => '',
    noteBodyEditor: note => note.body,
    noteRowContents: note => note.title,
    noteRing: () => '',
    pinButton: () => '',
    deletePreviewButton: () => '',
    esc: value => value,
  });
  const sectionHelpers = script.slice(script.indexOf('const hasChecklist='), script.indexOf('const folderProgress='));
  vm.runInContext(dragSource + '\n' + sectionHelpers + '\n' + panelSource, context);
  vm.runInContext('panel()', context);
  assert.match(panel.innerHTML, /Projects/);
  assert.match(panel.innerHTML, /Add a note or drag one/);
  assert.match(panel.innerHTML, /panel-drag/);
  data.notes.push({ id: 'draft', folder: folder.id, title: 'Draft', body: 'Draft body' });
  vm.runInContext('panel()', context);
  assert.match(panel.innerHTML, /folder-note-list/);
  assert.match(panel.innerHTML, /Draft body/);
  assert.doesNotMatch(panel.innerHTML, /data-preview-add/);
  data.notes[0].showChecklist = true;
  data.notes[0].items = [{ t: 'First task', d: false }];
  vm.runInContext('panel()', context);
  assert.match(panel.innerHTML, /First task/);
  assert.match(panel.innerHTML, /data-preview-add/);
  data.notes[0].showChecklist = false;
  vm.runInContext('panel()', context);
  assert.doesNotMatch(panel.innerHTML, /First task|data-preview-add/);
});
