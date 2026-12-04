/**
 * Sistema de Efeitos Sonoros via Web Audio API (sem arquivos externos)
 * Funciona offline, em file://, http://localhost e HTTPS.
 */
(function (global) {
    'use strict';

    const MUTE_KEY = 'handebol_sound_muted';
    let audioCtx = null;
    let muted = false;

    try {
        muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {}

    function getCtx() {
        if (muted) return null;
        if (!audioCtx) {
            const Ctx = global.AudioContext || global.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function tone(freq, duration, type = 'sine', gainVal = 0.14, delay = 0, freqEnd = null) {
        const ctx = getCtx();
        if (!ctx) return;
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    function playWhistle() {
        // Apito curto de árbitro
        tone(2650, 0.14, 'triangle', 0.12, 0, 2750);
        tone(2700, 0.22, 'triangle', 0.13, 0.16, 2550);
    }

    function playSave() {
        // Som firme + acorde positivo de defesa
        tone(180, 0.09, 'triangle', 0.16, 0, 90);
        tone(523.25, 0.12, 'sine', 0.13, 0.02);
        tone(659.25, 0.16, 'sine', 0.13, 0.09);
    }

    function playGoal() {
        // Som grave de gol sofrido / erro
        tone(220, 0.16, 'sawtooth', 0.09, 0, 140);
        tone(155, 0.24, 'sawtooth', 0.09, 0.13, 110);
    }

    function playStep() {
        // Toque leve de posicionamento / bônus
        tone(587.33, 0.09, 'sine', 0.10, 0);
        tone(783.99, 0.12, 'sine', 0.10, 0.06);
    }

    function playRecord() {
        // Fanfarra rápida de Top 10
        tone(523.25, 0.11, 'triangle', 0.14, 0);
        tone(659.25, 0.11, 'triangle', 0.14, 0.10);
        tone(783.99, 0.11, 'triangle', 0.14, 0.20);
        tone(1046.5, 0.28, 'triangle', 0.16, 0.30);
    }

    function isMuted() {
        return muted;
    }

    function toggleMute() {
        muted = !muted;
        try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
        if (!muted) playStep();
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
