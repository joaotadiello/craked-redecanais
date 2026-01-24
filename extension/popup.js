document.addEventListener('DOMContentLoaded', async () => {
	const toggleSwitch = document.getElementById('toggleSwitch');
	const toggleStatus = document.getElementById('toggleStatus');
	const debugToggle = document.getElementById('debugToggle');
	const debugStatus = document.getElementById('debugStatus');
	const blockTabsToggle = document.getElementById('blockTabsToggle');
	const blockTabsStatus = document.getElementById('blockTabsStatus');
	const autoPlayToggle = document.getElementById('autoPlayToggle');
	const autoPlayStatus = document.getElementById('autoPlayStatus');
	const urlInput = document.getElementById('urlInput');
	const addUrlBtn = document.getElementById('addUrlBtn');
	const urlsList = document.getElementById('urlsList');
	const captureEpisodesBtn = document.getElementById('captureEpisodesBtn');
	const episodesList = document.getElementById('episodesList');

	// Variável para armazenar o título da série atual sendo exibida
	let currentSeriesTitle = null;

	// Carrega estados salvos
	const { isEnabled, debugEnabled, blockNewTabs, autoPlayEnabled, allowedUrls } = await chrome.storage.local.get([
		'isEnabled', 
		'debugEnabled',
		'blockNewTabs',
		'autoPlayEnabled',
		'allowedUrls'
	]);
	
	toggleSwitch.checked = isEnabled || false;
	updateToggleUI(toggleStatus, isEnabled || false);
	
	debugToggle.checked = debugEnabled || false;
	updateToggleUI(debugStatus, debugEnabled || false, 'debug');

	blockTabsToggle.checked = blockNewTabs || false;
	updateToggleUI(blockTabsStatus, blockNewTabs || false, 'block');

	autoPlayToggle.checked = autoPlayEnabled || false;
	updateToggleUI(autoPlayStatus, autoPlayEnabled || false, 'autoplay');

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
		updateToggleUI(debugStatus, enabled, 'debug');
	});

	// Toggle do bloqueio de novas abas
	blockTabsToggle.addEventListener('change', async () => {
		const enabled = blockTabsToggle.checked;
		await chrome.storage.local.set({ blockNewTabs: enabled });
		updateToggleUI(blockTabsStatus, enabled, 'block');
	});

	// Toggle do auto-play
	autoPlayToggle.addEventListener('change', async () => {
		const enabled = autoPlayToggle.checked;
		await chrome.storage.local.set({ autoPlayEnabled: enabled });
		updateToggleUI(autoPlayStatus, enabled, 'autoplay');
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

	function updateToggleUI(element, enabled, type = null) {
		element.textContent = enabled ? 'ON' : 'OFF';
		element.classList.toggle('active', enabled);
		if (type === 'debug') {
			element.classList.toggle('debug-active', enabled);
		} else if (type === 'block') {
			element.classList.toggle('block-active', enabled);
		} else if (type === 'autoplay') {
			element.classList.toggle('autoplay-active', enabled);
		}
	}

	// ========== PLAY SÉRIE ==========

	const seriesSelect = document.getElementById('seriesSelect');
	const saveSeriesBtn = document.getElementById('saveSeriesBtn');
	const deleteSeriesBtn = document.getElementById('deleteSeriesBtn');

	let currentCapture = null; // Armazena a captura atual (antes de salvar)

	// Carrega séries salvas e cache ao iniciar
	await loadSavedSeries();
	await loadCachedEpisodes();

	captureEpisodesBtn.addEventListener('click', captureEpisodes);
	saveSeriesBtn.addEventListener('click', saveCurrentSeries);
	deleteSeriesBtn.addEventListener('click', deleteSelectedSeries);
	seriesSelect.addEventListener('change', onSeriesSelect);

	async function loadSavedSeries() {
		const { savedSeries = [] } = await chrome.storage.local.get('savedSeries');
		renderSeriesSelect(savedSeries);
	}

	function renderSeriesSelect(series) {
		const currentValue = seriesSelect.value;
		seriesSelect.innerHTML = '<option value="">-- Selecione uma série --</option>';
		
		series.forEach((s, index) => {
			const option = document.createElement('option');
			option.value = index.toString();
			option.textContent = s.title;
			seriesSelect.appendChild(option);
		});

		// Restaura seleção se ainda existir
		if (currentValue && seriesSelect.querySelector(`option[value="${currentValue}"]`)) {
			seriesSelect.value = currentValue;
		}

		updateDeleteButtonState();
	}

	async function onSeriesSelect() {
		const selectedIndex = seriesSelect.value;
		
		if (selectedIndex === '') {
			currentSeriesTitle = null;
			episodesList.innerHTML = '<div class="episodes-empty">Capture episódios de uma página ou selecione uma série salva.</div>';
			updateDeleteButtonState();
			return;
		}

		const { savedSeries = [] } = await chrome.storage.local.get('savedSeries');
		const series = savedSeries[parseInt(selectedIndex)];
		
		if (series) {
			currentCapture = null; // Limpa captura atual pois estamos carregando uma salva
			currentSeriesTitle = series.title;
			renderEpisodesList(series.episodes, series.title);
		}
		
		updateDeleteButtonState();
	}

	async function loadCachedEpisodes() {
		const { cachedEpisodes } = await chrome.storage.local.get('cachedEpisodes');
		if (cachedEpisodes && cachedEpisodes.episodes && cachedEpisodes.episodes.length > 0) {
			currentCapture = cachedEpisodes;
			currentSeriesTitle = cachedEpisodes.pageTitle;
			renderEpisodesList(cachedEpisodes.episodes, cachedEpisodes.pageTitle);
			updateSaveButtonState();
		}
	}

	async function captureEpisodes() {
		captureEpisodesBtn.disabled = true;
		captureEpisodesBtn.textContent = '...';
		episodesList.innerHTML = '<div class="episodes-empty">Buscando episódios...</div>';
		seriesSelect.value = ''; // Limpa seleção

		try {
			const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
			
			if (!tab) {
				throw new Error('Nenhuma aba ativa encontrada');
			}

			const results = await chrome.scripting.executeScript({
				target: { tabId: tab.id },
				func: extractEpisodesFromPage
			});

			const episodes = results[0]?.result || [];

			if (episodes.length === 0) {
				currentCapture = null;
				currentSeriesTitle = null;
				episodesList.innerHTML = '<div class="episodes-empty">Nenhum episódio encontrado nesta página.</div>';
			} else {
				const pageTitle = tab.title || 'Série';
				const cleanTitle = pageTitle.replace(/\s*[-|].*$/, '').trim();
				
				currentCapture = { 
					episodes, 
					pageTitle: cleanTitle,
					pageUrl: tab.url,
					cachedAt: Date.now()
				};
				currentSeriesTitle = cleanTitle;

				await chrome.storage.local.set({ cachedEpisodes: currentCapture });
				renderEpisodesList(episodes, cleanTitle);
			}
		} catch (error) {
			console.error('Erro ao capturar episódios:', error);
			currentCapture = null;
			episodesList.innerHTML = `<div class="episodes-error">Erro: ${error.message}</div>`;
		} finally {
			captureEpisodesBtn.disabled = false;
			captureEpisodesBtn.textContent = 'Capturar';
			updateSaveButtonState();
		}
	}

	async function saveCurrentSeries() {
		if (!currentCapture || !currentCapture.episodes || currentCapture.episodes.length === 0) {
			return;
		}

		const { savedSeries = [] } = await chrome.storage.local.get('savedSeries');
		
		// Verifica se já existe uma série com o mesmo título
		const existingIndex = savedSeries.findIndex(s => s.title === currentCapture.pageTitle);
		
		const newSeries = {
			title: currentCapture.pageTitle,
			episodes: currentCapture.episodes,
			url: currentCapture.pageUrl,
			savedAt: Date.now()
		};

		if (existingIndex >= 0) {
			// Atualiza existente
			savedSeries[existingIndex] = newSeries;
		} else {
			// Adiciona nova
			savedSeries.push(newSeries);
		}

		await chrome.storage.local.set({ savedSeries });
		renderSeriesSelect(savedSeries);
		
		// Seleciona a série salva
		const newIndex = existingIndex >= 0 ? existingIndex : savedSeries.length - 1;
		seriesSelect.value = newIndex.toString();
		
		currentCapture = null; // Limpa captura pois agora está salva
		updateSaveButtonState();
		updateDeleteButtonState();
	}

	async function deleteSelectedSeries() {
		const selectedIndex = seriesSelect.value;
		if (selectedIndex === '') return;

		const { savedSeries = [] } = await chrome.storage.local.get('savedSeries');
		savedSeries.splice(parseInt(selectedIndex), 1);
		
		await chrome.storage.local.set({ savedSeries });
		seriesSelect.value = '';
		renderSeriesSelect(savedSeries);
		
		episodesList.innerHTML = '<div class="episodes-empty">Capture episódios de uma página ou selecione uma série salva.</div>';
	}

	function updateSaveButtonState() {
		saveSeriesBtn.disabled = !currentCapture || !currentCapture.episodes || currentCapture.episodes.length === 0;
	}

	function updateDeleteButtonState() {
		deleteSeriesBtn.disabled = seriesSelect.value === '';
	}

	// Função que será injetada na página para extrair episódios
	function extractEpisodesFromPage() {
		const episodesMap = new Map(); // Usa Map para agrupar por número do episódio

		// Busca todos os links que contêm "Assistir"
		const allLinks = document.querySelectorAll('a');

		for (const link of allLinks) {
			const linkText = link.textContent.trim().toLowerCase();
			
			// Verifica se é um link de "Assistir"
			if (!linkText.includes('assistir')) continue;

			const href = link.getAttribute('href');
			if (!href) continue;

			// Verifica se é dublado
			const isDubbed = linkText.includes('dublado') || href.toLowerCase().includes('dublado');

			// Busca o episódio olhando para trás no DOM
			// O padrão é: <strong>Episódio XX - </strong>Nome - <a>Assistir</a>
			let episodeInfo = findEpisodeInfo(link);
			
			if (!episodeInfo) continue;

			const { episodeNum, episodeName } = episodeInfo;

			// Cria URL absoluta
			const baseUrl = window.location.origin;
			const fullUrl = href.startsWith('http') ? href : baseUrl + href;

			const episodeKey = `ep-${episodeNum}`;
			
			// Verifica se já existe esse episódio
			if (episodesMap.has(episodeKey)) {
				const existing = episodesMap.get(episodeKey);
				// Se o novo é dublado e o existente não é, substitui
				if (isDubbed && !existing.isDubbed) {
					episodesMap.set(episodeKey, {
						key: episodeKey,
						number: episodeNum,
						name: episodeName || existing.name,
						url: fullUrl,
						isDubbed: true
					});
				}
			} else {
				episodesMap.set(episodeKey, {
					key: episodeKey,
					number: episodeNum,
					name: episodeName,
					url: fullUrl,
					isDubbed
				});
			}
		}

		// Função auxiliar para encontrar info do episódio olhando para trás
		function findEpisodeInfo(linkElement) {
			// Pega o texto anterior ao link
			let textContent = '';
			let node = linkElement.previousSibling;
			let foundStrong = null;
			
			// Percorre os siblings anteriores
			while (node) {
				if (node.nodeType === Node.TEXT_NODE) {
					textContent = node.textContent + textContent;
				} else if (node.nodeType === Node.ELEMENT_NODE) {
					if (node.tagName === 'STRONG') {
						const strongText = node.textContent.trim();
						if (strongText.includes('Episódio')) {
							foundStrong = strongText;
							break;
						}
					} else if (node.tagName === 'BR') {
						// Encontrou um <br>, para a busca
						break;
					}
					textContent = node.textContent + textContent;
				}
				node = node.previousSibling;
			}

			if (!foundStrong) return null;

			// Extrai número do episódio
			const episodeMatch = foundStrong.match(/Episódio\s*(\d+)/i);
			if (!episodeMatch) return null;

			const episodeNum = episodeMatch[1].padStart(2, '0');

			// Extrai nome do episódio (texto entre o strong e o link)
			let episodeName = textContent.replace(/^\s*-\s*/, '').replace(/\s*-\s*$/, '').trim();

			return { episodeNum, episodeName };
		}

		// Converte Map para array e ordena
		const episodes = Array.from(episodesMap.values());
		episodes.sort((a, b) => parseInt(a.number) - parseInt(b.number));

		return episodes;
	}

	function renderEpisodesList(episodes, pageTitle = null) {
		let headerHtml = '';
		const cleanTitle = pageTitle ? pageTitle.replace(/\s*[-|].*$/, '').trim() : null;
		
		if (cleanTitle) {
			headerHtml = `<div class="episodes-header-title">${cleanTitle}</div>`;
			currentSeriesTitle = cleanTitle;
		}

		const html = episodes.map(ep => {
			const dubbedClass = ep.isDubbed ? 'dubbed' : '';
			const badge = ep.isDubbed ? '<span class="episode-badge dubbed">DUB</span>' : '<span class="episode-badge">LEG</span>';
			const displayName = ep.name || 'Sem título';
			
			return `
				<div class="episode-item ${dubbedClass}">
					<div class="episode-info">
						<span class="episode-title">Ep ${ep.number} - ${displayName}</span>
						${badge}
					</div>
					<button class="btn-watch ${dubbedClass}" 
						data-url="${ep.url}" 
						data-number="${ep.number}" 
						data-name="${displayName}" 
						data-dubbed="${ep.isDubbed}">
						Assistir
					</button>
				</div>
			`;
		}).join('');

		episodesList.innerHTML = headerHtml + html + `<div class="episodes-count">${episodes.length} episódio(s) encontrado(s)</div>`;

		// Adiciona event listeners para os botões de assistir
		episodesList.querySelectorAll('.btn-watch').forEach(btn => {
			btn.addEventListener('click', () => watchEpisode(btn.dataset));
		});
	}

	// Salva o episódio atual e abre a URL
	async function watchEpisode(episodeData) {
		const { autoPlayEnabled } = await chrome.storage.local.get('autoPlayEnabled');
		
		// Salva informação do episódio atual para o auto-play
		if (autoPlayEnabled && currentSeriesTitle) {
			await chrome.storage.local.set({
				currentWatching: {
					seriesTitle: currentSeriesTitle,
					episodeNumber: episodeData.number,
					episodeName: episodeData.name,
					episodeUrl: episodeData.url,
					isDubbed: episodeData.dubbed === 'true',
					startedAt: Date.now()
				}
			});
		}

		// Abre a URL em nova aba
		window.open(episodeData.url, '_blank');
	}
});
