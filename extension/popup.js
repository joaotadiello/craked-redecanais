document.addEventListener('DOMContentLoaded', async () => {
	const toggleSwitch = document.getElementById('toggleSwitch');
	const toggleStatus = document.getElementById('toggleStatus');
	const debugToggle = document.getElementById('debugToggle');
	const debugStatus = document.getElementById('debugStatus');
	const urlInput = document.getElementById('urlInput');
	const addUrlBtn = document.getElementById('addUrlBtn');
	const urlsList = document.getElementById('urlsList');

	// Carrega estados salvos
	const { isEnabled, debugEnabled, allowedUrls } = await chrome.storage.local.get([
		'isEnabled', 
		'debugEnabled', 
		'allowedUrls'
	]);
	
	toggleSwitch.checked = isEnabled || false;
	updateToggleUI(toggleStatus, isEnabled || false);
	
	debugToggle.checked = debugEnabled || false;
	updateToggleUI(debugStatus, debugEnabled || false, true);

	// Renderiza URLs salvas
	renderUrlsList(allowedUrls || []);

	// Toggle da extensão principal
	toggleSwitch.addEventListener('change', async () => {
		const enabled = toggleSwitch.checked;
		await chrome.storage.local.set({ isEnabled: enabled });
		updateToggleUI(toggleStatus, enabled);
	});

	// Toggle do debug mode
	debugToggle.addEventListener('change', async () => {
		const enabled = debugToggle.checked;
		await chrome.storage.local.set({ debugEnabled: enabled });
		updateToggleUI(debugStatus, enabled, true);
	});

	// Adicionar URL
	addUrlBtn.addEventListener('click', addUrl);
	urlInput.addEventListener('keypress', (e) => {
		if (e.key === 'Enter') addUrl();
	});

	async function addUrl() {
		const url = urlInput.value.trim();
		if (!url) return;

		const { allowedUrls = [] } = await chrome.storage.local.get('allowedUrls');
		
		// Evita duplicatas
		if (allowedUrls.includes(url)) {
			urlInput.value = '';
			return;
		}

		allowedUrls.push(url);
		await chrome.storage.local.set({ allowedUrls });
		
		urlInput.value = '';
		renderUrlsList(allowedUrls);
	}

	async function removeUrl(urlToRemove) {
		const { allowedUrls = [] } = await chrome.storage.local.get('allowedUrls');
		const filtered = allowedUrls.filter(url => url !== urlToRemove);
		await chrome.storage.local.set({ allowedUrls: filtered });
		renderUrlsList(filtered);
	}

	function renderUrlsList(urls) {
		if (!urls || urls.length === 0) {
			urlsList.innerHTML = '<div class="urls-empty">Nenhuma URL configurada.<br>Todas as abas serão bloqueadas quando ativo.</div>';
			return;
		}

		urlsList.innerHTML = urls.map(url => {
			const isWildcard = url.includes('*');
			return `
				<div class="url-item ${isWildcard ? 'wildcard' : ''}">
					<span class="url-type ${isWildcard ? 'wildcard' : 'domain'}">${isWildcard ? 'Padrão' : 'Domínio'}</span>
					<span class="url-text">${url}</span>
					<button class="btn-remove" data-url="${url}">✕</button>
				</div>
			`;
		}).join('');

		// Event listeners para remover
		urlsList.querySelectorAll('.btn-remove').forEach(btn => {
			btn.addEventListener('click', () => removeUrl(btn.dataset.url));
		});
	}

	function updateToggleUI(element, enabled, isDebug = false) {
		element.textContent = enabled ? 'ON' : 'OFF';
		element.classList.toggle('active', enabled);
		if (isDebug) {
			element.classList.toggle('debug-active', enabled);
		}
	}
});