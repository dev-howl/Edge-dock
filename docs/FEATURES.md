# noted. feature guide

noted. is a local-first desktop workspace for Windows and macOS. It keeps notes, checklists, folders, and reminders available from a compact edge dock without forcing you into a separate full-size productivity window.

This guide describes the current app behavior and the controls available in the shipped desktop build.

## 1. The edge dock

The dock is the app's home surface.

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

### Window placement and focus

Panels open beside the dock control that launched them. Search and Settings are aligned with the dock, while folder, item, reminder, and Add item panels are anchored to their clicked control. Panels are kept inside the active display bounds and animate with the same glide-and-settle motion.

When Always on top is enabled, the dock and its panels are raised as overlays. When it is disabled, they behave like normal app windows.

## 2. Items and folders

### Notes

Notes are the default writing item.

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

- Create a folder from Add item.
- Rename a folder by selecting its title.
- Choose a folder icon from the themed icon picker.
- Choose a folder color from the flat color palette.
- Click a folder to open its split preview.
- The left side lists the folder's items in one aligned column.
- The right side previews the selected item and provides the controls relevant to its type.
- Folder item circles use the selected item color.
- Folder preview height can use the available window area, while the editor remains compact until expanded.

Items keep their identity. A note appears as a note, a checklist appears as a checklist, and a reminder appears as a reminder. Optional sections can be enabled or disabled from the item's details so a completed or unused extra feature does not change the item's primary type.

## 3. Add item and quick capture

### Add item menu

Select the plus button and choose the item type. The menu stays open while you are working and does not disappear merely because another application receives focus. Cancel closes it; Save creates the item.

### Quick capture

Press **Ctrl/⌘ + Shift + N** to open Add item from anywhere. Choose Note, Checklist, or Reminder, enter the title and content, choose a folder, and save with **Ctrl/⌘ + Enter**. The capture window stays available until you save or cancel.

## 4. Search

Press **Ctrl/⌘ + K** to open search. Search matches note, checklist, reminder, and folder titles and content. Search can be used without first opening a separate search window: focus the app and begin typing. Press Enter to open the selected result.

## 5. Editing and keyboard shortcuts

Titles and icons can be edited from the item's editor. Clicking an item title or icon opens its expanded edit surface where that item supports expansion.

Formatting shortcuts apply only to selected text in note bodies, never to titles or controls:

| Action | Shortcut |
| --- | --- |
| Quick capture | Ctrl/⌘ + Shift + N |
| Search | Ctrl/⌘ + K |
| Save item | Ctrl/⌘ + Enter |
| Bold selected note text | Ctrl/⌘ + B |
| Italic selected note text | Ctrl/⌘ + I |
| Underline selected note text | Ctrl/⌘ + U |
| Increase selected note text | Ctrl/⌘ + + |
| Decrease selected note text | Ctrl/⌘ + - |

Open **Settings → Keyboard shortcuts** to view and edit shortcut labels. The shortcut reference is intentionally separate from the main Settings pane to keep Settings compact.

## 6. Reminder assistant

noted. runs reminder scheduling locally in the background.

### Due alerts

When a reminder is due, noted. can show a focused themed alert on every display. The interactive alert provides:

- **Complete** — marks the reminder complete.
- **Snooze** — delays it by 15 minutes.
- **Close** — dismisses the alert without completing it.

### Daily and weekly reports

The reminder center can generate:

- A morning today list at 08:00 every day.
- An evening report at 20:00 for uncompleted reminders due that day.
- A weekly planning report at the configured weekly time.

Reports include the relevant uncompleted reminders and allow them to be handled together or one by one.

### Notification settings

Reminder preferences control notifications, notification sound, all-display behavior, morning and evening reports, weekly reports, and their times. Use the reminder settings section rather than changing operating-system notification rules manually.

## 7. Recently Deleted

Deleted notes, folders, and reminders move to Recently Deleted instead of disappearing immediately.

- Restore an item from the Recently Deleted pane.
- Restoring a folder also restores its saved child relationships.
- Reminder recovery preserves reminder settings and occurrence data.
- Items are permanently deleted automatically after 30 days.
- **Delete all now** permanently clears the Recently Deleted collection immediately.

## 8. Appearance and behavior settings

The app uses a dark, glass-first visual system. The light theme is not part of the current product surface.

Settings include:

- Glass opacity.
- Peek mode.
- Always on top.
- Dock edge and size.
- Vertical dock position on side edges.
- The display used by the dock when multiple displays are connected.
- Hide the app from the Windows taskbar or macOS Dock.
- Start at login.
- Title privacy/blur behavior where supported.
- Automatic update checks.
- Reminder notification and sound preferences.
- Keyboard shortcut editing.

Settings automatically close after inactivity, when the app loses focus, or when the Settings control is selected again. Search and Settings stay aligned with the dock rather than opening at an unrelated screen position.

## 9. Images and clipboard support

Images can be added from the file picker, pasted from the clipboard, or dragged into the note editor. Clipboard image import and image preview are handled locally. The image preview provides Fit and 100% viewing modes plus Copy image.

## 10. Export

Open a note's export icon to choose:

- Markdown
- Plain text
- PDF

The export menu closes when it loses focus. Exported content is generated from the selected note and does not include unrelated app data.

## 11. Tray and menu bar integration

noted. can run without appearing as a normal taskbar or Dock application. Its system indicator uses the monochrome Edge Tab-style noted. icon and follows the operating system's light or dark system appearance.

From the tray or menu bar, users can show the dock, open reminders, check for updates, or quit the app.

## 12. Updates

The updater checks GitHub Releases silently when automatic update checks are enabled. When an update is available, noted. shows the version and waits for the user to choose download and install. The app restarts only after confirmation.

The release workflow produces:

- Windows x64 NSIS installer.
- Universal macOS DMG for Intel and Apple Silicon.

## 13. Local data and privacy

noted. is local-first:

- Notes, folders, images, reminders, deleted items, and preferences are stored in Electron's user-data directory.
- Reminder scheduling and notifications run locally.
- Note contents are not uploaded by the app.
- The updater contacts GitHub Releases only to look for app updates.
- If a data file is damaged, the app keeps a timestamped backup before attempting recovery.

## 14. Platform support

| Platform | Distribution | Notes |
| --- | --- | --- |
| Windows | x64 NSIS installer | Tray indicator and taskbar visibility controls |
| macOS | Universal DMG | One build for Intel and Apple Silicon, with menu bar integration |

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
