// Bloqueador de Modais (SweetAlert2)

ExtDebug.modalBlocker = {};

ExtDebug.modalBlocker.closeSwalModal = function() {
  const swalContainer = document.querySelector('.swal2-container');
  
  if (swalContainer) {
    swalContainer.remove();
    console.log('[HTML Extractor] Modal fechado automaticamente');
  }
  
  const closeBtn = document.querySelector('.swal2-close');
  if (closeBtn) closeBtn.click();
  
  // Remove classes do body
  document.body.classList.remove('swal2-shown', 'swal2-height-auto');
  document.documentElement.classList.remove('swal2-shown', 'swal2-height-auto');
};

ExtDebug.modalBlocker.startObserver = function() {
  if (ExtDebug.state.observer) return;
  
  // Fecha modais existentes
  ExtDebug.modalBlocker.closeSwalModal();
  
  // Cria o observer
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const hasSwal = node.classList?.contains('swal2-container') ||
                          node.querySelector?.('.swal2-container');
          
          if (hasSwal) {
            setTimeout(ExtDebug.modalBlocker.closeSwalModal, 100);
          }
        }
      }
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  ExtDebug.state.observer = observer;
  console.log('[HTML Extractor] Observador ativado');
};

ExtDebug.modalBlocker.stopObserver = function() {
  const observer = ExtDebug.state.observer;
  
  if (observer) {
    observer.disconnect();
    ExtDebug.state.observer = null;
    console.log('[HTML Extractor] Observador desativado');
  }
};
