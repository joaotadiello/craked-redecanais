// Background service worker
// Gerencia o estado global da extensão

// Inicializa o estado quando a extensão é instalada
chrome.runtime.onInstalled.addListener(async () => {
  const { isEnabled } = await chrome.storage.local.get('isEnabled');
  
  if (isEnabled === undefined) {
    await chrome.storage.local.set({ isEnabled: false });
  }
  
  console.log('[HTML Extractor] Extensão instalada');
});

// Escuta mensagens de outros scripts (para uso futuro)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getStatus') {
    chrome.storage.local.get('isEnabled', (data) => {
      sendResponse({ isEnabled: data.isEnabled });
    });
    return true; // Indica resposta assíncrona
  }
});
