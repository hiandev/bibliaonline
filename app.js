/**
 * State Management
 */
const state = {
    bible: [],
    favorites: [],
    theme: 'light',
    fontSize: 18,
    currentBookTab: 'VT',
    searchTerm: ''
};

/**
 * Initialization
 */
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Load Persisted Settings
    try {
        const savedFavs = localStorage.getItem('bible_favorites');
        if (savedFavs) state.favorites = JSON.parse(savedFavs);
        
        const savedTheme = localStorage.getItem('bible_theme');
        if (savedTheme) state.theme = savedTheme;
        
        const savedSize = localStorage.getItem('bible_fontsize');
        if (savedSize) state.fontSize = parseInt(savedSize);
    } catch (e) {
        console.warn('LocalStorage error:', e);
    }

    applyTheme(state.theme);

    // 2. Load Bible Data
    const app = document.getElementById('app');
    
    try {
        // Tenta carregar o arquivo biblia.json
        const response = await fetch('biblia.json');
        
        if (!response.ok) {
            throw new Error(`Arquivo não encontrado (${response.status})`);
        }
        
        state.bible = await response.json();
        
        // 3. Setup Router and Start
        window.addEventListener('hashchange', router);
        router();

    } catch (error) {
        console.error("Erro ao carregar dados:", error);
        
        // Mensagem amigável de erro se falhar (ex: bloqueio CORS local)
        app.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full p-8 text-center bg-background-light dark:bg-background-dark">
                <span class="material-symbols-outlined text-6xl text-red-500 mb-4">cloud_off</span>
                <h1 class="text-2xl font-bold text-slate-800 dark:text-white mb-2">Não foi possível carregar a Bíblia</h1>
                
                <div class="bg-white dark:bg-surface-dark p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 max-w-md w-full text-left">
                    <p class="text-slate-600 dark:text-slate-300 mb-4">Isso geralmente acontece por segurança quando você abre o arquivo <code>index.html</code> direto do computador.</p>
                    
                    <h3 class="font-bold text-slate-800 dark:text-white mb-2">Como resolver:</h3>
                    <ul class="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-2 mb-4">
                        <li><strong>GitHub Pages:</strong> Faça upload dos arquivos. Vai funcionar perfeitamente online.</li>
                        <li><strong>Localmente:</strong> Use um servidor local (ex: extensão "Live Server" no VS Code).</li>
                    </ul>
                    
                    <p class="text-xs text-slate-400 mt-4 border-t border-slate-100 dark:border-slate-700 pt-2">Erro técnico: ${error.message}</p>
                </div>
            </div>
        `;
    }
});

/**
 * Global Navigation & Actions
 */
window.navigate = (hash) => {
    window.location.hash = hash;
};

window.toggleTheme = (newTheme) => {
    state.theme = newTheme;
    localStorage.setItem('bible_theme', newTheme);
    applyTheme(newTheme);
    
    const btns = document.querySelectorAll('.theme-btn');
    btns.forEach(btn => {
        const theme = btn.dataset.theme;
        if(theme === newTheme) {
            btn.className = `theme-btn flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 font-medium transition-all ${getThemeBtnClass(theme, true)}`;
        } else {
            btn.className = `theme-btn flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 font-medium transition-all text-slate-500`;
        }
    });
};

function getThemeBtnClass(theme, isActive) {
    if (!isActive) return 'text-slate-500';
    if (theme === 'light') return 'bg-white shadow text-slate-900';
    if (theme === 'dark') return 'bg-slate-700 shadow text-white';
    if (theme === 'sepia') return 'bg-[#f4ecd8] shadow text-[#5b4636]';
    return '';
}

window.changeFontSize = (size) => {
    state.fontSize = parseInt(size);
    localStorage.setItem('bible_fontsize', state.fontSize);
    const verseTexts = document.querySelectorAll('.verse-text');
    verseTexts.forEach(el => el.style.fontSize = `${state.fontSize}px`);
};

window.setBookTab = (tab) => {
    state.currentBookTab = tab;
    router();
};

window.setSearchTerm = (term) => {
    state.searchTerm = term;
    const list = document.getElementById('book-list');
    if(list) list.innerHTML = renderBookListItems();
};

window.toggleFavorite = (bookAbbrev, chapter, verseIndex, safeText) => {
    const text = safeText;
    const book = state.bible.find(b => b.abbrev === bookAbbrev);
    const bookName = book ? book.name : bookAbbrev;
    const verseNum = verseIndex + 1;
    const id = `${bookAbbrev}-${chapter}-${verseNum}`;

    const existingIndex = state.favorites.findIndex(f => f.id === id);
    const btnIcon = document.getElementById(`fav-icon-${verseNum}`);
    
    if (existingIndex >= 0) {
        state.favorites.splice(existingIndex, 1);
        if(btnIcon) {
            btnIcon.style.fontVariationSettings = "'FILL' 0";
            btnIcon.parentElement.classList.remove('text-red-500');
            btnIcon.parentElement.classList.add('text-slate-400');
        }
    } else {
        state.favorites.push({
            id,
            bookAbbrev,
            bookName,
            chapter: parseInt(chapter),
            verse: verseNum,
            text
        });
        if(btnIcon) {
            btnIcon.style.fontVariationSettings = "'FILL' 1";
            btnIcon.parentElement.classList.add('text-red-500');
            btnIcon.parentElement.classList.remove('text-slate-400');
        }
    }
    
    localStorage.setItem('bible_favorites', JSON.stringify(state.favorites));
};

window.toggleSettings = () => {
    const panel = document.getElementById('settings-panel');
    if (panel) panel.classList.toggle('hidden');
};

/**
 * Core Logic
 */
function applyTheme(theme) {
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'sepia');
    
    if (theme === 'dark') {
        root.classList.add('dark');
    } else if (theme === 'sepia') {
        root.classList.add('sepia');
        root.classList.add('light'); 
    } else {
        root.classList.add('light');
    }
}

function escapeHtml(text) {
  return text
      .replace(/'/g, "\\'")
      .replace(/"/g, "&quot;");
}

function router() {
    const hash = window.location.hash || '#/';
    const app = document.getElementById('app');
    if(!app) return;

    // Clean loading classes if they exist
    app.classList.remove('items-center', 'justify-center');
    
    try {
        if (hash === '#/' || hash === '') {
            app.innerHTML = renderHome();
        } else if (hash === '#/books') {
            app.innerHTML = renderBooks();
            const input = document.getElementById('search-input');
            if(input) {
                input.focus();
                if(state.searchTerm) input.setSelectionRange(state.searchTerm.length, state.searchTerm.length);
            }
        } else if (hash.startsWith('#/chapters/')) {
            const abbrev = hash.split('/')[2];
            app.innerHTML = renderChapters(abbrev);
        } else if (hash.startsWith('#/read/')) {
            const parts = hash.split('/');
            const abbrev = parts[2];
            const chapter = parseInt(parts[3]);
            app.innerHTML = renderReading(abbrev, chapter);
        } else if (hash === '#/favorites') {
            app.innerHTML = renderFavorites();
        } else if (hash === '#/login') {
            app.innerHTML = renderLogin();
        } else {
            app.innerHTML = renderHome();
        }
    } catch (err) {
        console.error("Router error:", err);
        app.innerHTML = `<div class="p-8 text-center text-red-500">Erro na aplicação: ${err.message}</div>`;
    }
}

/**
 * Components / Renderers
 */

function getBottomNav(activePath) {
    const items = [
        { name: 'Início', icon: 'home', path: '#/', filled: true },
        { name: 'Leitura', icon: 'menu_book', path: '#/books', filled: false },
        { name: 'Busca', icon: 'search', path: '#/books', filled: false },
        { name: 'Favoritos', icon: 'bookmark', path: '#/favorites', filled: true },
    ];

    const buttonsHtml = items.map(item => {
        const isActive = activePath === item.path || (activePath.startsWith('#/read') && item.path === '#/books');
        const colorClass = isActive ? 'text-primary' : 'text-gray-400 dark:text-gray-500';
        const fillSetting = isActive && item.filled ? "'FILL' 1" : "'FILL' 0";
        
        return `
            <button onclick="navigate('${item.path}')" class="flex flex-col items-center justify-center w-full h-full gap-1 ${colorClass} active:scale-95 transition-transform">
                <span class="material-symbols-outlined text-[24px]" style="font-variation-settings: ${fillSetting}">${item.icon}</span>
                <span class="text-[10px] font-medium ${isActive ? 'font-semibold' : ''}">${item.name}</span>
            </button>
        `;
    }).join('');

    return `
        <nav class="fixed bottom-0 left-0 w-full bg-white/95 dark:bg-[#101922]/95 backdrop-blur-lg border-t border-gray-200 dark:border-gray-800 pb-safe z-50">
            <div class="flex justify-around items-center h-[60px] px-2 max-w-lg mx-auto">
                ${buttonsHtml}
            </div>
        </nav>
    `;
}

function renderHome() {
    return `
    <div class="bg-background-light dark:bg-background-dark h-full overflow-y-auto pb-24 fade-in">
        <header class="sticky top-0 z-40 bg-background-light/90 dark:bg-background-dark/90 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-800/50">
            <div class="flex items-center justify-between px-4 py-3">
                <h1 class="text-xl font-bold tracking-tight text-[#0d141b] dark:text-white">Bíblia Online</h1>
                <button onclick="navigate('#/login')" class="w-10 h-10 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-center transition-colors">
                    <span class="material-symbols-outlined text-[#0d141b] dark:text-white">account_circle</span>
                </button>
            </div>
        </header>

        <main class="max-w-lg mx-auto pt-2">
            <!-- Search Fake Input -->
            <div class="px-4 py-2">
                <div onclick="navigate('#/books')" class="relative flex w-full h-12 cursor-pointer group">
                    <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <span class="material-symbols-outlined text-gray-400 group-hover:text-primary transition-colors">search</span>
                    </div>
                    <div class="flex items-center w-full h-full pl-12 pr-4 bg-white dark:bg-[#1a2632] rounded-xl text-gray-400 shadow-card border border-transparent group-hover:border-primary/20 transition-all">
                        Pesquisar versículos...
                    </div>
                </div>
            </div>

            <!-- Continue Reading Card -->
            <section class="mt-4 px-4">
                <h2 class="text-[18px] font-bold text-[#0d141b] dark:text-white mb-3">Continuar Lendo</h2>
                <div onclick="navigate('#/read/jo/3')" class="bg-white dark:bg-[#1a2632] rounded-xl p-4 shadow-card flex gap-4 cursor-pointer hover:shadow-md transition-shadow">
                    <div class="flex-1 flex flex-col justify-center gap-1">
                        <span class="w-fit px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-primary dark:bg-primary/20 dark:text-blue-300 uppercase">Histórico</span>
                        <h3 class="text-xl font-bold text-[#0d141b] dark:text-white">João 3:16</h3>
                        <p class="text-gray-500 dark:text-gray-400 text-sm line-clamp-1">Porque Deus amou o mundo...</p>
                        <div class="mt-2 text-primary text-sm font-semibold flex items-center gap-1">
                            Retomar leitura <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
                        </div>
                    </div>
                    <div class="w-24 h-24 bg-cover bg-center rounded-lg" style="background-image: url('https://lh3.googleusercontent.com/aida-public/AB6AXuB7_pe7nXXsQLIDAXwmG-dZICw0YnzCBZ5O1i8RRYCv8Nv0DwqRoB9eO352D2OMH83zVzNPYwyLKNwbLSVT3G95LBIIY_vhcyMfiWjG3aF4ZyhvdZVt8wXsqUG8sMjk2feb4AvcOlDiz6fN9xU-S7ry10l4giiVx_7qhCnxtABLCr3_KB6_cE4eKhrx1Kl_u_u7vhwhYmOQ3eLd-wILdDfyceHMHgrSuw40TjNkymyM6Nzhg5Z96OYhajwoGXUxQxRTEQ4oLNnW4cM')"></div>
                </div>
            </section>

            <!-- Quick Access Grid -->
            <section class="mt-6 px-4">
                <h2 class="text-[18px] font-bold text-[#0d141b] dark:text-white mb-4">Acesso Rápido</h2>
                <div class="grid grid-cols-4 gap-2">
                    ${renderQuickAccessItem('Livros', 'menu_book', 'text-primary', '#/books')}
                    ${renderQuickAccessItem('Favoritos', 'favorite', 'text-red-500', '#/favorites', "'FILL' 1")}
                    ${renderQuickAccessItem('Planos', 'calendar_month', 'text-emerald-600', '#/')}
                    ${renderQuickAccessItem('Diário', 'light_mode', 'text-amber-500', '#/')}
                </div>
            </section>

            <!-- Library / Testaments -->
            <section class="mt-6 mb-6 px-4">
                <h2 class="text-[18px] font-bold text-[#0d141b] dark:text-white mb-3">Biblioteca</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div onclick="window.setBookTab('VT'); window.navigate('#/books')" class="relative h-40 rounded-xl overflow-hidden cursor-pointer shadow-card group">
                        <div class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105" style="background-image: url('https://lh3.googleusercontent.com/aida-public/AB6AXuDhl2ajG8fJguu2JZXN_4HAf0njc2F5fpXAe7p0u8gvjFoi8FO5XAgKXvERJkuxqu3o_wI60HHVkIOGx2FeGBqD-crLvTI6Edz0c7lc-qHU6luFhpgPLJq4zGkiTynqEykNU5RU_L-7kCHFxYj3engGHRn2aLEcebhnIl1L-WSvgEugHhXGc_3hpPvHH7zYvtdI0J9M6T4_hhxofGLkC1wZ03GnNDMUjDu2gZVhcUqE3x0LCZcseKj6-Rs9CDJIVvZXHhACQGR6sWY')"></div>
                        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                        <div class="absolute bottom-0 p-4 w-full">
                            <h3 class="text-white text-xl font-bold">Antigo Testamento</h3>
                            <div class="flex justify-between items-center mt-1">
                                <span class="text-gray-300 text-xs font-medium">39 Livros</span>
                                <span class="material-symbols-outlined text-white/90">arrow_forward</span>
                            </div>
                        </div>
                    </div>
                    <div onclick="window.setBookTab('NT'); window.navigate('#/books')" class="relative h-40 rounded-xl overflow-hidden cursor-pointer shadow-card group">
                        <div class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105" style="background-image: url('https://lh3.googleusercontent.com/aida-public/AB6AXuD6WV8eic5UtBW63SRx7RH-mq-dxAGgTj7xAPc1dNYI7YWhcGpPK12Pg6XPra1nrDJvhFmRK09LqdJ8cwo5jmN-K1zrKdhvH7boAFsidATHUoJG-JCBKr7JDV9SN-wqItiCHho4lAtAYkFmjgEM1ZQpL5Iakn1tSAU4FXUDnnLzHcrNuGK4SxS60YZVP-SjSXZgkVPrXaY0J9CoTq48J6Z1pWa-qCCog0kyrvjbrD3_lJavdqX6XVdsm6kRIDIgZfAbYsL59q45Jlo')"></div>
                        <div class="absolute inset-0 bg-gradient-to-t from-primary/90 to-transparent mix-blend-multiply"></div>
                        <div class="absolute bottom-0 p-4 w-full">
                            <h3 class="text-white text-xl font-bold">Novo Testamento</h3>
                            <div class="flex justify-between items-center mt-1">
                                <span class="text-gray-100 text-xs font-medium">27 Livros</span>
                                <span class="material-symbols-outlined text-white/90">arrow_forward</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </main>
        ${getBottomNav('#/')}
    </div>`;
}

function renderQuickAccessItem(label, icon, colorClass, link, fontSettings = "") {
    return `
    <button onclick="navigate('${link}')" class="flex flex-col items-center gap-2 group">
        <div class="w-14 h-14 rounded-2xl bg-[#e7edf3] dark:bg-gray-800 flex items-center justify-center ${colorClass} shadow-sm group-hover:bg-slate-200 dark:group-hover:bg-gray-700 transition-colors">
            <span class="material-symbols-outlined text-[26px]" style="font-variation-settings: ${fontSettings}">${icon}</span>
        </div>
        <span class="text-xs font-medium text-[#0d141b] dark:text-gray-300">${label}</span>
    </button>`;
}

function renderBooks() {
    return `
    <div class="bg-background-light dark:bg-background-dark min-h-screen pb-24 flex flex-col fade-in">
        <header class="sticky top-0 z-50 bg-background-light/95 dark:bg-background-dark/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between px-4 py-3">
                <button onclick="navigate('#/')" class="flex size-10 items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800">
                    <span class="material-symbols-outlined dark:text-white">arrow_back</span>
                </button>
                <h2 class="text-lg font-bold dark:text-white">Livros</h2>
                <div class="w-10"></div>
            </div>
            <div class="px-4 pb-3">
                <div class="flex items-center bg-white dark:bg-surface-dark rounded-xl px-4 h-12 border border-slate-200 dark:border-slate-700 focus-within:border-primary transition-colors">
                    <span class="material-symbols-outlined text-slate-400">search</span>
                    <input id="search-input" value="${state.searchTerm}" oninput="setSearchTerm(this.value)" class="bg-transparent border-none flex-1 ml-2 outline-none dark:text-white placeholder:text-slate-400" placeholder="Buscar livro...">
                </div>
            </div>
            <div class="px-4 pb-4 flex gap-1">
                <button onclick="setBookTab('VT')" class="flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${state.currentBookTab === 'VT' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}">Antigo Testamento</button>
                <button onclick="setBookTab('NT')" class="flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${state.currentBookTab === 'NT' ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}">Novo Testamento</button>
            </div>
        </header>
        
        <div id="book-list" class="flex flex-col px-4 mt-2 gap-2 max-w-3xl mx-auto w-full">
            ${renderBookListItems()}
        </div>
        ${getBottomNav('#/books')}
    </div>`;
}

function renderBookListItems() {
    const filtered = state.bible.filter(b => 
        b.testament === state.currentBookTab && 
        b.name.toLowerCase().includes(state.searchTerm.toLowerCase())
    );

    if (filtered.length === 0) return '<div class="text-center p-8 text-slate-500">Nenhum livro encontrado.</div>';

    return filtered.map(book => `
        <button onclick="navigate('#/chapters/${book.abbrev}')" class="flex items-center justify-between w-full p-4 bg-white dark:bg-surface-dark rounded-xl shadow-sm hover:border-primary/20 border border-transparent transition-all group">
            <div class="flex items-center gap-4">
                <div class="flex items-center justify-center size-10 rounded-full bg-primary/10 text-primary font-bold text-sm capitalize">${book.abbrev}</div>
                <div class="text-left">
                    <p class="font-semibold dark:text-white">${book.name}</p>
                    <p class="text-xs text-slate-500">${book.chapters.length} Capítulos</p>
                </div>
            </div>
            <span class="material-symbols-outlined text-slate-400 group-hover:text-primary">chevron_right</span>
        </button>
    `).join('');
}

function renderChapters(abbrev) {
    const book = state.bible.find(b => b.abbrev === abbrev);
    if (!book) return renderBooks();

    const chaptersHtml = book.chapters.map((_, i) => {
        const num = i + 1;
        return `
        <button onclick="navigate('#/read/${abbrev}/${num}')" class="aspect-square flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 hover:border-primary hover:text-primary text-lg font-semibold dark:text-white shadow-sm transition-all active:scale-95">
            ${num}
        </button>`;
    }).join('');

    return `
    <div class="bg-background-light dark:bg-background-dark min-h-screen flex flex-col fade-in">
        <header class="sticky top-0 z-20 bg-background-light/95 dark:bg-background-dark/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
            <button onclick="navigate('#/books')" class="size-10 flex items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-primary transition-colors">
                <span class="material-symbols-outlined">arrow_back_ios_new</span>
            </button>
            <h1 class="text-lg font-bold dark:text-white">${book.name}</h1>
            <div class="w-10"></div>
        </header>
        <main class="p-4 max-w-2xl mx-auto w-full">
            <p class="text-center text-sm text-slate-500 mb-6 uppercase tracking-wider font-medium">${book.chapters.length} Capítulos</p>
            <div class="grid grid-cols-5 gap-3">
                ${chaptersHtml}
            </div>
        </main>
        ${getBottomNav('#/books')}
    </div>`;
}

function renderReading(abbrev, chapterNum) {
    const book = state.bible.find(b => b.abbrev === abbrev);
    if (!book) return renderChapters(abbrev);
    
    const verses = book.chapters[chapterNum - 1] || [];
    
    const prevLink = chapterNum > 1 ? `#/read/${abbrev}/${chapterNum - 1}` : null;
    const nextLink = chapterNum < book.chapters.length ? `#/read/${abbrev}/${chapterNum + 1}` : null;

    let headerImage = '';
    if (abbrev === 'gn' && chapterNum === 1) {
        headerImage = `
        <div class="relative h-48 w-full mb-6">
            <div class="absolute inset-0 bg-gradient-to-t from-background-light dark:from-background-dark to-transparent z-10"></div>
            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCOkloQ--5v-WKch9Ez118F45v9873vtbz5TZfvXF070kbq6R1cU2toPR59qm2RlnEF2IpgeT656qiKVrsbZmlwQLYxTBNRA-kBdZdJQxFshn_k1K77jBGR9n6z4nfBNUO7PhbzG1CeqQos6xpkX3SBBvsm_giG07rmzMfGBT6vOumPyDoGI84Edf0xSe7nB5FJ2W68SfhK7AvMKJUwwvaVpSlpnBAgCyUEWiJjWVM0zmkiFMR09X4jxFFuaxI3KAtibH-TKFXl74Q" class="h-full w-full object-cover opacity-80" />
            <div class="absolute bottom-4 left-0 w-full text-center z-20 text-sm font-bold uppercase tracking-widest opacity-80 dark:text-white drop-shadow-md">A Criação</div>
        </div>`;
    }

    const versesHtml = verses.map((text, i) => {
        const verseNum = i + 1;
        const favId = `${abbrev}-${chapterNum}-${verseNum}`;
        const isFav = state.favorites.some(f => f.id === favId);
        const safeText = escapeHtml(text);

        return `
        <div class="flex gap-3 mb-4 group relative items-start" id="verse-${verseNum}">
            <span class="text-primary font-bold text-sm pt-1 select-none w-6 text-right shrink-0">${verseNum}</span>
            <div class="flex-1">
                <p class="verse-text leading-relaxed dark:text-slate-200 transition-all cursor-text" style="font-size: ${state.fontSize}px">${text}</p>
                <div class="flex items-center gap-4 mt-2 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button onclick="toggleFavorite('${abbrev}', ${chapterNum}, ${i}, '${safeText}')" class="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${isFav ? 'text-red-500' : 'text-slate-400'} transition-colors">
                        <span id="fav-icon-${verseNum}" class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' ${isFav ? 1 : 0}">favorite</span>
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');

    // Settings Panel
    const settingsPanel = `
    <div id="settings-panel" class="hidden absolute bottom-20 left-4 right-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 p-4 z-50 animate-in fade-in slide-in-from-bottom-4">
        <div class="flex justify-between items-center mb-4">
            <span class="font-semibold dark:text-white">Aparência</span>
            <button onclick="toggleSettings()" class="material-symbols-outlined dark:text-white text-slate-400">close</button>
        </div>
        <div class="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl mb-4">
            <button data-theme="light" onclick="toggleTheme('light')" class="theme-btn flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 font-medium transition-all ${getThemeBtnClass('light', state.theme === 'light')}"><span class="material-symbols-outlined text-[18px]">light_mode</span></button>
            <button data-theme="dark" onclick="toggleTheme('dark')" class="theme-btn flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 font-medium transition-all ${getThemeBtnClass('dark', state.theme === 'dark')}"><span class="material-symbols-outlined text-[18px]">dark_mode</span></button>
            <button data-theme="sepia" onclick="toggleTheme('sepia')" class="theme-btn flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 font-medium transition-all ${getThemeBtnClass('sepia', state.theme === 'sepia')}"><span class="material-symbols-outlined text-[18px]">serif</span></button>
        </div>
        <div class="flex items-center gap-3">
            <span class="text-xs dark:text-white font-bold">A-</span>
            <input type="range" min="14" max="28" value="${state.fontSize}" oninput="changeFontSize(this.value)" class="w-full accent-primary h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer">
            <span class="text-lg font-bold dark:text-white">A+</span>
        </div>
    </div>`;

    return `
    <div class="bg-background-light dark:bg-background-dark h-full flex flex-col relative fade-in">
        <header class="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-background-light/95 dark:bg-background-dark/95 backdrop-blur z-30">
            <button onclick="navigate('#/chapters/${abbrev}')" class="size-10 flex items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
                <span class="material-symbols-outlined dark:text-white">arrow_back_ios_new</span>
            </button>
            <div class="text-center">
                <h1 class="font-bold dark:text-white text-lg">${book.name} ${chapterNum}</h1>
                <span class="text-xs text-slate-500 font-medium">${book.testament === 'VT' ? 'Velho Testamento' : 'Novo Testamento'}</span>
            </div>
            <div class="flex gap-1">
                <button class="size-10 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-primary">
                    <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1">bookmark</span>
                </button>
            </div>
        </header>

        <div class="flex-1 overflow-y-auto no-scrollbar pb-32 scroll-smooth">
            ${headerImage}
            <div class="px-5 mt-4 max-w-2xl mx-auto">
                ${versesHtml}
            </div>
        </div>

        ${settingsPanel}

        <nav class="absolute bottom-0 w-full backdrop-blur-md border-t px-6 py-3 flex items-center justify-between z-40 border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-background-dark/90 pb-safe">
            <button ${!prevLink ? 'disabled' : `onclick="navigate('${prevLink}')"`} class="flex flex-col items-center w-16 opacity-70 hover:opacity-100 hover:text-primary disabled:opacity-20 dark:text-white transition-all active:scale-95">
                <span class="material-symbols-outlined text-[32px]">chevron_left</span>
                <span class="text-[10px] font-medium">Anterior</span>
            </button>
            <button onclick="toggleSettings()" class="size-14 bg-primary text-white rounded-2xl shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
                <span class="material-symbols-outlined text-[28px]">text_fields</span>
            </button>
            <button ${!nextLink ? 'disabled' : `onclick="navigate('${nextLink}')"`} class="flex flex-col items-center w-16 opacity-70 hover:opacity-100 hover:text-primary disabled:opacity-20 dark:text-white transition-all active:scale-95">
                <span class="material-symbols-outlined text-[32px]">chevron_right</span>
                <span class="text-[10px] font-medium">Próximo</span>
            </button>
        </nav>
    </div>`;
}

function renderFavorites() {
    const list = state.favorites.length === 0 
        ? `<div class="flex flex-col items-center justify-center py-20 text-slate-300">
            <span class="material-symbols-outlined text-6xl mb-4">bookmark_border</span>
            <p class="font-medium text-slate-500">Sem favoritos ainda</p>
           </div>`
        : state.favorites.map(f => `
            <div class="bg-white dark:bg-surface-dark p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 hover:border-primary/30 transition-colors">
                <div class="flex justify-between items-start mb-2">
                    <h3 class="text-primary font-bold">${f.bookName} ${f.chapter}:${f.verse}</h3>
                    <button onclick="toggleFavorite('${f.bookAbbrev}', ${f.chapter}, ${f.verse - 1}, '')" class="text-slate-400 hover:text-red-500 p-1 -mr-2 -mt-2">
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                </div>
                <p class="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 italic">"${f.text}"</p>
                <button onclick="navigate('#/read/${f.bookAbbrev}/${f.chapter}')" class="mt-3 text-xs font-bold text-primary flex items-center gap-1 uppercase tracking-wide hover:underline">
                    Ler Capítulo <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
            </div>
        `).join('');

    return `
    <div class="bg-background-light dark:bg-background-dark min-h-screen pb-24 flex flex-col fade-in">
        <header class="sticky top-0 z-10 bg-background-light/95 dark:bg-background-dark/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 h-14 flex items-center justify-between">
            <button onclick="navigate('#/')" class="size-10 flex items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
                <span class="material-symbols-outlined dark:text-white">arrow_back_ios_new</span>
            </button>
            <h1 class="font-bold dark:text-white">Meus Favoritos</h1>
            <div class="w-10"></div>
        </header>
        <main class="p-4 flex flex-col gap-4 max-w-2xl mx-auto w-full">
            ${list}
        </main>
        ${getBottomNav('#/favorites')}
    </div>`;
}

function renderLogin() {
    return `
    <div class="bg-white dark:bg-background-dark min-h-screen flex flex-col p-6 fade-in">
        <div class="flex justify-end mb-4">
            <button onclick="navigate('#/')" class="material-symbols-outlined dark:text-white text-3xl">close</button>
        </div>
        <div class="flex-1 flex flex-col items-center justify-center max-w-sm mx-auto w-full">
            <div class="size-20 bg-primary/10 rounded-full flex items-center justify-center mb-8">
                <span class="material-symbols-outlined text-4xl text-primary">menu_book</span>
            </div>
            <h1 class="text-3xl font-bold mb-2 dark:text-white text-center">Bem-vindo</h1>
            <p class="text-slate-500 text-center mb-8">Faça login para sincronizar seu progresso e favoritos.</p>
            
            <button onclick="navigate('#/')" class="w-full py-3 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-center gap-2 mb-4 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                <svg class="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path><path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path></svg>
                <span class="font-bold">Continuar com Google</span>
            </button>
            <button onclick="navigate('#/')" class="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-transform">
                Entrar com E-mail
            </button>
        </div>
        <p class="text-xs text-center text-slate-400 mt-8">Ao continuar, você aceita nossos Termos e Política de Privacidade.</p>
    </div>`;
}