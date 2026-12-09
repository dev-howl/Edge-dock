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
    esc: value => value,
  });
  vm.runInContext(dragSource + '\n' + panelSource, context);
  vm.runInContext('panel()', context);
  assert.match(panel.innerHTML, /Projects/);
  assert.match(panel.innerHTML, /Add a note or drag one/);
  assert.match(panel.innerHTML, /panel-drag/);
  data.notes.push({ id: 'draft', folder: folder.id, title: 'Draft', body: 'Draft body' });
  vm.runInContext('panel()', context);
  assert.match(panel.innerHTML, /folder-note-list/);
  assert.match(panel.innerHTML, /Draft body/);
});
