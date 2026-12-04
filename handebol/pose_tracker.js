/**
 * Rastreador de Pose Otimizado para os Jogos de Goleiro de Handebol
 * - Usa @mediapipe/pose (sem modelos pesados de mãos e rosto; mantém cabeça + corpo)
 * - Pula frames repetidos da webcam (currentTime !== lastVideoTime)
 * - Filtro adaptativo One Euro (firme parado, resposta imediata em movimentos rápidos)
 * - Memória curta anti-borrão (~120 ms) para não perder braços/pernas em defesas rápidas
 * - Seletor Rápido (modelComplexity 0) / Preciso (modelComplexity 1) + aviso de enquadramento
 */
(function (global) {
    'use strict';

    const QUALITY_STORAGE_KEY = 'handebol_pose_quality';
    const BLUR_HOLD_MS = 120;
    const VISIBILITY_THRESHOLD = 0.35;

    class LowPassFilter {
        constructor(alpha, initVal = 0) {
            this.y = initVal;
            this.s = initVal;
            this.initialized = false;
            this.setAlpha(alpha);
        }
        setAlpha(alpha) {
            this.alpha = Math.min(1, Math.max(0.0001, alpha));
        }
        filter(value) {
            if (!this.initialized) {
                this.y = value;
                this.s = value;
                this.initialized = true;
                return value;
            }
            this.y = value;
            this.s = this.alpha * value + (1 - this.alpha) * this.s;
            return this.s;
        }
        filterWithAlpha(value, alpha) {
            this.setAlpha(alpha);
            return this.filter(value);
        }
        lastValue() {
            return this.s;
        }
    }

    class OneEuroFilter {
        constructor(minCutoff = 1.6, beta = 0.08, dCutoff = 1.0) {
            this.minCutoff = minCutoff;
            this.beta = beta;
            this.dCutoff = dCutoff;
            this.x = new LowPassFilter(1.0);
            this.dx = new LowPassFilter(1.0);
            this.lastTime = null;
        }
        alpha(cutoff, dt) {
            const tau = 1.0 / (2 * Math.PI * cutoff);
            return 1.0 / (1.0 + tau / dt);
        }
        filter(value, timestampSec) {
            if (this.lastTime === null) {
                this.lastTime = timestampSec;
                this.dx.filter(0);
                return this.x.filter(value);
            }
            const dt = Math.max(1 / 120, Math.min(0.25, timestampSec - this.lastTime));
            this.lastTime = timestampSec;

            const prevX = this.x.lastValue();
            const dValue = (value - prevX) / dt;
            const edValue = this.dx.filterWithAlpha(dValue, this.alpha(this.dCutoff, dt));
            const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
            return this.x.filterWithAlpha(value, this.alpha(cutoff, dt));
        }
        reset() {
            this.lastTime = null;
            this.x.initialized = false;
            this.dx.initialized = false;
        }
    }

    function getSavedQuality() {
        try {
            const v = localStorage.getItem(QUALITY_STORAGE_KEY);
            return v === 'accurate' ? 'accurate' : 'fast';
        } catch {
            return 'fast';
        }
    }

    function saveQuality(q) {
        try {
            localStorage.setItem(QUALITY_STORAGE_KEY, q);
        } catch { /* ignore */ }
    }

    function create(cfg) {
        const {
            state,
            poseData,
            poseJoints,
            videoElement,
            pipCanvas,
            pipCtx,
            camStatusBadge,
            inputModeLabel,
            qualityBtn,
            qualityLabel,
            badgeBaseClass
        } = cfg;

        let pose = null;
        let quality = getSavedQuality(); // 'fast' | 'accurate'
        let lastVideoTime = -1;
        let sending = false;
        let loopStarted = false;
        const filters = {};

        const baseBadgeCls = badgeBaseClass || 'absolute top-1 left-1 bg-slate-900/85 text-[9px] font-semibold px-1.5 py-0.5 rounded';

        function setBadge(text, colorClass, title) {
            if (!camStatusBadge) return;
            camStatusBadge.textContent = text;
            camStatusBadge.className = `${baseBadgeCls} ${colorClass}`;
            if (title !== undefined) camStatusBadge.title = title;
        }

        function updateQualityUI() {
            if (qualityLabel) {
                qualityLabel.textContent = quality === 'accurate' ? 'Preciso' : 'Rápido';
                qualityLabel.className = quality === 'accurate' ? 'text-sky-400' : 'text-emerald-400';
            }
            if (qualityBtn) {
                qualityBtn.title = quality === 'accurate'
                    ? 'Modo Preciso (melhor leitura de braços e pernas; exige mais do PC)'
                    : 'Modo Rápido (mais leve e com maior FPS para notebooks)';
            }
        }

        function applyPoseOptions() {
            if (!pose) return;
            pose.setOptions({
                modelComplexity: quality === 'accurate' ? 1 : 0,
                smoothLandmarks: false, // One Euro Filter faz suavização adaptativa sem atraso
                enableSegmentation: false,
                smoothSegmentation: false,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.55
            });
        }

        function evaluateFraming(joints) {
            const ls = joints.leftShoulder;
            const rs = joints.rightShoulder;
            const lh = joints.leftHip;
            const rh = joints.rightHip;
            const shouldersOk = (ls && ls.visible) || (rs && rs.visible);
            const hipsOk = (lh && lh.visible) || (rh && rh.visible);
            const wristsOk = (joints.leftWrist && joints.leftWrist.visible) || (joints.rightWrist && joints.rightWrist.visible);

            if (!shouldersOk) {
                return { text: '🟡 Mostre o tronco', cls: 'text-amber-300' };
            }
            if (!hipsOk || !wristsOk) {
                return { text: '🟡 Afaste um pouco', cls: 'text-amber-300' };
            }
            const head = joints.nose;
            if (head && head.visible && (head.y < 0.04 || head.y > 0.88)) {
                return { text: '🟡 Ajuste a altura', cls: 'text-amber-300' };
            }
            return { text: '🟢 Enquadrado', cls: 'text-emerald-400' };
        }

        function onPoseResults(results) {
            if (pipCtx && pipCanvas && results.image) {
                pipCtx.save();
                pipCtx.clearRect(0, 0, pipCanvas.width, pipCanvas.height);
                pipCtx.drawImage(results.image, 0, 0, pipCanvas.width, pipCanvas.height);
            }

            const nowMs = performance.now();
            const nowSec = nowMs / 1000;

            if (results.poseLandmarks) {
                poseData.detected = true;
                const lmList = results.poseLandmarks;

                if (pipCtx && typeof drawConnectors === 'function' && typeof POSE_CONNECTIONS !== 'undefined') {
                    drawConnectors(pipCtx, lmList, POSE_CONNECTIONS, { color: '#38bdf8', lineWidth: 2 });
                    if (typeof drawLandmarks === 'function') {
                        drawLandmarks(pipCtx, lmList, { color: '#f59e0b', lineWidth: 1, radius: 2.5 });
                    }
                }

                for (const [name, idx] of Object.entries(poseJoints)) {
                    const lm = lmList[idx];
                    const vis = lm && lm.visibility !== undefined ? lm.visibility : (lm ? 1 : 0);
                    const prev = poseData.joints[name];

                    if (!lm || vis < VISIBILITY_THRESHOLD) {
                        if (prev && prev.lastSeenMs && (nowMs - prev.lastSeenMs <= BLUR_HOLD_MS)) {
                            prev.visible = true;
                        } else if (prev) {
                            prev.visible = false;
                            if (filters[name]) {
                                filters[name].x.reset();
                                filters[name].y.reset();
                            }
                        }
                        continue;
                    }

                    if (!filters[name]) {
                        filters[name] = {
                            x: new OneEuroFilter(1.6, 0.08, 1.0),
                            y: new OneEuroFilter(1.6, 0.08, 1.0)
                        };
                    }

                    const pt = prev || { x: 0, y: 0, visible: false, lastSeenMs: 0 };
                    const nx = 1 - lm.x;
                    const ny = lm.y;

                    pt.x = filters[name].x.filter(nx, nowSec);
                    pt.y = filters[name].y.filter(ny, nowSec);
                    pt.visible = true;
                    pt.lastSeenMs = nowMs;
                    poseData.joints[name] = pt;
                }

                if (state.useWebcam) {
                    const framing = evaluateFraming(poseData.joints);
                    setBadge(framing.text, framing.cls);
                } else {
                    setBadge('🖱️ Modo Mouse', 'text-amber-300');
                }
            } else {
                poseData.detected = false;
                for (const name of Object.keys(poseJoints)) {
                    const prev = poseData.joints[name];
                    if (prev) prev.visible = false;
                }
                if (state.useWebcam) {
                    setBadge('🟠 Posicione-se na câmera', 'text-amber-300');
                } else {
                    setBadge('🖱️ Modo Mouse', 'text-amber-300');
                }
            }

            if (pipCtx && pipCanvas && results.image) {
                pipCtx.restore();
            }
        }

        async function processFrame() {
            if (state.useWebcam && pose && videoElement.readyState >= 2 && !sending) {
                const ct = videoElement.currentTime;
                if (ct !== lastVideoTime) {
                    lastVideoTime = ct;
                    sending = true;
                    try {
                        await pose.send({ image: videoElement });
                    } catch {
                        // ignora erro pontual de frame
                    } finally {
                        sending = false;
                    }
                }
            }
            requestAnimationFrame(processFrame);
        }

        async function init() {
            updateQualityUI();

            if (!state.useWebcam) {
                if (inputModeLabel) {
                    inputModeLabel.textContent = 'Mouse';
                    inputModeLabel.className = 'text-amber-400';
                }
                setBadge('🖱️ Modo Mouse', 'text-amber-300');
                return false;
            }

            if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                state.useWebcam = false;
                state.webcamReady = false;
                if (inputModeLabel) {
                    inputModeLabel.textContent = 'Mouse';
                    inputModeLabel.className = 'text-amber-400';
                }
                setBadge('Exige HTTPS/localhost', 'text-rose-400', 'Abra em https:// ou http://localhost');
                return false;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                        frameRate: { ideal: 30, max: 60 },
                        facingMode: 'user'
                    },
                    audio: false
                });
                videoElement.srcObject = stream;
                await videoElement.play();

                setBadge('Carregando IA...', 'text-amber-300');

                pose = new Pose({
                    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
                });
                applyPoseOptions();
                pose.onResults(onPoseResults);

                state.webcamReady = true;
                setBadge('🟢 IA Ativa', 'text-emerald-400');

                if (!loopStarted) {
                    loopStarted = true;
                    processFrame();
                }
                return true;
            } catch (err) {
                console.warn('Webcam indisponível ou negada:', err);
                state.useWebcam = false;
                state.webcamReady = false;
                if (inputModeLabel) {
                    inputModeLabel.textContent = 'Mouse';
                    inputModeLabel.className = 'text-amber-400';
                }
                setBadge('🔴 Sem câmera', 'text-rose-400', err instanceof Error ? err.message : String(err));
                return false;
            }
        }

        function setQuality(nextQuality) {
            quality = nextQuality === 'accurate' ? 'accurate' : 'fast';
            saveQuality(quality);
            updateQualityUI();
            applyPoseOptions();
        }

        function toggleQuality() {
            setQuality(quality === 'fast' ? 'accurate' : 'fast');
        }

        if (qualityBtn) {
            qualityBtn.addEventListener('click', toggleQuality);
        }
        updateQualityUI();

        return { init, setQuality, toggleQuality };
    }

    global.HandebolPoseTracker = { create };
})(window);
