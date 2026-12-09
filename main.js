const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, screen, nativeImage, clipboard, nativeTheme, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('node:child_process');
const { startReminders } = require('./reminder-controller');
const { startUpdater } = require('./updater');
app.setName('noted.');
const dataDirectory = path.join(app.getPath('appData'), 'noted');
const previousDataDirectory = path.join(app.getPath('appData'), 'Edge Dock');
fs.mkdirSync(dataDirectory, { recursive: true });
for (const name of ['notes.json', 'reminders.json']) {
  try {
    fs.copyFileSync(path.join(previousDataDirectory, name), path.join(dataDirectory, name), fs.constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'EEXIST') throw error;
  }
}
app.setPath('userData', dataDirectory);
const primaryInstance = app.requestSingleInstanceLock();
if (!primaryInstance) app.quit();
let win, tray;
let dockEdge = "right";
let selectedDisplayId = "";
let hideAppIcon = true;
let alwaysOnTop = true;
const visibilityLabel = process.platform === 'darwin' ? 'Hide from macOS Dock' : 'Hide from Windows taskbar';
const file = () => path.join(app.getPath('userData'), 'notes.json');

function overlayBounds() {
  return activeDisplay().workArea;
}

function activeDisplay() {
  return screen.getAllDisplays().find(display => String(display.id) === selectedDisplayId)
    ?? screen.getPrimaryDisplay();
}

function displayOptions() {
  return {
    activeId: String(activeDisplay().id),
    displays: screen.getAllDisplays().map((display, index) => ({
      id: String(display.id),
      label: `${display.label || 'Display ' + (index + 1)} (${display.size.width} × ${display.size.height})`,
    })),
  };
}

function repositionOverlay() {
  if (!win || win.isDestroyed()) return;
  const previous = win.getBounds();
  const next = overlayBounds();
  win.setBounds(next);
  if (peekZone) {
    peekZone.left += next.x - previous.x;
    peekZone.right += next.x - previous.x;
    peekZone.top += next.y - previous.y;
    peekZone.bottom += next.y - previous.y;
  }
  win.webContents.send('displays-changed', displayOptions());
}

function applyAlwaysOnTop() {
  if (!win || win.isDestroyed()) return;
  if (alwaysOnTop) win.setAlwaysOnTop(true, 'floating');
  else win.setAlwaysOnTop(false);
}

function createWindow() {
  const settings = loadData()?.set;
  selectedDisplayId = String(settings?.displayId ?? "");
  const edge = settings?.edge;
  hideAppIcon = settings?.hideAppIcon !== false;
  alwaysOnTop = settings?.alwaysOnTop !== false;
  if (["left", "right", "top"].includes(edge)) dockEdge = edge;
  win = new BrowserWindow({
    ...overlayBounds(),
    icon: path.join(__dirname, 'assets/pin-and-ping.png'),
    title: 'noted.',
    frame: false, transparent: true, hasShadow: false, resizable: false,
    alwaysOnTop, skipTaskbar: hideAppIcon, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, spellcheck: false },
  });
  applyAlwaysOnTop();
  win.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => win.show());
}

function applyAppIconVisibility() {
  if (process.platform === 'win32') win.setSkipTaskbar(hideAppIcon);
  if (process.platform === 'darwin') {
    app.setActivationPolicy(hideAppIcon ? 'accessory' : 'regular');
  }
}

function createTray() {
  const image = name => nativeImage.createFromPath(path.join(__dirname, 'assets', name));
  const glyph = image('notedTemplate.png');
  if (process.platform === 'darwin') glyph.setTemplateImage(true);
  tray = new Tray(process.platform === 'win32' && nativeTheme.shouldUseDarkColors
    ? image('noted-tray-white.png') : glyph);
  if (process.platform !== 'win32') return;

  const whiteGlyph = image('noted-tray-white.png');
  let pendingUpdate;
  let revision = 0;
  function updateTrayTheme() {
    const current = ++revision;
    clearTimeout(pendingUpdate);
    pendingUpdate = setTimeout(() => {
      execFile('reg.exe', [
        'query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize',
        '/v', 'SystemUsesLightTheme',
      ], { windowsHide: true, timeout: 3000 }, (error, stdout) => {
        if (current !== revision || tray.isDestroyed()) return;
        const value = error ? undefined : stdout.match(/REG_DWORD\s+0x([\da-f]+)/i)?.[1];
        const darkTaskbar = value === undefined ? nativeTheme.shouldUseDarkColors : parseInt(value, 16) === 0;
        tray.setImage(darkTaskbar ? whiteGlyph : glyph);
      });
    }, 120);
  }
  win.hookWindowMessage(0x001a, updateTrayTheme); // WM_SETTINGCHANGE
  nativeTheme.on('updated', updateTrayTheme);
  updateTrayTheme();
}

function showCapture() { win.show(); win.focus(); win.webContents.send('capture'); }
app.on('second-instance', () => {
  if (!win || win.isDestroyed()) return;
  win.show();
  win.focus();
});

app.whenReady().then(() => {
  if (!primaryInstance) return;
  createWindow();
  applyAppIconVisibility();
  startReminders(() => win);
  startUpdater(() => win);
  screen.on("display-metrics-changed", repositionOverlay);
  screen.on("display-added", repositionOverlay);
  screen.on("display-removed", repositionOverlay);
  createTray();
  tray.setToolTip('noted.');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show dock', click: () => win.show() },
    { label: 'Quick capture', click: showCapture },
    { label: 'Reminders', click: () => { win.show(); win.focus(); win.webContents.send('open-reminders'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  globalShortcut.register('CommandOrControl+Shift+N', showCapture);
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    win.show();
    win.focus();
    win.webContents.send('open-search');
  });
});
function loadData() {
  let text;
  try { text = fs.readFileSync(file(), 'utf8'); } catch { return null; }
  try { return JSON.parse(text); } catch {
    // Never let a damaged file be overwritten by a fresh start: keep a copy first.
    try { fs.copyFileSync(file(), path.join(app.getPath('userData'), `notes.corrupt-${Date.now()}.json`)); } catch {}
    return null;
  }
}
ipcMain.handle('load', loadData);
ipcMain.handle('display-options', event => {
  if (event.sender === win?.webContents) return displayOptions();
});
ipcMain.handle('export-note', async (event, { format, title, content }) => {
  if (event.sender !== win?.webContents || !['md', 'txt', 'pdf'].includes(format)) return false;
  if (typeof title !== 'string' || typeof content !== 'string') return false;
  const filename = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 100).replace(/[. ]+$/, '') || 'Note';
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: `${filename}.${format}`,
    filters: [{ name: {md: 'Markdown', txt: 'Plain text', pdf: 'PDF'}[format], extensions: [format] }],
  });
  if (canceled || !filePath) return false;
  if (format !== 'pdf') {
    await fs.promises.writeFile(filePath, content, 'utf8');
    return true;
  }
  const escapeHtml = value => value.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);
  const printWindow = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try {
    const html = `<!doctype html><meta charset="utf-8"><style>body{font:12pt system-ui;color:#151515}main{white-space:pre-wrap;overflow-wrap:anywhere}</style><h1>${escapeHtml(title)}</h1><main>${escapeHtml(content)}</main>`;
    await printWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    await fs.promises.writeFile(filePath, await printWindow.webContents.printToPDF({ usePrinterDefaultPageSize: false }));
  } finally {
    printWindow.destroy();
  }
  return true;
});
ipcMain.handle('app-icon-visibility-label', () => visibilityLabel);
ipcMain.handle('read-clipboard-image', event => {
  if (event.sender !== win?.webContents) return null;
  const image = clipboard.readImage();
  return image.isEmpty() ? null : image.toPNG().toString('base64');
});
ipcMain.handle('copy-clipboard-image', (event, source) => {
  if (event.sender !== win?.webContents || typeof source !== 'string' || !source.startsWith('data:image/png;base64,')) return false;
  const image = nativeImage.createFromDataURL(source);
  if (image.isEmpty()) return false;
  clipboard.writeImage(image);
  return true;
});
ipcMain.on('edge', (event, edge) => {
  if (event.sender !== win?.webContents || !["left", "right", "top"].includes(edge) || dockEdge === edge) return;
  dockEdge = edge;
  repositionOverlay();
});
ipcMain.on('save', (event, d) => {
  if (event.sender !== win?.webContents) return;
  // Write to a temporary file and rename, so a crash can never leave half a file behind.
  const target = file(), temporary = target + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(d));
  fs.renameSync(temporary, target);
  const displayId = String(d.set?.displayId ?? "");
  if (displayId !== selectedDisplayId) {
    selectedDisplayId = displayId;
    repositionOverlay();
  }
  const onTop = d.set?.alwaysOnTop !== false;
  if (onTop !== alwaysOnTop) {
    alwaysOnTop = onTop;
    applyAlwaysOnTop();
  }
  const hide = d.set?.hideAppIcon !== false;
  if (hide === hideAppIcon) return;
  hideAppIcon = hide;
  applyAppIconVisibility();
});
// While the dock is tucked away (peek mode) the overlay ignores the mouse completely, so the
// page receives no events and idles. The cursor is watched here instead, at a low rate, and
// hovering the handle wakes the dock whichever app has focus.
let peekZone = null, peekPoll = null;
function stopPeekWatch() {
  clearInterval(peekPoll);
  peekPoll = null;
  peekZone = null;
}
function watchPeek(zone) {
  stopPeekWatch();
  if (!zone || !win || win.isDestroyed()) {
    return;
  }
  const bounds = win.getBounds(), grow = 8;
  peekZone = { left: bounds.x + zone.x - grow, top: bounds.y + zone.y - grow, right: bounds.x + zone.x + zone.width + grow, bottom: bounds.y + zone.y + zone.height + grow };
  win.setIgnoreMouseEvents(true);
  peekPoll = setInterval(() => {
    if (!win || win.isDestroyed()) return stopPeekWatch();
    const p = screen.getCursorScreenPoint(), z = peekZone;
    if (!z || p.x < z.left || p.x > z.right || p.y < z.top || p.y > z.bottom) return;
    stopPeekWatch();
    win.setIgnoreMouseEvents(false);
    win.webContents.send('peek-wake');
  }, 120);
}
ipcMain.on('peek-zone', (event, zone) => {
  if (event.sender !== win?.webContents) return;
  const valid = zone && [zone.x, zone.y, zone.width, zone.height].every(Number.isFinite);
  watchPeek(valid ? zone : null);
});
ipcMain.on('ignore', (_, v) => { if (win && !peekPoll) win.setIgnoreMouseEvents(v, { forward: true }); });
ipcMain.on('login', (_, v) => app.setLoginItemSettings({ openAtLogin: !!v }));
ipcMain.on('hide', () => process.platform === 'darwin' && win.blur());
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', (e) => e.preventDefault());
