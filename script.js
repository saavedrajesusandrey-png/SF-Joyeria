const WA_NUMBER = '573507098325';
const IS_DEV = ['localhost', '127.0.0.1', ''].includes(location.hostname); // solo pruebas locales
const ADMIN_EMAILS = [
    'dansaaf26@gmail.com',
    'saavedrajesusandrey@gmail.com',
    'sfjoyeriaofficial@gmail.com',
    'jessicajuliethsaavedra@hotmail.com'
];
const GOOGLE_CLIENT_ID = ''; // opcional: pega aquí tu Client ID para Google real (ver LEEME.md)
let loupeScale = 2.2;

// 0. PRELOADER RÁPIDO (~1s)
(function initFastPreloader() {
    const preloader = document.getElementById('preloader');
    const barFill = document.getElementById('preloaderBarFill');
    const percentLabel = document.getElementById('preloaderPercent');
    const statusText = document.getElementById('preloaderStatus');
    if (!preloader) return;

    let progress = 0;
    let pageReady = false;
    let finished = false;
    const startTime = performance.now();
    const MIN_SHOW_MS = 380;

    function finishPreloader() {
        if (finished) return;
        finished = true;
        clearInterval(interval);
        if (barFill) barFill.style.width = '100%';
        if (percentLabel) percentLabel.textContent = '100%';
        if (statusText) statusText.textContent = 'Listo para brillar...';
        preloader.classList.add('reveal-site');
        document.body.classList.remove('no-scroll');
        setTimeout(() => preloader.remove(), 450);
    }

    const interval = setInterval(() => {
        const cap = pageReady ? 100 : 92;
        const step = pageReady ? 22 : Math.max(8, Math.round((cap - progress) * 0.45));
        progress = Math.min(cap, progress + step);

        if (barFill) barFill.style.width = `${progress}%`;
        if (percentLabel) percentLabel.textContent = `${progress}%`;
        if (statusText && progress >= 60) statusText.textContent = 'Listo para brillar...';

        if (progress >= 100) {
            finishPreloader();
        }
    }, 35);

    const markReady = () => {
        const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - startTime));
        setTimeout(() => { pageReady = true; }, wait);
    };

    if (document.readyState === 'interactive' || document.readyState === 'complete') {
        markReady();
    } else {
        document.addEventListener('DOMContentLoaded', markReady, { once: true });
    }
    setTimeout(() => { pageReady = true; }, 1100);
    setTimeout(finishPreloader, 3500);
})();

// MODO OSCURO / MODO CLARO
const THEME_KEY = 'sf_joyeria_theme_v1';

function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    localStorage.setItem(THEME_KEY, normalized);

    const icon = document.getElementById('themeIcon');
    const metaTheme = document.getElementById('metaThemeColor');
    if (icon) {
        icon.className = normalized === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
    if (metaTheme) {
        metaTheme.setAttribute('content', normalized === 'dark' ? '#11100E' : '#FAF6F0');
    }
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
}

(function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
        applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        applyTheme('dark');
    } else {
        applyTheme('light');
    }
})();

// TOAST
let toastTimer;
function showToast(msg) {
    const toast = document.getElementById('globalToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function slugify(text) {
    return (text || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// 1. RIPPLE
document.querySelectorAll('.btn-interactive').forEach(button => {
    button.addEventListener('click', function(e) {
        const circle = document.createElement('span');
        const diameter = Math.max(this.clientWidth, this.clientHeight);
        const radius = diameter / 2;
        const rect = this.getBoundingClientRect();

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - rect.left - radius}px`;
        circle.style.top = `${e.clientY - rect.top - radius}px`;
        circle.classList.add('ripple');

        const ripple = this.getElementsByClassName('ripple')[0];
        if (ripple) ripple.remove();
        this.appendChild(circle);
    });
});

// 2. BRILLO EN TARJETAS
document.querySelectorAll('.shine-card').forEach(card => {
    card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
    });
});

// 3. CONTADOR DE VISITAS
function renderVisitNumber(counterElement, totalVisits) {
    let hasAnimated = false;
    const numericTarget = Number(totalVisits) || 0;

    function animateCount() {
        const rect = counterElement.getBoundingClientRect();
        if (rect.top <= window.innerHeight && !hasAnimated) {
            hasAnimated = true;
            let current = 0;
            const increment = Math.max(1, Math.ceil(numericTarget / 25));
            const timer = setInterval(() => {
                current += increment;
                if (current >= numericTarget) {
                    counterElement.innerText = numericTarget.toLocaleString('es-CO');
                    clearInterval(timer);
                } else {
                    counterElement.innerText = current.toLocaleString('es-CO');
                }
            }, 25);
        }
    }

    window.addEventListener('scroll', animateCount, { passive: true });
    animateCount();
}

async function initVisitCounter() {
    const counterElement = document.getElementById('visitCount');
    if (!counterElement) return;

    try {
        const res = await fetch('/api/visits', { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            if (typeof data.visits === 'number') {
                renderVisitNumber(counterElement, data.visits);
                return;
            }
        }
    } catch (_) {}

    const BASE_VISITS = 2125;
    const localVisits = parseInt(localStorage.getItem('sf_jewelry_visits') || '0', 10) + 1;
    localStorage.setItem('sf_jewelry_visits', localVisits);
    renderVisitNumber(counterElement, BASE_VISITS + localVisits);
}

// 4. LOGO INTERACTIVO
let badgeTimeout;
function toggleLogoTooltip() {
    const badge = document.getElementById('logoBadge');
    if (!badge) return;
    badge.classList.toggle('show');
    clearTimeout(badgeTimeout);
    if (badge.classList.contains('show')) {
        badgeTimeout = setTimeout(() => badge.classList.remove('show'), 3200);
    }
}

function handleLogoClick(e) {
    if (e && e.target.closest('.badge-action-btn')) return;
    toggleLogoTooltip();
}

function openLogoPreview(e) {
    if (e) e.stopPropagation();
    const badge = document.getElementById('logoBadge');
    if (badge) badge.classList.remove('show');
    openModal(
        'SF Joyería — Identidad Oficial',
        'Creaciones artesanales en tejidos, balines, piezas personalizadas y oro laminado de 18k. Toca "Activar Lupa" o usa dos dedos para hacer zoom.',
        'logo.jpg',
        true
    );
}

document.addEventListener('click', (e) => {
    const badge = document.getElementById('logoBadge');
    const trigger = document.getElementById('brandLogoTrigger');
    if (badge && trigger && !trigger.contains(e.target)) {
        badge.classList.remove('show');
    }
});

// 5. MENÚ MÓVIL
const navbar = document.getElementById('navbar');
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');
const navItems = document.querySelectorAll('.nav-item');

function syncNavPosition() {
    if (!navbar) return;
    const rect = navbar.getBoundingClientRect();
    document.documentElement.style.setProperty('--nav-bottom', `${Math.max(56, Math.round(rect.bottom))}px`);
}

function closeMobileMenu() {
    if (!navMenu || !menuToggle) return;
    navMenu.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    const icon = menuToggle.querySelector('i');
    if (icon) {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
    }
}

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
        syncNavPosition();
        const isOpen = navMenu.classList.toggle('active');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        document.body.classList.toggle('no-scroll', isOpen);
        const icon = menuToggle.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars', !isOpen);
            icon.classList.toggle('fa-xmark', isOpen);
        }
    });

    navItems.forEach(item => item.addEventListener('click', closeMobileMenu));
}

window.addEventListener('resize', () => {
    syncNavPosition();
    if (window.innerWidth > 768) closeMobileMenu();
}, { passive: true });

// 6. INVENTARIO POR PRODUCTO (34 PIEZAS)
const INVENTORY_KEY = 'sf_joyeria_inventory_v1';
let inventoryMap = JSON.parse(localStorage.getItem(INVENTORY_KEY) || '{}');

function getDefaultStockForIndex(idx) {
    if (idx % 7 === 0) return 3;
    return 12;
}

function getProductStock(slug, idx = 0) {
    if (typeof inventoryMap[slug] === 'number') return inventoryMap[slug];
    return getDefaultStockForIndex(idx);
}

function setProductStock(slug, qty) {
    inventoryMap[slug] = Math.max(0, Math.min(999, Number(qty) || 0));
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventoryMap));
    syncInventoryBadges();
    renderAdminInventoryList();
}

function resetInventoryDefault() {
    inventoryMap = {};
    localStorage.removeItem(INVENTORY_KEY);
    syncInventoryBadges();
    renderAdminInventoryList();
    filterAndSearchCatalog();
    showToast('Inventario inicial restaurado');
}

function syncInventoryBadges() {
    const cards = document.querySelectorAll('.card-producto');
    let totalUnits = 0;
    let lowStockCount = 0;

    cards.forEach((card, idx) => {
        const slug = card.dataset.slug;
        const stock = getProductStock(slug, idx);
        totalUnits += stock;
        if (stock <= 3) lowStockCount++;

        card.classList.toggle('out-of-stock', stock === 0);

        const metaRow = card.querySelector('.card-meta-row');
        if (!metaRow) return;
        let badge = metaRow.querySelector('.stock-pill');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'stock-pill';
            metaRow.appendChild(badge);
        }

        badge.classList.remove('low', 'out');
        if (stock === 0) {
            badge.textContent = 'Agotado';
            badge.classList.add('out');
        } else if (stock <= 3) {
            badge.textContent = `Quedan ${stock}`;
            badge.classList.add('low');
        } else {
            badge.textContent = `Stock: ${stock}`;
        }
    });

    const totalSkusEl = document.getElementById('adminTotalSkus');
    const totalUnitsEl = document.getElementById('adminTotalUnits');
    const lowStockEl = document.getElementById('adminLowStockCount');
    if (totalSkusEl) totalSkusEl.textContent = String(cards.length);
    if (totalUnitsEl) totalUnitsEl.textContent = String(totalUnits);
    if (lowStockEl) lowStockEl.textContent = String(lowStockCount);
}

// 7. FAVORITOS
const FAV_STORAGE_KEY = 'sf_joyeria_favoritos_v1';
let favoriteSlugs = new Set(JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || '[]'));

function saveFavorites() {
    localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(Array.from(favoriteSlugs)));
    updateFavoritesUI();
    if (typeof syncAccountFavorites === 'function') syncAccountFavorites();
}

function updateFavoritesUI() {
    const count = favoriteSlugs.size;
    const filterCount = document.getElementById('filterFavCount');
    const dockCount = document.getElementById('dockFavCount');
    const favDock = document.getElementById('favDock');

    if (filterCount) filterCount.textContent = count;
    if (dockCount) dockCount.textContent = count;
    if (favDock) favDock.classList.toggle('visible', count > 0);

    document.querySelectorAll('.card-producto').forEach(card => {
        const slug = card.dataset.slug;
        const btn = card.querySelector('.card-fav-btn');
        if (!btn) return;
        const isFav = favoriteSlugs.has(slug);
        btn.classList.toggle('is-fav', isFav);
        const icon = btn.querySelector('i');
        if (icon) icon.className = isFav ? 'fas fa-heart' : 'far fa-heart';
    });

    syncModalFavButton();
}

function toggleFavoriteBySlug(slug, title) {
    if (!slug) return;
    if (favoriteSlugs.has(slug)) {
        favoriteSlugs.delete(slug);
        showToast(`Quitada de favoritas: ${title}`);
    } else {
        favoriteSlugs.add(slug);
        showToast(`Guardada en favoritas: ${title}`);
    }
    saveFavorites();
    if (activeCategory === 'favoritas') filterAndSearchCatalog();
}

function initProductCardsEnhancements() {
    document.querySelectorAll('.card-producto').forEach((card, idx) => {
        const title = card.querySelector('h3')?.textContent?.trim() || `Pieza ${idx + 1}`;
        const catEl = card.querySelector('.categoria');
        const slug = `${slugify(title)}-${idx + 1}`;
        card.dataset.slug = slug;
        card.dataset.title = title;
        card.dataset.index = String(idx);

        if (catEl && !card.querySelector('.card-meta-row')) {
            const row = document.createElement('div');
            row.className = 'card-meta-row';
            catEl.replaceWith(row);
            row.appendChild(catEl);
        }

        const imgBox = card.querySelector('.img-box');
        if (imgBox && !imgBox.querySelector('.card-fav-btn')) {
            const favBtn = document.createElement('button');
            favBtn.type = 'button';
            favBtn.className = 'card-fav-btn';
            favBtn.setAttribute('aria-label', `Guardar ${title} en favoritas`);
            favBtn.innerHTML = '<i class="far fa-heart"></i>';
            favBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFavoriteBySlug(slug, title);
            });
            imgBox.appendChild(favBtn);
        }
    });

    syncInventoryBadges();
    updateFavoritesUI();
}

function toggleFavoritesFilter() {
    const favBtn = document.getElementById('favFilterBtn');
    const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
    document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' });

    if (activeCategory === 'favoritas' && allBtn) allBtn.click();
    else if (favBtn) favBtn.click();
}

function orderFavoritesWhatsApp() {
    if (favoriteSlugs.size === 0) return;
    const selectedTitles = [];
    document.querySelectorAll('.card-producto').forEach(card => {
        if (favoriteSlugs.has(card.dataset.slug)) selectedTitles.push(`• ${card.dataset.title}`);
    });
    const text = `Hola SF Joyería! Me interesan estas piezas de mi lista de favoritas:\n\n${selectedTitles.join('\n')}\n\n¿Me das información y precios?`;
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

// 8. FILTROS, STOCK Y BUSCADOR
const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
const productCards = document.querySelectorAll('.card-producto');
const searchInput = document.getElementById('catalogSearch');
const stockFilterSelect = document.getElementById('stockFilterSelect');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const resultsCount = document.getElementById('resultsCount');
const emptyCatalog = document.getElementById('emptyCatalog');
const emptyCatalogMsg = document.getElementById('emptyCatalogMsg');

let activeCategory = 'all';

function normalizeText(text) {
    return (text || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function updateClearButton() {
    if (!clearSearchBtn || !searchInput) return;
    clearSearchBtn.classList.toggle('visible', searchInput.value.trim().length > 0);
}

function filterAndSearchCatalog() {
    const query = normalizeText(searchInput ? searchInput.value : '');
    const stockFilter = stockFilterSelect ? stockFilterSelect.value : 'all';
    let visibleCount = 0;

    updateClearButton();

    productCards.forEach((card, idx) => {
        const cardCategory = normalizeText(card.getAttribute('data-category'));
        const cardText = normalizeText(card.innerText);
        const isFav = favoriteSlugs.has(card.dataset.slug);
        const stock = getProductStock(card.dataset.slug, idx);

        const matchesCategory =
            activeCategory === 'all' ||
            (activeCategory === 'favoritas' ? isFav : cardCategory === activeCategory);
        const matchesQuery = !query || cardText.includes(query);
        const matchesStock =
            stockFilter === 'all' ||
            (stockFilter === 'in-stock' && stock > 0) ||
            (stockFilter === 'low-stock' && stock > 0 && stock <= 3);

        if (matchesCategory && matchesQuery && matchesStock) {
            card.style.display = 'flex';
            card.classList.add('active');
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });

    if (resultsCount) {
        resultsCount.textContent = visibleCount === 1
            ? 'Mostrando 1 pieza'
            : `Mostrando ${visibleCount} piezas`;
    }

    if (emptyCatalog) {
        emptyCatalog.style.display = visibleCount === 0 ? 'block' : 'none';
        if (emptyCatalogMsg) {
            emptyCatalogMsg.textContent = activeCategory === 'favoritas'
                ? 'Aún no tienes piezas guardadas. Toca el corazón ♥ en cualquier manilla para armar tu lista.'
                : 'No encontramos piezas con ese filtro o palabra clave.';
        }
    }
}

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = normalizeText(btn.getAttribute('data-filter'));
        filterAndSearchCatalog();
    });
});

if (searchInput) searchInput.addEventListener('input', filterAndSearchCatalog);
if (stockFilterSelect) stockFilterSelect.addEventListener('change', filterAndSearchCatalog);

if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        filterAndSearchCatalog();
        searchInput.focus();
    });
}

function resetCatalogFilters() {
    activeCategory = 'all';
    if (searchInput) searchInput.value = '';
    if (stockFilterSelect) stockFilterSelect.value = 'all';
    filterBtns.forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-filter') === 'all'));
    filterAndSearchCatalog();
}

function pickRandomPiece() {
    const visibleCards = Array.from(productCards).filter(c => c.style.display !== 'none');
    if (!visibleCards.length) return;

    productCards.forEach(c => c.classList.remove('spotlight-pulse'));
    const chosen = visibleCards[Math.floor(Math.random() * visibleCards.length)];
    chosen.classList.add('active', 'spotlight-pulse');
    chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`Destacada: ${chosen.querySelector('h3')?.textContent || 'Pieza seleccionada'}`);
    setTimeout(() => chosen.click(), 450);
}

// 9. MODAL DETALLE + LUPA + ZOOM TÁCTIL
let currentProductTitle = '';
let currentProductSlug = '';
let isLoupeEnabled = false;
let zoomScale = 1;
let zoomTx = 0;
let zoomTy = 0;
let lastTapTime = 0;

const activePointers = new Map();
let pinchStartDistance = 0;
let pinchStartScale = 1;
let dragStartX = 0;
let dragStartY = 0;
let dragOriginTx = 0;
let dragOriginTy = 0;

const modalStage = document.getElementById('modalImgStage');
const modalImg = document.getElementById('modalImg');
const loupeLens = document.getElementById('loupeLens');
const loupeToggleBtn = document.getElementById('loupeToggleBtn');
const zoomLevelBtn = document.getElementById('zoomLevelBtn');

function clampZoomTranslation() {
    if (!modalStage || zoomScale <= 1) {
        zoomTx = 0;
        zoomTy = 0;
        return;
    }
    const rect = modalStage.getBoundingClientRect();
    const maxTx = ((zoomScale - 1) * rect.width) / 2;
    const maxTy = ((zoomScale - 1) * rect.height) / 2;
    zoomTx = Math.max(-maxTx, Math.min(maxTx, zoomTx));
    zoomTy = Math.max(-maxTy, Math.min(maxTy, zoomTy));
}

function renderModalTransform() {
    if (!modalImg) return;
    clampZoomTranslation();
    modalImg.style.setProperty('--zoom-scale', String(zoomScale.toFixed(2)));
    modalImg.style.setProperty('--zoom-tx', `${zoomTx.toFixed(1)}px`);
    modalImg.style.setProperty('--zoom-ty', `${zoomTy.toFixed(1)}px`);
    if (zoomLevelBtn) zoomLevelBtn.textContent = `${zoomScale.toFixed(1)}x`;
}

function setModalZoom(nextScale, tx = zoomTx, ty = zoomTy) {
    zoomScale = Math.max(1, Math.min(4, Number(nextScale)));
    if (zoomScale <= 1) {
        zoomScale = 1;
        zoomTx = 0;
        zoomTy = 0;
    } else {
        zoomTx = tx;
        zoomTy = ty;
    }
    renderModalTransform();
}

function stepModalZoom(delta, e) {
    if (e) e.stopPropagation();
    if (isLoupeEnabled) setLoupeState(false);
    setModalZoom(zoomScale + delta);
}

function resetModalZoom(e) {
    if (e) e.stopPropagation();
    setModalZoom(1, 0, 0);
}

function updateLoupeImageSource(src) {
    if (loupeLens) loupeLens.style.backgroundImage = `url("${src}")`;
}

function positionLoupe(clientX, clientY) {
    if (!isLoupeEnabled || !modalStage || !modalImg || !loupeLens) return;
    const stageRect = modalStage.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - stageRect.left, stageRect.width));
    const y = Math.max(0, Math.min(clientY - stageRect.top, stageRect.height));

    loupeLens.style.left = `${x}px`;
    loupeLens.style.top = `${y}px`;

    const effectiveScale = loupeScale * zoomScale;
    const bgW = stageRect.width * effectiveScale;
    const bgH = stageRect.height * effectiveScale;
    const lensHalf = loupeLens.offsetWidth / 2;

    const bgX = -(x * effectiveScale - lensHalf) + zoomTx * loupeScale;
    const bgY = -(y * effectiveScale - lensHalf) + zoomTy * loupeScale;

    loupeLens.style.backgroundSize = `${bgW}px ${bgH}px`;
    loupeLens.style.backgroundPosition = `${bgX}px ${bgY}px`;
}

function setLoupeState(enabled) {
    isLoupeEnabled = enabled;
    if (modalStage) modalStage.classList.toggle('loupe-active', isLoupeEnabled);
    if (loupeToggleBtn) {
        const span = loupeToggleBtn.querySelector('span');
        if (span) span.textContent = isLoupeEnabled ? `Lupa ${loupeScale.toFixed(1)}x` : 'Activar Lupa';
    }
    if (isLoupeEnabled && modalStage) {
        const rect = modalStage.getBoundingClientRect();
        positionLoupe(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
    }
}

function toggleLoupe(e) {
    if (e) e.stopPropagation();
    loupeScale = 2.2;
    setLoupeState(!isLoupeEnabled);
}

function getTouchDistance(p1, p2) {
    return Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY);
}

if (modalStage) {
    modalStage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.modal-zoom-controls')) return;
        activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
        modalStage.classList.add('is-gesturing');
        const pointers = Array.from(activePointers.values());

        if (pointers.length === 1 && e.pointerType !== 'mouse') {
            const now = Date.now();
            if (now - lastTapTime < 290) {
                setModalZoom(zoomScale > 1.05 ? 1 : 2.2, 0, 0);
                lastTapTime = 0;
                return;
            }
            lastTapTime = now;
        }

        if (pointers.length === 2) {
            if (isLoupeEnabled) setLoupeState(false);
            pinchStartDistance = Math.max(10, getTouchDistance(pointers[0], pointers[1]));
            pinchStartScale = zoomScale;
        } else if (pointers.length === 1) {
            if (isLoupeEnabled) positionLoupe(e.clientX, e.clientY);
            else if (zoomScale > 1) {
                dragStartX = e.clientX;
                dragStartY = e.clientY;
                dragOriginTx = zoomTx;
                dragOriginTy = zoomTy;
            }
        }
    });

    modalStage.addEventListener('pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) {
            if (isLoupeEnabled && e.pointerType === 'mouse') positionLoupe(e.clientX, e.clientY);
            return;
        }
        activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
        const pointers = Array.from(activePointers.values());

        if (pointers.length === 2) {
            const dist = getTouchDistance(pointers[0], pointers[1]);
            setModalZoom(pinchStartScale * (dist / pinchStartDistance), zoomTx, zoomTy);
        } else if (pointers.length === 1) {
            if (isLoupeEnabled) positionLoupe(e.clientX, e.clientY);
            else if (zoomScale > 1) {
                zoomTx = dragOriginTx + (e.clientX - dragStartX);
                zoomTy = dragOriginTy + (e.clientY - dragStartY);
                renderModalTransform();
            }
        }
    });

    function releasePointer(e) {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) pinchStartDistance = 0;
        if (activePointers.size === 0) modalStage.classList.remove('is-gesturing');
    }

    modalStage.addEventListener('pointerup', releasePointer);
    modalStage.addEventListener('pointercancel', releasePointer);

    modalStage.addEventListener('dblclick', (e) => {
        if (e.target.closest('.modal-zoom-controls')) return;
        setModalZoom(zoomScale > 1.05 ? 1 : 2.2, 0, 0);
    });

    modalStage.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (isLoupeEnabled) {
            loupeScale = Math.min(3.5, Math.max(1.6, loupeScale + (e.deltaY < 0 ? 0.25 : -0.25)));
            const span = loupeToggleBtn?.querySelector('span');
            if (span) span.textContent = `Lupa ${loupeScale.toFixed(1)}x`;
            positionLoupe(e.clientX, e.clientY);
        } else {
            setModalZoom(zoomScale + (e.deltaY < 0 ? 0.25 : -0.25));
        }
    }, { passive: false });
}

function updateModalWhatsAppLink() {
    const waBtn = document.getElementById('modalWaBtn');
    if (!waBtn) return;
    const message = encodeURIComponent(`Hola SF Joyería! Me interesa: ${currentProductTitle}. ¿Me confirmas disponibilidad y precio?`);
    waBtn.href = `https://wa.me/${WA_NUMBER}?text=${message}`;
}

function syncModalFavButton() {
    const modalFavBtn = document.getElementById('modalFavBtn');
    if (!modalFavBtn) return;
    if (!currentProductSlug) {
        modalFavBtn.style.display = 'none';
        return;
    }
    modalFavBtn.style.display = 'inline-flex';
    const isFav = favoriteSlugs.has(currentProductSlug);
    modalFavBtn.classList.toggle('is-fav', isFav);
    modalFavBtn.innerHTML = isFav
        ? '<i class="fas fa-heart"></i> <span>Guardada</span>'
        : '<i class="far fa-heart"></i> <span>Guardar</span>';
}

function toggleModalFavorite() {
    if (!currentProductSlug) return;
    toggleFavoriteBySlug(currentProductSlug, currentProductTitle);
}

function syncModalStockUI(slug, idx) {
    const badge = document.getElementById('modalStockBadge');
    const qtyEl = document.getElementById('modalStockQty');
    if (!badge || !qtyEl) return;

    if (!slug) {
        badge.textContent = 'OFICIAL';
        qtyEl.style.display = 'none';
        return;
    }

    qtyEl.style.display = 'inline-block';
    const stock = getProductStock(slug, idx);
    qtyEl.textContent = `Stock: ${stock}`;
    if (stock === 0) {
        badge.textContent = 'AGOTADO';
    } else if (stock <= 3) {
        badge.textContent = 'POCAS UNIDADES';
    } else {
        badge.textContent = 'DISPONIBLE';
    }
}

function openModal(title, desc, imgSrc, isLogoOnly = false) {
    const modal = document.getElementById('productModal');
    const modalContent = document.getElementById('modalContent');
    const feedback = document.getElementById('shareFeedback');
    if (!modal) return;

    closeMobileMenu();
    currentProductTitle = title;
    if (feedback) feedback.textContent = '';

    const matchedCard = Array.from(productCards).find(c => c.dataset.title === title);
    currentProductSlug = (!isLogoOnly && matchedCard) ? matchedCard.dataset.slug : '';
    const matchedIdx = matchedCard ? Number(matchedCard.dataset.index || 0) : 0;

    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalDesc').innerText = desc;
    modalImg.src = imgSrc;
    updateLoupeImageSource(imgSrc);
    loupeScale = 2.2;
    setLoupeState(false);
    setModalZoom(1, 0, 0);
    syncModalFavButton();
    syncModalStockUI(currentProductSlug, matchedIdx);
    updateModalWhatsAppLink();

    if (currentProductSlug && window.history?.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set('pieza', currentProductSlug);
        window.history.replaceState({}, '', url.toString());
    }

    modal.style.display = 'flex';
    document.body.classList.add('no-scroll');
    if (modalContent) modalContent.scrollTop = 0;
}

function closeModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.style.display = 'none';
    document.body.classList.remove('no-scroll');
    setLoupeState(false);
    setModalZoom(1, 0, 0);

    if (window.history?.replaceState) {
        const url = new URL(window.location.href);
        if (url.searchParams.has('pieza')) {
            url.searchParams.delete('pieza');
            window.history.replaceState({}, '', url.toString());
        }
    }
}

function getShareablePieceUrl() {
    const url = new URL(window.location.href);
    if (currentProductSlug) url.searchParams.set('pieza', currentProductSlug);
    return url.toString();
}

async function triggerShare(title, text, shareUrl, feedbackId) {
    const feedback = feedbackId ? document.getElementById(feedbackId) : null;
    if (navigator.share) {
        try {
            await navigator.share({ title, text, url: shareUrl });
            if (feedback) feedback.textContent = '¡Enlace enviado!';
            showToast('¡Enlace compartido!');
            return;
        } catch (err) {
            if (err.name === 'AbortError') return;
        }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(`${text} ${shareUrl}`);
            if (feedback) feedback.textContent = 'Enlace directo copiado.';
            showToast('¡Enlace directo copiado!');
            return;
        } catch (_) {}
    }
    showToast('Copia el enlace desde el navegador');
}

async function shareCurrentProduct() {
    await triggerShare(`${currentProductTitle} | SF Joyería`, `Mira esta pieza de SF Joyería: ${currentProductTitle}`, getShareablePieceUrl(), 'shareFeedback');
}

async function shareStore() {
    await triggerShare('SF Joyería | Catálogo', 'Mira el catálogo de SF Joyería (manillas tejidas y oro laminado 18k):', window.location.origin + window.location.pathname, null);
}

function checkDeepLinkOnLoad() {
    const params = new URLSearchParams(window.location.search);
    const requestedSlug = params.get('pieza');
    if (!requestedSlug) return;
    const targetCard = Array.from(productCards).find(c => c.dataset.slug === requestedSlug);
    if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => targetCard.click(), 200);
    }
}

// 10. CUENTAS (cada acceso pide el correo y la cuenta queda guardada)
const SESSION_KEY = 'sf_joyeria_user_v1';
const ACCOUNTS_KEY = 'sf_joyeria_accounts_v1';
const ADMIN_KEY_SESSION = 'sf_joyeria_admin_key';
const BANNED_KEY = 'sf_joyeria_banned_v1';
let currentUser = null;
try { currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) { localStorage.removeItem(SESSION_KEY); }
let pendingAuth = { provider: 'Correo', email: '', name: '' };

const PROVIDER_META = {
    Google:   { icon: 'fab fa-google',     hint: 'Escribe el correo de tu cuenta de Google' },
    Apple:    { icon: 'fab fa-apple',      hint: 'Escribe el correo de tu Apple ID' },
    Facebook: { icon: 'fab fa-facebook-f', hint: 'Escribe el correo de tu cuenta de Facebook' },
    TikTok:   { icon: 'fab fa-tiktok',     hint: 'Escribe el correo de tu cuenta de TikTok' },
    Correo:   { icon: 'fas fa-envelope',   hint: 'Escribe el correo con el que quieres iniciar' }
};

function isAdminEmail(email) {
    return ADMIN_EMAILS.includes((email || '').trim().toLowerCase());
}
function isAdminUser() {
    return !!(currentUser && currentUser.role === 'admin' && isAdminEmail(currentUser.email) && (IS_DEV || sessionStorage.getItem(ADMIN_KEY_SESSION)));
}
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Llamada al servidor (opcional). Devuelve { status, data } o null si no hay red/servidor.
async function apiCall(path, body, adminKey) {
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (adminKey) headers['x-admin-key'] = adminKey;
        const res = await fetch(path, { method: 'POST', headers, body: JSON.stringify(body) });
        let data = null;
        try { data = await res.json(); } catch (_) {}
        return { status: res.status, data };
    } catch (_) {
        return null;
    }
}

function loadLocalAccounts() {
    try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '{}') || {}; } catch (_) { return {}; }
}
function saveLocalAccounts(map) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(map));
}

// Guarda/actualiza la cuenta del cliente (local + servidor si existe)
async function registerAccount(user) {
    const email = user.email.toLowerCase();
    const now = new Date().toISOString();
    const accounts = loadLocalAccounts();
    const prev = accounts[email];
    const record = {
        email,
        name: user.name,
        provider: user.provider,
        role: isAdminEmail(email) ? 'admin' : 'cliente',
        createdAt: prev?.createdAt || now,
        lastLogin: now,
        logins: (prev?.logins || 0) + 1,
        favorites: Array.from(new Set([...(prev?.favorites || []), ...favoriteSlugs]))
    };
    accounts[email] = record;
    saveLocalAccounts(accounts);

    const remote = await apiCall('/api/accounts', { action: 'upsert', account: record });
    if (remote?.status === 200 && Array.isArray(remote.data?.favorites)) {
        remote.data.favorites.forEach(f => favoriteSlugs.add(f));
    }
    record.favorites.forEach(f => favoriteSlugs.add(f));
    localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(Array.from(favoriteSlugs)));
    updateFavoritesUI();
    return record;
}

let favSyncTimer;
function syncAccountFavorites() {
    if (!currentUser?.email) return;
    clearTimeout(favSyncTimer);
    favSyncTimer = setTimeout(() => {
        const email = currentUser.email.toLowerCase();
        const accounts = loadLocalAccounts();
        if (!accounts[email]) return;
        accounts[email].favorites = Array.from(favoriteSlugs);
        saveLocalAccounts(accounts);
        apiCall('/api/accounts', { action: 'upsert', account: accounts[email] });
    }, 600);
}

function showAuthStep(step) {
    const map = { providers: 'authStepProviders', email: 'authStepEmail', admin: 'authStepAdmin' };
    Object.entries(map).forEach(([key, id]) => {
        const el = document.getElementById(id);
        if (el) el.hidden = key !== step;
    });
    const title = document.getElementById('authModalTitle');
    if (title) title.textContent = step === 'providers' ? 'Inicia sesión en SF Joyería'
        : step === 'admin' ? 'Verificación de administrador' : `Entrar con ${pendingAuth.provider === 'Correo' ? 'tu correo' : pendingAuth.provider}`;
}

function setAuthError(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg || '';
}

function startAuth(provider) {
    pendingAuth = { provider, email: '', name: '' };
    if (provider === 'Google' && GOOGLE_CLIENT_ID) {
        startRealGoogleLogin();
        return;
    }
    const meta = PROVIDER_META[provider] || PROVIDER_META.Correo;
    const icon = document.getElementById('authProviderIcon');
    const titleEl = document.getElementById('authProviderTitle');
    const hint = document.getElementById('authProviderHint');
    if (icon) { icon.innerHTML = `<i class="${meta.icon}"></i>`; icon.dataset.provider = provider; }
    if (titleEl) titleEl.textContent = provider === 'Correo' ? 'Correo electrónico' : `Continuar con ${provider}`;
    if (hint) hint.textContent = meta.hint;
    setAuthError('authEmailError', '');
    showAuthStep('email');
    setTimeout(() => document.getElementById('authEmail')?.focus(), 60);
}

function authBack() {
    setAuthError('authEmailError', '');
    setAuthError('authAdminError', '');
    showAuthStep('providers');
}

async function submitAuthEmail(e) {
    e.preventDefault();
    const email = (document.getElementById('authEmail')?.value || '').trim().toLowerCase();
    const name = (document.getElementById('authName')?.value || '').trim();
    if (!isValidEmail(email)) {
        setAuthError('authEmailError', 'Escribe un correo válido, por ejemplo tucorreo@gmail.com');
        return;
    }
    pendingAuth.email = email;
    pendingAuth.name = name;

    if (isAdminEmail(email)) {
        const label = document.getElementById('authAdminEmailLabel');
        if (label) label.textContent = email;
        setAuthError('authAdminError', '');
        showAuthStep('admin');
        setTimeout(() => document.getElementById('authAdminKey')?.focus(), 60);
        return;
    }
    await completeLogin(pendingAuth.provider, email, name, 'cliente');
}

async function submitAuthAdmin(e) {
    e.preventDefault();
    const keyInput = document.getElementById('authAdminKey');
    const key = (keyInput?.value || '').trim();
    if (!key) return;

    const remote = await apiCall('/api/accounts', { action: 'admin-login', email: pendingAuth.email }, key);
    let ok = false;
    if (remote?.status === 429) {
        setAuthError('authAdminError', 'Demasiados intentos. Espera 15 minutos.');
        return;
    }
    if (remote && (remote.status === 200 || remote.status === 401 || remote.status === 403)) {
        ok = remote.status === 200 && remote.data?.ok === true;
    } else if (IS_DEV) {
        ok = key === 'sfjoyeria1234';
    } else {
        setAuthError('authAdminError', `Error de conexión con el servidor (${remote?.status || 'sin respuesta'}). Verifica /api/accounts en Vercel.`);
        return;
    }

    if (!ok) {
        setAuthError('authAdminError', 'Clave incorrecta. Inténtalo de nuevo.');
        return;
    }
    sessionStorage.setItem(ADMIN_KEY_SESSION, key);
    if (keyInput) keyInput.value = '';
    await completeLogin(pendingAuth.provider, pendingAuth.email, pendingAuth.name, 'admin');
}

function loadBanned() {
    try { return JSON.parse(localStorage.getItem(BANNED_KEY) || '[]') || []; } catch (_) { return []; }
}
async function isEmailBanned(email) {
    if (loadBanned().includes(email)) return true;
    const r = await apiCall('/api/accounts', { action: 'check', email });
    return r?.status === 200 && r.data?.banned === true;
}

async function completeLogin(provider, email, name, role) {
    if (role !== 'admin' && await isEmailBanned(email)) {
        setAuthError('authEmailError', 'Esta cuenta fue suspendida. Escríbenos por WhatsApp si crees que es un error.');
        showAuthStep('email');
        return;
    }
    const displayName = name || email.split('@')[0];
    const record = await registerAccount({ provider, email, name: displayName });
    currentUser = { provider, email, name: record.name || displayName, role };
    localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    renderAuthUI();
    showToast(role === 'admin' ? 'Bienvenido, administrador' : `Sesión iniciada: ${email}`);
    if (role === 'admin') {
        showAuthStep('providers');
    } else {
        closeAuthModal();
    }
}

// Google real (solo si configuraste GOOGLE_CLIENT_ID): el servidor verifica el token
function startRealGoogleLogin() {
    const run = () => {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: async (resp) => {
                const check = await apiCall('/api/accounts', { action: 'google', credential: resp.credential });
                if (check?.status === 200 && check.data?.email) {
                    const { email, name, isAdmin } = check.data;
                    pendingAuth = { provider: 'Google', email, name };
                    await completeLogin('Google', email, name, isAdmin ? 'admin' : 'cliente');
                    if (isAdmin) sessionStorage.setItem(ADMIN_KEY_SESSION, '__google__');
                } else {
                    showToast('No pudimos verificar tu cuenta de Google');
                }
            }
        });
        window.google.accounts.id.prompt();
    };
    if (window.google?.accounts?.id) return run();
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.onload = run;
    sc.onerror = () => showToast('No se pudo cargar Google. Usa tu correo.');
    document.head.appendChild(sc);
}

function renderAuthUI() {
    const labelEl = document.getElementById('authHeaderLabel');
    const triggerBtn = document.getElementById('authTriggerBtn');
    const outView = document.getElementById('authLoggedOutView');
    const inView = document.getElementById('authLoggedInView');
    const nameEl = document.getElementById('sessionUserName');
    const metaEl = document.getElementById('sessionUserMeta');
    const roleChip = document.getElementById('sessionRoleChip');
    const adminBtn = document.getElementById('openAdminFromAuth');
    const admin = isAdminUser();

    if (currentUser && !admin && currentUser.role === 'admin') {
        currentUser.role = 'cliente'; // correo ya no figura como admin
    }

    if (currentUser) {
        const firstName = (currentUser.name || 'Cuenta').split(' ')[0];
        if (labelEl) labelEl.textContent = firstName;
        if (triggerBtn) {
            triggerBtn.classList.add('active-session');
            triggerBtn.classList.toggle('is-admin', admin);
        }
        if (outView) outView.style.display = 'none';
        if (inView) inView.style.display = 'block';
        if (nameEl) nameEl.textContent = currentUser.name;
        if (metaEl) metaEl.textContent = `${currentUser.provider} • ${currentUser.email || 'Sesión activa'}`;
        if (roleChip) roleChip.hidden = !admin;
        if (adminBtn) adminBtn.hidden = !admin;
        const title = document.getElementById('authModalTitle');
        if (title) title.textContent = admin ? 'Tu cuenta de administrador' : 'Tu cuenta';
    } else {
        if (labelEl) labelEl.textContent = 'Cuenta';
        if (triggerBtn) triggerBtn.classList.remove('active-session', 'is-admin');
        if (outView) outView.style.display = 'block';
        if (inView) inView.style.display = 'none';
        if (roleChip) roleChip.hidden = true;
        if (adminBtn) adminBtn.hidden = true;
        showAuthStep('providers');
    }
}

function logoutUser() {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(ADMIN_KEY_SESSION);
    closeAdminModal();
    renderAuthUI();
    showToast('Sesión cerrada');
}

function openAuthModal() {
    closeMobileMenu();
    renderAuthUI();
    const modal = document.getElementById('authModal');
    if (modal) {
        modal.style.display = 'flex';
        document.body.classList.add('no-scroll');
    }
}

function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.style.display = 'none';
    document.body.classList.remove('no-scroll');
}

// 11. PANEL DE ADMINISTRADORES (solo con cuenta admin)
function openAdminModal() {
    if (!isAdminUser()) {
        showToast('Inicia sesión con una cuenta de administrador');
        openAuthModal();
        return;
    }
    closeMobileMenu();
    closeAuthModal();
    const modal = document.getElementById('adminModal');
    if (!modal) return;
    renderAdminInventoryList();
    switchAdminTab('inventario');
    refreshClients(true);
    renderReports();
    modal.style.display = 'flex';
    document.body.classList.add('no-scroll');
}

function closeAdminModal() {
    const modal = document.getElementById('adminModal');
    if (modal) modal.style.display = 'none';
    if (!document.querySelector('.modal[style*="flex"]')) document.body.classList.remove('no-scroll');
}

function switchAdminTab(tab) {
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['Inventario', 'Clientes', 'Reportes'].forEach(name => {
        const pane = document.getElementById(`adminPane${name}`);
        if (pane) pane.hidden = name.toLowerCase() !== tab;
    });
}

function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderAdminInventoryList() {
    const container = document.getElementById('adminInventoryList');
    if (!container) return;

    container.innerHTML = '';
    productCards.forEach((card, idx) => {
        const slug = card.dataset.slug;
        const title = card.dataset.title;
        const stock = getProductStock(slug, idx);

        const row = document.createElement('div');
        row.className = 'admin-item-row';
        row.innerHTML = `
            <span class="admin-item-title">${idx + 1}. ${escapeHTML(title)}</span>
            <div class="admin-qty-controls">
                <button type="button" class="admin-qty-btn" aria-label="Restar stock">-</button>
                <strong>${stock}</strong>
                <button type="button" class="admin-qty-btn" aria-label="Sumar stock">+</button>
            </div>
        `;

        const [minusBtn, plusBtn] = row.querySelectorAll('.admin-qty-btn');
        minusBtn.addEventListener('click', () => { setProductStock(slug, stock - 1); filterAndSearchCatalog(); });
        plusBtn.addEventListener('click', () => { setProductStock(slug, stock + 1); filterAndSearchCatalog(); });
        container.appendChild(row);
    });
}

// ---- Clientes
let clientsCache = [];

async function refreshClients(silent) {
    const note = document.getElementById('clientsSourceNote');
    const local = Object.values(loadLocalAccounts());
    let merged = new Map(local.map(a => [a.email, a]));
    let source = 'Solo este dispositivo (conecta la base de datos para ver todos los clientes).';

    const key = sessionStorage.getItem(ADMIN_KEY_SESSION);
    if (key && key !== '__google__') {
        const remote = await apiCall('/api/accounts', { action: 'list' }, key);
        if (remote?.status === 200 && Array.isArray(remote.data?.accounts)) {
            remote.data.accounts.forEach(a => merged.set(a.email, { ...(merged.get(a.email) || {}), ...a }));
            source = 'Clientes guardados en el servidor + este dispositivo.';
        }
    }
    const bannedLocal = loadBanned();
    merged.forEach(a => { a.banned = a.banned || bannedLocal.includes(a.email); });
    clientsCache = Array.from(merged.values()).sort((a, b) => (b.lastLogin || '').localeCompare(a.lastLogin || ''));
    if (note) note.textContent = source;
    renderClients();
    if (!silent) showToast('Clientes actualizados');
}

function renderClients() {
    const list = document.getElementById('adminClientsList');
    const count = document.getElementById('adminClientCount');
    if (count) count.textContent = String(clientsCache.length);
    if (!list) return;
    if (!clientsCache.length) {
        list.innerHTML = '<p class="admin-empty">Aún no hay clientes registrados.</p>';
        return;
    }
    list.innerHTML = clientsCache.map(a => `
        <div class="admin-item-row client-row">
            <div class="client-main">
                <span class="admin-item-title">${escapeHTML(a.name || a.email)} ${a.role === 'admin' ? '<span class="role-chip">Admin</span>' : ''}${a.banned ? '<span class="role-chip ban">Baneado</span>' : ''}</span>
                <small>${escapeHTML(a.email)} • ${escapeHTML(a.provider || '')}</small>
            </div>
            <div class="client-meta">
                <small>${a.lastLogin ? new Date(a.lastLogin).toLocaleDateString('es-CO') : '—'}</small>
                <small>${a.logins || 1} ingreso(s) • ${(a.favorites || []).length} fav.</small>
                ${a.role === 'admin' ? '' : `<div class="client-actions">
                    <button type="button" class="${a.banned ? 'ok' : 'danger'}" data-act="${a.banned ? 'unban' : 'ban'}" data-email="${escapeHTML(a.email)}">${a.banned ? 'Quitar ban' : 'Banear'}</button>
                    <button type="button" data-act="delete" data-email="${escapeHTML(a.email)}">Expulsar</button>
                </div>`}
            </div>
        </div>`).join('');
}

async function adminClientAction(email, act) {
    if (!isAdminUser() || isAdminEmail(email)) { showToast('No puedes sacar a un administrador'); return; }
    const verbo = { ban: 'banear', unban: 'quitar el ban a', delete: 'expulsar (eliminar la cuenta de)' }[act];
    if (!confirm(`¿Seguro que quieres ${verbo} ${email}?`)) return;

    let banned = loadBanned().filter(e => e !== email);
    if (act === 'ban') banned.push(email);
    localStorage.setItem(BANNED_KEY, JSON.stringify(banned));

    const accounts = loadLocalAccounts();
    if (act === 'delete') delete accounts[email];
    else if (accounts[email]) accounts[email].banned = act === 'ban';
    saveLocalAccounts(accounts);

    const key = sessionStorage.getItem(ADMIN_KEY_SESSION);
    let remoteOk = false;
    if (key && key !== '__google__') {
        const r = await apiCall('/api/accounts', { action: act, email }, key);
        remoteOk = r?.status === 200;
    }
    showToast(remoteOk ? 'Listo, aplicado en todos los dispositivos' : 'Aplicado solo en este dispositivo (falta conectar la base de datos)');
    clientsCache = clientsCache.filter(a => !(act === 'delete' && a.email === email));
    refreshClients(true);
}

document.addEventListener('click', (e) => {
    const btn = e.target.closest('#adminClientsList [data-act]');
    if (btn) adminClientAction(btn.dataset.email, btn.dataset.act);
});

async function verifySession() {
    if (currentUser?.role === 'admin' && !sessionStorage.getItem(ADMIN_KEY_SESSION) && !IS_DEV) {
        logoutUser();
        showToast('Por seguridad, vuelve a entrar como administrador');
        return;
    }
    if (!currentUser || isAdminUser()) return;
    if (await isEmailBanned(currentUser.email.toLowerCase())) {
        logoutUser();
        showToast('Tu cuenta fue suspendida');
    }
}

let adminIdleTimer;
function armAdminIdle() {
    clearTimeout(adminIdleTimer);
    if (!sessionStorage.getItem(ADMIN_KEY_SESSION)) return;
    adminIdleTimer = setTimeout(() => {
        sessionStorage.removeItem(ADMIN_KEY_SESSION);
        closeAdminModal();
        renderAuthUI();
        showToast('Sesión de administrador cerrada por inactividad');
    }, 30 * 60 * 1000);
}
['pointerdown', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, armAdminIdle, { passive: true }));

function initScrollProgress() {
    const bar = document.getElementById('scrollProgress');
    if (!bar) return;
    const update = () => {
        const d = document.documentElement;
        const max = d.scrollHeight - d.clientHeight;
        bar.style.transform = `scaleX(${max > 0 ? d.scrollTop / max : 0})`;
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
}

function exportClientsCSV() {
    if (!clientsCache.length) { showToast('No hay clientes para exportar'); return; }
    const rows = [['Nombre', 'Correo', 'Metodo', 'Rol', 'Creado', 'Ultimo ingreso', 'Ingresos', 'Favoritas']]
        .concat(clientsCache.map(a => [a.name, a.email, a.provider, a.role, a.createdAt, a.lastLogin, a.logins, (a.favorites || []).length]));
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'clientes-sf-joyeria.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

// ---- Reportes de errores / soporte
const REPORTS_KEY = 'sf_joyeria_reports_v1';

function loadReports() {
    try { return JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]') || []; } catch (_) { return []; }
}
function addReport(type, message, extra) {
    const reports = loadReports();
    reports.unshift({
        type, message: String(message || '').slice(0, 400), extra: extra || '',
        at: new Date().toISOString(), page: location.pathname + location.search,
        ua: navigator.userAgent.slice(0, 120), user: currentUser?.email || ''
    });
    try { localStorage.setItem(REPORTS_KEY, JSON.stringify(reports.slice(0, 60))); } catch (_) {}
    if (type === 'usuario') apiCall('/api/accounts', { action: 'report', report: reports[0] });
    renderReports();
}
function renderReports() {
    const list = document.getElementById('adminReportsList');
    const badge = document.getElementById('reportBadge');
    const reports = loadReports();
    if (badge) { badge.textContent = String(reports.length); badge.hidden = reports.length === 0; }
    if (!list) return;
    if (!reports.length) { list.innerHTML = '<p class="admin-empty">Sin reportes. Todo en orden ✨</p>'; return; }
    list.innerHTML = reports.map(r => `
        <div class="admin-item-row report-row ${r.type === 'error-js' ? 'is-error' : ''}">
            <div class="client-main">
                <span class="admin-item-title">${r.type === 'error-js' ? '⚠ Error automático' : '💬 Reporte de cliente'}</span>
                <small>${escapeHTML(r.message)}</small>
                ${r.extra ? `<small>${escapeHTML(r.extra)}</small>` : ''}
            </div>
            <div class="client-meta"><small>${new Date(r.at).toLocaleString('es-CO')}</small><small>${escapeHTML(r.user || 'anónimo')}</small></div>
        </div>`).join('');
}
function clearReports() {
    localStorage.removeItem(REPORTS_KEY);
    renderReports();
    showToast('Reportes limpiados');
}

// Registro automático de errores de la página (para poder corregirlos)
window.addEventListener('error', (e) => {
    if (!e.message || /ResizeObserver/.test(e.message)) return;
    addReport('error-js', e.message, `${(e.filename || '').split('/').pop()}:${e.lineno || 0}`);
});
window.addEventListener('unhandledrejection', (e) => {
    addReport('error-js', `Promesa rechazada: ${e.reason?.message || e.reason || 'desconocido'}`);
});

// 12. APP PARA CELULAR (PWA / INSTALAR EN INICIO)
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
});

async function installOrGuideApp() {
    if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        return;
    }
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIOS) {
        showToast('En Safari: toca Compartir ↑ y luego "Añadir a pantalla de inicio"');
    } else {
        showToast('En tu navegador: abre el menú ⋮ y toca "Instalar app" o "Agregar a inicio"');
    }
}

window.addEventListener('click', function(e) {
    if (e.target === document.getElementById('productModal')) closeModal();
    if (e.target === document.getElementById('authModal')) closeAuthModal();
    if (e.target === document.getElementById('adminModal')) closeAdminModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeAuthModal();
        closeAdminModal();
        closeMobileMenu();
        document.getElementById('logoBadge')?.classList.remove('show');
    }
});

// 13. REVEAL, TICKER Y PRUEBA SOCIAL
function revealOnScroll() {
    const reveals = document.querySelectorAll('.reveal');
    for (let i = 0; i < reveals.length; i++) {
        if (reveals[i].style.display === 'none') continue;
        if (reveals[i].getBoundingClientRect().top < window.innerHeight - 50) {
            reveals[i].classList.add('active');
        }
    }
}

(function initPromoTicker() {
    const slides = Array.from(document.querySelectorAll('.ticker-slide'));
    if (slides.length <= 1) return;
    let currentIndex = 0;

    function goToSlide(nextIndex) {
        const prevIndex = currentIndex;
        currentIndex = (nextIndex + slides.length) % slides.length;
        if (prevIndex === currentIndex) return;

        slides.forEach((s, i) => {
            s.classList.remove('active', 'exit-up');
            if (i === prevIndex) s.classList.add('exit-up');
        });
        requestAnimationFrame(() => slides[currentIndex].classList.add('active'));
    }

    slides.forEach(slide => {
        slide.addEventListener('click', () => {
            const action = slide.getAttribute('data-action');
            if (action === 'scroll-coleccion') document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' });
            else if (action === 'scroll-contacto') document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
            else if (action === 'open-wa') {
                window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Hola SF Joyería! Quisiera hacer un pedido.')}`, '_blank', 'noopener,noreferrer');
            }
        });
    });

    setInterval(() => goToSlide(currentIndex + 1), 3200);
})();

function initSocialProof() {
    const toast = document.getElementById('socialProofToast');
    if (!toast || productCards.length === 0) return;

    const cities = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga'];
    let lastCard = null;

    toast.addEventListener('click', () => {
        toast.classList.remove('show');
        if (lastCard) {
            lastCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => lastCard.click(), 300);
        }
    });

    setInterval(() => {
        const anyOpen = ['productModal', 'authModal', 'adminModal'].some(id => {
            const el = document.getElementById(id);
            return el && el.style.display === 'flex';
        });
        if (anyOpen) return;

        const randomCard = productCards[Math.floor(Math.random() * productCards.length)];
        const city = cities[Math.floor(Math.random() * cities.length)];
        const pieceName = randomCard.dataset.title || 'una pieza';
        lastCard = randomCard;

        toast.innerHTML = `✨ Alguien en <strong>${city}</strong> está viendo <strong>${pieceName}</strong>`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 4000);
    }, 18000);
}


// 14. MANILLA COLGADA DEL ANZUELO (INICIO)
function initHeroHook() {
    const scene = document.getElementById('hookScene');
    if (!scene) return;
    const swing = document.getElementById('hookSwing');
    const img = document.getElementById('hookImg');
    const nameEl = document.getElementById('hookName');
    const catEl = document.getElementById('hookCat');
    const dotsEl = document.getElementById('hookDots');
    const cardBtn = document.getElementById('hookCard');

    const pool = Array.from(productCards).filter(c => c.dataset.category !== 'cadenas' && c.querySelector('img'));
    if (!pool.length) return;
    const picks = pool.map(c => ({ c, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, 6).map(x => x.c);

    let idx = 0;
    let timer = null;

    dotsEl.innerHTML = '';
    picks.forEach((_, i) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'hook-dot';
        d.setAttribute('aria-label', `Pieza ${i + 1}`);
        d.addEventListener('click', () => { show(i, true); restart(); });
        dotsEl.appendChild(d);
    });

    function paint() {
        const card = picks[idx];
        const src = card.querySelector('img').getAttribute('src');
        img.src = src;
        img.alt = card.dataset.title || 'Manilla';
        nameEl.textContent = card.dataset.title || '';
        catEl.textContent = card.querySelector('.categoria')?.textContent || 'Colección';
        Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle('active', i === idx));
        const next = new Image();
        next.src = picks[(idx + 1) % picks.length].querySelector('img').getAttribute('src');
    }

    function show(n, animate) {
        idx = (n + picks.length) % picks.length;
        if (!animate) { paint(); return; }
        swing.classList.add('reeling');
        setTimeout(() => { paint(); swing.classList.remove('reeling'); }, 420);
    }

    function restart() {
        clearInterval(timer);
        timer = setInterval(() => show(idx + 1, true), 5200);
    }

    cardBtn.addEventListener('click', () => picks[idx].click());
    scene.addEventListener('mouseenter', () => clearInterval(timer));
    scene.addEventListener('mouseleave', restart);

    show(0, false);
    restart();
}

// 15. SOPORTE AL CLIENTE CON IA
const supportHistory = [];
let supportBusy = false;

function addSupportBubble(role, text) {
    const box = document.getElementById('supportMessages');
    if (!box) return null;
    const el = document.createElement('div');
    el.className = `support-msg ${role}`;
    el.textContent = text;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
    return el;
}

function getSupportContext() {
    const errors = loadReports().filter(r => r.type === 'error-js').slice(0, 3).map(r => r.message);
    return {
        loggedIn: !!currentUser,
        provider: currentUser?.provider || null,
        filter: activeCategory,
        recentErrors: errors,
        browser: navigator.userAgent.slice(0, 100)
    };
}

function localSupportReply(text) {
    const t = normalizeText(text);
    const has = (...w) => w.some(x => t.includes(x));
    const errs = loadReports().filter(r => r.type === 'error-js').length;

    if (has('error', 'falla', 'no funciona', 'no carga', 'bug', 'se daño', 'se dano', 'problema')) {
        addReport('usuario', text, `errores_auto:${errs}`);
        return `Gracias por avisar. Dejé registrado tu reporte para que el equipo lo corrija${errs ? ` (detecté ${errs} error(es) técnico(s) en tu sesión y también quedaron anotados)` : ''}. Mientras tanto prueba recargar la página. Si es urgente, escríbenos por WhatsApp y te atendemos directo.`;
    }
    if (has('sesion', 'login', 'iniciar', 'entrar', 'cuenta', 'correo', 'contrasena')) {
        return 'Para entrar toca "Cuenta" arriba, elige Google u otro método y escribe tu correo. Tu cuenta y tus favoritas quedan guardadas. Si no te deja, revisa que el correo esté bien escrito o cuéntame qué mensaje ves.';
    }
    if (has('pedido', 'pedir', 'comprar', 'compra', 'como hago')) {
        return 'Es fácil: abre la pieza que te guste, toca "Pedir esta pieza por WhatsApp" y te confirmamos disponibilidad y precio. También puedes guardar varias con el corazón y tocar "Cotizar lista".';
    }
    if (has('precio', 'cuesta', 'valor', 'cuanto')) {
        return 'Los precios se confirman por WhatsApp según la pieza y el diseño. Abre la pieza y toca "Pedir esta pieza por WhatsApp" para recibir la cotización.';
    }
    if (has('envio', 'envios', 'domicilio', 'entrega')) {
        return 'Hacemos envíos seguros a toda Colombia. El tiempo y costo dependen de tu ciudad; escríbenos por WhatsApp con tu ciudad y te damos el dato exacto.';
    }
    if (has('personaliz', 'a medida', 'diseno propio', 'letra', 'nombre')) {
        return 'Sí, hacemos diseños personalizados (colores, balines, placas con letra). Cuéntanos tu idea por WhatsApp desde la sección de contacto.';
    }
    if (has('oro', 'laminado', 'cuidado', 'garantia', 'dura')) {
        return 'Nuestras piezas son en oro laminado de 18k. Para que duren más evita perfumes, cloro y agua salada, y guárdalas secas. Para temas de garantía escríbenos por WhatsApp.';
    }
    if (has('stock', 'disponible', 'agotad', 'quedan')) {
        return 'Cada pieza muestra su stock en la tarjeta. Si alguna sale agotada, escríbenos por WhatsApp y miramos si podemos hacerla para ti.';
    }
    if (has('hola', 'buenas', 'hey')) {
        return '¡Hola! Soy la asistente de SF Joyería. Puedo ayudarte con pedidos, tu cuenta o reportar algún error de la página. ¿Qué necesitas?';
    }
    return 'Puedo ayudarte con pedidos, envíos, tu cuenta o errores de la página. Si es otra cosa, un asesor te atiende por WhatsApp. ¿Quieres que registre esto como reporte?';
}

async function askSupport(text) {
    const input = document.getElementById('supportInput');
    if (input) input.value = text;
    document.getElementById('soporte')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await sendSupportMessage();
}

async function sendSupportMessage(e) {
    if (e) e.preventDefault();
    if (supportBusy) return;
    const input = document.getElementById('supportInput');
    const text = (input?.value || '').trim();
    if (!text) return;
    input.value = '';
    addSupportBubble('user', text);
    supportHistory.push({ role: 'user', content: text });
    supportBusy = true;
    const typing = addSupportBubble('bot typing', 'Escribiendo…');

    let reply = null;
    const remote = await apiCall('/api/support', { messages: supportHistory.slice(-10), context: getSupportContext() });
    if (remote?.status === 200 && remote.data?.reply) {
        reply = remote.data.reply;
        if (remote.data.report) addReport('usuario', text, 'IA');
        const label = document.getElementById('supportModeLabel');
        if (label) label.textContent = 'Asistente IA en línea';
    }
    if (!reply) {
        reply = localSupportReply(text);
        const label = document.getElementById('supportModeLabel');
        if (label) label.textContent = 'Asistente en línea (modo básico)';
    }
    typing?.remove();
    addSupportBubble('bot', reply);
    supportHistory.push({ role: 'assistant', content: reply });
    supportBusy = false;
}

function reportProblem() {
    askSupport('La página tiene un error');
}

function initSupportChat() {
    addSupportBubble('bot', '¡Hola! Soy la asistente de SF Joyería ✨ Cuéntame tu duda o si algo de la página no funciona, y lo dejo registrado para corregirlo.');
}


// 16. MOVIMIENTO ESTILO NIKE
function initMotion() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Titular que sube palabra por palabra
    const h1 = document.querySelector('.hero-content h1');
    if (h1 && !h1.dataset.split) {
        h1.dataset.split = '1';
        let n = 0;
        const frag = document.createDocumentFragment();
        const addWords = (text, extra) => text.split(/\s+/).filter(Boolean).forEach(word => {
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.className = 'wi' + (extra ? ' grad' : '');
            i.style.setProperty('--i', n++); i.textContent = word;
            w.appendChild(i); frag.appendChild(w); frag.appendChild(document.createTextNode(' '));
        });
        h1.childNodes.forEach(node => addWords(node.textContent, node.nodeType === 1 && node.classList.contains('grad')));
        h1.textContent = ''; h1.appendChild(frag);
    }
    setTimeout(() => document.body.classList.add('loaded'), reduce ? 0 : 750);
    if (reduce) return;

    // Texto gigante + parallax del hero al hacer scroll
    const rows = Array.from(document.querySelectorAll('.bt-row'));
    const bigSection = document.getElementById('bigText');
    const heroGrid = document.querySelector('.hero-grid');
    const heroEl = document.getElementById('inicio');
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            if (bigSection) {
                const r = bigSection.getBoundingClientRect();
                const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
                rows.forEach(row => {
                    const dir = Number(row.dataset.dir);
                    row.style.transform = `translate3d(${dir < 0 ? -p * 45 : -45 + p * 45}%,0,0)`;
                });
            }
            if (heroGrid && heroEl) {
                const p = Math.min(1, scrollY / (heroEl.offsetHeight * 0.9));
                heroGrid.style.transform = `translate3d(0,${(p * 70).toFixed(1)}px,0) scale(${(1 - p * 0.07).toFixed(3)})`;
                heroGrid.style.opacity = (1 - p * 0.85).toFixed(2);
            }
        });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Cifras que cuentan
    const counters = document.querySelectorAll('[data-count]');
    const io = new IntersectionObserver((entries) => entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target, target = Number(el.dataset.count), suffix = el.dataset.suffix || '';
        const t0 = performance.now();
        (function tick(t) {
            const k = Math.min(1, (t - t0) / 1400);
            el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suffix;
            if (k < 1) requestAnimationFrame(tick);
        })(t0);
    }), { threshold: 0.6 });
    counters.forEach(c => io.observe(c));

    if (!fine) return;

    // Cursor con anillo que crece sobre las piezas
    const ring = document.createElement('div'); ring.className = 'cursor-ring'; ring.textContent = 'VER';
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    document.body.append(ring, dot);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('pointermove', (e) => {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
        document.body.classList.add('cursor-on');
        const t = e.target.closest('.card-producto, .hook-card');
        ring.classList.toggle('big', !!t);
        ring.classList.toggle('small', !t && !!e.target.closest('a, button, input, select'));
        // parallax suave del hero con el mouse
        if (heroEl && e.clientY < heroEl.offsetHeight) {
            const px = (e.clientX / innerWidth - 0.5), py = (e.clientY / innerHeight - 0.5);
            heroEl.style.setProperty('--px', `${(px * -18).toFixed(1)}px`);
            heroEl.style.setProperty('--py', `${(py * -12).toFixed(1)}px`);
            heroEl.style.setProperty('--ox', `${(px * 40).toFixed(1)}px`);
            heroEl.style.setProperty('--oy', `${(py * 30).toFixed(1)}px`);
        }
    }, { passive: true });
    document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-on'));
    (function follow() {
        rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
        ring.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px) translate(-50%,-50%)`;
        requestAnimationFrame(follow);
    })();

    // Tarjetas 3D que siguen al mouse
    document.querySelectorAll('.card-producto').forEach(card => {
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 9}deg`);
            card.style.setProperty('--rx', `${(0.5 - ((e.clientY - r.top) / r.height)) * 9}deg`);
        });
        card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });

    // Botones magnéticos
    document.querySelectorAll('.btn-primary, .btn-whatsapp, .btn-ghost-app, .whatsapp-float').forEach(btn => {
        btn.addEventListener('pointermove', (e) => {
            const r = btn.getBoundingClientRect();
            btn.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
        });
        btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
}

window.addEventListener('scroll', revealOnScroll, { passive: true });

document.addEventListener('DOMContentLoaded', () => {
    syncNavPosition();
    renderAuthUI();
    initProductCardsEnhancements();
    initVisitCounter();
    filterAndSearchCatalog();
    revealOnScroll();
    checkDeepLinkOnLoad();
    initSocialProof();
    initHeroHook();
    initScrollProgress();
    initMotion();
    verifySession();
    initSupportChat();
    renderReports();
});