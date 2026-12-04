/**
 * Sistema de Efeitos Sonoros via Web Audio API (sem arquivos externos)
 * - Desbloqueio automático de áudio no primeiro clique/tecla
 * - Timbres suaves e agradáveis (sem zumbidos agudos ou enjoativos)
 * - Funciona offline, em file://, http://localhost e HTTPS
 */
(function (global) {
    'use strict';

    const MUTE_KEY = 'handebol_sound_muted';
    let audioCtx = null;
    let muted = false;

    try {
        muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {}

    function ensureContext() {
        if (muted) return null;
        if (!audioCtx) {
            const Ctx = global.AudioContext || global.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        return audioCtx;
    }

    function unlockAudio() {
        const ctx = ensureContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
    }

    // Desbloqueia o AudioContext assim que o usuário interagir com a página
    ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        document.addEventListener(evt, unlockAudio, { passive: true });
    });

    function scheduleTone(ctx, freq, duration, type, gainVal, delay, freqEnd) {
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd !== null && freqEnd !== undefined) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(50, freqEnd), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.03);
    }

    function tone(freq, duration, type = 'sine', gainVal = 0.28, delay = 0, freqEnd = null) {
        const ctx = ensureContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
            ctx.resume().then(() => {
                scheduleTone(ctx, freq, duration, type, gainVal, delay, freqEnd);
            }).catch(() => {});
        } else {
            scheduleTone(ctx, freq, duration, type, gainVal, delay, freqEnd);
        }
    }

    function playWhistle() {
        // Apito suave de início (não estridente)
        tone(1750, 0.09, 'sine', 0.18, 0, 1850);
        tone(1820, 0.14, 'sine', 0.20, 0.11, 1700);
    }

    function playSave() {
        // Impacto leve de bola + toque limpo e agradável de defesa
        tone(160, 0.08, 'sine', 0.34, 0, 85);
        tone(587.33, 0.11, 'sine', 0.26, 0.02);
        tone(880.0, 0.14, 'sine', 0.22, 0.08);
    }

    function playGoal() {
        // Dois tons graves suaves (marimba/madeira, sem zumbido irritante)
        tone(246.94, 0.13, 'triangle', 0.26, 0, 210);
        tone(174.61, 0.20, 'triangle', 0.28, 0.12, 140);
    }

    function playStep() {
        // Toque curto e leve de posicionamento
        tone(659.25, 0.08, 'sine', 0.20, 0);
    }

    function playRecord() {
        // Acorde alegre e curto de Top 5
        tone(523.25, 0.12, 'sine', 0.26, 0);
        tone(659.25, 0.12, 'sine', 0.26, 0.09);
        tone(783.99, 0.12, 'sine', 0.26, 0.18);
        tone(1046.5, 0.28, 'sine', 0.30, 0.27);
    }

    function isMuted() {
        return muted;
    }

    function toggleMute() {
        muted = !muted;
        try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
        if (!muted) {
            unlockAudio();
            playStep();
        }
        return muted;
    }

    function bindMuteButton(btn) {
        if (!btn) return;
        const sync = () => {
            btn.textContent = muted ? '🔇' : '🔊';
            btn.title = muted ? 'Som desativado (clique para ativar)' : 'Som ativado (clique para silenciar)';
        };
        sync();
        btn.addEventListener('click', () => {
            toggleMute();
            sync();
        });
    }

    function bindFullscreenButton(btn) {
        if (!btn) return;
        const sync = () => {
            const isFs = Boolean(document.fullscreenElement);
            btn.textContent = isFs ? '🗗' : '⛶';
            btn.title = isFs ? 'Sair da Tela Cheia' : 'Tela Cheia (ideal para projetor)';
        };
        sync();
        btn.addEventListener('click', async () => {
            try {
                if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen();
                } else {
                    await document.exitFullscreen();
                }
            } catch {}
        });
        document.addEventListener('fullscreenchange', sync);
    }

    global.HandebolSound = {
        playWhistle,
        playSave,
        playGoal,
        playStep,
        playRecord,
        isMuted,
        toggleMute,
        bindMuteButton,
        bindFullscreenButton
    };
})(window);
