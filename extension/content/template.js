// Template HTML do Debug Panel

ExtDebug.template = {};

ExtDebug.template.getHTML = function() {
  return `
    <div class="ext-debug-header">
      <span class="ext-debug-title">🔧 DevTools</span>
      <div class="ext-debug-buttons">
        <button class="ext-debug-btn ext-debug-clear" title="Limpar logs">🗑</button>
        <button class="ext-debug-btn ext-debug-minimize" title="Minimizar">−</button>
      </div>
    </div>
    <div class="ext-debug-main-tabs">
      <button class="ext-debug-main-tab active" data-main="logs">📋 Logs</button>
      <button class="ext-debug-main-tab" data-main="elements">🔍 Elementos</button>
    </div>
    <div class="ext-debug-content">
      <!-- Seção de Logs -->
      <div class="ext-debug-section ext-debug-logs-section active">
        <div class="ext-debug-sub-tabs">
          <button class="ext-debug-tab active" data-tab="all">Todos</button>
          <button class="ext-debug-tab" data-tab="tabs">Abas</button>
          <button class="ext-debug-tab" data-tab="requests">Requests</button>
          <button class="ext-debug-tab" data-tab="responses">Responses</button>
        </div>
        <div class="ext-debug-logs"></div>
      </div>
      <!-- Seção de Elementos -->
      <div class="ext-debug-section ext-debug-elements-section">
        <div class="ext-debug-inspector-toolbar">
          <button class="ext-debug-inspector-btn" id="ext-inspector-select" title="Selecionar elemento">
            🎯 Selecionar Elemento
          </button>
          <button class="ext-debug-inspector-btn ext-copy-html-btn" id="ext-copy-html" title="Copiar HTML da página">
            📄 Copiar HTML
          </button>
        </div>
        <div class="ext-debug-inspector-content">
          <div class="ext-debug-inspector-empty">
            <div class="ext-debug-inspector-empty-icon">🎯</div>
            <div>Clique em "Selecionar Elemento"<br>e escolha um elemento na página</div>
          </div>
        </div>
      </div>
    </div>
  `;
};
