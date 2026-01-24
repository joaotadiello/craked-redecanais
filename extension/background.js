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

// Envia log para todas as abas com debug ativo
async function broadcastDebugLog(type, message, data = null) {
  const { debugEnabled } = await chrome.storage.local.get('debugEnabled');
  if (!debugEnabled) return;

  const tabs = await chrome.tabs.query({});
  const logEntry = {
    action: 'debugLog',
    type,
    message,
    data,
    timestamp: new Date().toISOString()
  };

  for (const tab of tabs) {
    try {
      await chrome.tabs.sendMessage(tab.id, logEntry);
    } catch (e) {
      // Tab pode não ter content script carregado
    }
  }
}

// Set para rastrear abas que já foram processadas (evita duplicatas)
const processedTabs = new Set();

// Intercepta criação de novas abas
chrome.tabs.onCreated.addListener(async (tab) => {
  console.log('[Tab Created] Nova aba criada, ID:', tab.id);
  broadcastDebugLog('tab', 'Nova aba criada', { tabId: tab.id });
  
  // Se a aba já tem URL (ex: popup), verifica imediatamente
  if (tab.pendingUrl || tab.url) {
    const url = tab.pendingUrl || tab.url;
    await checkAndBlockTab(tab.id, url, 'onCreated');
  }
});

// Função centralizada para verificar e bloquear aba
async function checkAndBlockTab(tabId, url, source) {
  // Evita processar a mesma aba múltiplas vezes
  const key = `${tabId}-${url}`;
  if (processedTabs.has(key)) return;
  processedTabs.add(key);
  
  // Limpa após 5 segundos para não acumular memória
  setTimeout(() => processedTabs.delete(key), 5000);

  const { isEnabled, allowedUrls } = await chrome.storage.local.get(['isEnabled', 'allowedUrls']);
  
  if (!isEnabled) return;
  
  // Ignora URLs do sistema
  if (!url || 
      url.startsWith('chrome') || 
      url.startsWith('about:') || 
      url.startsWith('edge:') ||
      url.startsWith('moz-') ||
      url === 'about:blank') {
    return;
  }

  if (!isUrlAllowed(url, allowedUrls)) {
    console.log(`[Tab Blocked via ${source}] URL bloqueada:`, url);
    broadcastDebugLog('tab', `BLOQUEADA (${source})`, { tabId, url });
    
    try {
      await chrome.tabs.remove(tabId);
    } catch (e) {
      console.log('[Tab Block Error]', e);
    }
  }
}

// Intercepta ANTES da navegação começar (mais rápido)
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Só processa frame principal (não iframes)
  if (details.frameId !== 0) return;
  
  console.log('[WebNav] Navegação iniciando:', details.url);
  broadcastDebugLog('tab', 'Navegação iniciando', { tabId: details.tabId, url: details.url });
  
  await checkAndBlockTab(details.tabId, details.url, 'onBeforeNavigate');
});

// Verifica se uma URL é permitida
function isUrlAllowed(url, allowedUrls) {
  if (!allowedUrls || allowedUrls.length === 0) return false;
  
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    for (const pattern of allowedUrls) {
      // Padrão wildcard: *texto*
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'), 'i');
        if (regex.test(url) || regex.test(hostname)) {
          return true;
        }
      } else {
        // Domínio exato ou subdomínio
        if (hostname === pattern || hostname.endsWith('.' + pattern)) {
          return true;
        }
      }
    }
  } catch (e) {
    // URL inválida
    return false;
  }
  
  return false;
}

// Captura a URL quando a aba é atualizada (backup caso webNavigation não pegue)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    console.log('[Tab Updated] URL aberta:', changeInfo.url);
    broadcastDebugLog('tab', 'URL atualizada', { tabId, url: changeInfo.url });
    
    await checkAndBlockTab(tabId, changeInfo.url, 'onUpdated');
  }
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
