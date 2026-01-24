// Inicialização da Extensão

ExtDebug.init = {};

ExtDebug.init.loadFromStorage = function() {
  chrome.storage.local.get(['isEnabled', 'debugEnabled'], (data) => {
    ExtDebug.state.isEnabled = data.isEnabled || false;
    ExtDebug.state.debugEnabled = data.debugEnabled || false;
    
    if (ExtDebug.state.isEnabled) {
      ExtDebug.modalBlocker.startObserver();
    }
    
    if (ExtDebug.state.debugEnabled) {
      ExtDebug.panel.create();
    }
  });
};

ExtDebug.init.setupStorageListener = function() {
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace !== 'local') return;
    
    // Handle isEnabled change
    if (changes.isEnabled) {
      ExtDebug.state.isEnabled = changes.isEnabled.newValue;
      
      if (ExtDebug.state.isEnabled) {
        ExtDebug.modalBlocker.startObserver();
        if (ExtDebug.state.debugEnabled) {
          ExtDebug.logs.add('content', 'Extensão ativada', null);
        }
      } else {
        ExtDebug.modalBlocker.stopObserver();
        if (ExtDebug.state.debugEnabled) {
          ExtDebug.logs.add('content', 'Extensão desativada', null);
        }
      }
    }
    
    // Handle debugEnabled change
    if (changes.debugEnabled) {
      ExtDebug.state.debugEnabled = changes.debugEnabled.newValue;
      
      if (ExtDebug.state.debugEnabled) {
        ExtDebug.panel.create();
      } else {
        ExtDebug.panel.remove();
      }
    }
  });
};

ExtDebug.init.start = function() {
  ExtDebug.messageHandler.init();
  ExtDebug.init.loadFromStorage();
  ExtDebug.init.setupStorageListener();
};

// Auto-inicialização quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ExtDebug.init.start);
} else {
  ExtDebug.init.start();
}
