const API_URL = 'https://rickandmortyapi.com/api/character';
const BACKEND = 'api';
const TOTAL_CHARACTERS = 826;

async function backendCall(endpoint, options = {}) {
    const res = await fetch(`${BACKEND}/${endpoint}`, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (res.status === 401) {
        window.location.href = 'login.html';
        throw new Error('No autenticado');
    }
    if (!res.ok || !data.ok) {
        throw new Error(data.error || `Error HTTP ${res.status}`);
    }
    return data;
}

const state = {
    currentTab: 'all',
    currentPage: 1,
    totalPages: 1,
    characters: [],
    favorites: [],
    user: null,
    filters: {
        name: '',
        status: '',
        species: '',
        gender: ''
    },
    searchDebounce: null
};

const statusTranslate = {
    alive: 'Vivo',
    dead: 'Muerto',
    unknown: 'Desconocido'
};

const genderTranslate = {
    male: 'Masculino',
    female: 'Femenino',
    genderless: 'Sin género',
    unknown: 'Desconocido'
};

const els = {
    grid: document.getElementById('charactersGrid'),
    loader: document.getElementById('loader'),
    emptyState: document.getElementById('emptyState'),
    pagination: document.getElementById('pagination'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    pageInfo: document.getElementById('pageInfo'),
    searchInput: document.getElementById('searchInput'),
    statusFilter: document.getElementById('statusFilter'),
    speciesFilter: document.getElementById('speciesFilter'),
    genderFilter: document.getElementById('genderFilter'),
    clearFilters: document.getElementById('clearFilters'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    favCounter: document.getElementById('favCounter'),
    modal: document.getElementById('modal'),
    modalBody: document.getElementById('modalBody'),
    modalClose: document.getElementById('modalClose')
};

async function loadFavoritesFromServer() {
    try {
        const data = await backendCall('favorites.php');
        state.favorites = data.favorites || [];
        updateFavCounter();
    } catch (err) {
        console.error('Error cargando favoritos:', err);
    }
}

function updateFavCounter() {
    els.favCounter.textContent = state.favorites.length;
}

function isFavorite(id) {
    return state.favorites.some(c => c.id === id);
}

async function toggleFavorite(character) {
    const wasFav = isFavorite(character.id);
    try {
        if (wasFav) {
            await backendCall(`favorites.php?id=${character.id}`, { method: 'DELETE' });
            state.favorites = state.favorites.filter(c => c.id !== character.id);
        } else {
            await backendCall('favorites.php', {
                method: 'POST',
                body: JSON.stringify({
                    id: character.id,
                    name: character.name,
                    image: character.image,
                    species: character.species,
                    status: character.status,
                    gender: character.gender,
                    origin: character.origin,
                    location: character.location,
                })
            });
            state.favorites.push(character);
        }
        updateFavCounter();
    } catch (err) {
        alert('Error guardando favorito: ' + err.message);
        return;
    }

    if (state.currentTab === 'favorites') {
        renderFavorites();
    } else {
        const card = document.querySelector(`[data-id="${character.id}"]`);
        if (card) {
            const btn = card.querySelector('.fav-btn');
            btn.classList.toggle('active');
            btn.textContent = isFavorite(character.id) ? '⭐' : '☆';
        }
    }
}

async function fetchCharacters(page = 1) {
    showLoader(true);
    els.emptyState.classList.add('hidden');
    els.grid.innerHTML = '';

    const params = new URLSearchParams({ page });
    if (state.filters.name) params.append('name', state.filters.name);
    if (state.filters.status) params.append('status', state.filters.status);
    if (state.filters.species) params.append('species', state.filters.species);
    if (state.filters.gender) params.append('gender', state.filters.gender);

    try {
        const res = await fetch(`${API_URL}/?${params.toString()}`);
        if (!res.ok) {
            if (res.status === 404) {
                state.characters = [];
                state.totalPages = 1;
                showEmpty();
                els.pagination.classList.add('hidden');
                return;
            }
            throw new Error('Error en la API');
        }
        const data = await res.json();
        state.characters = data.results;
        state.totalPages = data.info.pages;
        state.currentPage = page;
        renderCharacters(state.characters);
        renderPagination();
    } catch (err) {
        console.error(err);
        showEmpty();
    } finally {
        showLoader(false);
    }
}

function showLoader(show) {
    els.loader.classList.toggle('hidden', !show);
}

function showEmpty() {
    els.emptyState.classList.remove('hidden');
    els.grid.innerHTML = '';
    els.pagination.classList.add('hidden');
}

function createCharacterCard(character) {
    const fav = isFavorite(character.id);
    const statusClass = character.status.toLowerCase();
    const statusText = statusTranslate[statusClass] || character.status;

    const card = document.createElement('article');
    card.className = 'character-card';
    card.dataset.id = character.id;

    card.innerHTML = `
        <div class="character-image-container">
            <img src="${character.image}" alt="${character.name}" class="character-image" loading="lazy">
            <button class="fav-btn ${fav ? 'active' : ''}" aria-label="Marcar favorito">
                ${fav ? '⭐' : '☆'}
            </button>
        </div>
        <div class="character-info">
            <h3 class="character-name">${character.name}</h3>
            <div class="character-status">
                <span class="status-dot ${statusClass}"></span>
                <span>${statusText} - ${character.species}</span>
            </div>
            <div class="character-detail">
                <div class="character-detail-label">Última ubicación</div>
                <div class="character-detail-value">${character.location.name}</div>
            </div>
            <div class="character-detail">
                <div class="character-detail-label">Origen</div>
                <div class="character-detail-value">${character.origin.name}</div>
            </div>
            <button class="view-detail-btn">Ver detalles</button>
        </div>
    `;

    card.querySelector('.fav-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(character);
    });

    card.querySelector('.view-detail-btn').addEventListener('click', () => {
        openModal(character);
    });

    return card;
}

function renderCharacters(characters) {
    els.grid.innerHTML = '';
    if (!characters || characters.length === 0) {
        showEmpty();
        return;
    }
    els.emptyState.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    characters.forEach(c => fragment.appendChild(createCharacterCard(c)));
    els.grid.appendChild(fragment);
}

function renderPagination() {
    if (state.totalPages <= 1) {
        els.pagination.classList.add('hidden');
        return;
    }
    els.pagination.classList.remove('hidden');
    els.prevBtn.disabled = state.currentPage === 1;
    els.nextBtn.disabled = state.currentPage === state.totalPages;
    els.pageInfo.textContent = `Página ${state.currentPage} de ${state.totalPages}`;
}

function renderFavorites() {
    els.pagination.classList.add('hidden');
    let favs = [...state.favorites];

    if (state.filters.name) {
        const q = state.filters.name.toLowerCase();
        favs = favs.filter(c => c.name.toLowerCase().includes(q));
    }
    if (state.filters.status) {
        favs = favs.filter(c => c.status.toLowerCase() === state.filters.status);
    }
    if (state.filters.species) {
        favs = favs.filter(c => c.species.toLowerCase() === state.filters.species.toLowerCase());
    }
    if (state.filters.gender) {
        favs = favs.filter(c => c.gender.toLowerCase() === state.filters.gender);
    }

    renderCharacters(favs);
}

function openModal(character) {
    const statusClass = character.status.toLowerCase();
    const statusText = statusTranslate[statusClass] || character.status;
    const genderText = genderTranslate[character.gender.toLowerCase()] || character.gender;

    els.modalBody.className = 'modal-body';
    els.modalBody.innerHTML = `
        <div>
            <img src="${character.image}" alt="${character.name}" class="modal-image">
        </div>
        <div class="modal-info">
            <h2>${character.name}</h2>
            <div class="modal-detail-row">
                <div class="modal-label">Estado</div>
                <div class="modal-value">
                    <span class="status-dot ${statusClass}"></span> ${statusText}
                </div>
            </div>
            <div class="modal-detail-row">
                <div class="modal-label">Especie</div>
                <div class="modal-value">${character.species}</div>
            </div>
            ${character.type ? `
            <div class="modal-detail-row">
                <div class="modal-label">Tipo</div>
                <div class="modal-value">${character.type}</div>
            </div>` : ''}
            <div class="modal-detail-row">
                <div class="modal-label">Género</div>
                <div class="modal-value">${genderText}</div>
            </div>
            <div class="modal-detail-row">
                <div class="modal-label">Origen</div>
                <div class="modal-value">${character.origin.name}</div>
            </div>
            <div class="modal-detail-row">
                <div class="modal-label">Última ubicación</div>
                <div class="modal-value">${character.location.name}</div>
            </div>
            <div class="modal-detail-row">
                <div class="modal-label">Episodios</div>
                <div class="modal-value">
                    <span class="episodes-count">${character.episode.length}</span> apariciones
                </div>
            </div>
        </div>
    `;
    els.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    els.modal.classList.add('hidden');
    document.body.style.overflow = '';
}

function switchTab(tab) {
    state.currentTab = tab;
    els.tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    const hangmanSection = document.getElementById('hangmanSection');
    const filtersSection = document.querySelector('.filters');
    const mainContent = document.querySelector('.main-content');

    if (tab === 'hangman') {
        hangmanSection.classList.remove('hidden');
        filtersSection.classList.add('hidden');
        mainContent.classList.add('hidden');
        Hangman.showStart();
        return;
    }

    hangmanSection.classList.add('hidden');
    filtersSection.classList.remove('hidden');
    mainContent.classList.remove('hidden');

    if (tab === 'all') {
        fetchCharacters(1);
    } else {
        renderFavorites();
    }
}

function applyFilters() {
    state.filters = {
        name: els.searchInput.value.trim(),
        status: els.statusFilter.value,
        species: els.speciesFilter.value,
        gender: els.genderFilter.value
    };

    if (state.currentTab === 'all') {
        fetchCharacters(1);
    } else {
        renderFavorites();
    }
}

function clearAllFilters() {
    els.searchInput.value = '';
    els.statusFilter.value = '';
    els.speciesFilter.value = '';
    els.genderFilter.value = '';
    applyFilters();
}

function setupEventListeners() {
    els.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    els.searchInput.addEventListener('input', () => {
        clearTimeout(state.searchDebounce);
        state.searchDebounce = setTimeout(applyFilters, 400);
    });

    els.statusFilter.addEventListener('change', applyFilters);
    els.speciesFilter.addEventListener('change', applyFilters);
    els.genderFilter.addEventListener('change', applyFilters);
    els.clearFilters.addEventListener('click', clearAllFilters);

    els.prevBtn.addEventListener('click', () => {
        if (state.currentPage > 1) {
            fetchCharacters(state.currentPage - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    els.nextBtn.addEventListener('click', () => {
        if (state.currentPage < state.totalPages) {
            fetchCharacters(state.currentPage + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    els.modalClose.addEventListener('click', closeModal);
    els.modal.addEventListener('click', (e) => {
        if (e.target === els.modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !els.modal.classList.contains('hidden')) {
            closeModal();
        }
    });
}

/* ============ AHORCADO ============ */

const Hangman = (() => {
    const DIFFICULTY = {
        facil: { attempts: 8, label: 'Fácil', minLen: 3, maxLen: 6, imageMode: 'revealed', showClues: true },
        medio: { attempts: 6, label: 'Medio', minLen: 7, maxLen: 11, imageMode: 'blur', showClues: true },
        dificil: { attempts: 5, label: 'Difícil', minLen: 12, maxLen: 99, imageMode: 'silhouette', showClues: false }
    };

    const PARTS = [
        'part-base', 'part-pole', 'part-beam', 'part-rope',
        'part-head', 'part-body', 'part-arm-left', 'part-arm-right',
        'part-leg-left', 'part-leg-right'
    ];

    const STATUS_ES = { alive: 'Vivo', dead: 'Muerto', unknown: 'Desconocido' };
    const GENDER_ES = { male: 'Masculino', female: 'Femenino', genderless: 'Sin género', unknown: 'Desconocido' };

    const hState = {
        level: null,
        character: null,
        wordRaw: '',
        wordNorm: '',
        guessedLetters: new Set(),
        wrongLetters: new Set(),
        wrongCount: 0,
        gameOver: false,
        stats: { wins: 0, losses: 0, streak: 0, maxStreak: 0 }
    };

    const hEls = {
        start: document.getElementById('hangmanStart'),
        game: document.getElementById('hangmanGame'),
        loader: document.getElementById('hangmanLoader'),
        content: document.getElementById('hangmanContent'),
        diffBtns: document.querySelectorAll('.difficulty-btn'),
        backBtn: document.getElementById('backToStartBtn'),
        levelChip: document.getElementById('levelChip'),
        attemptsLeft: document.getElementById('attemptsLeft'),
        wordDisplay: document.getElementById('wordDisplay'),
        keyboard: document.getElementById('keyboard'),
        charImage: document.getElementById('charImage'),
        charImageWrapper: document.getElementById('charImageWrapper'),
        charClues: document.getElementById('charClues'),
        endModal: document.getElementById('endModal'),
        endIcon: document.getElementById('endIcon'),
        endTitle: document.getElementById('endTitle'),
        endMessage: document.getElementById('endMessage'),
        endCharImage: document.getElementById('endCharImage'),
        endWord: document.getElementById('endWord'),
        endCharDetails: document.getElementById('endCharDetails'),
        playAgainBtn: document.getElementById('playAgainBtn'),
        changeLevelBtn: document.getElementById('changeLevelBtn'),
        totalWins: document.getElementById('totalWins'),
        totalLosses: document.getElementById('totalLosses'),
        currentStreak: document.getElementById('currentStreak'),
        resetStats: document.getElementById('resetStats')
    };

    async function loadStats() {
        try {
            const data = await backendCall('hangman.php');
            hState.stats = data.stats;
            renderStats();
        } catch (err) {
            console.error('Error cargando stats:', err);
        }
    }

    async function sendStatsAction(action) {
        try {
            const data = await backendCall('hangman.php', {
                method: 'POST',
                body: JSON.stringify({ action })
            });
            hState.stats = data.stats;
            renderStats();
        } catch (err) {
            console.error('Error actualizando stats:', err);
        }
    }

    function renderStats() {
        hEls.totalWins.textContent = hState.stats.wins;
        hEls.totalLosses.textContent = hState.stats.losses;
        hEls.currentStreak.textContent = hState.stats.streak;
    }

    // Quita acentos y deja solo letras A-Z y espacios
    function normalize(str) {
        return str
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toUpperCase();
    }

    // Verifica que el nombre solo tenga letras y espacios (sin números ni símbolos raros)
    function isCleanName(name) {
        const normalized = normalize(name);
        return /^[A-Z ]+$/.test(normalized);
    }

    async function fetchRandomCharacter(level) {
        const cfg = DIFFICULTY[level];
        const maxAttempts = 15;

        for (let i = 0; i < maxAttempts; i++) {
            const id = Math.floor(Math.random() * TOTAL_CHARACTERS) + 1;
            try {
                const res = await fetch(`${API_URL}/${id}`);
                if (!res.ok) continue;
                const char = await res.json();

                if (!isCleanName(char.name)) continue;

                const normLen = normalize(char.name).replace(/ /g, '').length;
                if (normLen >= cfg.minLen && normLen <= cfg.maxLen) {
                    return char;
                }
            } catch {
                continue;
            }
        }
        return null;
    }

    function showStart() {
        hEls.start.classList.remove('hidden');
        hEls.game.classList.add('hidden');
        hEls.endModal.classList.add('hidden');
        renderStats();
    }

    function showGame() {
        hEls.start.classList.add('hidden');
        hEls.game.classList.remove('hidden');
    }

    async function startGame(level) {
        hState.level = level;
        const cfg = DIFFICULTY[level];

        showGame();
        hEls.loader.classList.remove('hidden');
        hEls.content.classList.add('hidden');
        hEls.endModal.classList.add('hidden');

        const character = await fetchRandomCharacter(level);
        hEls.loader.classList.add('hidden');

        if (!character) {
            alert('No pudimos cargar un personaje. Revisa tu conexión e inténtalo de nuevo.');
            showStart();
            return;
        }

        hState.character = character;
        hState.wordRaw = character.name;
        hState.wordNorm = normalize(character.name);
        hState.guessedLetters = new Set();
        hState.wrongLetters = new Set();
        hState.wrongCount = 0;
        hState.gameOver = false;

        hEls.levelChip.textContent = cfg.label;
        hEls.attemptsLeft.textContent = cfg.attempts;

        // Imagen y pistas
        hEls.charImage.src = character.image;
        hEls.charImageWrapper.classList.remove('blur', 'silhouette', 'revealed');
        hEls.charImageWrapper.classList.add(cfg.imageMode);

        renderClues(cfg.showClues);
        resetHangman();
        renderWord();
        renderKeyboard();
        updateAttemptsDisplay();
        hEls.content.classList.remove('hidden');
    }

    function renderClues(showAll) {
        const c = hState.character;
        const clues = [];
        clues.push({ label: 'Especie', value: c.species });
        clues.push({ label: 'Estado', value: STATUS_ES[c.status.toLowerCase()] || c.status });
        if (showAll) {
            clues.push({ label: 'Género', value: GENDER_ES[c.gender.toLowerCase()] || c.gender });
            clues.push({ label: 'Origen', value: c.origin.name });
            clues.push({ label: 'Episodios', value: `${c.episode.length} apariciones` });
        }

        hEls.charClues.innerHTML = clues.map(clue => `
            <div class="char-clue">
                <span class="char-clue-label">${clue.label}</span>
                <span>${clue.value}</span>
            </div>
        `).join('');
    }

    function resetHangman() {
        PARTS.forEach(id => {
            const part = document.getElementById(id);
            if (part) part.classList.remove('visible');
        });
        const face = document.getElementById('part-face');
        if (face) face.classList.remove('visible');
    }

    function renderWord() {
        hEls.wordDisplay.innerHTML = '';
        [...hState.wordNorm].forEach(char => {
            const slot = document.createElement('div');
            if (char === ' ') {
                slot.className = 'letter-slot space';
            } else {
                slot.className = 'letter-slot';
                if (hState.guessedLetters.has(char)) {
                    slot.textContent = char;
                    slot.classList.add('revealed');
                }
            }
            hEls.wordDisplay.appendChild(slot);
        });
    }

    function renderKeyboard() {
        hEls.keyboard.innerHTML = '';
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        letters.forEach(letter => {
            const key = document.createElement('button');
            key.className = 'key';
            key.textContent = letter;
            key.dataset.letter = letter;
            if (hState.guessedLetters.has(letter)) {
                key.classList.add('correct');
                key.disabled = true;
            } else if (hState.wrongLetters.has(letter)) {
                key.classList.add('wrong');
                key.disabled = true;
            }
            key.addEventListener('click', () => guessLetter(letter));
            hEls.keyboard.appendChild(key);
        });
    }

    function updateAttemptsDisplay() {
        const cfg = DIFFICULTY[hState.level];
        const left = cfg.attempts - hState.wrongCount;
        hEls.attemptsLeft.textContent = left;
        hEls.attemptsLeft.classList.remove('warning', 'danger');
        if (left <= 2) {
            hEls.attemptsLeft.classList.add('danger');
        } else if (left <= Math.ceil(cfg.attempts / 2)) {
            hEls.attemptsLeft.classList.add('warning');
        }
    }

    function drawNextHangmanPart() {
        const cfg = DIFFICULTY[hState.level];
        const ratio = hState.wrongCount / cfg.attempts;
        const partsToShow = Math.min(PARTS.length, Math.ceil(ratio * PARTS.length));
        for (let i = 0; i < partsToShow; i++) {
            const part = document.getElementById(PARTS[i]);
            if (part) part.classList.add('visible');
        }
    }

    function showHangmanFace() {
        PARTS.forEach(id => {
            const part = document.getElementById(id);
            if (part) part.classList.add('visible');
        });
        const face = document.getElementById('part-face');
        if (face) face.classList.add('visible');
    }

    function guessLetter(letter) {
        if (hState.gameOver) return;
        letter = letter.toUpperCase();
        if (!/^[A-Z]$/.test(letter)) return;
        if (hState.guessedLetters.has(letter) || hState.wrongLetters.has(letter)) return;

        if (hState.wordNorm.includes(letter)) {
            hState.guessedLetters.add(letter);
            renderWord();
            renderKeyboard();
            checkWin();
        } else {
            hState.wrongLetters.add(letter);
            hState.wrongCount++;
            drawNextHangmanPart();
            renderKeyboard();
            updateAttemptsDisplay();
            checkLose();
        }
    }

    function checkWin() {
        const allRevealed = [...hState.wordNorm].every(ch =>
            ch === ' ' || hState.guessedLetters.has(ch)
        );
        if (allRevealed) {
            hState.gameOver = true;
            sendStatsAction('win');
            hEls.charImageWrapper.classList.remove('blur', 'silhouette');
            hEls.charImageWrapper.classList.add('revealed');
            setTimeout(() => endGame(true), 700);
        }
    }

    function checkLose() {
        const cfg = DIFFICULTY[hState.level];
        if (hState.wrongCount >= cfg.attempts) {
            hState.gameOver = true;
            sendStatsAction('lose');
            showHangmanFace();
            hEls.charImageWrapper.classList.remove('blur', 'silhouette');
            hEls.charImageWrapper.classList.add('revealed');
            setTimeout(() => endGame(false), 900);
        }
    }

    function endGame(won) {
        const modal = hEls.endModal;
        const content = modal.querySelector('.modal-content');
        content.classList.remove('win', 'lose');
        content.classList.add(won ? 'win' : 'lose');

        const cfg = DIFFICULTY[hState.level];
        const c = hState.character;

        if (won) {
            hEls.endIcon.textContent = '🎉';
            hEls.endTitle.textContent = '¡Adivinaste!';
            hEls.endMessage.textContent = `Te quedaron ${cfg.attempts - hState.wrongCount} intento(s).`;
        } else {
            hEls.endIcon.textContent = '💀';
            hEls.endTitle.textContent = 'Game Over';
            hEls.endMessage.textContent = 'El ahorcado completó su destino...';
        }

        hEls.endCharImage.src = c.image;
        hEls.endCharImage.alt = c.name;
        hEls.endWord.textContent = c.name;
        hEls.endCharDetails.textContent = `${c.species} · ${STATUS_ES[c.status.toLowerCase()] || c.status}`;
        modal.classList.remove('hidden');
    }

    function closeEndModal() {
        hEls.endModal.classList.add('hidden');
    }

    function setupListeners() {
        hEls.diffBtns.forEach(btn => {
            btn.addEventListener('click', () => startGame(btn.dataset.level));
        });

        hEls.backBtn.addEventListener('click', () => {
            if (!hState.gameOver && hState.wrongCount > 0) {
                if (!confirm('¿Salir? Perderás tu progreso y se romperá la racha.')) return;
                sendStatsAction('break_streak');
            }
            showStart();
        });

        hEls.playAgainBtn.addEventListener('click', () => {
            closeEndModal();
            startGame(hState.level);
        });

        hEls.changeLevelBtn.addEventListener('click', () => {
            closeEndModal();
            showStart();
        });

        hEls.resetStats.addEventListener('click', () => {
            if (confirm('¿Reiniciar todas las estadísticas?')) {
                sendStatsAction('reset');
            }
        });

        document.addEventListener('keydown', (e) => {
            if (state.currentTab !== 'hangman') return;
            if (hEls.game.classList.contains('hidden')) return;

            if (!hEls.endModal.classList.contains('hidden')) {
                if (e.key === 'Enter') {
                    closeEndModal();
                    startGame(hState.level);
                }
                return;
            }
            const key = e.key.toUpperCase();
            if (/^[A-Z]$/.test(key)) {
                guessLetter(key);
            }
        });
    }

    function init() {
        renderStats();
        setupListeners();
        loadStats();
    }

    return { init, showStart, loadStats };
})();

async function logout() {
    try {
        await fetch(`${BACKEND}/logout.php`, { credentials: 'include' });
    } catch {}
    window.location.href = 'login.html';
}

async function checkAuth() {
    try {
        const data = await backendCall('me.php');
        state.user = data.user;
        document.getElementById('userGreeting').textContent = data.user.username;
        return true;
    } catch {
        window.location.href = 'login.html';
        return false;
    }
}

async function init() {
    const authed = await checkAuth();
    if (!authed) return;

    document.getElementById('logoutBtn').addEventListener('click', logout);

    await loadFavoritesFromServer();
    setupEventListeners();
    Hangman.init();
    fetchCharacters(1);
}

init();
