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

// Set para rastrear NOVAS abas (criadas via popup/link)
// Só essas serão bloqueadas - abas existentes não são afetadas
const newTabs = new Set();
const processedTabs = new Set();

// Intercepta criação de novas abas
chrome.tabs.onCreated.addListener(async (tab) => {
  console.log('[Tab Created] Nova aba criada, ID:', tab.id);
  broadcastDebugLog('tab', 'Nova aba criada', { tabId: tab.id });
  
  // Marca como nova aba - candidata a bloqueio
  newTabs.add(tab.id);
  
  // Remove do set após 10 segundos (tempo suficiente para carregar)
  setTimeout(() => newTabs.delete(tab.id), 10000);
  
  // Se a aba já tem URL (ex: popup), verifica imediatamente
  if (tab.pendingUrl || tab.url) {
    const url = tab.pendingUrl || tab.url;
    await checkAndBlockTab(tab.id, url, 'onCreated');
  }
});

// Função centralizada para verificar e bloquear aba
async function checkAndBlockTab(tabId, url, source) {
  // SÓ bloqueia abas que foram RECÉM CRIADAS (não a aba atual do usuário)
  if (!newTabs.has(tabId)) {
    return;
  }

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
    
    // Remove do set de novas abas
    newTabs.delete(tabId);
    
    try {
      await chrome.tabs.remove(tabId);
    } catch (e) {
      console.log('[Tab Block Error]', e);
    }
  }
}

// Intercepta ANTES da navegação começar (mais rápido) - SÓ para novas abas
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Só processa frame principal (não iframes)
  if (details.frameId !== 0) return;
  
  // Só loga se for nova aba ou se debug estiver ativo
  if (newTabs.has(details.tabId)) {
    console.log('[WebNav] Navegação em nova aba:', details.url);
    broadcastDebugLog('tab', 'Navegação (nova aba)', { tabId: details.tabId, url: details.url });
    await checkAndBlockTab(details.tabId, details.url, 'onBeforeNavigate');
  }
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

// Captura a URL quando a aba é atualizada (backup) - SÓ para novas abas
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && newTabs.has(tabId)) {
    console.log('[Tab Updated] Nova aba atualizada:', changeInfo.url);
    broadcastDebugLog('tab', 'Atualização (nova aba)', { tabId, url: changeInfo.url });
    
    await checkAndBlockTab(tabId, changeInfo.url, 'onUpdated');
  }
});

// ========== WEB REQUEST LOGGING ==========

// Envia log de request para a aba específica
async function sendRequestLog(tabId, type, data) {
  const { debugEnabled } = await chrome.storage.local.get('debugEnabled');
  if (!debugEnabled) return;

  try {
    await chrome.tabs.sendMessage(tabId, {
      action: 'debugLog',
      type: type,
      message: data.method ? `${data.method} ${data.type || ''}` : 'Response',
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (e) {
    // Tab pode não ter content script
  }
}

// Captura requisições iniciadas
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (details.tabId < 0) return; // Ignora requests sem tab (service worker, etc)
    
    const data = {
      requestId: details.requestId,
      method: details.method,
      url: details.url,
      type: details.type,
      timeStamp: details.timeStamp
    };
    
    sendRequestLog(details.tabId, 'request', data);
  },
  { urls: ["<all_urls>"] }
);

// Captura headers da requisição
chrome.webRequest.onSendHeaders.addListener(
  (details) => {
    if (details.tabId < 0) return;
    
    const data = {
      requestId: details.requestId,
      url: details.url,
      requestHeaders: details.requestHeaders
    };
    
    sendRequestLog(details.tabId, 'request-headers', data);
  },
  { urls: ["<all_urls>"] },
  ["requestHeaders"]
);

// Captura resposta
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId < 0) return;
    
    const data = {
      requestId: details.requestId,
      url: details.url,
      statusCode: details.statusCode,
      statusLine: details.statusLine,
      responseHeaders: details.responseHeaders,
      fromCache: details.fromCache,
      type: details.type
    };
    
    sendRequestLog(details.tabId, 'response', data);
  },
  { urls: ["<all_urls>"] },
  ["responseHeaders"]
);

// Captura erros de requisição
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (details.tabId < 0) return;
    
    const data = {
      requestId: details.requestId,
      url: details.url,
      error: details.error,
      type: details.type
    };
    
    sendRequestLog(details.tabId, 'request-error', data);
  },
  { urls: ["<all_urls>"] }
);

// ========== FIM WEB REQUEST LOGGING ==========

// Escuta mensagens de outros scripts (para uso futuro)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getStatus') {
    chrome.storage.local.get('isEnabled', (data) => {
      sendResponse({ isEnabled: data.isEnabled });
    });
    return true; // Indica resposta assíncrona
  }
});
