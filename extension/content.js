// Content script - executado em todas as páginas
// Fecha automaticamente modais de anúncio quando a extensão está ativa

(function() {
  let isEnabled = false;
  let observer = null;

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
  chrome.storage.local.get('isEnabled', ({ isEnabled: enabled }) => {
    isEnabled = enabled || false;
    if (isEnabled) {
      startObserver();
    }
  });

  // Escuta mudanças no estado
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.isEnabled) {
      isEnabled = changes.isEnabled.newValue;
      if (isEnabled) {
        startObserver();
      } else {
        stopObserver();
      }
    }
  });
})();
