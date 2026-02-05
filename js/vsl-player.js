/**
 * VSL Player Customizado
 * Player de vídeo profissional com design azul e funcionalidades de VSL
 */

class VSLPlayer {
    constructor(videoId, options = {}) {
        this.video = document.getElementById(videoId);
        this.container = this.video.parentElement;
        this.options = {
            autoplay: options.autoplay !== false,
            showControls: options.showControls !== false,
            primaryColor: options.primaryColor || '#0c326f',
            accentColor: options.accentColor || '#0056b3',
            ...options
        };

        this.isPlaying = false;
        this.currentTime = 0;
        this.duration = 0;
        this.volume = 1;
        this.isMuted = false;
        this.isFullscreen = false;

        this.init();
    }

    init() {
        this.createPlayerUI();
        this.attachEventListeners();

        // Autoplay COM SOM - VSL profissional
        if (this.options.autoplay) {
            // Tentar com som primeiro
            this.video.muted = false;
            this.isMuted = false;
            this.video.volume = 1;

            // Tentar dar play com som
            this.video.play().then(() => {
                this.isPlaying = true;
                this.playOverlay.style.display = 'none';
                this.playOverlay.style.pointerEvents = 'none';
                this.updatePlayButton();
                if (this.options.showControls) {
                    this.controlsBar.classList.add('vsl-controls-visible');
                    setTimeout(() => {
                        this.controlsBar.classList.remove('vsl-controls-visible');
                    }, 3000); // Esconde controles após 3s
                }
            }).catch(() => {
                // Se falhar com som, tenta muted
                this.video.muted = true;
                this.isMuted = true;
                this.video.play().then(() => {
                    this.isPlaying = true;
                    this.playOverlay.style.display = 'none';
                    this.playOverlay.style.pointerEvents = 'none';
                    this.updatePlayButton();
                    this.updateMuteButton();

                    // Mostrar indicador de som mutado
                    this.showUnmuteIndicator();

                    if (this.options.showControls) {
                        this.controlsBar.classList.add('vsl-controls-visible');
                    }
                });
            });
        }
    }

    createPlayerUI() {
        // Wrapper do player
        this.container.classList.add('vsl-player-wrapper');

        // Overlay de play inicial
        this.playOverlay = document.createElement('div');
        this.playOverlay.className = 'vsl-play-overlay';
        this.playOverlay.innerHTML = `
            <div class="vsl-play-button">
                <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="38" fill="rgba(12, 50, 111, 0.9)" stroke="#fff" stroke-width="2"/>
                    <path d="M 30 25 L 30 55 L 55 40 Z" fill="#fff"/>
                </svg>
            </div>
        `;
        this.container.appendChild(this.playOverlay);

        // Controles customizados
        if (this.options.showControls) {
            this.controlsBar = document.createElement('div');
            this.controlsBar.className = 'vsl-controls';
            this.controlsBar.innerHTML = `
                <div class="vsl-progress-container">
                    <div class="vsl-progress-bar">
                        <div class="vsl-progress-filled"></div>
                        <div class="vsl-progress-handle"></div>
                    </div>
                </div>
                <div class="vsl-controls-bottom">
                    <button class="vsl-btn vsl-play-pause">
                        <svg class="vsl-icon-play" width="20" height="20" viewBox="0 0 20 20">
                            <path d="M 5 3 L 5 17 L 15 10 Z" fill="currentColor"/>
                        </svg>
                        <svg class="vsl-icon-pause" width="20" height="20" viewBox="0 0 20 20" style="display:none;">
                            <rect x="5" y="3" width="3" height="14" fill="currentColor"/>
                            <rect x="12" y="3" width="3" height="14" fill="currentColor"/>
                        </svg>
                    </button>
                    <div class="vsl-time">
                        <span class="vsl-current-time">0:00</span>
                        <span class="vsl-separator">/</span>
                        <span class="vsl-duration">0:00</span>
                    </div>
                    <div class="vsl-volume-container">
                        <button class="vsl-btn vsl-mute">
                            <svg class="vsl-icon-volume" width="20" height="20" viewBox="0 0 20 20">
                                <path d="M 3 7 L 7 7 L 11 3 L 11 17 L 7 13 L 3 13 Z M 13 6 Q 15 8 15 10 Q 15 12 13 14" fill="none" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                            <svg class="vsl-icon-muted" width="20" height="20" viewBox="0 0 20 20" style="display:none;">
                                <path d="M 3 7 L 7 7 L 11 3 L 11 17 L 7 13 L 3 13 Z" fill="currentColor"/>
                                <line x1="13" y1="7" x2="17" y2="13" stroke="currentColor" stroke-width="2"/>
                                <line x1="17" y1="7" x2="13" y2="13" stroke="currentColor" stroke-width="2"/>
                            </svg>
                        </button>
                        <input type="range" class="vsl-volume-slider" min="0" max="100" value="100">
                    </div>
                    <button class="vsl-btn vsl-fullscreen">
                        <svg class="vsl-icon-fullscreen" width="20" height="20" viewBox="0 0 20 20">
                            <path d="M 3 3 L 8 3 M 3 3 L 3 8 M 17 3 L 12 3 M 17 3 L 17 8 M 3 17 L 8 17 M 3 17 L 3 12 M 17 17 L 12 17 M 17 17 L 17 12" stroke="currentColor" stroke-width="2" fill="none"/>
                        </svg>
                    </button>
                </div>
            `;
            this.container.appendChild(this.controlsBar);
        }

        // Adicionar estilos
        this.injectStyles();
    }

    attachEventListeners() {
        // Video events
        this.video.addEventListener('loadedmetadata', () => {
            this.duration = this.video.duration;
            this.updateTimeDisplay();
        });

        this.video.addEventListener('timeupdate', () => {
            this.currentTime = this.video.currentTime;
            this.updateProgress();
            this.updateTimeDisplay();
        });

        this.video.addEventListener('ended', () => {
            this.isPlaying = false;
            this.playOverlay.style.display = 'flex';
            this.playOverlay.style.pointerEvents = 'auto';
            this.updatePlayButton();
        });

        // Play overlay
        this.playOverlay.addEventListener('click', () => {
            this.playVideo();
        });

        if (this.options.showControls) {
            // Play/Pause button
            const playPauseBtn = this.controlsBar.querySelector('.vsl-play-pause');
            playPauseBtn.addEventListener('click', () => {
                this.togglePlay();
            });

            // Progress bar
            const progressContainer = this.controlsBar.querySelector('.vsl-progress-container');
            progressContainer.addEventListener('click', (e) => {
                this.seek(e);
            });

            // Mute button
            const muteBtn = this.controlsBar.querySelector('.vsl-mute');
            muteBtn.addEventListener('click', () => {
                this.toggleMute();
            });

            // Volume slider
            const volumeSlider = this.controlsBar.querySelector('.vsl-volume-slider');
            volumeSlider.addEventListener('input', (e) => {
                this.setVolume(e.target.value / 100);
            });

            // Fullscreen button
            const fullscreenBtn = this.controlsBar.querySelector('.vsl-fullscreen');
            fullscreenBtn.addEventListener('click', () => {
                this.toggleFullscreen();
            });

            // Show/hide controls on hover
            this.container.addEventListener('mouseenter', () => {
                if (this.isPlaying) {
                    this.controlsBar.classList.add('vsl-controls-visible');
                }
            });

            this.container.addEventListener('mouseleave', () => {
                this.controlsBar.classList.remove('vsl-controls-visible');
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && e.target === document.body) {
                e.preventDefault();
                this.togglePlay();
            }
        });
    }

    playVideo() {
        this.video.play().then(() => {
            this.isPlaying = true;
            this.playOverlay.style.display = 'none';
            this.playOverlay.style.pointerEvents = 'none';
            this.updatePlayButton();
            if (this.options.showControls) {
                this.controlsBar.classList.add('vsl-controls-visible');
            }
        }).catch(err => {
            console.error('Erro ao reproduzir vídeo:', err);
        });
    }

    pauseVideo() {
        this.video.pause();
        this.isPlaying = false;
        this.updatePlayButton();
    }

    togglePlay() {
        if (this.isPlaying) {
            this.pauseVideo();
        } else {
            this.playVideo();
        }
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        this.video.muted = this.isMuted;
        this.updateMuteButton();
    }

    setVolume(value) {
        this.volume = value;
        this.video.volume = value;
        if (value === 0) {
            this.isMuted = true;
            this.video.muted = true;
        } else if (this.isMuted) {
            this.isMuted = false;
            this.video.muted = false;
        }
        this.updateMuteButton();
    }

    seek(e) {
        const progressContainer = this.controlsBar.querySelector('.vsl-progress-container');
        const rect = progressContainer.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        this.video.currentTime = pos * this.duration;
    }

    toggleFullscreen() {
        if (!this.isFullscreen) {
            if (this.container.requestFullscreen) {
                this.container.requestFullscreen();
            } else if (this.container.webkitRequestFullscreen) {
                this.container.webkitRequestFullscreen();
            } else if (this.container.msRequestFullscreen) {
                this.container.msRequestFullscreen();
            }
            this.isFullscreen = true;
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
            this.isFullscreen = false;
        }
    }

    updateProgress() {
        if (!this.options.showControls) return;
        const progressFilled = this.controlsBar.querySelector('.vsl-progress-filled');
        const progressHandle = this.controlsBar.querySelector('.vsl-progress-handle');
        const percent = (this.currentTime / this.duration) * 100;
        progressFilled.style.width = percent + '%';
        progressHandle.style.left = percent + '%';
    }

    updateTimeDisplay() {
        if (!this.options.showControls) return;
        const currentTimeEl = this.controlsBar.querySelector('.vsl-current-time');
        const durationEl = this.controlsBar.querySelector('.vsl-duration');
        currentTimeEl.textContent = this.formatTime(this.currentTime);
        durationEl.textContent = this.formatTime(this.duration);
    }

    updatePlayButton() {
        if (!this.options.showControls) return;
        const playIcon = this.controlsBar.querySelector('.vsl-icon-play');
        const pauseIcon = this.controlsBar.querySelector('.vsl-icon-pause');
        if (this.isPlaying) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
        }
    }

    updateMuteButton() {
        if (!this.options.showControls) return;
        const volumeIcon = this.controlsBar.querySelector('.vsl-icon-volume');
        const mutedIcon = this.controlsBar.querySelector('.vsl-icon-muted');
        if (this.isMuted || this.volume === 0) {
            volumeIcon.style.display = 'none';
            mutedIcon.style.display = 'block';
        } else {
            volumeIcon.style.display = 'block';
            mutedIcon.style.display = 'none';
        }
    }

    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    showUnmuteIndicator() {
        // Criar indicador de "Clique para ativar som" centralizado e minimalista
        const indicator = document.createElement('div');
        indicator.className = 'vsl-unmute-indicator';
        indicator.innerHTML = `
            <div class="vsl-unmute-content">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                </svg>
                <span>Ativar Som</span>
            </div>
        `;

        this.container.appendChild(indicator);

        // Animar entrada
        setTimeout(() => {
            indicator.style.opacity = '1';
        }, 100);

        // Remover ao desmutar
        const removeIndicator = () => {
            if (!this.isMuted) {
                indicator.style.opacity = '0';
                setTimeout(() => {
                    if (indicator.parentNode) {
                        indicator.remove();
                    }
                }, 300);
                this.container.removeEventListener('click', handleClick);
            }
        };

        // Ativar som ao clicar
        const handleClick = () => {
            if (this.isMuted) {
                this.video.muted = false;
                this.isMuted = false;
                this.video.volume = 1;
                this.updateMuteButton();
                removeIndicator();
            }
        };

        this.container.addEventListener('click', handleClick);

        // Auto-remover após 15 segundos
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.style.opacity = '0';
                setTimeout(() => {
                    if (indicator.parentNode) {
                        indicator.remove();
                    }
                    this.container.removeEventListener('click', handleClick);
                }, 300);
            }
        }, 15000);
    }

    injectStyles() {
        if (document.getElementById('vsl-player-styles')) return;

        const style = document.createElement('style');
        style.id = 'vsl-player-styles';
        style.textContent = `
            .vsl-player-wrapper {
                position: relative;
                width: 100%;
                background: #000;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 8px 32px rgba(12, 50, 111, 0.4), 0 2px 8px rgba(0, 0, 0, 0.2);
                aspect-ratio: 16 / 9;
                transition: box-shadow 0.3s ease;
            }
            
            .vsl-player-wrapper:hover {
                box-shadow: 0 12px 48px rgba(12, 50, 111, 0.5), 0 4px 12px rgba(0, 0, 0, 0.3);
            }
            
            .vsl-player-wrapper video {
                width: 100%;
                height: 100%;
                display: block;
                object-fit: contain;
            }
            
            .vsl-play-overlay {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                background: linear-gradient(135deg, rgba(12, 50, 111, 0.7), rgba(0, 86, 179, 0.5));
                backdrop-filter: blur(10px);
                cursor: pointer;
                z-index: 10;
                transition: all 0.3s ease;
            }
            
            .vsl-play-overlay:hover {
                background: linear-gradient(135deg, rgba(12, 50, 111, 0.8), rgba(0, 86, 179, 0.6));
            }
            
            .vsl-play-button {
                transform: scale(1);
                transition: transform 0.3s ease;
                filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.3));
            }
            
            .vsl-play-overlay:hover .vsl-play-button {
                transform: scale(1.15);
            }
            
            .vsl-controls {
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                background: linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.7) 50%, transparent 100%);
                padding: 30px 20px 20px;
                opacity: 0;
                transition: opacity 0.4s ease;
                z-index: 20;
            }
            
            .vsl-controls-visible {
                opacity: 1;
            }
            
            .vsl-progress-container {
                margin-bottom: 12px;
                cursor: pointer;
                padding: 8px 0;
            }
            
            .vsl-progress-bar {
                position: relative;
                height: 6px;
                background: rgba(255, 255, 255, 0.25);
                border-radius: 3px;
                overflow: visible;
                transition: height 0.2s ease;
            }
            
            .vsl-progress-container:hover .vsl-progress-bar {
                height: 8px;
            }
            
            .vsl-progress-filled {
                position: absolute;
                top: 0;
                left: 0;
                height: 100%;
                background: linear-gradient(90deg, ${this.options.primaryColor}, ${this.options.accentColor});
                border-radius: 3px;
                transition: width 0.1s ease;
                box-shadow: 0 0 8px rgba(12, 50, 111, 0.5);
            }
            
            .vsl-progress-handle {
                position: absolute;
                top: 50%;
                transform: translate(-50%, -50%);
                width: 16px;
                height: 16px;
                background: #fff;
                border-radius: 50%;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
                opacity: 0;
                transition: opacity 0.2s ease, transform 0.2s ease;
            }
            
            .vsl-progress-container:hover .vsl-progress-handle {
                opacity: 1;
                transform: translate(-50%, -50%) scale(1.2);
            }
            
            .vsl-controls-bottom {
                display: flex;
                align-items: center;
                gap: 15px;
                color: #fff;
            }
            
            .vsl-btn {
                background: rgba(255, 255, 255, 0.1);
                border: none;
                color: #fff;
                cursor: pointer;
                padding: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.3s ease;
                border-radius: 6px;
                backdrop-filter: blur(10px);
            }
            
            .vsl-btn:hover {
                background: rgba(12, 50, 111, 0.8);
                transform: scale(1.1);
                box-shadow: 0 4px 12px rgba(12, 50, 111, 0.4);
            }
            
            .vsl-time {
                display: flex;
                align-items: center;
                gap: 6px;
                font-size: 15px;
                font-weight: 600;
                margin-right: auto;
                text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
                letter-spacing: 0.5px;
            }
            
            .vsl-separator {
                opacity: 0.7;
            }
            
            .vsl-volume-container {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .vsl-volume-slider {
                width: 80px;
                height: 4px;
                -webkit-appearance: none;
                appearance: none;
                background: rgba(255, 255, 255, 0.3);
                border-radius: 2px;
                outline: none;
            }
            
            .vsl-volume-slider::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                width: 12px;
                height: 12px;
                background: #fff;
                border-radius: 50%;
                cursor: pointer;
            }
            
            .vsl-volume-slider::-moz-range-thumb {
                width: 12px;
                height: 12px;
                background: #fff;
                border-radius: 50%;
                cursor: pointer;
                border: none;
            }
            
            .vsl-unmute-indicator {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                z-index: 30;
                background: rgba(12, 50, 111, 0.95);
                color: white;
                padding: 10px 18px;
                border-radius: 4px;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 10px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
                opacity: 0;
                transition: all 0.3s ease;
                backdrop-filter: blur(8px);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            
            .vsl-unmute-indicator:hover {
                background: #0056b3;
                transform: translate(-50%, -50%) scale(1.05);
            }
            
            .vsl-unmute-content {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .vsl-unmute-content span {
                margin: 0;
                font-size: 13px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 1px;
                white-space: nowrap;
            }
            
            @media (max-width: 600px) {
                .vsl-volume-container {
                    display: none;
                }
                
                .vsl-controls {
                    padding: 15px 10px 10px;
                }
                
                .vsl-time {
                    font-size: 12px;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// Inicializar player quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function () {
    const vslVideo = document.getElementById('vsl-video');
    if (vslVideo) {
        new VSLPlayer('vsl-video', {
            autoplay: true,
            showControls: true,
            primaryColor: '#0c326f',
            accentColor: '#0056b3'
        });
    }
});
