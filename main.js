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
  if (alwaysOnTop || win.isFocused()) raiseOverlay();
  for (const zone of pointerZones) {
    zone.left += next.x - previous.x;
    zone.right += next.x - previous.x;
    zone.top += next.y - previous.y;
    zone.bottom += next.y - previous.y;
  }
  win.webContents.send('displays-changed', displayOptions());
}

// 'screen-saver' keeps the dock above ordinary topmost windows (and full-screen apps on macOS);
// reminder alerts use the same level and, being created later, still sit above it.
const TOP_LEVEL = 'screen-saver';

function applyAlwaysOnTop() {
  if (!win || win.isDestroyed()) return;
  if (alwaysOnTop) {
    // Windows sometimes keeps the flag but drops the window out of the topmost band
    // (after taskbar changes, full-screen apps or other topmost windows). Toggling
    // re-inserts it at the front of that band.
    win.setAlwaysOnTop(false);
    win.setAlwaysOnTop(true, TOP_LEVEL);
    if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  } else win.setAlwaysOnTop(false);
  if (alwaysOnTop || win.isFocused()) raiseOverlay();
}

function raiseOverlay() {
  if (win && !win.isDestroyed() && win.isVisible()) win.moveTop();
}

// Bring noted. in front of other apps, even when "Always on top" is off.
function bringToFront() {
  if (!win || win.isDestroyed() || !win.isVisible()) return;
  if (!alwaysOnTop) {
    // Windows refuses to raise a background window on request; a brief topmost flip does it.
    win.setAlwaysOnTop(true, TOP_LEVEL);
    win.moveTop();
    win.setAlwaysOnTop(false);
  } else raiseOverlay();
  if (!win.isFocused()) {
    if (process.platform === 'darwin') app.focus({ steal: true });
    win.focus();
  }
}

// Keep the dock on top while other apps take focus.
let topWatch = null;
function keepOnTop() {
  clearInterval(topWatch);
  topWatch = setInterval(() => {
    if (!alwaysOnTop || !win || win.isDestroyed() || !win.isVisible()) return;
    if (!win.isAlwaysOnTop()) applyAlwaysOnTop();
    else if (!win.isFocused()) raiseOverlay();
  }, 1500);
}

function showDock() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  bringToFront();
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
  win.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true });
  applyAlwaysOnTop();
  win.on('focus', raiseOverlay);
  win.on('show', () => { if (alwaysOnTop) applyAlwaysOnTop(); });
  win.on('restore', () => { if (alwaysOnTop) applyAlwaysOnTop(); });
  // When another window takes focus, put the dock back above it once that window has settled.
  win.on('blur', () => {
    if (!alwaysOnTop) return;
    setTimeout(() => { if (alwaysOnTop && win && !win.isDestroyed() && !win.isFocused()) applyAlwaysOnTop(); }, 60);
  });
  keepOnTop();
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => win.show());
}

function applyAppIconVisibility() {
  if (process.platform === 'win32') {
    win.setSkipTaskbar(hideAppIcon);
    if (alwaysOnTop) applyAlwaysOnTop(); // changing taskbar state can drop the topmost flag
  }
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

function showCapture() { showDock(); win.webContents.send('capture'); }
app.on('second-instance', showDock);

app.whenReady().then(() => {
  if (!primaryInstance) return;
  createWindow();
  applyAppIconVisibility();
  startReminders(() => win, activeDisplay);
  startUpdater(() => win);
  screen.on("display-metrics-changed", repositionOverlay);
  screen.on("display-added", repositionOverlay);
  screen.on("display-removed", repositionOverlay);
  createTray();
  tray.setToolTip('noted.');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show dock', click: showDock },
    { label: 'Quick capture', click: showCapture },
    { label: 'Reminders', click: () => { showDock(); win.webContents.send('open-reminders'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  globalShortcut.register('CommandOrControl+Shift+N', showCapture);
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    showDock();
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
ipcMain.handle('copy-checklist-text', (event, text) => {
  if (event.sender !== win?.webContents || typeof text !== 'string' || !text) return false;
  clipboard.writeText(text);
  return true;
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
let pointerZones = [], peekPoll = null;
function stopPeekWatch() {
  clearTimeout(peekPoll);
  peekPoll = null;
  pointerZones = [];
}
function watchPointer(zones, restoreInput = false) {
  stopPeekWatch();
  if (!zones.length || !win || win.isDestroyed()) {
    return;
  }
  const bounds = win.getBounds(), grow = restoreInput ? 0 : 8;
  pointerZones = zones.map(zone => ({
    left: bounds.x + zone.x - grow, top: bounds.y + zone.y - grow,
    right: bounds.x + zone.x + zone.width + grow, bottom: bounds.y + zone.y + zone.height + grow,
  }));
  win.setIgnoreMouseEvents(true);
  const poll = () => {
    if (!win || win.isDestroyed()) return stopPeekWatch();
    const p = screen.getCursorScreenPoint();
    const distance = Math.min(...pointerZones.map(z=>Math.max(z.left-p.x,p.x-z.right,z.top-p.y,p.y-z.bottom,0)));
    if (distance) {
      // Favor fast wake-up near the strip and fewer idle wake-ups elsewhere.
      const near = distance <= 160;
      const delay = restoreInput ? (near ? 45 : 250) : (process.platform === 'darwin' && !near ? 320 : 120);
      peekPoll = setTimeout(poll, delay);
      return;
    }
    stopPeekWatch();
    win.setIgnoreMouseEvents(false);
    if (alwaysOnTop && !restoreInput) raiseOverlay();
    win.webContents.send(restoreInput ? 'overlay-input-ready' : 'peek-wake');
  };
  if (restoreInput) poll();
  else peekPoll = setTimeout(poll, 120);
}
const validPointerZone = zone => zone && [zone.x, zone.y, zone.width, zone.height].every(Number.isFinite)
  && zone.width > 0 && zone.height > 0;
ipcMain.on('peek-zone', (event, zone) => {
  if (event.sender !== win?.webContents) return;
  watchPointer(validPointerZone(zone) ? [zone] : []);
});
ipcMain.on('ignore', (event, ignore) => {
  if (event.sender !== win?.webContents) return;
  if (!ignore) stopPeekWatch();
  if (!peekPoll) win.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
});
ipcMain.on('overlay-input-zones', (event, zones) => {
  if (event.sender !== win?.webContents) return;
  if (!Array.isArray(zones) || zones.length > 10 || !zones.every(validPointerZone)) return;
  watchPointer(zones, true);
});
ipcMain.on('raise', event => {
  if (event.sender === win?.webContents) bringToFront();
});
ipcMain.on('login', (_, v) => app.setLoginItemSettings({ openAtLogin: !!v }));
ipcMain.on('hide', () => process.platform === 'darwin' && win.blur());
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', (e) => e.preventDefault());
