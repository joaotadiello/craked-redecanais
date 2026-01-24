// Content script - executado em todas as páginas
// Fecha automaticamente modais de anúncio quando a extensão está ativa

(function() {
  let isEnabled = false;
  let debugEnabled = false;
  let observer = null;
  let debugPanel = null;
  let debugLogs = [];

  // ========== DEBUG PANEL ==========
  
  function createDebugPanel() {
    if (debugPanel) return;

    debugPanel = document.createElement('div');
    debugPanel.id = 'ext-debug-panel';
    debugPanel.innerHTML = `
      <div class="ext-debug-header">
        <span class="ext-debug-title">🔧 Debug Panel</span>
        <div class="ext-debug-buttons">
          <button class="ext-debug-btn ext-debug-clear" title="Limpar logs">🗑</button>
          <button class="ext-debug-btn ext-debug-minimize" title="Minimizar">−</button>
        </div>
      </div>
      <div class="ext-debug-content">
        <div class="ext-debug-logs"></div>
      </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      #ext-debug-panel {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 350px;
        max-height: 400px;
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
      #ext-debug-panel.minimized .ext-debug-content {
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
        font-size: 13px;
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
      .ext-debug-content {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .ext-debug-logs {
        flex: 1;
        overflow-y: auto;
        padding: 10px;
        max-height: 320px;
      }
      .ext-debug-log {
        padding: 8px 10px;
        margin-bottom: 6px;
        background: rgba(255,255,255,0.05);
        border-radius: 6px;
        border-left: 3px solid #06d6a0;
        word-break: break-all;
      }
      .ext-debug-log.tab {
        border-left-color: #ffd166;
      }
      .ext-debug-log.error {
        border-left-color: #ef4444;
      }
      .ext-debug-log.content {
        border-left-color: #06d6a0;
      }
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
      .ext-debug-log-type.tab {
        background: #ffd166;
        color: #1a1a2e;
      }
      .ext-debug-log-type.content {
        background: #06d6a0;
        color: #1a1a2e;
      }
      .ext-debug-log-message {
        color: #e4e4e7;
      }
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
    `;

    document.head.appendChild(style);
    document.body.appendChild(debugPanel);

    // Event listeners
    const clearBtn = debugPanel.querySelector('.ext-debug-clear');
    const minimizeBtn = debugPanel.querySelector('.ext-debug-minimize');
    const header = debugPanel.querySelector('.ext-debug-header');

    clearBtn.addEventListener('click', clearDebugLogs);
    minimizeBtn.addEventListener('click', () => {
      debugPanel.classList.toggle('minimized');
      minimizeBtn.textContent = debugPanel.classList.contains('minimized') ? '+' : '−';
    });

    // Drag functionality
    let isDragging = false;
    let offsetX, offsetY;

    header.addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('ext-debug-btn')) return;
      isDragging = true;
      offsetX = e.clientX - debugPanel.offsetLeft;
      offsetY = e.clientY - debugPanel.offsetTop;
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      debugPanel.style.left = (e.clientX - offsetX) + 'px';
      debugPanel.style.top = (e.clientY - offsetY) + 'px';
      debugPanel.style.right = 'auto';
      debugPanel.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });

    renderDebugLogs();
    addDebugLog('content', 'Debug panel ativado', null);
  }

  function removeDebugPanel() {
    if (debugPanel) {
      debugPanel.remove();
      debugPanel = null;
    }
  }

  function addDebugLog(type, message, data) {
    const log = {
      type,
      message,
      data,
      timestamp: new Date().toISOString()
    };
    debugLogs.push(log);
    
    // Mantém apenas os últimos 100 logs
    if (debugLogs.length > 100) {
      debugLogs.shift();
    }
    
    renderDebugLogs();
  }

  function clearDebugLogs() {
    debugLogs = [];
    renderDebugLogs();
  }

  function renderDebugLogs() {
    if (!debugPanel) return;
    
    const logsContainer = debugPanel.querySelector('.ext-debug-logs');
    
    if (debugLogs.length === 0) {
      logsContainer.innerHTML = '<div class="ext-debug-empty">Nenhum log ainda...</div>';
      return;
    }

    logsContainer.innerHTML = debugLogs.map((log, index) => `
      <div class="ext-debug-log ${log.type}">
        <div class="ext-debug-log-time">${new Date(log.timestamp).toLocaleTimeString()}</div>
        <span class="ext-debug-log-type ${log.type}">${log.type}</span>
        <span class="ext-debug-log-message">${log.message}</span>
        ${log.data ? `<div class="ext-debug-log-data">${JSON.stringify(log.data, null, 2)}</div>` : ''}
        <div class="ext-debug-log-actions">
          <button class="ext-debug-copy-btn" data-index="${index}">📋 Copiar</button>
        </div>
      </div>
    `).join('');

    // Event listeners para copiar
    logsContainer.querySelectorAll('.ext-debug-copy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const index = parseInt(btn.dataset.index);
        const log = debugLogs[index];
        const text = `[${log.timestamp}] [${log.type.toUpperCase()}] ${log.message}${log.data ? '\n' + JSON.stringify(log.data, null, 2) : ''}`;
        
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = '✓ Copiado';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = '📋 Copiar';
            btn.classList.remove('copied');
          }, 1500);
        } catch (e) {
          btn.textContent = '✗ Erro';
          setTimeout(() => {
            btn.textContent = '📋 Copiar';
          }, 1500);
        }
      });
    });

    // Scroll para o final
    logsContainer.scrollTop = logsContainer.scrollHeight;
  }

  // Escuta mensagens do background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'debugLog' && debugEnabled) {
      addDebugLog(message.type, message.message, message.data);
    }
  });

  // ========== FIM DEBUG PANEL ==========

  // Fecha o modal do SweetAlert2
  function closeSwalModal() {
    const swalContainer = document.querySelector('.swal2-container');
    if (swalContainer) {
      swalContainer.remove();
      console.log('[HTML Extractor] Modal fechado automaticamente');
    }

    // Também tenta clicar no botão de fechar se existir
    const closeBtn = document.querySelector('.swal2-close');
    if (closeBtn) {
      closeBtn.click();
    }

    // Remove classe que pode bloquear scroll
    document.body.classList.remove('swal2-shown', 'swal2-height-auto');
    document.documentElement.classList.remove('swal2-shown', 'swal2-height-auto');
  }

  // Inicia observador para detectar quando o modal aparece
  function startObserver() {
    if (observer) return;

    // Fecha modal se já existir
    closeSwalModal();

    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Verifica se é o container do swal2 ou contém ele
            if (node.classList?.contains('swal2-container') || 
                node.querySelector?.('.swal2-container')) {
              setTimeout(closeSwalModal, 100);
            }
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    console.log('[HTML Extractor] Observador ativado - modais serão fechados automaticamente');
  }

  // Para o observador
  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
      console.log('[HTML Extractor] Observador desativado');
    }
  }

  // Verifica estado inicial
  chrome.storage.local.get(['isEnabled', 'debugEnabled'], (data) => {
    isEnabled = data.isEnabled || false;
    debugEnabled = data.debugEnabled || false;
    
    if (isEnabled) {
      startObserver();
    }
    if (debugEnabled) {
      createDebugPanel();
    }
  });

  // Escuta mudanças no estado
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
      if (changes.isEnabled) {
        isEnabled = changes.isEnabled.newValue;
        if (isEnabled) {
          startObserver();
          if (debugEnabled) addDebugLog('content', 'Extensão ativada', null);
        } else {
          stopObserver();
          if (debugEnabled) addDebugLog('content', 'Extensão desativada', null);
        }
      }
      
      if (changes.debugEnabled) {
        debugEnabled = changes.debugEnabled.newValue;
        if (debugEnabled) {
          createDebugPanel();
        } else {
          removeDebugPanel();
        }
      }
    }
  });
})();
