<a id="top"></a>

<div align="center">
  <img src="../assets/noted-icon.png" width="96" height="96" alt="noted. app icon">

  <h1>noted. feature guide</h1>
  <p><strong>Everything noted. can do, in one place.</strong></p>
  <p>A local-first desktop workspace for Windows and macOS. Notes, checklists, folders, and reminders, available from a compact edge dock.</p>

  <img alt="Windows" src="https://img.shields.io/badge/Windows-x64-2563eb?style=for-the-badge&logo=windows&logoColor=white">
  <img alt="macOS" src="https://img.shields.io/badge/macOS-Universal-1f2937?style=for-the-badge&logo=apple">
  <img alt="Local first" src="https://img.shields.io/badge/Local--first-no%20account-15803d?style=for-the-badge">

  <p><a href="../README.md">Back to README</a> · <a href="https://github.com/dev-howl/noted/releases/latest">Latest release</a> · <a href="#14-platform-support">Platform support</a> · <a href="#15-build-and-test-from-source">Build from source</a></p>
</div>

---

This guide describes the current app behavior and the controls available in the shipped desktop build.

<div align="center">
  <img src="screenshots/note-checklist.png" width="600" alt="noted. showing a note with a checklist and the dock on the right edge of the screen">
</div>

## In this guide

| | Section | What you'll find |
| --- | --- | --- |
| 1 | [The dock](#1-noted) | Edges, Peek mode and its hidden strip, window placement, and focus |
| 2 | [Items and folders](#2-items-and-folders) | Notes, checklists, reminders, and folders |
| 3 | [Add item and quick capture](#3-add-item-and-quick-capture) | The Add item menu and the global shortcut |
| 4 | [Search](#4-search) | Find anything by title or content |
| 5 | [Editing and keyboard shortcuts](#5-editing-and-keyboard-shortcuts) | Formatting and app shortcuts |
| 6 | [Reminder assistant](#6-reminder-assistant) | Due alerts, snooze, and daily and weekly reports |
| 7 | [Recently Deleted](#7-recently-deleted) | Restore items within 30 days |
| 8 | [Appearance and behavior settings](#8-appearance-and-behavior-settings) | Glass, dock, startup, and notification options |
| 9 | [Images and clipboard support](#9-images-and-clipboard-support) | Paste, drag, preview, and copy images |
| 10 | [Export](#10-export) | Markdown, plain text, and PDF |
| 11 | [Tray and menu bar integration](#11-tray-and-menu-bar-integration) | Running without a taskbar or Dock icon |
| 12 | [Updates](#12-updates) | Silent checks, install on your say-so |
| 13 | [Local data and privacy](#13-local-data-and-privacy) | What stays on your device |
| 14 | [Platform support](#14-platform-support) | Windows and macOS installers |
| 15 | [Build and test from source](#15-build-and-test-from-source) | Run and package it yourself |

## 1. noted.

The dock is the app's home surface.

<div align="center">
  <img src="screenshots/dock.png" width="105" alt="The noted. dock with home, folders, a note, search and add buttons, plus reminders and settings">
</div>

- Place it on the left, right, or top edge of a display.
- Drag the dock vertically when it is attached to a side. The dock stays on that edge while its position changes.
- The dock grows horizontally as items are added. It does not use a generic vertical scrollbar for the main item rail.
- Folders, standalone notes, standalone checklists, reminders, and dividers appear as dock items.
- Item icons and color rings identify the item type and selected color.
- Folder items can be reordered by dragging. Dividers can also be moved and removed.
- The add button opens the compact Add item menu. The menu contains Note, Checklist, Folder, Reminder, and Divider actions.
- The settings button uses the hex-core icon. The reminder button opens the reminder center.

### Peek mode

Peek mode collapses the dock to a small edge strip when noted. loses focus. Moving the pointer to the strip wakes the dock. The dock remains interactive while it is revealed, and the app waits briefly after interaction before hiding again.

<table>
  <tr>
    <th>Revealed</th>
    <th>Hidden</th>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/dock.png" width="105" alt="The full noted. dock, revealed"></td>
    <td align="center"><img src="screenshots/peek-hidden.png" width="23" alt="The noted. dock collapsed to a slim edge strip with small colored dots while Peek mode is on"></td>
  </tr>
</table>

#### Hidden state

While hidden, the dock is reduced to a slim dark strip along its edge, so it takes up almost no screen space and never covers the window you are working in.

- The strip stays on the same edge and at the same vertical position as the full dock.
- Small colored dots on the strip hint at the items on your dock, so you can still see at a glance that noted. is there.
- Hover the strip to reveal the full dock. It hides again shortly after you move away or switch to another app.
- Turn Peek mode on or off in **Settings**. With Peek mode off, the dock stays fully visible.

### Window placement and focus

Panels open beside the dock control that launched them. Search and Settings are aligned with the dock, while folder, item, reminder, and Add item panels are anchored to their clicked control. Panels are kept inside the active display bounds and animate with the same glide-and-settle motion.

> [!NOTE]
> When **Always on top** is enabled, the dock and its panels are raised as overlays. When it is disabled, they behave like normal app windows.

<sub>[↑ Back to top](#top)</sub>

## 2. Items and folders

| Item | Best for | Primary editor |
| --- | --- | --- |
| **Note** | Writing, with rich text and images | Note editor, with an expanded editor |
| **Checklist** | Tasks you tick off | Compact editor |
| **Reminder** | Anything with a due date and time | Compact editor and reminder center |
| **Folder** | Grouping the items above | Split preview |

### Notes

Notes are the default writing item.

<div align="center">
  <img src="screenshots/note-editor.png" width="560" alt="Note editor with a title, writing area, export, pin and delete actions">
</div>

- Enter a title and write in the main text area.
- Use plain text or rich note formatting.
- Paste or drag images into a note. Images are stored locally with the note.
- Add an image with the Add image control.
- Double-click an attached image to open the themed image preview.
- Copy the displayed image from the preview window.
- Resize the note writing area. The surrounding editor follows the chosen shape.
- Open the expanded editor for a larger writing surface.
- Export the open note as Markdown, plain text, or PDF.
- Pin a note so it stays available as a focused item.

### Checklists

Checklists keep tasks separate from note writing.

<div align="center">
  <img src="screenshots/note-checklist.png" width="560" alt="Note with a checklist and note details such as folder, reminder and deadline">
</div>

- Add checklist items one per line or press Enter after each item.
- Click an item to mark it complete or incomplete.
- Delete an item with its inline x control.
- Copy the checklist as a bullet list with the Copy checklist button.
- Checklist progress is shown in the item's ring and compact summary.
- Checklists use the compact editor. They do not open the large note-only expanded editor.

### Reminders

Reminders combine a title and details with a due date and time.

- The date and time default to the current date and time when a reminder is created.
- Add additional alarms to the same reminder.
- Choose a repeat mode: none, weekdays, weekly, or monthly.
- Each occurrence tracks completion and snooze state independently.
- Snooze delays an alert by 15 minutes.
- Reminder progress rings show time remaining until the next alarm.
- Reminder items use the compact editor and reminder center rather than the note expanded editor.

### Folders

Folders group notes, checklists, and reminders.

<table>
  <tr>
    <td align="center"><img src="screenshots/folder-projects.png" width="360" alt="Projects folder with its items listed on the left and a preview on the right"></td>
    <td align="center"><img src="screenshots/folder-notes.png" width="360" alt="Notes folder with a note, its checklist and the item preview"></td>
  </tr>
</table>

- Create a folder from Add item.
- Rename a folder by selecting its title.
- Choose a folder icon from the themed icon picker.
- Choose a folder color from the flat color palette.
- Click a folder to open its split preview.
- The left side lists the folder's items in one aligned column.
- The right side previews the selected item and provides the controls relevant to its type.
- Folder item circles use the selected item color.
- Folder preview height can use the available window area, while the editor remains compact until expanded.

> [!TIP]
> Items keep their identity. A note appears as a note, a checklist appears as a checklist, and a reminder appears as a reminder. Optional sections can be enabled or disabled from the item's details so a completed or unused extra feature does not change the item's primary type.

<sub>[↑ Back to top](#top)</sub>

## 3. Add item and quick capture

### Add item menu

Select the plus button and choose the item type. The menu stays open while you are working and does not disappear merely because another application receives focus. Cancel closes it; Save creates the item.

### Quick capture

Press <kbd>Ctrl/⌘</kbd> + <kbd>Shift</kbd> + <kbd>N</kbd> to open Add item from anywhere. Choose Note, Checklist, or Reminder, enter the title and content, choose a folder, and save with <kbd>Ctrl/⌘</kbd> + <kbd>Enter</kbd>. The capture window stays available until you save or cancel.

<sub>[↑ Back to top](#top)</sub>

## 4. Search

Press <kbd>Ctrl/⌘</kbd> + <kbd>K</kbd> to open search. Search matches note, checklist, reminder, and folder titles and content. Search can be used without first opening a separate search window: focus the app and begin typing. Press Enter to open the selected result.

<div align="center">
  <img src="screenshots/search.png" width="360" alt="Search panel listing projects, notes, reminders and folders">
</div>

<sub>[↑ Back to top](#top)</sub>

## 5. Editing and keyboard shortcuts

Titles and icons can be edited from the item's editor. Clicking an item title or icon opens its expanded edit surface where that item supports expansion.

Formatting shortcuts apply only to selected text in note bodies, never to titles or controls:

| Action | Shortcut |
| --- | --- |
| Quick capture | <kbd>Ctrl/⌘</kbd> + <kbd>Shift</kbd> + <kbd>N</kbd> |
| Search | <kbd>Ctrl/⌘</kbd> + <kbd>K</kbd> |
| Save item | <kbd>Ctrl/⌘</kbd> + <kbd>Enter</kbd> |
| Bold selected note text | <kbd>Ctrl/⌘</kbd> + <kbd>B</kbd> |
| Italic selected note text | <kbd>Ctrl/⌘</kbd> + <kbd>I</kbd> |
| Underline selected note text | <kbd>Ctrl/⌘</kbd> + <kbd>U</kbd> |
| Increase selected note text | <kbd>Ctrl/⌘</kbd> + <kbd>+</kbd> |
| Decrease selected note text | <kbd>Ctrl/⌘</kbd> + <kbd>-</kbd> |

Open **Settings → Keyboard shortcuts** to view and edit shortcut labels. The shortcut reference is intentionally separate from the main Settings pane to keep Settings compact.

<sub>[↑ Back to top](#top)</sub>

## 6. Reminder assistant

noted. runs reminder scheduling locally in the background.

<table>
  <tr>
    <td align="center"><img src="screenshots/reminders-pending.png" width="300" alt="Reminder center with a pending reminder and a Complete button"></td>
    <td align="center"><img src="screenshots/reminder-alert-preview.png" width="340" alt="Preview of a reminder notification with a Close button"></td>
  </tr>
</table>

### Due alerts

When a reminder is due, noted. can show a focused themed alert on every display. The interactive alert provides:

| Action | What it does |
| --- | --- |
| **Complete** | Marks the reminder complete. |
| **Snooze** | Delays it by 15 minutes. |
| **Close** | Dismisses the alert without completing it. |

### Daily and weekly reports

The reminder center can generate:

- A morning today list at 08:00 every day.
- An evening report at 20:00 for uncompleted reminders due that day.
- A weekly planning report at the configured weekly time.

Reports include the relevant uncompleted reminders and allow them to be handled together or one by one.

### Notification settings

Reminder preferences control notifications, notification sound, all-display behavior, morning and evening reports, weekly reports, and their times. Use the reminder settings section rather than changing operating-system notification rules manually.

<sub>[↑ Back to top](#top)</sub>

## 7. Recently Deleted

Deleted notes, folders, and reminders move to Recently Deleted instead of disappearing immediately.

- Restore an item from the Recently Deleted pane.
- Restoring a folder also restores its saved child relationships.
- Reminder recovery preserves reminder settings and occurrence data.
- Items are permanently deleted automatically after 30 days.
- **Delete all now** permanently clears the Recently Deleted collection immediately.

<sub>[↑ Back to top](#top)</sub>

## 8. Appearance and behavior settings

The app uses a dark, glass-first visual system. The light theme is not part of the current product surface.

<div align="center">
  <img src="screenshots/settings.png" width="340" alt="Settings for the dock, appearance, general options, notifications and updates">
</div>

Settings include:

- Glass opacity.
- Peek mode, which hides the dock as a slim edge strip when noted. is not in focus.
- Always on top.
- Dock edge and size.
- Vertical dock position on side edges.
- The display used by the dock when multiple displays are connected.
- Hide the app from the Windows taskbar or macOS Dock.
- Start at login.
- Title privacy/blur behavior where supported.
- Lite mode, which turns off animation and glass blur.
- Automatic update checks.
- Reminder notification and sound preferences.
- Keyboard shortcut editing.

Settings automatically close after inactivity, when the app loses focus, or when the Settings control is selected again. Search and Settings stay aligned with the dock rather than opening at an unrelated screen position.

<sub>[↑ Back to top](#top)</sub>

## 9. Images and clipboard support

Images can be added from the file picker, pasted from the clipboard, or dragged into the note editor. Clipboard image import and image preview are handled locally. The image preview provides Fit and 100% viewing modes plus Copy image.

<sub>[↑ Back to top](#top)</sub>

## 10. Export

Open a note's export icon to choose:

| Format | Good for |
| --- | --- |
| **Markdown** | Moving notes into other writing tools |
| **Plain text** | Pasting anywhere |
| **PDF** | Sharing a finished note |

The export menu closes when it loses focus. Exported content is generated from the selected note and does not include unrelated app data.

<sub>[↑ Back to top](#top)</sub>

## 11. Tray and menu bar integration

noted. can run without appearing as a normal taskbar or Dock application. Its system indicator uses the monochrome Edge Tab-style noted. icon and follows the operating system's light or dark system appearance.

From the tray or menu bar, users can show the dock, open reminders, check for updates, or quit the app.

<sub>[↑ Back to top](#top)</sub>

## 12. Updates

The updater checks GitHub Releases silently when automatic update checks are enabled. When an update is available, noted. shows the version and waits for the user to choose download and install. The app restarts only after confirmation.

The release workflow produces:

- Windows x64 NSIS installer.
- Universal macOS DMG for Intel and Apple Silicon.

<sub>[↑ Back to top](#top)</sub>

## 13. Local data and privacy

noted. is local-first:

- Notes, folders, images, reminders, deleted items, and preferences are stored in Electron's user-data directory.
- Reminder scheduling and notifications run locally.
- Note contents are not uploaded by the app.
- The updater contacts GitHub Releases only to look for app updates.
- If a data file is damaged, the app keeps a timestamped backup before attempting recovery.

<sub>[↑ Back to top](#top)</sub>

## 14. Platform support

| Platform | Distribution | Notes |
| --- | --- | --- |
| Windows | x64 NSIS installer | Tray indicator and taskbar visibility controls |
| macOS | Universal DMG | One build for Intel and Apple Silicon, with menu bar integration |

<sub>[↑ Back to top](#top)</sub>

## 15. Build and test from source

```sh
npm install
npm test
npm start
```

Package locally with electron-builder:

```sh
npm run dist -- --win nsis --x64 --publish never
npm run dist -- --mac dmg --universal --publish never
```

The automated release workflow verifies the artifacts and attaches them to the matching GitHub Release.

---

<div align="center">
  <a href="../README.md"><img alt="Back to README" src="https://img.shields.io/badge/Back%20to-README-1f2937?style=for-the-badge"></a>
  <a href="#top"><img alt="Back to top" src="https://img.shields.io/badge/Back%20to-top-7c3aed?style=for-the-badge"></a>
  <br><br>
  <sub>Made by <a href="https://github.com/dev-howl">Howl Dev</a></sub>
</div>
