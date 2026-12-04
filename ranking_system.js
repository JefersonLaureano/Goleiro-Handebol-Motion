/**
 * Sistema compartilhado de Ranking Top 5 + Moderação com Senha (Modo Professor)
 * Compatível com file:// e http://localhost sem necessidade de servidor.
 */
(function (global) {
    const PIN_STORAGE_KEY = 'handebol_prof_pin';
    const SETTINGS_STORAGE_KEY = 'handebol_global_settings';
    const QUALITY_STORAGE_KEY = 'handebol_pose_quality';
    const THEME_STORAGE_KEY = 'handebol_theme';
    const DEFAULT_PIN = '1234';
    const MAX_ENTRIES = 5;

    let profUnlocked = false;
    let currentContext = null;
    let pendingSaveCallback = null;

    function getTheme() {
        try {
            const t = localStorage.getItem(THEME_STORAGE_KEY);
            return (t === 'olympic' || t === 'sport_blue') ? t : 'dark';
        } catch {
            return 'dark';
        }
    }

    function ensureThemeStyles() {
        if (document.getElementById('hrThemeStyles')) return;
        const style = document.createElement('style');
        style.id = 'hrThemeStyles';
        style.textContent = `
            /* Tema 2: Quadra Clara (Projetor em ambiente iluminado) */
            body.theme-olympic {
                background: linear-gradient(180deg, #e0f2fe 0%, #f1f5f9 100%) !important;
                color: #0f172a !important;
            }
            body.theme-olympic .hr-card,
            body.theme-olympic #startMenuOverlay > div,
            body.theme-olympic #gameOverOverlay > div,
            body.theme-olympic #hrRankModal > div,
            body.theme-olympic #hrNameModal > div {
                background-color: #ffffff !important;
                border-color: #cbd5e1 !important;
                color: #0f172a !important;
                box-shadow: 0 20px 45px rgba(15, 23, 42, 0.14) !important;
            }
            body.theme-olympic #startMenuOverlay,
            body.theme-olympic #gameOverOverlay {
                background-color: rgba(226, 232, 240, 0.85) !important;
            }
            body.theme-olympic .text-white { color: #0f172a !important; }
            body.theme-olympic .text-slate-200 { color: #1e293b !important; }
            body.theme-olympic .text-slate-300 { color: #334155 !important; }
            body.theme-olympic .text-slate-400 { color: #475569 !important; }
            body.theme-olympic .text-slate-500 { color: #64748b !important; }
            body.theme-olympic .bg-slate-900,
            body.theme-olympic .bg-slate-900\\/85,
            body.theme-olympic .bg-slate-900\\/80 {
                background-color: #ffffff !important;
            }
            body.theme-olympic .bg-slate-800,
            body.theme-olympic .bg-slate-800\\/80,
            body.theme-olympic .bg-slate-800\\/70,
            body.theme-olympic .bg-slate-800\\/60,
            body.theme-olympic .bg-slate-800\\/50 {
                background-color: #f1f5f9 !important;
            }
            body.theme-olympic .border-slate-800,
            body.theme-olympic .border-slate-700,
            body.theme-olympic .border-slate-700\\/80,
            body.theme-olympic .border-slate-700\\/70 {
                border-color: #cbd5e1 !important;
            }
            body.theme-olympic .text-amber-300,
            body.theme-olympic .text-amber-400 { color: #b45309 !important; }
            body.theme-olympic .text-sky-300,
            body.theme-olympic .text-sky-400 { color: #0369a1 !important; }
            body.theme-olympic .text-emerald-300,
            body.theme-olympic .text-emerald-400 { color: #047857 !important; }
            body.theme-olympic .bg-amber-500.text-slate-950,
            body.theme-olympic .bg-emerald-500.text-slate-950 { color: #0f172a !important; }

            /* Tema 3: Azul Esportivo + Cards Claros */
            body.theme-sport_blue {
                background: radial-gradient(circle at top center, #2563eb 0%, #1e40af 55%, #172554 100%) !important;
            }
            body.theme-sport_blue .hr-card,
            body.theme-sport_blue #startMenuOverlay > div,
            body.theme-sport_blue #gameOverOverlay > div,
            body.theme-sport_blue #hrRankModal > div,
            body.theme-sport_blue #hrNameModal > div {
                background-color: #f8fafc !important;
                border-color: #93c5fd !important;
                color: #0f172a !important;
            }
            body.theme-sport_blue #startMenuOverlay,
            body.theme-sport_blue #gameOverOverlay {
                background-color: rgba(23, 37, 84, 0.72) !important;
            }
            body.theme-sport_blue #startMenuOverlay .text-white,
            body.theme-sport_blue #gameOverOverlay .text-white,
            body.theme-sport_blue .hr-card .text-white { color: #0f172a !important; }
            body.theme-sport_blue #startMenuOverlay .text-slate-200,
            body.theme-sport_blue #gameOverOverlay .text-slate-200,
            body.theme-sport_blue .hr-card .text-slate-200 { color: #1e293b !important; }
            body.theme-sport_blue #startMenuOverlay .text-slate-300,
            body.theme-sport_blue #gameOverOverlay .text-slate-300,
            body.theme-sport_blue .hr-card .text-slate-300 { color: #334155 !important; }
            body.theme-sport_blue #startMenuOverlay .text-slate-400,
            body.theme-sport_blue #gameOverOverlay .text-slate-400,
            body.theme-sport_blue .hr-card .text-slate-400 { color: #475569 !important; }
            body.theme-sport_blue #startMenuOverlay .bg-slate-800,
            body.theme-sport_blue #startMenuOverlay .bg-slate-800\\/80,
            body.theme-sport_blue #startMenuOverlay .bg-slate-800\\/70,
            body.theme-sport_blue #startMenuOverlay .bg-slate-800\\/60,
            body.theme-sport_blue #startMenuOverlay .bg-slate-800\\/50,
            body.theme-sport_blue #gameOverOverlay .bg-slate-800,
            body.theme-sport_blue #gameOverOverlay .bg-slate-800\\/80 {
                background-color: #e2e8f0 !important;
            }
            body.theme-sport_blue #startMenuOverlay .border-slate-700,
            body.theme-sport_blue #startMenuOverlay .border-slate-700\\/70,
            body.theme-sport_blue #startMenuOverlay .border-slate-800 {
                border-color: #cbd5e1 !important;
            }
            body.theme-sport_blue #startMenuOverlay .text-amber-300,
            body.theme-sport_blue #startMenuOverlay .text-amber-400 { color: #b45309 !important; }
            body.theme-sport_blue #startMenuOverlay .text-sky-300,
            body.theme-sport_blue #startMenuOverlay .text-sky-400 { color: #0369a1 !important; }
            body.theme-sport_blue #startMenuOverlay .text-emerald-300,
            body.theme-sport_blue #startMenuOverlay .text-emerald-400 { color: #047857 !important; }
        `;
        document.head.appendChild(style);
    }

    function applyTheme(themeName) {
        ensureThemeStyles();
        const t = themeName || getTheme();
        document.body.classList.remove('theme-dark', 'theme-olympic', 'theme-sport_blue');
        document.body.classList.add(`theme-${t}`);
        return t;
    }

    function setTheme(themeName) {
        const t = (themeName === 'olympic' || themeName === 'sport_blue') ? themeName : 'dark';
        try { localStorage.setItem(THEME_STORAGE_KEY, t); } catch {}
        return applyTheme(t);
    }

    function getCanvasPalette() {
        const t = getTheme();
        if (t === 'olympic') {
            return {
                bgTop: '#0284c7',
                bgMid: '#0ea5e9',
                bgBottom: '#38bdf8',
                courtFloor: '#2563eb',
                areaFloor: '#f97316',
                lineColor: '#ffffff',
                goalFrame: '#ffffff',
                goalStripe: '#dc2626',
                netColor: 'rgba(255,255,255,0.42)'
            };
        }
        if (t === 'sport_blue') {
            return {
                bgTop: '#1e3a8a',
                bgMid: '#1d4ed8',
                bgBottom: '#2563eb',
                courtFloor: '#1d4ed8',
                areaFloor: '#ea580c',
                lineColor: '#ffffff',
                goalFrame: '#f8fafc',
                goalStripe: '#ef4444',
                netColor: 'rgba(255,255,255,0.35)'
            };
        }
        return {
            bgTop: '#070e1c',
            bgMid: '#0f172a',
            bgBottom: '#1e293b',
            courtFloor: '#162844',
            areaFloor: '#1e3a5f',
            lineColor: 'rgba(255,255,255,0.75)',
            goalFrame: '#f8fafc',
            goalStripe: '#ef4444',
            netColor: 'rgba(255,255,255,0.22)'
        };
    }

    function getSettings() {
        const defaults = { inputMode: 'webcam', quality: 'fast', prepSeconds: 10 };
        try {
            const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            const q = localStorage.getItem(QUALITY_STORAGE_KEY);
            return {
                inputMode: parsed.inputMode === 'mouse' ? 'mouse' : defaults.inputMode,
                quality: (q === 'accurate' || parsed.quality === 'accurate') ? 'accurate' : 'fast',
                prepSeconds: [5, 10, 15].includes(Number(parsed.prepSeconds)) ? Number(parsed.prepSeconds) : defaults.prepSeconds
            };
        } catch {
            return defaults;
        }
    }

    function saveSettings(partial) {
        const next = Object.assign({}, getSettings(), partial);
        try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
            localStorage.setItem(QUALITY_STORAGE_KEY, next.quality);
        } catch {}
        return next;
    }

    function getPin() {
        try {
            return localStorage.getItem(PIN_STORAGE_KEY) || DEFAULT_PIN;
        } catch {
            return DEFAULT_PIN;
        }
    }

    function setPin(newPin) {
        try {
            localStorage.setItem(PIN_STORAGE_KEY, newPin);
        } catch {}
    }

    function getRankKey(gameId, difficulty, formatKey) {
        return `handebol_top5_${gameId}_${difficulty}_${formatKey}`;
    }

    function getTop5(gameId, difficulty, formatKey) {
        if (!formatKey || formatKey === 'free') return [];
        try {
            const raw = localStorage.getItem(getRankKey(gameId, difficulty, formatKey));
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : [];
        } catch {
            return [];
        }
    }

    function saveTop5(gameId, difficulty, formatKey, list) {
        try {
            localStorage.setItem(getRankKey(gameId, difficulty, formatKey), JSON.stringify(list.slice(0, MAX_ENTRIES)));
        } catch {}
    }

    function meetsMinimumPerformance(formatKey, saves, roundsPlayed) {
        if (saves === undefined || saves === null) return true;
        if (!formatKey || formatKey === 'free') return false;
        if (formatKey.endsWith('s')) {
            // Modo Tempo: pelo menos 3 defesas e >= 50% de aproveitamento
            return saves >= 3 && roundsPlayed > 0 && saves >= Math.ceil(roundsPlayed / 2);
        }
        if (formatKey.startsWith('surv_')) {
            // Modo Vidas: mínimo de 3 defesas (ou igual ao nº de vidas em 5/10 vidas)
            const lives = Number(formatKey.slice(5)) || 3;
            return saves >= Math.max(3, lives);
        }
        // Modo Lances (5, 10, 15, 30): pelo menos 50% de defesas
        const targetRounds = Number(formatKey) || roundsPlayed || 0;
        return targetRounds > 0 && saves >= Math.ceil(targetRounds / 2);
    }

    function qualifiesForTop5(gameId, difficulty, formatKey, score, saves, roundsPlayed) {
        if (!formatKey || formatKey === 'free' || score <= 0) return false;
        if (!meetsMinimumPerformance(formatKey, saves, roundsPlayed)) return false;
        const list = getTop5(gameId, difficulty, formatKey);
        if (list.length < MAX_ENTRIES) return true;
        return score > list[list.length - 1].score;
    }

    function addScore(gameId, difficulty, formatKey, name, score, extra = '') {
        if (!formatKey || formatKey === 'free' || score <= 0) return [];
        const cleanName = (name || 'Jogador').trim().slice(0, 16) || 'Jogador';
        const list = getTop5(gameId, difficulty, formatKey);
        list.push({ name: cleanName, score, extra, date: new Date().toLocaleDateString('pt-BR') });
        list.sort((a, b) => b.score - a.score);
        const trimmed = list.slice(0, MAX_ENTRIES);
        saveTop5(gameId, difficulty, formatKey, trimmed);
        return trimmed;
    }

    function getBestScore(gameId, difficulty, formatKey) {
        const list = getTop5(gameId, difficulty, formatKey);
        return list.length > 0 ? list[0].score : 0;
    }

    function getMaxBestAcrossFormats(gameId, formats) {
        let best = 0;
        for (const diff of ['easy', 'medium', 'hard']) {
            for (const fmt of formats) {
                const val = getBestScore(gameId, diff, fmt);
                if (val > best) best = val;
            }
        }
        return best;
    }

    function ensureModals() {
        if (document.getElementById('hrRankModal')) return;

        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <!-- Modal: Novo Recorde no Top 5 -->
            <div id="hrNameModal" class="hidden fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
                <div class="w-full max-w-sm bg-slate-900 border border-amber-400/50 rounded-3xl p-6 shadow-2xl text-center">
                    <div class="text-3xl mb-2">🏆</div>
                    <h3 class="text-2xl font-black text-amber-300">Você entrou no Top 5!</h3>
                    <p id="hrNameSubtitle" class="text-xs text-slate-300 mt-1 mb-4"></p>
                    <input id="hrNameInput" type="text" maxlength="16" placeholder="Digite seu nome ou apelido"
                        class="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white font-bold text-center focus:outline-none focus:border-amber-400 mb-4" />
                    <div class="flex gap-2">
                        <button id="hrSkipNameBtn" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer">Pular</button>
                        <button id="hrSaveNameBtn" class="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm uppercase cursor-pointer">Salvar no Ranking</button>
                    </div>
                </div>
            </div>

            <!-- Modal: Ranking Top 5 + Modo Professor -->
            <div id="hrRankModal" class="hidden fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
                <div class="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
                    <div class="flex items-start justify-between gap-2 mb-4">
                        <div>
                            <div class="text-[11px] font-bold uppercase tracking-wider text-amber-400">Ranking Top 5</div>
                            <h3 id="hrRankTitle" class="text-xl font-black text-white">Goleiro</h3>
                            <p id="hrRankCategory" class="text-xs text-slate-400 mt-0.5"></p>
                        </div>
                        <button id="hrCloseRankBtn" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer">✕ Fechar</button>
                    </div>

                    <div id="hrRankList" class="space-y-2 mb-5"></div>

                    <!-- Área Modo Professor -->
                    <div class="pt-3 border-t border-slate-800">
                        <div class="flex items-center justify-between gap-2">
                            <button id="hrProfToggleBtn" class="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer">
                                🔒 Modo Professor
                            </button>
                            <button id="hrChangePinBtn" class="hidden text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 cursor-pointer">
                                🔑 Alterar Senha
                            </button>
                        </div>

                        <div id="hrPinBox" class="hidden mt-3 flex gap-2">
                            <input id="hrPinInput" type="password" placeholder="Digite a senha do professor"
                                class="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-white text-xs font-bold focus:outline-none focus:border-amber-400" />
                            <button id="hrPinSubmitBtn" class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer">Entrar</button>
                        </div>
                        <div id="hrPinError" class="hidden text-[11px] text-rose-400 font-bold mt-1.5">Senha incorreta!</div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(wrapper);

        document.getElementById('hrCloseRankBtn').addEventListener('click', () => {
            profUnlocked = false;
            document.getElementById('hrPinBox').classList.add('hidden');
            document.getElementById('hrPinError').classList.add('hidden');
            document.getElementById('hrRankModal').classList.add('hidden');
        });

        document.getElementById('hrProfToggleBtn').addEventListener('click', () => {
            if (profUnlocked) {
                profUnlocked = false;
                renderRankList();
            } else {
                const box = document.getElementById('hrPinBox');
                box.classList.toggle('hidden');
                document.getElementById('hrPinError').classList.add('hidden');
                if (!box.classList.contains('hidden')) {
                    const inp = document.getElementById('hrPinInput');
                    inp.value = '';
                    inp.focus();
                }
            }
        });

        document.getElementById('hrPinSubmitBtn').addEventListener('click', () => {
            const val = document.getElementById('hrPinInput').value;
            if (val === getPin()) {
                profUnlocked = true;
                document.getElementById('hrPinBox').classList.add('hidden');
                document.getElementById('hrPinError').classList.add('hidden');
                renderRankList();
            } else {
                document.getElementById('hrPinError').classList.remove('hidden');
            }
        });

        document.getElementById('hrChangePinBtn').addEventListener('click', () => {
            const novo = prompt('Digite a nova senha do Professor (mínimo 3 caracteres):');
            if (novo && novo.trim().length >= 3) {
                setPin(novo.trim());
                alert('Senha alterada com sucesso!');
            }
        });

        document.getElementById('hrSkipNameBtn').addEventListener('click', () => {
            document.getElementById('hrNameModal').classList.add('hidden');
            if (pendingSaveCallback) pendingSaveCallback(false);
            pendingSaveCallback = null;
        });

        document.getElementById('hrSaveNameBtn').addEventListener('click', () => {
            const name = document.getElementById('hrNameInput').value;
            if (currentContext) {
                addScore(currentContext.gameId, currentContext.difficulty, currentContext.formatKey, name, currentContext.score, currentContext.extra);
            }
            document.getElementById('hrNameModal').classList.add('hidden');
            if (pendingSaveCallback) pendingSaveCallback(true);
            pendingSaveCallback = null;
        });

        document.getElementById('hrNameInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') document.getElementById('hrSaveNameBtn').click();
        });
        document.getElementById('hrPinInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') document.getElementById('hrPinSubmitBtn').click();
        });
    }

    function renderRankList() {
        if (!currentContext) return;
        const { gameId, difficulty, formatKey } = currentContext;
        const list = getTop5(gameId, difficulty, formatKey);
        const container = document.getElementById('hrRankList');
        const toggleBtn = document.getElementById('hrProfToggleBtn');
        const changeBtn = document.getElementById('hrChangePinBtn');

        toggleBtn.textContent = profUnlocked ? '🔓 Professor Ativo (Bloquear)' : '🔒 Modo Professor';
        changeBtn.classList.toggle('hidden', !profUnlocked);

        if (formatKey === 'free') {
            container.innerHTML = `<div class="text-center text-sm text-slate-400 py-6">O modo <strong>Treino Livre</strong> não possui ranking.</div>`;
            return;
        }

        if (list.length === 0) {
            container.innerHTML = `<div class="text-center text-sm text-slate-400 py-6">Nenhum recorde registrado ainda nesta categoria.</div>`;
            return;
        }

        const medals = ['🥇', '🥈', '🥉', '4º', '5º', '6º', '7º', '8º', '9º', '10º'];
        container.innerHTML = '';
        list.forEach((entry, idx) => {
            const row = document.createElement('div');
            row.className = 'flex items-center justify-between gap-2 bg-slate-800/80 border border-slate-700/70 rounded-xl px-3 py-2.5';

            const left = document.createElement('div');
            left.className = 'flex items-center gap-2.5 min-w-0';
            left.innerHTML = `
                <span class="text-base font-black w-6 text-center shrink-0">${medals[idx] || idx + 1}</span>
                <div class="min-w-0">
                    <div class="text-sm font-bold text-white truncate"></div>
                    <div class="text-[10px] text-slate-400">${entry.extra ? entry.extra + ' • ' : ''}${entry.date || ''}</div>
                </div>
            `;
            left.querySelector('.text-sm').textContent = entry.name;

            const right = document.createElement('div');
            right.className = 'flex items-center gap-2 shrink-0';
            right.innerHTML = `<span class="text-sm font-black text-amber-300">${entry.score} pts</span>`;

            if (profUnlocked) {
                const editBtn = document.createElement('button');
                editBtn.className = 'px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-bold cursor-pointer';
                editBtn.textContent = '✏️';
                editBtn.title = 'Editar nome';
                editBtn.onclick = () => {
                    const novo = prompt('Corrigir nome do jogador:', entry.name);
                    if (novo !== null && novo.trim()) {
                        list[idx].name = novo.trim().slice(0, 16);
                        saveTop5(gameId, difficulty, formatKey, list);
                        renderRankList();
                        if (currentContext && typeof currentContext.onUpdate === 'function') currentContext.onUpdate();
                    }
                };

                const delBtn = document.createElement('button');
                delBtn.className = 'px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer';
                delBtn.textContent = '🗑️';
                delBtn.title = 'Apagar registro';
                delBtn.onclick = () => {
                    if (confirm(`Apagar o registro de "${entry.name}"?`)) {
                        list.splice(idx, 1);
                        saveTop5(gameId, difficulty, formatKey, list);
                        renderRankList();
                        if (currentContext && typeof currentContext.onUpdate === 'function') currentContext.onUpdate();
                    }
                };
                right.appendChild(editBtn);
                right.appendChild(delBtn);
            }

            row.appendChild(left);
            row.appendChild(right);
            container.appendChild(row);
        });
    }

    function openModal(ctx) {
        ensureModals();
        profUnlocked = false;
        currentContext = ctx;
        document.getElementById('hrRankTitle').textContent = ctx.gameTitle;
        document.getElementById('hrRankCategory').textContent = ctx.categoryLabel;
        document.getElementById('hrPinBox').classList.add('hidden');
        document.getElementById('hrPinError').classList.add('hidden');
        renderRankList();
        document.getElementById('hrRankModal').classList.remove('hidden');
    }

    function checkAndPrompt(ctx, onDone) {
        ensureModals();
        currentContext = ctx;
        if (!qualifiesForTop5(ctx.gameId, ctx.difficulty, ctx.formatKey, ctx.score, ctx.saves, ctx.roundsPlayed)) {
            if (onDone) onDone(false);
            return;
        }
        pendingSaveCallback = onDone;
        if (global.HandebolSound) global.HandebolSound.playRecord();
        document.getElementById('hrNameSubtitle').textContent = `${ctx.categoryLabel} • ${ctx.score} pts`;
        const inp = document.getElementById('hrNameInput');
        inp.value = '';
        document.getElementById('hrNameModal').classList.remove('hidden');
        inp.focus();
    }

    function renderTopPreview(container, gameId, difficulty, formatKey, maxItems = 3) {
        if (!container) return;
        if (!formatKey || formatKey === 'free') {
            container.innerHTML = '<div class="text-[11px] text-slate-400">Treino Livre não registra ranking.</div>';
            return;
        }
        const list = getTop5(gameId, difficulty, formatKey).slice(0, maxItems);
        if (list.length === 0) {
            container.innerHTML = '<div class="text-[11px] text-slate-400">Nenhum recorde ainda neste modo — seja o 1º!</div>';
            return;
        }
        const medals = ['🥇', '🥈', '🥉', '4º', '5º', '6º', '7º', '8º', '9º', '10º'];
        container.innerHTML = '';
        list.forEach((entry, idx) => {
            const row = document.createElement('div');
            row.className = 'flex items-center justify-between text-[11px] py-0.5';
            const left = document.createElement('span');
            left.className = 'text-slate-200 font-semibold truncate pr-2';
            left.textContent = `${medals[idx] || (idx + 1) + 'º'} ${entry.name}`;
            const right = document.createElement('span');
            right.className = 'text-amber-300 font-black shrink-0';
            right.textContent = `${entry.score} pts`;
            row.appendChild(left);
            row.appendChild(right);
            container.appendChild(row);
        });
    }

    function exportAllRankings() {
        const data = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('handebol_top5_')) {
                    data[k] = JSON.parse(localStorage.getItem(k) || '[]');
                }
            }
        } catch {}
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), rankings: data }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `handebol_recordes_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function importAllRankings(onDone) {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.json,application/json';
        inp.onchange = (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result || '{}'));
                    const rankings = parsed.rankings || parsed;
                    let count = 0;
                    for (const [k, v] of Object.entries(rankings)) {
                        if (k.startsWith('handebol_top5_') && Array.isArray(v)) {
                            localStorage.setItem(k, JSON.stringify(v.slice(0, MAX_ENTRIES)));
                            count++;
                        }
                    }
                    alert(`Recordes importados com sucesso (${count} categorias)!`);
                    if (typeof onDone === 'function') onDone();
                } catch {
                    alert('Arquivo inválido. Selecione um backup .json exportado pelo sistema.');
                }
            };
            reader.readAsText(file);
        };
        inp.click();
    }

    function clearCategory(gameId, difficulty, formatKey) {
        try { localStorage.removeItem(getRankKey(gameId, difficulty, formatKey)); } catch {}
    }

    function renderInlinePanel(container, ctx) {
        if (!container) return;
        const { gameId, difficulty, formatKey, categoryLabel, onUpdate } = ctx;
        const list = getTop5(gameId, difficulty, formatKey);
        const medals = ['🥇', '🥈', '🥉', '4º', '5º', '6º', '7º', '8º', '9º', '10º'];

        container.innerHTML = `
            <div class="flex items-center justify-between gap-2 mb-2">
                <div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">🏆 Top 5 da Categoria</div>
                    <div class="text-xs font-bold text-slate-300">${categoryLabel || ''}</div>
                </div>
                <div class="flex items-center gap-1.5">
                    ${profUnlocked ? '<button data-hr-inline-pinchg class="text-[11px] font-bold px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 cursor-pointer" title="Alterar senha">🔑</button>' : ''}
                    <button data-hr-inline-prof class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer">
                        ${profUnlocked ? '🔓 Bloquear' : '🔒 Professor'}
                    </button>
                </div>
            </div>
            <div data-hr-inline-pinbox class="hidden mb-2 flex gap-1.5">
                <input data-hr-inline-pin type="password" placeholder="Digite a senha" class="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-white text-xs font-bold focus:outline-none focus:border-amber-400" />
                <button data-hr-inline-submit class="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer">OK</button>
            </div>
            <div data-hr-inline-err class="hidden text-[10px] text-rose-400 font-bold mb-1.5">Senha incorreta!</div>
            ${profUnlocked ? `
            <div class="grid grid-cols-3 gap-1 mb-2">
                <button data-hr-inline-export type="button" class="py-1 px-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold cursor-pointer">💾 Exportar</button>
                <button data-hr-inline-import type="button" class="py-1 px-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 text-[10px] font-bold cursor-pointer">📂 Importar</button>
                <button data-hr-inline-clear type="button" class="py-1 px-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[10px] font-bold cursor-pointer">🗑️ Limpar</button>
            </div>` : ''}
            <div data-hr-inline-list class="space-y-1 max-h-64 overflow-y-auto pr-1"></div>
        `;

        const listEl = container.querySelector('[data-hr-inline-list]');
        if (!formatKey || formatKey === 'free') {
            listEl.innerHTML = '<div class="text-center text-xs text-slate-400 py-8">O modo <strong>Treino Livre</strong> não possui ranking.</div>';
        } else if (list.length === 0) {
            listEl.innerHTML = '<div class="text-center text-xs text-slate-400 py-8">Nenhum recorde ainda.<br>Faça pelo menos 50% de defesas para entrar no Top 5!</div>';
        } else {
            list.forEach((entry, idx) => {
                const row = document.createElement('div');
                row.className = 'flex items-center justify-between gap-2 bg-slate-800/70 border border-slate-700/60 rounded-xl px-2.5 py-1.5';
                const left = document.createElement('div');
                left.className = 'flex items-center gap-2 min-w-0';
                const badge = document.createElement('span');
                badge.className = 'text-xs font-black w-5 text-center shrink-0';
                badge.textContent = medals[idx] || `${idx + 1}º`;
                const nameEl = document.createElement('span');
                nameEl.className = 'text-xs font-bold text-white truncate';
                nameEl.textContent = entry.name;
                left.appendChild(badge);
                left.appendChild(nameEl);

                const right = document.createElement('div');
                right.className = 'flex items-center gap-1.5 shrink-0';
                const scoreEl = document.createElement('span');
                scoreEl.className = 'text-xs font-black text-amber-300';
                scoreEl.textContent = `${entry.score} pts`;
                right.appendChild(scoreEl);

                if (profUnlocked) {
                    const editBtn = document.createElement('button');
                    editBtn.type = 'button';
                    editBtn.className = 'px-1.5 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-bold cursor-pointer';
                    editBtn.textContent = '✏️';
                    editBtn.title = 'Editar nome';
                    editBtn.onclick = () => {
                        const novo = prompt('Corrigir nome do jogador:', entry.name);
                        if (novo !== null && novo.trim()) {
                            list[idx].name = novo.trim().slice(0, 16);
                            saveTop5(gameId, difficulty, formatKey, list);
                            renderInlinePanel(container, ctx);
                            if (typeof onUpdate === 'function') onUpdate();
                        }
                    };
                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'px-1.5 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px] font-bold cursor-pointer';
                    delBtn.textContent = '🗑️';
                    delBtn.title = 'Apagar';
                    delBtn.onclick = () => {
                        if (confirm(`Apagar o registro de "${entry.name}"?`)) {
                            list.splice(idx, 1);
                            saveTop5(gameId, difficulty, formatKey, list);
                            renderInlinePanel(container, ctx);
                            if (typeof onUpdate === 'function') onUpdate();
                        }
                    };
                    right.appendChild(editBtn);
                    right.appendChild(delBtn);
                }
                row.appendChild(left);
                row.appendChild(right);
                listEl.appendChild(row);
            });
        }

        const chgBtn = container.querySelector('[data-hr-inline-pinchg]');
        if (chgBtn) {
            chgBtn.addEventListener('click', () => {
                const novo = prompt('Digite a nova senha do Professor (mínimo 3 caracteres):');
                if (novo && novo.trim().length >= 3) {
                    setPin(novo.trim());
                    alert('Senha alterada com sucesso!');
                }
            });
        }
        const expBtn = container.querySelector('[data-hr-inline-export]');
        if (expBtn) expBtn.addEventListener('click', exportAllRankings);
        const impBtn = container.querySelector('[data-hr-inline-import]');
        if (impBtn) impBtn.addEventListener('click', () => importAllRankings(() => { renderInlinePanel(container, ctx); if (typeof onUpdate === 'function') onUpdate(); }));
        const clrBtn = container.querySelector('[data-hr-inline-clear]');
        if (clrBtn) {
            clrBtn.addEventListener('click', () => {
                if (formatKey === 'free') return;
                if (confirm(`Limpar todos os recordes de ${categoryLabel || 'esta categoria'}?`)) {
                    clearCategory(gameId, difficulty, formatKey);
                    renderInlinePanel(container, ctx);
                    if (typeof onUpdate === 'function') onUpdate();
                }
            });
        }
        const profBtn = container.querySelector('[data-hr-inline-prof]');
        const pinBox = container.querySelector('[data-hr-inline-pinbox]');
        const pinInput = container.querySelector('[data-hr-inline-pin]');
        const pinSubmit = container.querySelector('[data-hr-inline-submit]');
        const pinErr = container.querySelector('[data-hr-inline-err]');

        profBtn.addEventListener('click', () => {
            if (profUnlocked) {
                profUnlocked = false;
                renderInlinePanel(container, ctx);
            } else {
                pinBox.classList.toggle('hidden');
                pinErr.classList.add('hidden');
                if (!pinBox.classList.contains('hidden')) pinInput.focus();
            }
        });
        const submitPin = () => {
            if (pinInput.value === getPin()) {
                profUnlocked = true;
                renderInlinePanel(container, ctx);
            } else {
                pinErr.classList.remove('hidden');
            }
        };
        pinSubmit.addEventListener('click', submitPin);
        pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitPin(); });
    }

    const ALL_FORMAT_KEYS = ['5', '10', '15', '30', '30s', '60s', '90s', '120s', 'surv_1', 'surv_3', 'surv_5', 'surv_10'];

    global.HandebolRanking = {
        ALL_FORMAT_KEYS,
        getTheme,
        setTheme,
        applyTheme,
        getCanvasPalette,
        getSettings,
        saveSettings,
        getTop5,
        getTop10: getTop5,
        qualifiesForTop5,
        addScore,
        getBestScore,
        getMaxBestAcrossFormats,
        renderTopPreview,
        renderInlinePanel,
        openModal,
        checkAndPrompt
    };
})(window);
