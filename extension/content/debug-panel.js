// Criação e Gerenciamento do Debug Panel

ExtDebug.panel = {};

ExtDebug.panel.create = function () {
  if (ExtDebug.state.debugPanel) return;

  // Injeta estilos
  ExtDebug.styles.inject();

  // Cria o painel
  const panel = document.createElement('div');
  panel.id = 'ext-debug-panel';
  panel.innerHTML = ExtDebug.template.getHTML();

  document.body.appendChild(panel);
  ExtDebug.state.debugPanel = panel;

  // Setup event listeners
  ExtDebug.panel.setupEventListeners();

  // Inicializa o inspetor (cria highlight e renderiza árvore)
  ExtDebug.inspector.init();

  // Renderiza logs iniciais
  ExtDebug.logs.render();
  ExtDebug.logs.add('content', 'DevTools ativado', null);
};

ExtDebug.panel.remove = function () {
  ExtDebug.inspector.disable();
  ExtDebug.inspector.removeHighlight();

  const panel = ExtDebug.state.debugPanel;
  if (panel) {
    panel.remove();
    ExtDebug.state.debugPanel = null;
  }

  ExtDebug.styles.remove();
};

ExtDebug.panel.setupEventListeners = function () {
  const panel = ExtDebug.state.debugPanel;
  if (!panel) return;

  const clearBtn = panel.querySelector('.ext-debug-clear');
  const minimizeBtn = panel.querySelector('.ext-debug-minimize');
  const header = panel.querySelector('.ext-debug-header');
  const inspectorBtn = panel.querySelector('#ext-inspector-select');

  // Clear logs
  clearBtn.addEventListener('click', ExtDebug.logs.clear);

  // Minimize
  minimizeBtn.addEventListener('click', () => {
    panel.classList.toggle('minimized');
    minimizeBtn.textContent = panel.classList.contains('minimized') ? '+' : '−';
  });

  // Main tabs (Logs / Elementos)
  ExtDebug.panel.setupMainTabs();

  // Sub tabs (Todos, Abas, Requests, Responses)
  ExtDebug.panel.setupSubTabs();

  // Inspector button
  if (inspectorBtn) {
    inspectorBtn.addEventListener('click', ExtDebug.inspector.toggle);
  }

  // Copy HTML button
  const copyHtmlBtn = panel.querySelector('#ext-copy-html');
  if (copyHtmlBtn) {
    copyHtmlBtn.addEventListener('click', ExtDebug.panel.copyPageHTML);
  }

  // Drag functionality
  ExtDebug.panel.setupDrag(header);
};

ExtDebug.panel.setupMainTabs = function () {
  const panel = ExtDebug.state.debugPanel;

  panel.querySelectorAll('.ext-debug-main-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active de todas
      panel.querySelectorAll('.ext-debug-main-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      ExtDebug.state.currentMainTab = tab.dataset.main;

      // Toggle sections
      const logsSection = panel.querySelector('.ext-debug-logs-section');
      const elementsSection = panel.querySelector('.ext-debug-elements-section');

      logsSection.classList.toggle('active', ExtDebug.state.currentMainTab === 'logs');
      elementsSection.classList.toggle('active', ExtDebug.state.currentMainTab === 'elements');

    });
  });
};

ExtDebug.panel.setupSubTabs = function () {
  const panel = ExtDebug.state.debugPanel;

  panel.querySelectorAll('.ext-debug-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      panel.querySelectorAll('.ext-debug-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      ExtDebug.state.currentFilter = tab.dataset.tab;
      ExtDebug.logs.render();
    });
  });
};

ExtDebug.panel.setupDrag = function (header) {
  const panel = ExtDebug.state.debugPanel;
  let isDragging = false;
  let offsetX, offsetY;

  header.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('ext-debug-btn')) return;

    isDragging = true;
    offsetX = e.clientX - panel.offsetLeft;
    offsetY = e.clientY - panel.offsetTop;
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    panel.style.left = (e.clientX - offsetX) + 'px';
    panel.style.top = (e.clientY - offsetY) + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
};

ExtDebug.panel.copyPageHTML = async function () {
  const btn = ExtDebug.state.debugPanel?.querySelector('#ext-copy-html');

  try {
    // Pega o HTML completo da página (excluindo elementos da extensão)
    const clone = document.documentElement.cloneNode(true);

    // Remove elementos da extensão do clone
    const extElements = clone.querySelectorAll('#ext-debug-panel, #ext-inspector-highlight, #ext-debug-styles');
    extElements.forEach(el => el.remove());

    const html = clone.outerHTML;

    await navigator.clipboard.writeText(html);

    if (btn) {
      const originalText = btn.textContent;
      btn.textContent = '✓ Copiado!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove('copied');
      }, 2000);
    }
  } catch (e) {
    if (btn) {
      btn.textContent = '✗ Erro';
      setTimeout(() => {
        btn.textContent = '📄 Copiar HTML';
      }, 2000);
    }
  }
};


{/* <div class="clearfix"></div>
								<div itemprop="description">
					<p>
            <img src="/imgs-videos/Series/O%20Roubo%20Capa.jpg">
            <br>
            <span style="font-size: x-large;">
              <strong>1ª Temporada</strong>
              </span>
              <br>
              <strong>Episódio 01 - </strong>Preencha ou Morra - <a href="/o-roubo-1a-temporada-episodio-01-preencha-ou-morra_e4f2a74ea.html" target="_blank" rel="noopener"><strong>Assistir</strong></a>
              <br>
              <strong>Episódio 02 - </strong>O Prêmio - <a href="/o-roubo-1a-temporada-episodio-02-o-premio_6324a0f7e.html" target="_blank" rel="noopener"><strong>Assistir</strong></a><br><strong>Episódio 03 - </strong>Fuga Curta - <a href="/o-roubo-1a-temporada-episodio-03-fuga-curta_b8e99668c.html" target="_blank" rel="noopener"><strong>Assistir</strong></a><br><strong>Episódio 04 - </strong>Alto Risco - <a href="/o-roubo-1a-temporada-episodio-04-alto-risco_fe0986d13.html" target="_blank" rel="noopener"><strong>Assistir</strong></a><br><strong>Episódio 05 - </strong>Se Pague Primeiro - <a href="/o-roubo-1a-temporada-episodio-05-se-pague-primeiro_41f334f34.html" target="_blank" rel="noopener"><strong>Assistir</strong></a><br><strong>Episódio 06 - </strong>Saldo Positivo - <a href="/o-roubo-1a-temporada-episodio-06-saldo-positivo_521964148.html" target="_blank" rel="noopener"><strong>Assistir</strong></a></p>				</div> */}
