# Local HTML Visual Editor Chrome Extension

This Chrome extension allows you to visually edit local HTML files directly in the browser. It supports **inline text editing**, advanced **table editing** (insert/delete rows/columns), real-time **undo/redo history**, and **pure text paste** (removes external formatting when pasting). Once you have finished editing, you can save the clean HTML file to your computer, with all extension UI elements automatically removed from the saved result.

## Features

- **One-click visual editing of any local HTML file**
- **Edit page text inline without leaving the browser**
- **Table editing**: right-click table cells to insert/delete rows and columns
- **Undo/redo (history)**: see and rollback all your changes
- **Paste text without formatting**: pasted content conforms to the page's style
- **Save HTML files cleanly**: all extension UI is removed before saving

## Installation

1. **Clone or download this repository**
2. Open `chrome://extensions/` in Chrome and enable developer mode
3. Click **"Load unpacked"**, then select the extension directory
4. **Enable "Allow access to file URLs"** for this extension in Chrome Extensions settings (required for local file editing)
5. Open any `.html` file on your computer in Chrome

## Usage

- On any local HTML page, click the **floating toolbar** in the top right corner.
- Click **"编辑"** ("Edit") to enable editing. The page becomes editable.
- **Right-click** inside any table cell for advanced options: insert or delete rows/columns.
- Make any text edits or table changes visually.
- **Undo/redo**: use the panel's history list or clicking "撤回"(Undo) to move back in time.
- **Paste plain text** anywhere (Ctrl+V): formatting from Word/other sources is stripped.
- When finished, click **"保存"** ("Save") to save the page as clean HTML (extension UI is not included).

## Example Table Editing

- Right-click a table cell:  
  - "⬆️ 上方插入行" ("Insert row above")
  - "⬇️ 下方插入行" ("Insert row below")
  - "⬅️ 左侧插入列" ("Insert column left")
  - "➡️ 右侧插入列" ("Insert column right")
  - "❌ 删除行" ("Delete this row")
  - "❌ 删除列" ("Delete this column")

## Technical Notes

- The extension works only for `file://` URLs (local HTML files). Make sure "Allow access to file URLs" is enabled.
- Data is not transmitted anywhere; edits and saves occur entirely offline in your browser.
- The saved HTML is pure: **no extension code or panel markup is present**; just the content you see.

## Limitations

- Refreshing the page will reset temporary editing history.
- Only supports saving files via the new Chrome "File System Access API" (most Chromium-based browsers since 2021).
- Not designed for massive or dynamically loaded HTML files — for basic offline documentation/manual editing.

## License

MIT License.

## Contact

For issues or feature requests, please [open an issue](https://github.com/sswmjoy/HtmlRealEditor/issues) or contact the maintainer.
