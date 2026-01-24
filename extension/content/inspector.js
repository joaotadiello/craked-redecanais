// Inspetor de Elementos - Selecionar na página

ExtDebug.inspector = {};

// ========== HIGHLIGHT OVERLAY ==========

ExtDebug.inspector.createHighlight = function() {
  if (ExtDebug.state.highlightOverlay) return;
  
  const overlay = document.createElement('div');
  overlay.id = 'ext-inspector-highlight';
  overlay.style.display = 'none';
  document.body.appendChild(overlay);
  
  ExtDebug.state.highlightOverlay = overlay;
};

ExtDebug.inspector.removeHighlight = function() {
  const overlay = ExtDebug.state.highlightOverlay;
  if (overlay) {
    overlay.remove();
    ExtDebug.state.highlightOverlay = null;
  }
};

ExtDebug.inspector.updateHighlight = function(element) {
  const overlay = ExtDebug.state.highlightOverlay;
  
  if (!overlay || !element) {
    if (overlay) overlay.style.display = 'none';
    return;
  }
  
  const rect = element.getBoundingClientRect();
  
  overlay.style.display = 'block';
  overlay.style.left = rect.left + 'px';
  overlay.style.top = rect.top + 'px';
  overlay.style.width = rect.width + 'px';
  overlay.style.height = rect.height + 'px';
  
  let tagInfo = element.tagName.toLowerCase();
  if (element.id) tagInfo += `#${element.id}`;
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.split(' ').filter(c => c).slice(0, 2);
    if (classes.length) tagInfo += `.${classes.join('.')}`;
  }
  
  overlay.setAttribute('data-tag', tagInfo);
};

ExtDebug.inspector.hideHighlight = function() {
  const overlay = ExtDebug.state.highlightOverlay;
  if (overlay) overlay.style.display = 'none';
};

// ========== INSPECTOR MODE ==========

ExtDebug.inspector.toggle = function() {
  if (ExtDebug.state.inspectorEnabled) {
    ExtDebug.inspector.disable();
  } else {
    ExtDebug.inspector.enable();
  }
};

ExtDebug.inspector.enable = function() {
  ExtDebug.state.inspectorEnabled = true;
  document.body.classList.add('ext-inspector-active');
  
  const btn = ExtDebug.state.debugPanel?.querySelector('#ext-inspector-select');
  if (btn) {
    btn.classList.add('active');
    btn.textContent = '❌ Cancelar Seleção';
  }
  
  document.addEventListener('mousemove', ExtDebug.inspector.handleMouseMove);
  document.addEventListener('click', ExtDebug.inspector.handleClick, true);
  document.addEventListener('keydown', ExtDebug.inspector.handleKeyDown);
};

ExtDebug.inspector.disable = function(hideOverlay = false) {
  ExtDebug.state.inspectorEnabled = false;
  document.body.classList.remove('ext-inspector-active');
  
  const btn = ExtDebug.state.debugPanel?.querySelector('#ext-inspector-select');
  if (btn) {
    btn.classList.remove('active');
    btn.textContent = '🎯 Selecionar Elemento';
  }
  
  document.removeEventListener('mousemove', ExtDebug.inspector.handleMouseMove);
  document.removeEventListener('click', ExtDebug.inspector.handleClick, true);
  document.removeEventListener('keydown', ExtDebug.inspector.handleKeyDown);
  
  // Só esconde o overlay se não houver elemento selecionado
  if (hideOverlay || !ExtDebug.state.selectedElement) {
    ExtDebug.inspector.hideHighlight();
  }
};

// ========== EVENT HANDLERS ==========

ExtDebug.inspector.handleMouseMove = function(e) {
  if (!ExtDebug.state.inspectorEnabled) return;
  
  const element = document.elementFromPoint(e.clientX, e.clientY);
  
  if (element?.closest('#ext-debug-panel') || element?.id === 'ext-inspector-highlight') {
    ExtDebug.inspector.hideHighlight();
    return;
  }
  
  ExtDebug.inspector.updateHighlight(element);
};

ExtDebug.inspector.handleClick = function(e) {
  if (!ExtDebug.state.inspectorEnabled) return;
  
  const element = document.elementFromPoint(e.clientX, e.clientY);
  
  if (element?.closest('#ext-debug-panel') || element?.id === 'ext-inspector-highlight') {
    return;
  }
  
  e.preventDefault();
  e.stopPropagation();
  
  ExtDebug.inspector.selectElement(element);
  ExtDebug.inspector.disable();
};

ExtDebug.inspector.handleKeyDown = function(e) {
  if (e.key === 'Escape') {
    ExtDebug.inspector.disable(true);
  }
};

// ========== ELEMENT SELECTION ==========

ExtDebug.inspector.selectElement = function(element) {
  if (!element) return;
  
  ExtDebug.state.selectedElement = element;
  ExtDebug.inspector.updateHighlight(element);
  ExtDebug.inspector.renderInfo(element);
};

// ========== UTILITIES ==========

ExtDebug.inspector.getSelector = function(element) {
  if (!element) return '';
  
  if (element.id) return `#${element.id}`;
  
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.split(' ').filter(c => c);
    if (classes.length) {
      const selector = `${element.tagName.toLowerCase()}.${classes.join('.')}`;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
  }
  
  const path = [];
  let current = element;
  
  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    
    if (current.id) {
      path.unshift(`#${current.id}`);
      break;
    }
    
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(c => c.tagName === current.tagName);
      if (siblings.length > 1) {
        selector += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }
    
    path.unshift(selector);
    current = parent;
  }
  
  return path.join(' > ');
};

ExtDebug.inspector.getComputedStyles = function(element) {
  const computed = window.getComputedStyle(element);
  const important = [
    'display', 'position', 'width', 'height',
    'margin', 'padding', 'color', 'background',
    'font-size', 'font-weight', 'border', 'z-index',
    'overflow', 'opacity'
  ];
  
  return important
    .map(prop => ({ name: prop, value: computed.getPropertyValue(prop) }))
    .filter(s => s.value && s.value !== 'none' && s.value !== 'auto');
};

ExtDebug.inspector.getDOMTree = function(element) {
  const tree = [];
  
  // Parents
  let parent = element.parentElement;
  const parents = [];
  let depth = 0;
  
  while (parent && parent !== document.body && depth < 3) {
    parents.unshift({
      tag: parent.tagName.toLowerCase(),
      id: parent.id,
      class: parent.className
    });
    parent = parent.parentElement;
    depth++;
  }
  
  parents.forEach(p => tree.push({ ...p, type: 'parent' }));
  
  // Current
  tree.push({
    tag: element.tagName.toLowerCase(),
    id: element.id,
    class: element.className,
    type: 'current'
  });
  
  // Children
  Array.from(element.children).slice(0, 3).forEach(child => {
    tree.push({
      tag: child.tagName.toLowerCase(),
      id: child.id,
      class: child.className,
      type: 'child'
    });
  });
  
  if (element.children.length > 3) {
    tree.push({ tag: `... +${element.children.length - 3} mais`, type: 'child' });
  }
  
  return tree;
};

// ========== RENDER INFO ==========

ExtDebug.inspector.renderInfo = function(element) {
  const panel = ExtDebug.state.debugPanel;
  if (!panel) return;
  
  const content = panel.querySelector('.ext-debug-inspector-content');
  if (!content) return;
  
  const rect = element.getBoundingClientRect();
  const computed = ExtDebug.inspector.getComputedStyles(element);
  const tree = ExtDebug.inspector.getDOMTree(element);
  const selector = ExtDebug.inspector.getSelector(element);
  const attrs = Array.from(element.attributes).filter(a => !['class', 'id', 'style'].includes(a.name));
  
  const classInfo = element.className && typeof element.className === 'string'
    ? `<div class="ext-inspector-class">.${element.className.split(' ').filter(c => c).join(' .')}</div>`
    : '';
  
  const attrsHTML = attrs.length > 0 ? `
    <div class="ext-inspector-section">
      <div class="ext-inspector-section-title">Atributos</div>
      <div class="ext-inspector-attrs">
        ${attrs.map(a => `
          <div class="ext-inspector-attr">
            <span class="ext-inspector-attr-name">${a.name}</span>=<span class="ext-inspector-attr-value">"${a.value}"</span>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';
  
  const stylesHTML = computed.map(s => `
    <div class="ext-inspector-style-item">
      <span class="ext-inspector-style-name">${s.name}</span>
      <span class="ext-inspector-style-value">${s.value}</span>
    </div>
  `).join('');
  
  const treeHTML = tree.map(t => {
    const indent = t.type === 'parent' ? '' : t.type === 'current' ? '  ' : '    ';
    const prefix = t.type === 'child' ? '└ ' : t.type === 'current' ? '▶ ' : '';
    const idStr = t.id ? ` id="${t.id}"` : '';
    const classStr = t.class && typeof t.class === 'string'
      ? ` class="${t.class.split(' ').filter(c => c).slice(0, 2).join(' ')}"`
      : '';
    
    return `<div class="ext-inspector-dom-item ${t.type}">${indent}${prefix}&lt;${t.tag}${idStr}${classStr}&gt;</div>`;
  }).join('');
  
  content.innerHTML = `
    <div class="ext-inspector-section">
      <div class="ext-inspector-section-title">Elemento</div>
      <span class="ext-inspector-tag">${element.tagName.toLowerCase()}</span>
      ${element.id ? `<span class="ext-inspector-id">#${element.id}</span>` : ''}
      ${classInfo}
    </div>
    <div class="ext-inspector-section">
      <div class="ext-inspector-section-title">Dimensões</div>
      <div class="ext-inspector-info-grid">
        <div class="ext-inspector-info-item">
          <div class="ext-inspector-info-label">Largura</div>
          <div class="ext-inspector-info-value">${Math.round(rect.width)}px</div>
        </div>
        <div class="ext-inspector-info-item">
          <div class="ext-inspector-info-label">Altura</div>
          <div class="ext-inspector-info-value">${Math.round(rect.height)}px</div>
        </div>
        <div class="ext-inspector-info-item">
          <div class="ext-inspector-info-label">Posição X</div>
          <div class="ext-inspector-info-value">${Math.round(rect.left)}px</div>
        </div>
        <div class="ext-inspector-info-item">
          <div class="ext-inspector-info-label">Posição Y</div>
          <div class="ext-inspector-info-value">${Math.round(rect.top)}px</div>
        </div>
      </div>
    </div>
    ${attrsHTML}
    <div class="ext-inspector-section">
      <div class="ext-inspector-section-title">Estilos Computados</div>
      <div class="ext-inspector-styles-list">${stylesHTML}</div>
    </div>
    <div class="ext-inspector-section">
      <div class="ext-inspector-section-title">Árvore DOM</div>
      <div class="ext-inspector-dom-tree">${treeHTML}</div>
    </div>
    <button class="ext-inspector-copy-selector" id="ext-copy-selector">📋 Copiar Seletor CSS</button>
  `;
  
  // Setup copy button
  content.querySelector('#ext-copy-selector').addEventListener('click', async () => {
    const btn = content.querySelector('#ext-copy-selector');
    try {
      await navigator.clipboard.writeText(selector);
      btn.textContent = '✓ Copiado!';
      setTimeout(() => { btn.textContent = '📋 Copiar Seletor CSS'; }, 1500);
    } catch (e) {
      btn.textContent = '✗ Erro ao copiar';
      setTimeout(() => { btn.textContent = '📋 Copiar Seletor CSS'; }, 1500);
    }
  });
};

// ========== INIT ==========

ExtDebug.inspector.init = function() {
  ExtDebug.inspector.createHighlight();
};
