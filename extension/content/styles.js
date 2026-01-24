// Estilos CSS do Debug Panel

ExtDebug.styles = {};

ExtDebug.styles.getCSS = function() {
  return `
    #ext-debug-panel {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 380px;
      max-height: 500px;
      background: #1a1a2e;
      border: 1px solid #06d6a0;
      border-radius: 12px;
      font-family: 'Segoe UI', -apple-system, sans-serif;
      font-size: 12px;
      color: #e4e4e7;
      z-index: 2147483647;
      box-shadow: 0 10px 40px rgba(0,0,0,0.5);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #ext-debug-panel.minimized .ext-debug-content,
    #ext-debug-panel.minimized .ext-debug-main-tabs {
      display: none;
    }
    #ext-debug-panel.minimized {
      max-height: none;
      width: auto;
    }
    .ext-debug-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: linear-gradient(135deg, #06d6a0 0%, #00b894 100%);
      color: #1a1a2e;
      font-weight: 600;
      cursor: move;
      user-select: none;
    }
    .ext-debug-title {
      font-size: 14px;
    }
    .ext-debug-buttons {
      display: flex;
      gap: 6px;
    }
    .ext-debug-btn {
      background: rgba(0,0,0,0.2);
      border: none;
      border-radius: 4px;
      padding: 4px 8px;
      cursor: pointer;
      font-size: 12px;
      transition: background 0.2s;
    }
    .ext-debug-btn:hover {
      background: rgba(0,0,0,0.3);
    }
    
    /* Main Tabs */
    .ext-debug-main-tabs {
      display: flex;
      background: #0f0f1a;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .ext-debug-main-tab {
      flex: 1;
      padding: 10px;
      font-size: 12px;
      font-weight: 600;
      background: transparent;
      border: none;
      color: #71717a;
      cursor: pointer;
      transition: all 0.2s;
      border-bottom: 2px solid transparent;
    }
    .ext-debug-main-tab:hover {
      color: #a1a1aa;
      background: rgba(255,255,255,0.05);
    }
    .ext-debug-main-tab.active {
      color: #06d6a0;
      border-bottom-color: #06d6a0;
      background: rgba(6, 214, 160, 0.1);
    }
    
    /* Content */
    .ext-debug-content {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .ext-debug-section {
      display: none;
      flex-direction: column;
      flex: 1;
      overflow: hidden;
    }
    .ext-debug-section.active {
      display: flex;
    }
    
    /* Sub Tabs (Logs) */
    .ext-debug-sub-tabs {
      display: flex;
      background: rgba(0,0,0,0.3);
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .ext-debug-tab {
      flex: 1;
      padding: 8px 4px;
      font-size: 10px;
      font-weight: 600;
      background: transparent;
      border: none;
      color: #71717a;
      cursor: pointer;
      transition: all 0.2s;
      border-bottom: 2px solid transparent;
    }
    .ext-debug-tab:hover {
      color: #a1a1aa;
      background: rgba(255,255,255,0.05);
    }
    .ext-debug-tab.active {
      color: #06d6a0;
      border-bottom-color: #06d6a0;
    }
    
    /* Logs */
    .ext-debug-logs {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
      max-height: 350px;
    }
    .ext-debug-log {
      padding: 8px 10px;
      margin-bottom: 6px;
      background: rgba(255,255,255,0.05);
      border-radius: 6px;
      border-left: 3px solid #06d6a0;
      word-break: break-all;
    }
    .ext-debug-log.tab { border-left-color: #ffd166; }
    .ext-debug-log.error { border-left-color: #ef4444; }
    .ext-debug-log.content { border-left-color: #06d6a0; }
    .ext-debug-log.request { border-left-color: #60a5fa; }
    .ext-debug-log.request-headers { border-left-color: #818cf8; }
    .ext-debug-log.response { border-left-color: #34d399; }
    .ext-debug-log.request-error { border-left-color: #ef4444; }
    
    .ext-debug-log-time {
      color: #71717a;
      font-size: 10px;
      margin-bottom: 4px;
    }
    .ext-debug-log-type {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      margin-right: 6px;
      text-transform: uppercase;
    }
    .ext-debug-log-type.tab { background: #ffd166; color: #1a1a2e; }
    .ext-debug-log-type.content { background: #06d6a0; color: #1a1a2e; }
    .ext-debug-log-type.request { background: #60a5fa; color: #1a1a2e; }
    .ext-debug-log-type.request-headers { background: #818cf8; color: #1a1a2e; }
    .ext-debug-log-type.response { background: #34d399; color: #1a1a2e; }
    .ext-debug-log-type.request-error { background: #ef4444; color: #fff; }
    
    .ext-debug-log-message { color: #e4e4e7; }
    .ext-debug-log-data {
      margin-top: 6px;
      padding: 6px;
      background: rgba(0,0,0,0.3);
      border-radius: 4px;
      font-family: 'Fira Code', monospace;
      font-size: 11px;
      color: #a1a1aa;
    }
    .ext-debug-log-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 6px;
    }
    .ext-debug-copy-btn {
      background: rgba(255,255,255,0.1);
      border: none;
      border-radius: 4px;
      padding: 4px 8px;
      font-size: 10px;
      color: #a1a1aa;
      cursor: pointer;
      transition: all 0.2s;
    }
    .ext-debug-copy-btn:hover {
      background: rgba(255,255,255,0.2);
      color: #e4e4e7;
    }
    .ext-debug-copy-btn.copied {
      background: #06d6a0;
      color: #1a1a2e;
    }
    .ext-debug-empty {
      text-align: center;
      color: #71717a;
      padding: 40px 20px;
    }
    
    /* Expandable */
    .ext-debug-expandable { margin-top: 6px; }
    .ext-debug-expand-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
      padding: 6px 8px;
      font-size: 10px;
      font-weight: 600;
      background: rgba(0,0,0,0.2);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 4px;
      color: #a1a1aa;
      cursor: pointer;
      transition: all 0.2s;
    }
    .ext-debug-expand-btn:hover {
      background: rgba(0,0,0,0.3);
      color: #e4e4e7;
    }
    .ext-debug-expand-btn .arrow { transition: transform 0.2s; }
    .ext-debug-expand-btn.expanded .arrow { transform: rotate(90deg); }
    .ext-debug-expand-content {
      display: none;
      margin-top: 6px;
      padding: 8px;
      background: rgba(0,0,0,0.3);
      border-radius: 4px;
      font-family: 'Fira Code', monospace;
      font-size: 10px;
      color: #a1a1aa;
      max-height: 200px;
      overflow-y: auto;
    }
    .ext-debug-expand-content.show { display: block; }
    .ext-debug-expand-content pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-all;
    }
    
    /* Inspector */
    .ext-debug-inspector-toolbar {
      padding: 10px;
      background: rgba(0,0,0,0.2);
      border-bottom: 1px solid rgba(255,255,255,0.1);
      display: flex;
      gap: 8px;
    }
    .ext-debug-inspector-btn {
      flex: 1;
      padding: 10px;
      background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
      border: none;
      border-radius: 8px;
      color: #fff;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .ext-debug-inspector-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(96, 165, 250, 0.3);
    }
    .ext-debug-inspector-btn.active {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
    }
    .ext-copy-html-btn {
      background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    }
    .ext-copy-html-btn:hover {
      box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
    }
    .ext-copy-html-btn.copied {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    }
    .ext-debug-inspector-content {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
      max-height: 350px;
    }
    .ext-debug-inspector-empty {
      text-align: center;
      color: #71717a;
      padding: 40px 20px;
    }
    .ext-debug-inspector-empty-icon {
      font-size: 32px;
      margin-bottom: 12px;
    }
    
    /* Inspector Element Info */
    .ext-inspector-section { margin-bottom: 12px; }
    .ext-inspector-section-title {
      font-size: 11px;
      font-weight: 600;
      color: #60a5fa;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .ext-inspector-tag {
      background: #3b82f6;
      color: #fff;
      padding: 4px 10px;
      border-radius: 4px;
      font-family: 'Fira Code', monospace;
      font-size: 13px;
      font-weight: 600;
    }
    .ext-inspector-id {
      color: #fbbf24;
      font-family: 'Fira Code', monospace;
      margin-left: 6px;
    }
    .ext-inspector-class {
      color: #34d399;
      font-family: 'Fira Code', monospace;
      font-size: 11px;
      margin-top: 4px;
    }
    .ext-inspector-info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .ext-inspector-info-item {
      background: rgba(255,255,255,0.05);
      padding: 8px 10px;
      border-radius: 6px;
    }
    .ext-inspector-info-label {
      font-size: 10px;
      color: #71717a;
      margin-bottom: 4px;
    }
    .ext-inspector-info-value {
      font-family: 'Fira Code', monospace;
      font-size: 11px;
      color: #e4e4e7;
    }
    .ext-inspector-attrs,
    .ext-inspector-styles-list,
    .ext-inspector-dom-tree {
      background: rgba(0,0,0,0.2);
      border-radius: 6px;
      padding: 8px;
      max-height: 100px;
      overflow-y: auto;
    }
    .ext-inspector-attr { margin-bottom: 4px; font-size: 11px; }
    .ext-inspector-attr-name { color: #f472b6; }
    .ext-inspector-attr-value { color: #a5b4fc; word-break: break-all; }
    .ext-inspector-style-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 11px;
    }
    .ext-inspector-style-name { color: #c084fc; }
    .ext-inspector-style-value {
      color: #a5b4fc;
      text-align: right;
      max-width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ext-inspector-dom-tree { font-family: 'Fira Code', monospace; font-size: 11px; }
    .ext-inspector-dom-item { padding: 2px 0; color: #71717a; }
    .ext-inspector-dom-item.current { color: #60a5fa; font-weight: 600; }
    .ext-inspector-dom-item.child { padding-left: 16px; color: #52525b; }
    .ext-inspector-copy-selector {
      width: 100%;
      padding: 10px;
      background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
      border: none;
      border-radius: 6px;
      color: #fff;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
      margin-top: 8px;
    }
    .ext-inspector-copy-selector:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(96, 165, 250, 0.3);
    }
    
    /* Highlight Overlay */
    #ext-inspector-highlight {
      position: fixed;
      pointer-events: none;
      background: rgba(96, 165, 250, 0.3);
      border: 2px solid #60a5fa;
      z-index: 2147483646;
      transition: all 0.1s ease;
    }
    #ext-inspector-highlight::after {
      content: attr(data-tag);
      position: absolute;
      top: -22px;
      left: -2px;
      background: #60a5fa;
      color: #1a1a2e;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 4px 4px 0 0;
      font-family: 'Segoe UI', sans-serif;
    }
    body.ext-inspector-active * { cursor: crosshair !important; }
    body.ext-inspector-active #ext-debug-panel,
    body.ext-inspector-active #ext-debug-panel * { cursor: default !important; }
  `;
};

ExtDebug.styles.inject = function() {
  if (document.getElementById('ext-debug-styles')) return;
  
  const style = document.createElement('style');
  style.id = 'ext-debug-styles';
  style.textContent = ExtDebug.styles.getCSS();
  document.head.appendChild(style);
};

ExtDebug.styles.remove = function() {
  const style = document.getElementById('ext-debug-styles');
  if (style) style.remove();
};
