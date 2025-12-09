// --- 样式定义 ---
const styles = `
  #local-html-editor-panel {
    position: fixed; top: 20px; right: 20px; z-index: 2147483647;
    background: #333; color: white; padding: 10px; border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3); font-family: sans-serif; 
    display: flex; flex-direction: column; gap: 8px; width: 220px;
    font-size: 14px; line-height: 1.5;
  }
  .editor-toolbar { display: flex; gap: 5px; justify-content: space-between; }
  .editor-btn {
    padding: 6px 8px; cursor: pointer; border: none; border-radius: 4px;
    background: #555; color: white; font-size: 13px; flex: 1; transition: 0.2s;
  }
  .editor-btn:hover:not(:disabled) { background: #777; }
  .editor-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .editor-btn.active { background: #d32f2f; }
  .editor-btn.save { background: #2e7d32; }

  #editor-history-list {
    max-height: 200px; overflow-y: auto; background: #444; 
    border-radius: 4px; padding: 5px; margin-top: 5px; display: none;
    font-size: 12px; border: 1px solid #555; text-align: left;
  }
  .history-item {
    padding: 4px 8px; cursor: pointer; border-bottom: 1px solid #555; color: #aaa;
    display: flex; justify-content: space-between;
  }
  .history-item:hover { background: #555; color: white; }
  .history-item.current { color: #4fc3f7; font-weight: bold; }
  .history-time { font-size: 10px; opacity: 0.7; }

  .editor-highlight-cell { 
    outline: 3px solid #2196F3 !important; 
    outline-offset: -2px;
    background-color: rgba(33, 150, 243, 0.1) !important;
  }
  
  #editor-context-menu {
    position: absolute;
    z-index: 2147483647; 
    background: white; color: #333;
    border: 1px solid #ccc; box-shadow: 4px 4px 15px rgba(0,0,0,0.2);
    border-radius: 4px; padding: 5px 0; display: none; 
    font-family: sans-serif; font-size: 13px; min-width: 160px;
    text-align: left;
  }
  #editor-context-menu div { 
    padding: 8px 20px; cursor: pointer; display: block; 
    white-space: nowrap; 
  }
  #editor-context-menu div:hover { background: #f0f0f0; }
  #editor-context-menu .separator { height: 1px; background: #eee; margin: 4px 0; padding: 0; cursor: default; }
`;

// 注入样式
const styleEl = document.createElement('style');
styleEl.id = 'local-editor-style'; 
styleEl.textContent = styles;
document.head.appendChild(styleEl);

// --- 全局状态 ---
let isEditing = false;
let lastRightClickedElement = null;

// 历史记录
const MAX_HISTORY = 50;
let historyStack = []; 
let historyMeta = [];  
let currentIndex = -1;
let isUndoing = false; 

// --- 核心快照系统 ---

function getCleanHTML() {
  const cloneBody = document.body.cloneNode(true);
  
  const panel = cloneBody.querySelector('#local-html-editor-panel');
  const menu = cloneBody.querySelector('#editor-context-menu');
  if (panel) panel.remove();
  if (menu) menu.remove();

  const highlights = cloneBody.querySelectorAll('.editor-highlight-cell');
  highlights.forEach(el => el.classList.remove('editor-highlight-cell'));

  return cloneBody.innerHTML;
}

function pushState(actionName) {
  if (isUndoing) return;
  if (currentIndex < historyStack.length - 1) {
    historyStack = historyStack.slice(0, currentIndex + 1);
    historyMeta = historyMeta.slice(0, currentIndex + 1);
  }
  const currentHTML = getCleanHTML();
  if (historyStack.length > 0 && historyStack[historyStack.length - 1] === currentHTML) return;

  historyStack.push(currentHTML);
  historyMeta.push({ action: actionName, time: new Date().toLocaleTimeString() });

  if (historyStack.length > MAX_HISTORY) {
    historyStack.shift();
    historyMeta.shift();
  } else {
    currentIndex++;
  }
  updateHistoryUI();
}

function restoreState(index) {
  if (index < 0 || index >= historyStack.length) return;
  isUndoing = true; 
  currentIndex = index;
  
  const panel = document.getElementById('local-html-editor-panel');
  const menu = document.getElementById('editor-context-menu');
  
  document.body.innerHTML = historyStack[index];
  
  if (panel) document.body.appendChild(panel);
  else createUI();
  
  if (menu) document.body.appendChild(menu);
  else createContextMenu();

  bindPanelEvents();
  bindMenuEvents();
  
  if (isEditing) {
    document.body.contentEditable = 'true';
    document.addEventListener('input', debouncedInputHandler);
    document.addEventListener('paste', handlePaste); // 恢复粘贴监听
  }

  isUndoing = false; 
  updateHistoryUI();
}

// --- UI 构建 ---
function createUI() {
  if(document.getElementById('local-html-editor-panel')) return;

  const panel = document.createElement('div');
  panel.id = 'local-html-editor-panel';
  panel.innerHTML = `
    <div class="editor-toolbar">
      <button id="btn-edit" class="editor-btn">✏️ 编辑</button>
      <button id="btn-undo" class="editor-btn" disabled>↩️ 撤回</button>
      <button id="btn-save" class="editor-btn save" style="display:none">💾 保存</button>
    </div>
    <div id="editor-history-list"></div>
  `;
  document.body.appendChild(panel);
  createContextMenu();
  bindPanelEvents();
  
  if(historyStack.length === 0) pushState('初始状态');
}

function createContextMenu() {
  if(document.getElementById('editor-context-menu')) return;

  const menu = document.createElement('div');
  menu.id = 'editor-context-menu';
  menu.innerHTML = `
    <div id="cmd-add-row-before">⬆️ 上方插入行</div>
    <div id="cmd-add-row-after">⬇️ 下方插入行</div>
    <div class="separator"></div>
    <div id="cmd-add-col-before">⬅️ 左侧插入列</div>
    <div id="cmd-add-col-after">➡️ 右侧插入列</div>
    <div class="separator"></div>
    <div id="cmd-del-row" style="color:red">❌ 删除行</div>
    <div id="cmd-del-col" style="color:red">❌ 删除列</div>
  `;
  document.body.appendChild(menu);
  bindMenuEvents();
}

function bindPanelEvents() {
  const btnEdit = document.getElementById('btn-edit');
  const btnSave = document.getElementById('btn-save');
  const btnUndo = document.getElementById('btn-undo');
  if(btnEdit) btnEdit.onclick = toggleEdit;
  if(btnSave) btnSave.onclick = saveFile;
  if(btnUndo) btnUndo.onclick = () => restoreState(currentIndex - 1);
}

function bindMenuEvents() {
  const actions = [
    { id: 'cmd-add-row-before', act: 'addRow', arg: -1, name: '插入行' },
    { id: 'cmd-add-row-after', act: 'addRow', arg: 1, name: '插入行' },
    { id: 'cmd-add-col-before', act: 'addCol', arg: -1, name: '插入列' },
    { id: 'cmd-add-col-after', act: 'addCol', arg: 1, name: '插入列' },
    { id: 'cmd-del-row', act: 'delRow', arg: 0, name: '删除行' },
    { id: 'cmd-del-col', act: 'delCol', arg: 0, name: '删除列' }
  ];

  actions.forEach(item => {
    const el = document.getElementById(item.id);
    if(el) {
      el.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation(); 
        modifyTable(item.act, item.arg);
        pushState(item.name);
        hideContextMenu();
      };
    }
  });
}

function updateHistoryUI() {
  const list = document.getElementById('editor-history-list');
  const undoBtn = document.getElementById('btn-undo');
  if(!list) return;

  list.innerHTML = '';
  for (let i = historyMeta.length - 1; i >= 0; i--) {
    const meta = historyMeta[i];
    const item = document.createElement('div');
    item.className = `history-item ${i === currentIndex ? 'current' : ''}`;
    item.innerHTML = `<span>${meta.action}</span><span class="history-time">${meta.time}</span>`;
    item.onclick = () => restoreState(i);
    list.appendChild(item);
  }
  if(undoBtn) undoBtn.disabled = currentIndex <= 0;
}

// --- 交互逻辑 ---

// 粘贴纯文本处理函数
function handlePaste(e) {
  e.preventDefault(); // 阻止默认的带格式粘贴
  
  // 获取纯文本
  const text = (e.originalEvent || e).clipboardData.getData('text/plain');
  
  // 在光标处插入纯文本
  // 这种方式会自动继承目标位置的 CSS 样式
  document.execCommand('insertText', false, text);
}

function toggleEdit() {
  isEditing = !isEditing;
  const editBtn = document.getElementById('btn-edit');
  const saveBtn = document.getElementById('btn-save');
  const list = document.getElementById('editor-history-list');

  if (isEditing) {
    document.body.contentEditable = 'true';
    if(editBtn) { editBtn.innerHTML = '❌ 结束'; editBtn.classList.add('active'); }
    if(saveBtn) saveBtn.style.display = 'block';
    if(list) list.style.display = 'block';
    
    document.addEventListener('input', debouncedInputHandler);
    // 绑定粘贴事件
    document.addEventListener('paste', handlePaste);
    
  } else {
    document.body.contentEditable = 'false';
    if(editBtn) { editBtn.innerHTML = '✏️ 编辑'; editBtn.classList.remove('active'); }
    if(saveBtn) saveBtn.style.display = 'none';
    if(list) list.style.display = 'none';
    hideContextMenu();
    
    document.removeEventListener('input', debouncedInputHandler);
    // 解绑粘贴事件
    document.removeEventListener('paste', handlePaste);
  }
}

let inputTimer = null;
function debouncedInputHandler(e) {
  if (e.target.closest('#local-html-editor-panel')) return;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(() => pushState('文本修改'), 1000);
}

async function saveFile() {
  try {
    const options = { types: [{ description: 'HTML Files', accept: { 'text/html': ['.html', '.htm'] } }] };
    const handle = await window.showSaveFilePicker(options);
    const writable = await handle.createWritable();

    const wasEditing = isEditing;
    if(wasEditing) document.body.contentEditable = 'false';

    // 物理移除插件 UI
    const panel = document.getElementById('local-html-editor-panel');
    const menu = document.getElementById('editor-context-menu');
    const style = document.getElementById('local-editor-style');
    
    if(panel) panel.remove();
    if(menu) menu.remove();
    if(style) style.remove();

    const highlights = document.querySelectorAll('.editor-highlight-cell');
    highlights.forEach(el => el.classList.remove('editor-highlight-cell'));

    const cleanContent = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;

    if(style) document.head.appendChild(style);
    if(panel) document.body.appendChild(panel);
    if(menu) document.body.appendChild(menu);
    highlights.forEach(el => el.classList.add('editor-highlight-cell'));

    if(wasEditing) document.body.contentEditable = 'true';

    await writable.write(cleanContent);
    await writable.close();
    
    alert('✅ 保存成功！');
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error(err);
      alert('保存出错：' + err.message);
    }
  }
}

// --- 表格操作 ---
document.addEventListener('contextmenu', (e) => {
  if (!isEditing) return;
  const cell = e.target.closest('td, th'); 
  if (cell) {
    e.preventDefault(); 
    e.stopPropagation();
    lastRightClickedElement = cell;
    document.querySelectorAll('.editor-highlight-cell').forEach(el => el.classList.remove('editor-highlight-cell'));
    cell.classList.add('editor-highlight-cell');
    const menu = document.getElementById('editor-context-menu');
    if(menu) {
        menu.style.display = 'block';
        let left = e.pageX;
        let top = e.pageY;
        if (left + 160 > document.documentElement.scrollWidth) left = left - 160;
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
    }
  } else {
    hideContextMenu();
  }
});

document.addEventListener('click', (e) => {
  if (e.target.closest('#editor-context-menu')) return;
  hideContextMenu();
});

function hideContextMenu() {
  const menu = document.getElementById('editor-context-menu');
  if (menu) menu.style.display = 'none';
  if (lastRightClickedElement) {
    lastRightClickedElement.classList.remove('editor-highlight-cell');
    lastRightClickedElement = null;
  }
}

function modifyTable(action, offset = 0) {
  if (!lastRightClickedElement) return;
  const cell = lastRightClickedElement;
  const currentRow = cell.parentElement; 
  const table = currentRow.closest('table');
  const cellIndex = cell.cellIndex;
  const rows = Array.from(table.rows);

  switch (action) {
    case 'addRow':
      const newRow = document.createElement('tr');
      newRow.className = currentRow.className; 
      Array.from(currentRow.cells).forEach(oldCell => {
        const tagName = oldCell.tagName.toLowerCase(); 
        const newCell = document.createElement(tagName);
        newCell.innerHTML = '<br>';
        newCell.className = oldCell.className;
        newCell.style.cssText = oldCell.style.cssText;
        newRow.appendChild(newCell);
      });
      if (offset === -1) currentRow.before(newRow);
      else currentRow.after(newRow);
      break;
    case 'addCol':
      rows.forEach(tr => {
        const refCell = tr.cells[cellIndex]; 
        if (refCell) {
            const tagName = refCell.tagName.toLowerCase();
            const newCell = document.createElement(tagName);
            newCell.innerHTML = '<br>';
            newCell.className = refCell.className;
            newCell.style.cssText = refCell.style.cssText;
            if (offset === -1) refCell.before(newCell);
            else refCell.after(newCell);
        } else {
            const newCell = tr.insertCell();
            newCell.innerHTML = '<br>';
        }
      });
      break;
    case 'delRow':
      currentRow.remove();
      break;
    case 'delCol':
      rows.forEach(tr => {
        if (tr.cells[cellIndex]) tr.cells[cellIndex].remove();
      });
      break;
  }
}

if (window.location.protocol === 'file:') {
  createUI();
}