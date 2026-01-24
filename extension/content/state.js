// Estado global compartilhado entre os módulos
// Namespace para evitar conflitos globais

window.ExtDebug = window.ExtDebug || {};

ExtDebug.state = {
  isEnabled: false,
  debugEnabled: false,
  observer: null,
  debugPanel: null,
  debugLogs: [],
  currentFilter: 'all',
  currentMainTab: 'logs',
  inspectorEnabled: false,
  selectedElement: null,
  highlightOverlay: null
};

// Getters e Setters para facilitar acesso
ExtDebug.getState = function(key) {
  return ExtDebug.state[key];
};

ExtDebug.setState = function(key, value) {
  ExtDebug.state[key] = value;
};

ExtDebug.updateState = function(updates) {
  Object.assign(ExtDebug.state, updates);
};
