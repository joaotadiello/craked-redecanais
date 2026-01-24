// Gerenciamento de Logs do Debug Panel

ExtDebug.logs = {};

ExtDebug.logs.add = function(type, message, data) {
  const log = {
    type,
    message,
    data,
    timestamp: new Date().toISOString()
  };
  
  ExtDebug.state.debugLogs.push(log);
  
  // Limita a 100 logs
  if (ExtDebug.state.debugLogs.length > 100) {
    ExtDebug.state.debugLogs.shift();
  }
  
  ExtDebug.logs.render();
};

ExtDebug.logs.clear = function() {
  ExtDebug.state.debugLogs = [];
  ExtDebug.logs.render();
};

ExtDebug.logs.getFiltered = function() {
  const filter = ExtDebug.state.currentFilter;
  const logs = ExtDebug.state.debugLogs;
  
  if (filter === 'all') return logs;
  if (filter === 'tabs') return logs.filter(l => l.type === 'tab' || l.type === 'content');
  if (filter === 'requests') return logs.filter(l => l.type === 'request' || l.type === 'request-headers' || l.type === 'request-error');
  if (filter === 'responses') return logs.filter(l => l.type === 'response');
  
  return logs;
};

ExtDebug.logs.renderExpandableData = function(data, index) {
  if (!data) return '';
  
  const sections = [];
  
  if (data.url) {
    sections.push(`
      <div class="ext-debug-expandable">
        <button class="ext-debug-expand-btn" data-target="url-${index}">
          <span class="arrow">▶</span> URL
        </button>
        <div class="ext-debug-expand-content" id="url-${index}">
          <pre>${data.url}</pre>
        </div>
      </div>
    `);
  }
  
  if (data.requestHeaders) {
    const headersText = data.requestHeaders.map(h => `${h.name}: ${h.value}`).join('\n');
    sections.push(`
      <div class="ext-debug-expandable">
        <button class="ext-debug-expand-btn" data-target="reqheaders-${index}">
          <span class="arrow">▶</span> Request Headers (${data.requestHeaders.length})
        </button>
        <div class="ext-debug-expand-content" id="reqheaders-${index}">
          <pre>${headersText}</pre>
        </div>
      </div>
    `);
  }
  
  if (data.responseHeaders) {
    const headersText = data.responseHeaders.map(h => `${h.name}: ${h.value}`).join('\n');
    sections.push(`
      <div class="ext-debug-expandable">
        <button class="ext-debug-expand-btn" data-target="resheaders-${index}">
          <span class="arrow">▶</span> Response Headers (${data.responseHeaders.length})
        </button>
        <div class="ext-debug-expand-content" id="resheaders-${index}">
          <pre>${headersText}</pre>
        </div>
      </div>
    `);
  }
  
  if (data.statusCode) {
    sections.push(`
      <div class="ext-debug-log-data">Status: ${data.statusCode} ${data.statusLine || ''}</div>
    `);
  }
  
  if (data.error) {
    sections.push(`
      <div class="ext-debug-log-data" style="color: #ef4444;">Error: ${data.error}</div>
    `);
  }
  
  // Dados genéricos
  if (sections.length === 0 && data) {
    const filtered = { ...data };
    delete filtered.requestHeaders;
    delete filtered.responseHeaders;
    
    if (Object.keys(filtered).length > 0) {
      sections.push(`
        <div class="ext-debug-expandable">
          <button class="ext-debug-expand-btn" data-target="data-${index}">
            <span class="arrow">▶</span> Dados
          </button>
          <div class="ext-debug-expand-content" id="data-${index}">
            <pre>${JSON.stringify(filtered, null, 2)}</pre>
          </div>
        </div>
      `);
    }
  }
  
  return sections.join('');
};

ExtDebug.logs.renderLogItem = function(log, index) {
  const globalIndex = ExtDebug.state.debugLogs.indexOf(log);
  const time = new Date(log.timestamp).toLocaleTimeString();
  
  return `
    <div class="ext-debug-log ${log.type}">
      <div class="ext-debug-log-time">${time}</div>
      <span class="ext-debug-log-type ${log.type}">${log.type}</span>
      <span class="ext-debug-log-message">${log.message}</span>
      ${ExtDebug.logs.renderExpandableData(log.data, index)}
      <div class="ext-debug-log-actions">
        <button class="ext-debug-copy-btn" data-index="${globalIndex}">📋 Copiar</button>
      </div>
    </div>
  `;
};

ExtDebug.logs.setupExpandListeners = function(container) {
  container.querySelectorAll('.ext-debug-expand-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const content = document.getElementById(btn.dataset.target);
      if (content) {
        content.classList.toggle('show');
        btn.classList.toggle('expanded');
      }
    });
  });
};

ExtDebug.logs.setupCopyListeners = function(container) {
  container.querySelectorAll('.ext-debug-copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const log = ExtDebug.state.debugLogs[parseInt(btn.dataset.index)];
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
};

ExtDebug.logs.render = function() {
  const panel = ExtDebug.state.debugPanel;
  if (!panel) return;
  
  const logsContainer = panel.querySelector('.ext-debug-logs');
  if (!logsContainer) return;
  
  const filteredLogs = ExtDebug.logs.getFiltered();
  
  if (filteredLogs.length === 0) {
    logsContainer.innerHTML = '<div class="ext-debug-empty">Nenhum log ainda...</div>';
    return;
  }
  
  logsContainer.innerHTML = filteredLogs
    .map((log, index) => ExtDebug.logs.renderLogItem(log, index))
    .join('');
  
  ExtDebug.logs.setupExpandListeners(logsContainer);
  ExtDebug.logs.setupCopyListeners(logsContainer);
  
  // Auto-scroll para o final
  logsContainer.scrollTop = logsContainer.scrollHeight;
};
