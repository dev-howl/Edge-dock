<div align="center">
  <img src="assets/pin-and-ping.png" width="96" height="96" alt="noted. app icon">

  <h1>noted.</h1>
  <p><strong>A quiet, glassy home for the things you want to remember.</strong></p>
  <p>Keep notes, checklists, folders, images, and reminders one gesture away on Windows and macOS.</p>

  <a href="https://github.com/dev-howl/noted/releases/download/0.1.4/noted-0.1.4-macos-universal.dmg"><img alt="Download for macOS" src="https://img.shields.io/badge/Download-macOS-1f2937?style=for-the-badge&logo=apple"></a>
  <a href="https://github.com/dev-howl/noted/releases/download/0.1.4/noted-0.1.4-windows-x64.exe"><img alt="Download for Windows" src="https://img.shields.io/badge/Download-Windows-2563eb?style=for-the-badge&logo=windows&logoColor=white"></a>

  <p><a href="https://github.com/dev-howl/noted/releases/latest">Latest release</a> · <a href="docs/FEATURES.md">Full feature guide</a> · <a href="#build-from-source">Build from source</a></p>
</div>

---

## Features

| | |
| --- | --- |
| **A dock that stays out of the way** | Pin noted. to an edge, peek it on hover, drag it vertically, and let the dock grow horizontally as your collection grows. |
| **Notes that feel like notes** | Write rich text, paste or drag in images, resize the writing area, and open a distraction-free expanded editor when you need more room. |
| **Folders with split preview** | Group related items in folders. Browse compact item icons on the left and edit the selected note directly in the preview. |
| **Notes, checklists, and reminders** | Create each item type from one compact Add item flow. Checklists keep progress, while reminders support deadlines, extra alarms, recurrence, snooze, and completion. |
| **Personal assistant reminders** | Receive focused alerts with Complete, Snooze 15 minutes, and Close actions, plus morning, evening, and weekly planning reports. |
| **Keyboard-first workflow** | Quick capture, search, formatting shortcuts, editable shortcut reference, drag-and-drop ordering, and direct inline editing keep the mouse optional. |
| **Glass you can tune** | Set opacity, peek mode, always-on-top behavior, title privacy, startup, notification sound, and the display used by the dock. |
| **Local-first and private** | Notes, images, reminders, and preferences stay in the app's local data directory. No account or cloud sync is required. |

## Get started

1. Install noted. for your platform and launch it.
2. Press **Ctrl/⌘ + Shift + N** or choose **Add item** from the dock.
3. Choose **Note**, **Checklist**, or **Reminder**, enter a title and details, then save.
4. Drag items into folders, reorder them on the dock, or open Settings to tune the dock to your workspace.

For the complete behavior reference, see the [full feature guide](docs/FEATURES.md).

## Downloads

| Platform | Installer | Requirements |
| --- | --- | --- |
| macOS | [Universal DMG](https://github.com/dev-howl/noted/releases/download/0.1.4/noted-0.1.4-macos-universal.dmg) | Intel or Apple Silicon |
| Windows | [Windows x64 installer](https://github.com/dev-howl/noted/releases/download/0.1.4/noted-0.1.4-windows-x64.exe) | 64-bit Windows |

The macOS installer contains both Intel and Apple Silicon builds. If macOS blocks the first launch, approve noted. in **System Settings → Privacy & Security**.

## Build from source

### Requirements

- Node.js and npm.
- Windows to build the Windows installer.
- macOS to build the Universal macOS installer.

### Run the desktop app

```sh
git clone https://github.com/dev-howl/noted.git
cd noted
npm install
npm start
```

### Test and package

```sh
npm test
npm run dist -- --win nsis --x64 --publish never
npm run dist -- --mac dmg --universal --publish never
```

The **Build and publish installers** workflow builds both installers from a release tag, verifies their architectures, and attaches them to the matching GitHub release.

## Architecture

- **Desktop shell:** Electron handles the native window, tray/menu bar integration, global shortcuts, notifications, local storage, and updates.
- **Interface:** The dock and editor are built with HTML, CSS, and JavaScript. The visual system uses translucent glass, compact controls, and OS-aware edge positioning.
- **Storage:** Notes, embedded images, checklist state, reminder schedules, and preferences are stored locally in Electron's user-data directory.
- **Installers:** electron-builder produces a Windows x64 NSIS installer and a Universal macOS DMG.

## Privacy and data

noted. is local-first. Your notes and images are not uploaded by the app. Reminder notifications and reports are generated locally. The updater checks GitHub Releases only when update checking is enabled; it does not transmit your note contents.

## Updates and releases

Installed copies can check GitHub Releases automatically and from **Settings → Updates**. Updates are downloaded only after you choose **Download & install**, and the app restarts after you confirm.

To prepare a release, update `package.json`, run the tests, create a matching tag, and push it. The installer workflow stages the Windows and macOS artifacts on that release for review before publishing.

## Contributing

Issues and pull requests are welcome. Include the operating system, app version, and clear reproduction steps for bugs. Please do not include private note contents, screenshots containing sensitive information, or local user-data files.

## License

No license has been declared yet. Contact the repository owner before redistributing or incorporating noted. into another product.
