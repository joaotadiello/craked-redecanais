// Handler de Mensagens do Chrome Runtime

ExtDebug.messageHandler = {};

ExtDebug.messageHandler.init = function() {
  chrome.runtime.onMessage.addListener(ExtDebug.messageHandler.handleMessage);
};

ExtDebug.messageHandler.handleMessage = function(message, sender, sendResponse) {
  if (message.action === 'debugLog' && ExtDebug.state.debugEnabled) {
    ExtDebug.logs.add(message.type, message.message, message.data);
  }
};
