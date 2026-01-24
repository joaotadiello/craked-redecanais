// Video Player - Auto-play próximo episódio

ExtDebug.videoPlayer = {};

ExtDebug.videoPlayer.state = {
  video: null,
  duration: 0,
  currentTime: 0,
  isMonitoring: false,
  checkInterval: null,
  currentEpisode: null,
  nextEpisode: null
};

// Inicializa o monitoramento de vídeo
ExtDebug.videoPlayer.init = async function() {
  const { autoPlayEnabled, currentWatching } = await chrome.storage.local.get(['autoPlayEnabled', 'currentWatching']);
  
  if (!autoPlayEnabled || !currentWatching) {
    return;
  }

  ExtDebug.videoPlayer.state.currentEpisode = currentWatching;
  ExtDebug.videoPlayer.findAndMonitorVideo();
};

// Busca o vídeo na página (incluindo iframes)
ExtDebug.videoPlayer.findAndMonitorVideo = function() {
  // Tenta encontrar vídeo na página principal
  let video = document.querySelector('video');
  
  if (video) {
    ExtDebug.videoPlayer.setupVideoListeners(video);
    return;
  }

  // Se não encontrou, tenta em iframes (com polling pois iframes podem carregar depois)
  ExtDebug.videoPlayer.pollForVideo();
};

// Polling para encontrar vídeo (útil para iframes que carregam depois)
ExtDebug.videoPlayer.pollForVideo = function() {
  let attempts = 0;
  const maxAttempts = 30; // 30 segundos máximo
  
  const poll = setInterval(() => {
    attempts++;
    
    // Tenta na página principal
    let video = document.querySelector('video');
    
    // Tenta em iframes (se mesmo origin)
    if (!video) {
      const iframes = document.querySelectorAll('iframe');
      for (const iframe of iframes) {
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
          if (iframeDoc) {
            video = iframeDoc.querySelector('video');
            if (video) break;
          }
        } catch (e) {
          // Cross-origin iframe, não podemos acessar
        }
      }
    }
    
    if (video) {
      clearInterval(poll);
      ExtDebug.videoPlayer.setupVideoListeners(video);
    } else if (attempts >= maxAttempts) {
      clearInterval(poll);
      console.log('[ExtDebug] Nenhum vídeo encontrado após 30s');
    }
  }, 1000);
};

// Configura listeners no vídeo
ExtDebug.videoPlayer.setupVideoListeners = function(video) {
  ExtDebug.videoPlayer.state.video = video;
  ExtDebug.videoPlayer.state.isMonitoring = true;
  
  console.log('[ExtDebug] Vídeo encontrado, iniciando monitoramento');

  // Quando o vídeo tiver metadata (duração disponível)
  video.addEventListener('loadedmetadata', () => {
    ExtDebug.videoPlayer.state.duration = video.duration;
    ExtDebug.videoPlayer.saveDuration(video.duration);
    console.log('[ExtDebug] Duração do vídeo:', ExtDebug.videoPlayer.formatTime(video.duration));
  });

  // Se já tiver metadata
  if (video.duration) {
    ExtDebug.videoPlayer.state.duration = video.duration;
    ExtDebug.videoPlayer.saveDuration(video.duration);
  }

  // Atualiza tempo atual periodicamente
  video.addEventListener('timeupdate', () => {
    ExtDebug.videoPlayer.state.currentTime = video.currentTime;
  });

  // Quando o vídeo terminar
  video.addEventListener('ended', () => {
    console.log('[ExtDebug] Vídeo terminou, buscando próximo episódio');
    ExtDebug.videoPlayer.playNextEpisode();
  });

  // Backup: verifica se está perto do final (para casos onde 'ended' não dispara)
  ExtDebug.videoPlayer.startEndCheck(video);
};

// Salva a duração no storage
ExtDebug.videoPlayer.saveDuration = async function(duration) {
  const { currentWatching } = await chrome.storage.local.get('currentWatching');
  if (currentWatching) {
    currentWatching.duration = duration;
    currentWatching.durationFormatted = ExtDebug.videoPlayer.formatTime(duration);
    await chrome.storage.local.set({ currentWatching });
  }
};

// Verifica periodicamente se o vídeo está no final
ExtDebug.videoPlayer.startEndCheck = function(video) {
  if (ExtDebug.videoPlayer.state.checkInterval) {
    clearInterval(ExtDebug.videoPlayer.state.checkInterval);
  }

  ExtDebug.videoPlayer.state.checkInterval = setInterval(() => {
    if (!video.duration) return;
    
    // Se falta menos de 5 segundos e o vídeo não está pausado
    const remaining = video.duration - video.currentTime;
    if (remaining <= 5 && remaining > 0 && !video.paused) {
      // Prepara o próximo episódio
      ExtDebug.videoPlayer.prepareNextEpisode();
    }
  }, 2000);
};

// Prepara o próximo episódio
ExtDebug.videoPlayer.prepareNextEpisode = async function() {
  if (ExtDebug.videoPlayer.state.nextEpisode) return; // Já preparado

  const { currentWatching, savedSeries } = await chrome.storage.local.get(['currentWatching', 'savedSeries']);
  
  if (!currentWatching || !savedSeries) return;

  // Encontra a série atual
  const series = savedSeries.find(s => s.title === currentWatching.seriesTitle);
  if (!series) return;

  // Encontra o episódio atual e o próximo
  const currentIndex = series.episodes.findIndex(ep => ep.number === currentWatching.episodeNumber);
  if (currentIndex === -1 || currentIndex >= series.episodes.length - 1) {
    console.log('[ExtDebug] Último episódio da série ou episódio não encontrado');
    return;
  }

  ExtDebug.videoPlayer.state.nextEpisode = series.episodes[currentIndex + 1];
  console.log('[ExtDebug] Próximo episódio preparado:', ExtDebug.videoPlayer.state.nextEpisode.number);
};

// Reproduz o próximo episódio
ExtDebug.videoPlayer.playNextEpisode = async function() {
  // Se ainda não preparou, prepara agora
  if (!ExtDebug.videoPlayer.state.nextEpisode) {
    await ExtDebug.videoPlayer.prepareNextEpisode();
  }

  const nextEp = ExtDebug.videoPlayer.state.nextEpisode;
  if (!nextEp) {
    console.log('[ExtDebug] Não há próximo episódio');
    ExtDebug.videoPlayer.showEndMessage();
    return;
  }

  // Salva o novo episódio como atual
  const { currentWatching } = await chrome.storage.local.get('currentWatching');
  await chrome.storage.local.set({
    currentWatching: {
      ...currentWatching,
      episodeNumber: nextEp.number,
      episodeName: nextEp.name,
      episodeUrl: nextEp.url,
      isDubbed: nextEp.isDubbed
    }
  });

  console.log('[ExtDebug] Redirecionando para episódio:', nextEp.number);
  
  // Mostra notificação antes de redirecionar
  ExtDebug.videoPlayer.showNextEpisodeNotification(nextEp, () => {
    window.location.href = nextEp.url;
  });
};

// Mostra notificação de próximo episódio
ExtDebug.videoPlayer.showNextEpisodeNotification = function(episode, callback) {
  const overlay = document.createElement('div');
  overlay.id = 'ext-next-episode-overlay';
  overlay.innerHTML = `
    <div class="ext-next-content">
      <div class="ext-next-title">Próximo Episódio</div>
      <div class="ext-next-episode">Ep ${episode.number} - ${episode.name || 'Sem título'}</div>
      <div class="ext-next-countdown">Carregando em <span id="ext-countdown">5</span>s...</div>
      <button id="ext-cancel-next" class="ext-cancel-btn">Cancelar</button>
    </div>
  `;
  
  // Estilos
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.9);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  `;
  
  const style = document.createElement('style');
  style.textContent = `
    .ext-next-content {
      text-align: center;
      color: white;
    }
    .ext-next-title {
      font-size: 14px;
      color: #888;
      margin-bottom: 8px;
    }
    .ext-next-episode {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 16px;
    }
    .ext-next-countdown {
      font-size: 16px;
      color: #8b5cf6;
      margin-bottom: 20px;
    }
    .ext-cancel-btn {
      padding: 10px 24px;
      background: #333;
      border: 1px solid #555;
      color: white;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }
    .ext-cancel-btn:hover {
      background: #444;
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(overlay);
  
  let countdown = 5;
  const countdownEl = document.getElementById('ext-countdown');
  const cancelBtn = document.getElementById('ext-cancel-next');
  
  const timer = setInterval(() => {
    countdown--;
    if (countdownEl) countdownEl.textContent = countdown;
    
    if (countdown <= 0) {
      clearInterval(timer);
      callback();
    }
  }, 1000);
  
  cancelBtn.addEventListener('click', () => {
    clearInterval(timer);
    overlay.remove();
    style.remove();
  });
};

// Mostra mensagem de fim da série
ExtDebug.videoPlayer.showEndMessage = function() {
  const overlay = document.createElement('div');
  overlay.innerHTML = `
    <div style="position: fixed; bottom: 20px; right: 20px; background: #1a1a2e; padding: 16px 24px; border-radius: 8px; color: white; font-family: -apple-system, sans-serif; z-index: 999999; border: 1px solid #8b5cf6;">
      <div style="font-size: 14px;">🎉 Fim da série!</div>
      <div style="font-size: 12px; color: #888; margin-top: 4px;">Você assistiu todos os episódios.</div>
    </div>
  `;
  document.body.appendChild(overlay);
  
  setTimeout(() => overlay.remove(), 5000);
};

// Formata tempo em mm:ss ou hh:mm:ss
ExtDebug.videoPlayer.formatTime = function(seconds) {
  if (!seconds || isNaN(seconds)) return '00:00';
  
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
};

// Listener para mudanças no storage (quando auto-play é ativado/desativado)
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace !== 'local') return;
  
  if (changes.autoPlayEnabled) {
    if (changes.autoPlayEnabled.newValue) {
      ExtDebug.videoPlayer.init();
    } else {
      // Para o monitoramento
      if (ExtDebug.videoPlayer.state.checkInterval) {
        clearInterval(ExtDebug.videoPlayer.state.checkInterval);
      }
      ExtDebug.videoPlayer.state.isMonitoring = false;
    }
  }
});

// Auto-inicialização
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ExtDebug.videoPlayer.init());
} else {
  ExtDebug.videoPlayer.init();
}
