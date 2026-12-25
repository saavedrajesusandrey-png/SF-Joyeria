const WA_NUMBER = '573507098325';
const IS_DEV = ['localhost', '127.0.0.1', ''].includes(location.hostname); // solo pruebas locales
const ADMIN_EMAILS = [
    'dansaaf26@gmail.com',
    'saavedrajesusandrey@gmail.com',
    'sfjoyeriaofficial@gmail.com',
    'jessicajuliethsaavedra@hotmail.com'
];
const GOOGLE_CLIENT_ID = ''; // opcional: pega aquí tu Client ID para Google real
let loupeScale = 2.2;

// ===== PRECIOS EDITABLES =====
// Los precios base SIEMPRE son los COP de cada pieza en index.html
// (atributo data-price de cada tarjeta, por ejemplo data-price="21900").
// El valor en USD se calcula con la tasa real del día y se actualiza solo,
// así nunca se queda viejo ni la tienda pierde cuando el dólar baja.
const SF_PRICING = {
    usdRate: 3500,                    // tasa de respaldo solo si no hay internet
    usdRateLive: true,                // false = usar siempre usdRate (sin conexión)
    usdRateTtlMs: 3 * 60 * 60 * 1000, // revisa la tasa cada 3 horas
    usdRateCacheKey: 'sf_usd_rate_v1',
    currency: 'COP',                  // moneda inicial: 'COP' o 'USD'
    storageKey: 'sf_currency_v1'      // recuerda la elección del visitante
};
window.SF_PRICING = SF_PRICING;
let currentProductPrice = 0;


// 0. PRELOADER RÁPIDO (~1s)
(function initFastPreloader() {
    const preloader = document.getElementById('preloader');
    const barFill = document.getElementById('preloaderBarFill');
    const percentLabel = document.getElementById('preloaderPercent');
    const statusText = document.getElementById('preloaderStatus');
    if (!preloader || window.__sfPre) return; // el cargador ya lo maneja index.html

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

// TEMA: SIEMPRE CLARO. Se quitó el cambio claro/oscuro a petición del usuario.
// El fondo navideño animado (nieve y cintas tejidas) sigue en initSky().

function initSky() {
    const root = document.documentElement;
    // Tema fijo en claro: borra cualquier preferencia vieja que lo dejara en oscuro
    root.setAttribute('data-theme', 'light');
    root.setAttribute('data-phase', 'day');
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', '#FAF6F0');
    try { localStorage.removeItem('sf_joyeria_theme_v1'); } catch (_) {}

    const canvas = document.getElementById('christmasCanvas');
    const stage = document.getElementById('sky');
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let particles = [];

    const buildParticles = () => {
        const count = width < 640 ? 22 : 36;
        particles = Array.from({ length: count }, (_, i) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: i % 4 === 0 ? 1.8 + Math.random() * 1.4 : 0.9 + Math.random() * 1.1,
            vy: 0.22 + Math.random() * 0.42,
            vx: (Math.random() - 0.5) * 0.25,
            phase: Math.random() * Math.PI * 2,
            isGold: i % 3 === 0,
            alpha: i % 3 === 0 ? 0.25 + Math.random() * 0.28 : 0.18 + Math.random() * 0.25
        }));
    };

    const resize = () => {
        const rect = stage.getBoundingClientRect();
        width = Math.max(320, rect.width || window.innerWidth);
        height = Math.max(320, rect.height || 520);
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildParticles();
    };

    const drawWovenBraceletStrand = (time, yRatio, amp, freq, speed, cordColor, alpha) => {
        const baseY = height * yRatio;
        const step = width < 640 ? 18 : 22;
        ctx.save();
        ctx.globalAlpha = alpha;

        for (let strand = -1; strand <= 1; strand += 2) {
            ctx.beginPath();
            for (let x = -20; x <= width + 20; x += 12) {
                const wave = Math.sin(x * freq + time * speed) * amp;
                const braid = Math.sin(x * 0.055 + time * speed * 1.6 + (strand > 0 ? Math.PI : 0)) * 3.2;
                const y = baseY + wave + braid;
                if (x === -20) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = cordColor;
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }

        for (let x = 24; x < width; x += step * 3) {
            const wave = Math.sin(x * freq + time * speed) * amp;
            const y = baseY + wave;
            const shimmer = 0.55 + 0.45 * Math.sin(time * 1.8 + x * 0.03);
            ctx.beginPath();
            ctx.arc(x, y, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(240, 195, 116, ${0.42 + shimmer * 0.38})`;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x - 0.8, y - 0.8, 0.9, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 248, 225, 0.75)';
            ctx.fill();
        }
        ctx.restore();
    };

    const drawFrame = (now) => {
        const t = now * 0.001;
        ctx.clearRect(0, 0, width, height);

        drawWovenBraceletStrand(t, 0.24, 14, 0.0055, 0.42, 'rgba(221, 168, 83, 0.55)', 0.24);
        drawWovenBraceletStrand(t, 0.52, 18, 0.0045, -0.35, 'rgba(182, 134, 62, 0.5)', 0.20);
        drawWovenBraceletStrand(t, 0.78, 12, 0.006, 0.30, 'rgba(230, 197, 139, 0.48)', 0.18);

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (!reducedMotion) {
                p.y += p.vy;
                p.x += p.vx + Math.sin(t * 0.9 + p.phase) * 0.18;
                if (p.y > height + 8) { p.y = -8; p.x = Math.random() * width; }
                if (p.x > width + 8) p.x = -8;
                if (p.x < -8) p.x = width + 8;
            }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.isGold
                ? `rgba(246, 213, 142, ${p.alpha})`
                : `rgba(255, 250, 242, ${p.alpha})`;
            ctx.fill();
        }

        if (!reducedMotion && isVisible && !document.hidden) {
            rafId = requestAnimationFrame(drawFrame);
        }
    };

    const start = () => {
        if (rafId) cancelAnimationFrame(rafId);
        if (reducedMotion) {
            drawFrame(0);
            return;
        }
        if (isVisible && !document.hidden) {
            rafId = requestAnimationFrame(drawFrame);
        }
    };

    const stop = () => {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    };

    resize();
    start();

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            resize();
            if (reducedMotion) drawFrame(0);
        }, 150);
    }, { passive: true });

    if ('IntersectionObserver' in window && stage.parentElement) {
        new IntersectionObserver((entries) => {
            isVisible = entries[0].isIntersecting;
            if (isVisible && !document.hidden) start();
            else stop();
        }, { threshold: 0.05 }).observe(stage.parentElement);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else if (isVisible) start();
    });
}

// TOAST
let toastTimer;
function showToast(msg) {
    const toast = document.getElementById('globalToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), msg.length > 60 ? 3600 : 2400);
}

const MODAL_EXIT_MS = 180;
function openModalElement(modal) {
    if (!modal) return;
    clearTimeout(modal._closeTimer);
    modal.style.display = 'flex';
    modal.classList.remove('is-closing');
    void modal.offsetWidth;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('no-scroll');
}
function closeModalElement(modal) {
    if (!modal || modal.style.display === 'none') return;
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    clearTimeout(modal._closeTimer);
    modal._closeTimer = setTimeout(() => {
        modal.style.display = 'none';
        modal.classList.remove('is-closing');
        if (!document.querySelector('.modal.is-open')) {
            document.body.classList.remove('no-scroll');
        }
    }, MODAL_EXIT_MS);
}

function slugify(text) {
    return (text || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// ===== MONEDA: COP fijo y USD con la tasa real del día =====
const USD_RATE_ENDPOINTS = [
    { url: 'https://open.er-api.com/v6/latest/USD', pick: d => d && d.rates && d.rates.COP },
    { url: 'https://api.exchangerate-api.com/v4/latest/USD', pick: d => d && d.rates && d.rates.COP },
    { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json', pick: d => d && d.usd && d.usd.cop }
];
let usdRateRequest = null;

function getSavedCurrency() {
    try {
        const saved = localStorage.getItem(SF_PRICING.storageKey);
        return saved === 'USD' ? 'USD' : 'COP';
    } catch (e) {
        return SF_PRICING.currency === 'USD' ? 'USD' : 'COP';
    }
}

function isValidUsdRate(rate) {
    return Number.isFinite(rate) && rate >= 1500 && rate <= 8000;
}

function readUsdRateCache() {
    try {
        const cached = JSON.parse(localStorage.getItem(SF_PRICING.usdRateCacheKey) || 'null');
        if (cached && isValidUsdRate(Number(cached.rate)) && Number(cached.at) > 0) {
            return { rate: Number(cached.rate), at: Number(cached.at) };
        }
    } catch (e) {}
    return null;
}

function saveUsdRateCache(rate) {
    try {
        localStorage.setItem(SF_PRICING.usdRateCacheKey, JSON.stringify({ rate, at: Date.now() }));
    } catch (e) {}
}

function applyUsdRate(rate, at) {
    if (!isValidUsdRate(rate)) return;
    SF_PRICING.usdRate = rate;
    SF_PRICING.usdRateUpdated = at || Date.now();
    renderPrices();
}

function rateAgeLabel(at) {
    if (!at) return 'tasa de respaldo';
    const hours = (Date.now() - at) / 3600000;
    if (hours < 1) return 'actualizada hace menos de 1 h';
    if (hours < 24) return `actualizada hace ${Math.round(hours)} h`;
    return `actualizada hace ${Math.round(hours / 24)} d`;
}

function formatCOP(value) {
    return '$' + Math.round(Number(value) || 0).toLocaleString('es-CO');
}

function formatUSD(value) {
    const usd = Math.ceil((Number(value) || 0) / SF_PRICING.usdRate - 1e-9);
    return 'US$' + usd.toLocaleString('en-US');
}

function formatMoney(value, currency = SF_PRICING.currency) {
    return currency === 'USD' ? formatUSD(value) : formatCOP(value);
}

function paintRateNote() {
    const rateNote = document.getElementById('rateNote');
    if (!rateNote) return;
    const rate = formatCOP(SF_PRICING.usdRate);
    const fresh = rateAgeLabel(SF_PRICING.usdRateUpdated);
    if (!SF_PRICING.usdRateLive) {
        rateNote.textContent = `Precios fijos en COP · USD con tasa configurada: US$1 = ${rate} COP`;
    } else if (SF_PRICING.currency === 'USD') {
        rateNote.textContent = `Tasa del día: US$1 = ${rate} COP (${fresh}) · USD redondeado al dólar`;
    } else {
        rateNote.textContent = `Precios fijos en COP · USD: US$1 = ${rate} COP (${fresh})`;
    }
}

function renderPrices() {
    const currency = SF_PRICING.currency;
    document.querySelectorAll('[data-cop]').forEach(el => {
        const cop = Number(el.getAttribute('data-cop'));
        if (!Number.isFinite(cop) || cop <= 0) return;
        el.textContent = formatMoney(cop, currency);
    });
    document.querySelectorAll('.price-code').forEach(el => { el.textContent = currency; });
    document.querySelectorAll('.currency-btn').forEach(btn => {
        const on = btn.getAttribute('data-currency') === currency;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    paintRateNote();
    if (currentProductPrice) updateModalWhatsAppLink();
}

function setCurrency(currency) {
    SF_PRICING.currency = currency === 'USD' ? 'USD' : 'COP';
    try { localStorage.setItem(SF_PRICING.storageKey, SF_PRICING.currency); } catch (e) {}
    renderPrices();
}

async function fetchUsdRate(options) {
    const manual = !!(options && options.manual);
    if (!SF_PRICING.usdRateLive) {
        if (manual) showToast('La tasa automática está desactivada en SF_PRICING.');
        return false;
    }
    if (navigator.onLine === false) {
        if (manual) showToast('Sin internet. Mostramos la última tasa guardada.');
        return false;
    }
    if (usdRateRequest) return usdRateRequest;

    usdRateRequest = (async () => {
        for (const endpoint of USD_RATE_ENDPOINTS) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 8000);
                const res = await fetch(endpoint.url, { signal: controller.signal, cache: 'no-store' });
                clearTimeout(timeout);
                if (!res.ok) continue;
                const data = await res.json();
                const rate = Number(endpoint.pick(data));
                if (!isValidUsdRate(rate)) continue;
                saveUsdRateCache(rate);
                applyUsdRate(rate, Date.now());
                if (manual) showToast(`Tasa actualizada: US$1 = ${formatCOP(rate)} COP`);
                return true;
            } catch (e) {}
        }
        if (manual) showToast('No pudimos actualizar la tasa. Mostramos la última guardada.');
        return false;
    })();

    try {
        return await usdRateRequest;
    } finally {
        usdRateRequest = null;
    }
}

function initCurrency() {
    SF_PRICING.currency = getSavedCurrency();

    const cachedRate = readUsdRateCache();
    if (cachedRate) applyUsdRate(cachedRate.rate, cachedRate.at);

    document.querySelectorAll('.currency-btn').forEach(btn => {
        btn.addEventListener('click', () => setCurrency(btn.getAttribute('data-currency')));
    });

    const refreshBtn = document.getElementById('rateRefresh');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.classList.add('is-loading');
            refreshBtn.disabled = true;
            await fetchUsdRate({ manual: true });
            refreshBtn.classList.remove('is-loading');
            refreshBtn.disabled = false;
        });
    }

    renderPrices();

    if (!cachedRate || Date.now() - cachedRate.at > SF_PRICING.usdRateTtlMs) fetchUsdRate();

    setInterval(() => {
        if (document.hidden) return;
        const at = SF_PRICING.usdRateUpdated || 0;
        if (Date.now() - at > SF_PRICING.usdRateTtlMs) fetchUsdRate();
    }, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        const at = SF_PRICING.usdRateUpdated || 0;
        if (Date.now() - at > SF_PRICING.usdRateTtlMs) fetchUsdRate();
    });
    window.addEventListener('online', () => fetchUsdRate());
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

// 6. INVENTARIO POR PRODUCTO (37 PIEZAS)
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
    showToast('Dejamos el stock como estaba al inicio.');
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

    // El carrusel "lo más pedido" muestra la misma disponibilidad, pero no suma al inventario
    if (typeof window.__sfSyncBsStock === 'function') window.__sfSyncBsStock();
}

// 7. CARRITO DE COMPRAS & PEDIDO POR WHATSAPP
const CART_STORAGE_KEY = 'sf_joyeria_carrito_v1';
let cartItems = loadCartFromStorage();

function loadCartFromStorage() {
    try {
        const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
        if (Array.isArray(raw)) {
            return raw.filter(item => item && typeof item.slug === 'string' && Number(item.qty) > 0)
                      .map(item => ({ slug: item.slug, qty: Math.min(99, Math.floor(Number(item.qty))) }));
        }
    } catch (_) {}
    return [];
}

function getCartProductData(slug) {
    const card = document.querySelector(`.card-producto[data-slug="${CSS.escape(slug)}"]`);
    if (!card) return null;
    const title = card.dataset.title || card.querySelector('h3')?.textContent?.trim() || 'Pieza SF Joyería';
    const price = Number(card.dataset.price || 0);
    const img = card.querySelector('img')?.getAttribute('src') || 'logo.jpg';
    return { slug, title, price, img };
}

function getCartTotalCount() {
    return cartItems.reduce((sum, item) => sum + item.qty, 0);
}

function getCartTotalAmount() {
    return cartItems.reduce((sum, item) => {
        const p = getCartProductData(item.slug);
        return sum + (p ? p.price * item.qty : 0);
    }, 0);
}

function getCartItemQty(slug) {
    const found = cartItems.find(item => item.slug === slug);
    return found ? found.qty : 0;
}

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (_) {}
    updateCartUI();
    if (typeof syncAccountCart === 'function') syncAccountCart();
}

function updateCartUI() {
    const count = getCartTotalCount();
    const total = getCartTotalAmount();

    const navCount = document.getElementById('cartNavCount');
    const navBtn = document.getElementById('cartNavBtn');
    const filterCount = document.getElementById('filterCartCount');
    const dockCount = document.getElementById('dockCartCount');
    const dockTotal = document.getElementById('dockCartTotal');
    const cartDock = document.getElementById('cartDock');

    if (navCount) {
        const prev = navCount.textContent;
        navCount.textContent = count;
        navCount.classList.toggle('is-empty', count === 0);
        // Rebote Material cuando cambia el número (estilo Google)
        if (prev !== String(count) && count > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            navCount.classList.remove('bump');
            void navCount.offsetWidth;
            navCount.classList.add('bump');
        }
    }
    if (navBtn) {
        navBtn.setAttribute('aria-label', `Abrir carrito: ${count} ${count === 1 ? 'pieza' : 'piezas'}`);
    }
    if (filterCount) filterCount.textContent = count;
    if (dockCount) dockCount.textContent = count;
    if (dockTotal) dockTotal.textContent = formatMoney(total);
    if (cartDock) cartDock.classList.toggle('visible', count > 0);

    document.querySelectorAll('.card-producto, .bs-card').forEach(card => {
        const slug = card.dataset.slug;
        const btn = card.querySelector('.card-cart-btn');
        if (!btn) return;
        const qty = getCartItemQty(slug);
        btn.classList.toggle('in-cart', qty > 0);
        btn.setAttribute('aria-label', qty > 0
            ? `Quitar ${card.dataset.title} del carrito (${qty})`
            : `Agregar ${card.dataset.title} al carrito`);
        btn.title = qty > 0 ? 'Toca otra vez para quitarla del carrito' : 'Agregar al carrito';
        btn.innerHTML = qty > 0
            ? `<i class="fas fa-shopping-bag"></i><span class="cart-btn-qty">${qty}</span>`
            : `<i class="fas fa-cart-plus"></i>`;
    });

    syncModalCartButton();
    renderCartModal();
}

function addToCart(slug, qty = 1) {
    if (!slug) return;
    const product = getCartProductData(slug);
    if (!product) return;
    const existing = cartItems.find(item => item.slug === slug);
    if (existing) {
        existing.qty = Math.min(99, existing.qty + qty);
    } else {
        cartItems.push({ slug, qty });
    }
    saveCart();
    showToast(`Agregado al carrito: ${product.title}`);
}

function toggleCartItem(slug) {
    if (!slug) return;
    const product = getCartProductData(slug);
    if (!product) return;
    if (getCartItemQty(slug) > 0) {
        removeFromCart(slug);
        showToast(`Quitado del carrito: ${product.title}`);
    } else {
        addToCart(slug, 1);
    }
}

function updateCartItemQty(slug, delta) {
    const idx = cartItems.findIndex(item => item.slug === slug);
    if (idx === -1) return;
    const nextQty = cartItems[idx].qty + delta;
    if (nextQty <= 0) {
        cartItems.splice(idx, 1);
    } else {
        cartItems[idx].qty = Math.min(99, nextQty);
    }
    saveCart();
}

function removeFromCart(slug) {
    cartItems = cartItems.filter(item => item.slug !== slug);
    saveCart();
}

function clearCart() {
    if (!cartItems.length) return;
    cartItems = [];
    saveCart();
    showToast('Carrito vaciado');
}

function openCart() {
    const modal = document.getElementById('cartModal');
    if (!modal) return;
    closeMobileMenu();
    renderCartModal();
    openModalElement(modal);
}

function closeCart() {
    const modal = document.getElementById('cartModal');
    if (modal) closeModalElement(modal);
}

function renderCartModal() {
    const listEl = document.getElementById('cartItemsList');
    const emptyEl = document.getElementById('cartEmptyState');
    const footerEl = document.getElementById('cartModalFooter');
    const clearBtn = document.getElementById('cartClearBtn');
    const footerCount = document.getElementById('cartFooterCount');
    const totalEl = document.getElementById('cartTotalAmount');
    if (!listEl) return;

    const validItems = cartItems.filter(item => getCartProductData(item.slug));
    if (validItems.length !== cartItems.length) {
        cartItems = validItems;
    }

    const totalCount = getCartTotalCount();
    const totalAmount = getCartTotalAmount();

    if (emptyEl) emptyEl.style.display = validItems.length ? 'none' : 'flex';
    if (footerEl) footerEl.hidden = validItems.length === 0;
    if (clearBtn) clearBtn.hidden = validItems.length === 0;
    if (footerCount) footerCount.textContent = `${totalCount} ${totalCount === 1 ? 'pieza' : 'piezas'}`;
    if (totalEl) totalEl.textContent = formatMoney(totalAmount);

    if (!validItems.length) {
        listEl.innerHTML = '';
        return;
    }

    listEl.innerHTML = validItems.map(item => {
        const p = getCartProductData(item.slug);
        const subtotal = p.price * item.qty;
        const safeSlug = p.slug.replace(/'/g, "\\'");
        return `
            <div class="cart-item-row">
                <img src="${escapeHTML(p.img)}" alt="${escapeHTML(p.title)}" class="cart-item-img" loading="lazy">
                <div class="cart-item-meta">
                    <strong>${escapeHTML(p.title)}</strong>
                    <span>${p.price ? formatMoney(subtotal) : 'Consultar precio'}</span>
                </div>
                <div class="cart-item-actions">
                    <div class="cart-qty-ctrl" aria-label="Cantidad">
                        <button type="button" onclick="updateCartItemQty('${safeSlug}', -1)" aria-label="Disminuir cantidad">−</button>
                        <span>${item.qty}</span>
                        <button type="button" onclick="updateCartItemQty('${safeSlug}', 1)" aria-label="Aumentar cantidad">+</button>
                    </div>
                    <button type="button" class="cart-remove-btn" onclick="removeFromCart('${safeSlug}')" aria-label="Quitar del carrito">
                        <i class="fas fa-xmark"></i>
                    </button>
                </div>
            </div>`;
    }).join('');
}

function sendCartToWhatsApp() {
    if (!cartItems.length) {
        showToast('Agrega al menos una pieza al carrito primero.');
        return;
    }
    const lines = [];
    let total = 0;
    cartItems.forEach(item => {
        const p = getCartProductData(item.slug);
        if (!p) return;
        const sub = p.price * item.qty;
        total += sub;
        const priceStr = p.price ? ` — ${formatMoney(sub)}` : '';
        lines.push(`• ${item.qty}x ${p.title}${priceStr}`);
    });
    if (!lines.length) return;

    const totalLine = total > 0 ? `\n\nTotal estimado: ${formatMoney(total)} (${SF_PRICING.currency})` : '';
    const text = `Hola SF Joyería! Quiero preguntar por los siguientes productos de mi carrito:\n\n${lines.join('\n')}${totalLine}\n\n¿Me confirmas disponibilidad y envío?`;
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function initProductCardsEnhancements() {
    document.querySelectorAll('.card-producto').forEach((card, idx) => {
        const title = card.querySelector('h3')?.textContent?.trim() || `Pieza ${idx + 1}`;
        const catEl = card.querySelector('.categoria');
        const slug = card.dataset.slug || `${slugify(title)}-${idx + 1}`;
        card.dataset.slug = slug;
        card.dataset.title = title;
        card.dataset.index = String(idx);

        if (catEl && !card.querySelector('.card-meta-row')) {
            const row = document.createElement('div');
            row.className = 'card-meta-row';
            catEl.replaceWith(row);
            row.appendChild(catEl);
        }

        const cop = Number(card.dataset.price || 0);
        if (cop > 0 && !card.querySelector('.card-price-row')) {
            const priceRow = document.createElement('div');
            priceRow.className = 'card-price-row';
            priceRow.innerHTML = `<strong class="card-price" data-cop="${cop}"></strong><span class="price-code">COP</span>`;
            const info = card.querySelector('.card-info');
            const cta = card.querySelector('.card-cta');
            if (info && cta) info.insertBefore(priceRow, cta);
            else if (info) info.appendChild(priceRow);
        }

        const imgBox = card.querySelector('.img-box');
        if (imgBox && !imgBox.querySelector('.card-cart-btn')) {
            const cartBtn = document.createElement('button');
            cartBtn.type = 'button';
            cartBtn.className = 'card-cart-btn';
            cartBtn.setAttribute('aria-label', `Agregar ${title} al carrito`);
            cartBtn.innerHTML = '<i class="fas fa-cart-plus"></i>';
            cartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleCartItem(slug);
            });
            imgBox.appendChild(cartBtn);
        }
    });

    renderPrices();
    syncInventoryBadges();
    updateCartUI();
}

// 8. FILTROS, STOCK Y BUSCADOR
const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
const productCards = document.querySelectorAll('.card-producto');
const searchInput = document.getElementById('catalogSearch');
const stockFilterSelect = document.getElementById('stockFilterSelect');
const priceFilterSelect = document.getElementById('priceFilterSelect');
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
    const priceRange = priceFilterSelect ? priceFilterSelect.value : 'all';
    let visibleCount = 0;

    updateClearButton();

    productCards.forEach((card, idx) => {
        const cardCategory = normalizeText(card.getAttribute('data-category'));
        const cardText = normalizeText(card.innerText);
        const stock = getProductStock(card.dataset.slug, idx);

        const matchesCategory =
            activeCategory === 'all' || cardCategory === activeCategory;
        const matchesQuery = !query || cardText.includes(query);
        const matchesStock =
            stockFilter === 'all' ||
            (stockFilter === 'in-stock' && stock > 0) ||
            (stockFilter === 'low-stock' && stock > 0 && stock <= 3);
        // Precio: rango "min-max" (max vacío = sin tope)
        const matchesPrice = (() => {
            if (priceRange === 'all') return true;
            const parts = priceRange.split('-');
            const min = Number(parts[0]) || 0;
            const max = parts[1] ? Number(parts[1]) : Infinity;
            const price = Number(card.dataset.price) || 0;
            return price >= min && price <= max;
        })();

        if (matchesCategory && matchesQuery && matchesStock && matchesPrice) {
            const wasHidden = card.style.display === 'none';
            card.style.display = 'flex';
            // Cascada Material: al (re)mostrar, la tarjeta entra escalonada por fila
            if (wasHidden || !card.classList.contains('active')) {
                card.style.setProperty('--reveal-delay', ((visibleCount % 4) * 70) + 'ms');
                if (wasHidden && card.classList.contains('active')) {
                    card.classList.remove('active');
                    void card.offsetWidth; // reinicia la transición
                }
                card.classList.add('active');
            }
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });

    if (resultsCount) {
        resultsCount.textContent = visibleCount === 1
            ? '1 pieza'
            : `${visibleCount} piezas`;
    }

    if (emptyCatalog) {
        emptyCatalog.style.display = visibleCount === 0 ? 'block' : 'none';
        if (emptyCatalogMsg) {
            emptyCatalogMsg.textContent = 'No hay piezas con ese filtro. Prueba con otra palabra o mira todo el catálogo.';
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
if (priceFilterSelect) priceFilterSelect.addEventListener('change', filterAndSearchCatalog);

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
    if (priceFilterSelect) priceFilterSelect.value = 'all';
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
    const priceLine = currentProductPrice
        ? ` Precio de referencia: ${formatMoney(currentProductPrice)} (${SF_PRICING.currency}).`
        : '';
    const message = encodeURIComponent(`Hola SF Joyería! Me interesa: ${currentProductTitle}.${priceLine} ¿Me confirmas disponibilidad?`);
    waBtn.href = `https://wa.me/${WA_NUMBER}?text=${message}`;
}

function syncModalCartButton() {
    const modalCartBtn = document.getElementById('modalCartBtn');
    if (!modalCartBtn) return;
    if (!currentProductSlug) {
        modalCartBtn.style.display = 'none';
        return;
    }
    modalCartBtn.style.display = 'inline-flex';
    const qty = getCartItemQty(currentProductSlug);
    modalCartBtn.classList.toggle('in-cart', qty > 0);
    modalCartBtn.innerHTML = qty > 0
        ? `<i class="fas fa-circle-minus"></i> <span>Quitar del carrito (${qty})</span>`
        : '<i class="fas fa-shopping-bag"></i> <span>Agregar al carrito</span>';
    modalCartBtn.setAttribute('aria-label', qty > 0
        ? `Quitar ${currentProductTitle} del carrito (${qty})`
        : `Agregar ${currentProductTitle} al carrito`);
}

function addCurrentProductToCart() {
    if (!currentProductSlug) return;
    toggleCartItem(currentProductSlug);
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
    currentProductPrice = matchedCard ? Number(matchedCard.dataset.price || 0) : 0;

    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalDesc').innerText = desc;
    const modalPriceRow = document.getElementById('modalPriceRow');
    const modalPrice = document.getElementById('modalPrice');
    if (modalPriceRow) modalPriceRow.hidden = !currentProductPrice;
    if (modalPrice) {
        modalPrice.dataset.cop = currentProductPrice || '';
        modalPrice.textContent = currentProductPrice ? formatMoney(currentProductPrice) : '';
    }
    modalImg.src = imgSrc;
    updateLoupeImageSource(imgSrc);
    loupeScale = 2.2;
    setLoupeState(false);
    setModalZoom(1, 0, 0);
    syncModalCartButton();
    syncModalStockUI(currentProductSlug, matchedIdx);
    updateModalWhatsAppLink();

    if (currentProductSlug && window.history?.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set('pieza', currentProductSlug);
        window.history.replaceState({}, '', url.toString());
    }

    openModalElement(modal);
    if (modalContent) modalContent.scrollTop = 0;
}

function closeModal() {
    const modal = document.getElementById('productModal');
    closeModalElement(modal);
    setLoupeState(false);
    setModalZoom(1, 0, 0);
    currentProductPrice = 0;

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
const ADMIN_AUTH_KEY = 'sf_joyeria_admin_auth_v1';
const ADMIN_SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const BANNED_KEY = 'sf_joyeria_banned_v1';
const ACCOUNTS_IMPORTED_KEY = 'sf_joyeria_accounts_imported_v1';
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

function saveAdminAuth(auth) {
    try { localStorage.setItem(ADMIN_AUTH_KEY, JSON.stringify(auth)); } catch (_) {}
    try { sessionStorage.removeItem(ADMIN_KEY_SESSION); } catch (_) {}
}

function clearAdminAuth() {
    try { localStorage.removeItem(ADMIN_AUTH_KEY); } catch (_) {}
    try { sessionStorage.removeItem(ADMIN_KEY_SESSION); } catch (_) {}
}

function loadAdminAuth() {
    let auth = null;
    try { auth = JSON.parse(localStorage.getItem(ADMIN_AUTH_KEY) || 'null'); } catch (_) {}
    if (auth && auth.value && (!auth.exp || Number(auth.exp) > Date.now())) return auth;
    if (auth) {
        try { localStorage.removeItem(ADMIN_AUTH_KEY); } catch (_) {}
    }

    let legacy = null;
    try { legacy = sessionStorage.getItem(ADMIN_KEY_SESSION); } catch (_) {}
    if (legacy && legacy !== '__google__') {
        const migrated = {
            kind: 'key',
            value: legacy,
            email: currentUser?.email || '',
            exp: Date.now() + ADMIN_SESSION_MS
        };
        saveAdminAuth(migrated);
        return migrated;
    }
    return null;
}

function getAdminAuth() {
    const auth = loadAdminAuth();
    if (!auth) return null;
    if (auth.exp && Number(auth.exp) <= Date.now()) {
        clearAdminAuth();
        return null;
    }
    return auth;
}

function demoteAdminSession() {
    clearAdminAuth();
    if (currentUser?.role === 'admin') {
        currentUser.role = 'cliente';
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser)); } catch (_) {}
    }
    renderAuthUI();
}

function isAdminUser() {
    return !!(
        currentUser &&
        currentUser.role === 'admin' &&
        isAdminEmail(currentUser.email) &&
        (IS_DEV || getAdminAuth())
    );
}
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

async function apiCall(path, body, adminAuth) {
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (adminAuth) {
            if (typeof adminAuth === 'string') {
                headers['x-admin-key'] = adminAuth;
            } else if (adminAuth.kind === 'token') {
                headers['x-admin-token'] = adminAuth.value;
            } else if (adminAuth.kind === 'key') {
                headers['x-admin-key'] = adminAuth.value;
            }
        }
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
        cart: prev?.cart || cartItems
    };
    accounts[email] = record;
    saveLocalAccounts(accounts);

    const remote = await apiCall('/api/accounts', { action: 'upsert', account: record });
    const remoteCart = remote?.status === 200 && Array.isArray(remote.data?.cart) ? remote.data.cart : record.cart;
    if (Array.isArray(remoteCart)) {
        remoteCart.forEach(item => {
            if (item?.slug && Number(item.qty) > 0 && !cartItems.some(c => c.slug === item.slug)) {
                cartItems.push({ slug: item.slug, qty: Math.min(99, Math.floor(Number(item.qty))) });
            }
        });
        saveCart();
    }
    return record;
}

let cartSyncTimer;
function syncAccountCart() {
    if (!currentUser?.email) return;
    clearTimeout(cartSyncTimer);
    cartSyncTimer = setTimeout(() => {
        const email = currentUser.email.toLowerCase();
        const accounts = loadLocalAccounts();
        if (!accounts[email]) return;
        accounts[email].cart = cartItems;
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
    if (title) title.textContent = step === 'providers' ? 'Entra a tu cuenta'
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
        ok = key.length >= 4;
    } else {
        setAuthError('authAdminError', 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo otra vez.');
        return;
    }

    if (!ok) {
        setAuthError('authAdminError', 'La clave no coincide. Inténtalo de nuevo.');
        return;
    }

    if (remote?.status === 200 && remote.data?.ok) {
        saveAdminAuth({
            kind: remote.data.token ? 'token' : 'key',
            value: remote.data.token || key,
            email: pendingAuth.email,
            exp: Number(remote.data.expiresAt) || Date.now() + ADMIN_SESSION_MS
        });
    } else {
        saveAdminAuth({
            kind: 'key',
            value: key,
            email: pendingAuth.email,
            exp: Date.now() + ADMIN_SESSION_MS
        });
    }
    if (keyInput) keyInput.value = '';
    await completeLogin(pendingAuth.provider, pendingAuth.email, pendingAuth.name, 'admin');
    openAdminModal();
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
    showToast(role === 'admin' ? 'Listo. Entraste como administrador.' : `Entraste como ${email}`);
    if (role === 'admin') {
        showAuthStep('providers');
    } else {
        closeAuthModal();
    }
}

function startRealGoogleLogin() {
    const run = () => {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: async (resp) => {
                const check = await apiCall('/api/accounts', { action: 'google', credential: resp.credential });
                if (check?.status === 200 && check.data?.email) {
                    const { email, name, isAdmin, token, expiresAt } = check.data;
                    pendingAuth = { provider: 'Google', email, name };
                    if (isAdmin && token) {
                        saveAdminAuth({
                            kind: 'token',
                            value: token,
                            email,
                            exp: Number(expiresAt) || Date.now() + ADMIN_SESSION_MS
                        });
                    }
                    await completeLogin('Google', email, name, isAdmin ? 'admin' : 'cliente');
                    if (isAdmin && isAdminUser()) openAdminModal();
                } else {
                    showToast('No pudimos verificar tu cuenta de Google. Prueba con tu correo.');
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

    if (currentUser && currentUser.role === 'admin' && !isAdminEmail(currentUser.email)) {
        currentUser.role = 'cliente';
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser)); } catch (_) {}
    }

    if (currentUser) {
        const firstName = (currentUser.name || 'Cuenta').split(' ')[0];
        if (labelEl) labelEl.textContent = firstName;
        if (triggerBtn) {
            triggerBtn.classList.add('active-session');
            triggerBtn.classList.toggle('is-admin', admin);
            triggerBtn.setAttribute('aria-label', `Cuenta de ${firstName}: abrir menú`);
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
        if (triggerBtn) {
            triggerBtn.classList.remove('active-session', 'is-admin');
            triggerBtn.setAttribute('aria-label', 'Cuenta: iniciar sesión');
        }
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
    clearAdminAuth();
    closeAdminModal();
    renderAuthUI();
    showToast('Cerraste sesión.');
}

function openAuthModal() {
    closeMobileMenu();
    renderAuthUI();
    openModalElement(document.getElementById('authModal'));
}

function closeAuthModal() {
    closeModalElement(document.getElementById('authModal'));
}

// 11. PANEL DE ADMINISTRADORES (solo con cuenta admin)
function openAdminModal() {
    if (!isAdminUser()) {
        showToast('Entra con una cuenta de administrador para abrir el panel.');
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
    refreshReports(true);
    openModalElement(modal);
}

function closeAdminModal() {
    closeModalElement(document.getElementById('adminModal'));
}

function switchAdminTab(tab) {
    document.querySelectorAll('.admin-tab').forEach(b => {
        const active = b.dataset.tab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
    });
    ['Inventario', 'Clientes', 'Reportes'].forEach(name => {
        const pane = document.getElementById(`adminPane${name}`);
        if (pane) pane.hidden = name.toLowerCase() !== tab;
    });
    if (tab === 'clientes') refreshClients(true);
    if (tab === 'reportes') refreshReports(true);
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

let clientsCache = [];

function setButtonBusy(btn, busy) {
    if (!btn) return;
    btn.classList.toggle('is-loading', !!busy);
    btn.disabled = !!busy;
    if (busy) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
}

async function refreshClients(silent, btn) {
    const note = document.getElementById('clientsSourceNote');
    const local = Object.values(loadLocalAccounts()).filter(a => !isAdminEmail(a.email));
    const auth = getAdminAuth();
    let accounts = local;
    let remoteOk = false;
    let importedCount = 0;
    let source = 'Mostrando los clientes guardados en este dispositivo.';

    setButtonBusy(btn, true);
    try {
        if (!auth) {
            source = 'Inicia sesión como administrador para cargar la lista compartida.';
        } else {
            const remote = await apiCall('/api/accounts', { action: 'list' }, auth);
            if (remote?.status === 200 && Array.isArray(remote.data?.accounts)) {
                accounts = remote.data.accounts.filter(a => !isAdminEmail(a.email));
                remoteOk = true;

                let alreadyImported = true;
                try { alreadyImported = !!localStorage.getItem(ACCOUNTS_IMPORTED_KEY); } catch (_) {}
                if (!alreadyImported) {
                    const remoteEmails = new Set(accounts.map(a => a.email));
                    const localOnly = local.filter(a => !remoteEmails.has(a.email));
                    if (localOnly.length) {
                        const imported = await apiCall('/api/accounts', { action: 'import', accounts: localOnly }, auth);
                        if (imported?.status === 200) {
                            importedCount = Number(imported.data?.added) || 0;
                            accounts = accounts.concat(localOnly.map(a => ({ ...a, role: 'cliente', banned: false })));
                            try { localStorage.setItem(ACCOUNTS_IMPORTED_KEY, '1'); } catch (_) {}
                        }
                    } else {
                        try { localStorage.setItem(ACCOUNTS_IMPORTED_KEY, '1'); } catch (_) {}
                    }
                }

                source = accounts.length === 1
                    ? '1 cliente en la base de datos compartida.'
                    : `${accounts.length} clientes en la base de datos compartida.`;
            } else if (remote?.status === 401 || remote?.status === 403) {
                demoteAdminSession();
                source = 'Tu acceso de administrador venció. Vuelve a entrar para cargar la lista compartida. Mientras tanto, ves lo guardado en este dispositivo.';
                if (!silent) showToast('Tu acceso venció. Vuelve a entrar como administrador.');
            } else if (remote?.status === 501) {
                source = 'La base de datos compartida no está configurada en el servidor. Te mostramos lo guardado en este dispositivo.';
            } else {
                source = 'No pudimos conectar con la base de datos. Te mostramos lo guardado en este dispositivo.';
            }
        }

        const bannedLocal = loadBanned();
        accounts.forEach(a => { a.banned = a.banned || bannedLocal.includes(a.email); });
        clientsCache = accounts
            .slice()
            .sort((a, b) => String(b.lastLogin || '').localeCompare(String(a.lastLogin || '')));
        if (note) note.textContent = source;
        renderClients();
        if (!silent) {
            showToast(
                remoteOk
                    ? importedCount
                        ? `Lista al día. Subimos ${importedCount} ${importedCount === 1 ? 'cliente que faltaba' : 'clientes que faltaban'}.`
                        : 'Lista de clientes al día'
                    : 'No se pudo actualizar la lista compartida'
            );
        }
    } finally {
        setButtonBusy(btn, false);
    }
}

function formatClientDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderClients() {
    const list = document.getElementById('adminClientsList');
    const count = document.getElementById('adminClientCount');
    if (count) count.textContent = String(clientsCache.length);
    if (!list) return;
    if (!clientsCache.length) {
        list.innerHTML = `
            <div class="admin-empty">
                <i class="fas fa-user-group"></i>
                <p>Todavía no hay clientes. Cuando alguien inicie sesión, aparecerá aquí.</p>
            </div>`;
        return;
    }
    list.innerHTML = clientsCache.map(a => `
        <div class="admin-item-row client-row">
            <div class="client-main">
                <span class="admin-item-title">${escapeHTML(a.name || a.email)} ${a.role === 'admin' ? '<span class="role-chip">Admin</span>' : ''}${a.banned ? '<span class="role-chip ban">Bloqueado</span>' : ''}</span>
                <small>${escapeHTML(a.email)} • ${escapeHTML(a.provider || 'Cuenta')}</small>
            </div>
            <div class="client-meta">
                <small>${formatClientDate(a.lastLogin)}</small>
                <small>${a.logins || 1} ${a.logins === 1 ? 'ingreso' : 'ingresos'} • ${(a.cart || []).length} en carrito</small>
                ${a.role === 'admin' ? '' : `<div class="client-actions">
                    <button type="button" class="${a.banned ? 'ok' : 'danger'}" data-act="${a.banned ? 'unban' : 'ban'}" data-email="${escapeHTML(a.email)}">${a.banned ? 'Desbloquear' : 'Bloquear'}</button>
                    <button type="button" data-act="delete" data-email="${escapeHTML(a.email)}">Eliminar cuenta</button>
                </div>`}
            </div>
        </div>`).join('');
}

async function adminClientAction(email, act) {
    if (!isAdminUser() || isAdminEmail(email)) {
        showToast('No puedes modificar una cuenta de administrador.');
        return;
    }
    const copy = {
        ban: `¿Bloquear a ${email}? No podrá entrar hasta que lo desbloquees.`,
        unban: `¿Desbloquear a ${email}?`,
        delete: `¿Eliminar la cuenta de ${email}? Esta acción no se puede deshacer.`
    };
    if (!confirm(copy[act])) return;

    const auth = getAdminAuth();
    const remote = auth ? await apiCall('/api/accounts', { action: act, email }, auth) : null;
    const remoteOk = remote?.status === 200;
    const devLocal = IS_DEV && (!remote || remote.status === 404 || remote.status === 501);

    if (!remoteOk && !devLocal) {
        if (remote?.status === 401 || remote?.status === 403) {
            demoteAdminSession();
            showToast('Tu acceso venció. Vuelve a entrar como administrador.');
        } else if (!auth) {
            showToast('No hay una sesión de administrador activa.');
        } else {
            showToast('No se pudo guardar en la base de datos. Inténtalo otra vez.');
        }
        return;
    }

    let banned = loadBanned().filter(e => e !== email);
    if (act === 'ban') banned.push(email);
    localStorage.setItem(BANNED_KEY, JSON.stringify(banned));

    const accounts = loadLocalAccounts();
    if (act === 'delete') delete accounts[email];
    else if (accounts[email]) accounts[email].banned = act === 'ban';
    saveLocalAccounts(accounts);

    clientsCache = clientsCache.filter(a => !(act === 'delete' && a.email === email));
    clientsCache.forEach(a => {
        if (a.email === email) a.banned = act === 'ban';
    });
    if (remoteOk) {
        try { localStorage.setItem(ACCOUNTS_IMPORTED_KEY, '1'); } catch (_) {}
    }
    renderClients();
    showToast(
        remoteOk
            ? 'Listo. El cambio ya se ve en todos los dispositivos.'
            : 'Aplicado solo en este dispositivo (modo local).'
    );
    if (remoteOk) refreshClients(true);
}

document.addEventListener('click', (e) => {
    const btn = e.target.closest('#adminClientsList [data-act]');
    if (btn) adminClientAction(btn.dataset.email, btn.dataset.act);
});

async function verifySession() {
    if (currentUser?.role === 'admin' && !getAdminAuth() && !IS_DEV) {
        demoteAdminSession();
        showToast('Tu acceso de administrador venció. Vuelve a entrar cuando quieras.');
        return;
    }
    if (!currentUser || isAdminUser()) return;
    if (await isEmailBanned(currentUser.email.toLowerCase())) {
        logoutUser();
        showToast('Tu cuenta está suspendida.');
    }
}

let adminIdleTimer;
function armAdminIdle() {
    clearTimeout(adminIdleTimer);
    if (!getAdminAuth()) return;
    adminIdleTimer = setTimeout(() => {
        demoteAdminSession();
        closeAdminModal();
        showToast('Cerramos tu sesión de administrador por inactividad.');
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

function exportClientsCSV(btn) {
    if (!clientsCache.length) {
        showToast('Todavía no hay clientes para exportar.');
        return;
    }
    setButtonBusy(btn, true);
    try {
        const rows = [['Nombre', 'Correo', 'Método', 'Rol', 'Creado', 'Último ingreso', 'Ingresos', 'En carrito']]
            .concat(clientsCache.map(a => [
                a.name,
                a.email,
                a.provider,
                a.role,
                formatClientDate(a.createdAt),
                formatClientDate(a.lastLogin),
                a.logins || 1,
                (a.cart || []).length
            ]));
        const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'clientes-sf-joyeria.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 500);
        showToast('CSV listo. Ya está en tus descargas.');
    } finally {
        setTimeout(() => setButtonBusy(btn, false), 450);
    }
}

const REPORTS_KEY = 'sf_joyeria_reports_v1';
const SENT_ERRORS_KEY = 'sf_joyeria_sent_errors_v1';
let remoteReports = [];
const sentReportKeys = new Set();

function loadReports() {
    try { return JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]') || []; } catch (_) { return []; }
}
function saveLocalReports(list) {
    try { localStorage.setItem(REPORTS_KEY, JSON.stringify(list.slice(0, 60))); } catch (_) {}
}
function reportKey(report) {
    return `${report.at || ''}|${report.type || ''}|${report.message || ''}`;
}
function allReports() {
    const merged = new Map();
    [...remoteReports, ...loadReports()].forEach(r => {
        if (!r || !r.message) return;
        const key = r.id || reportKey(r);
        if (!merged.has(key)) merged.set(key, r);
    });
    return Array.from(merged.values())
        .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
        .slice(0, 100);
}
function isAdminPanelOpen() {
    const modal = document.getElementById('adminModal');
    return !!(modal && modal.classList.contains('is-open'));
}
function errorAlreadySent(message) {
    try {
        const list = JSON.parse(localStorage.getItem(SENT_ERRORS_KEY) || '[]');
        return Array.isArray(list) && list.includes(message);
    } catch (_) { return false; }
}
function markErrorSent(message) {
    try {
        const list = JSON.parse(localStorage.getItem(SENT_ERRORS_KEY) || '[]');
        const next = [message, ...(Array.isArray(list) ? list.filter(m => m !== message) : [])];
        localStorage.setItem(SENT_ERRORS_KEY, JSON.stringify(next.slice(0, 40)));
    } catch (_) {}
}
function syncReportToServer(report) {
    if (report.type === 'error-js') {
        if (errorAlreadySent(report.message)) return;
        markErrorSent(report.message);
    }
    const key = report.type === 'error-js' ? `error:${report.message}` : reportKey(report);
    if (sentReportKeys.has(key)) return;
    sentReportKeys.add(key);
    apiCall('/api/accounts', { action: 'report', report });
}
function addReport(type, message, extra) {
    const report = {
        id: (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type,
        message: String(message || '').slice(0, 400),
        extra: extra || '',
        at: new Date().toISOString(),
        page: location.pathname + location.search,
        ua: navigator.userAgent.slice(0, 120),
        user: currentUser?.email || ''
    };
    const reports = loadReports();
    reports.unshift(report);
    saveLocalReports(reports);
    syncReportToServer(report);
    if (isAdminPanelOpen()) renderReports();
}
function renderReports() {
    const list = document.getElementById('adminReportsList');
    const badge = document.getElementById('reportBadge');
    const reports = allReports();
    if (badge) {
        badge.textContent = String(reports.length);
        badge.hidden = reports.length === 0;
    }
    if (!list) return;
    if (!reports.length) {
        list.innerHTML = `
            <div class="admin-empty">
                <i class="fas fa-inbox"></i>
                <p>No hay reportes por revisar.</p>
            </div>`;
        return;
    }
    list.innerHTML = reports.map(r => {
        const isError = r.type === 'error-js';
        return `
        <div class="admin-item-row report-row ${isError ? 'is-error' : ''}">
            <div class="client-main">
                <span class="admin-item-title">${isError ? 'Error de la página' : 'Mensaje de un cliente'}</span>
                <small>${escapeHTML(r.message)}</small>
                ${r.extra ? `<small>${escapeHTML(r.extra)}</small>` : ''}
            </div>
            <div class="client-meta">
                <small>${r.at ? new Date(r.at).toLocaleString('es-CO') : ''}</small>
                <small>${escapeHTML(r.user || 'Sin cuenta')}</small>
            </div>
        </div>`;
    }).join('');
}
async function refreshReports(silent, btn) {
    const auth = getAdminAuth();
    setButtonBusy(btn, true);
    try {
        if (!auth) {
            if (!silent) showToast('Inicia sesión como administrador para ver los reportes.');
            return;
        }
        const remote = await apiCall('/api/accounts', { action: 'reports' }, auth);
        if (remote?.status === 200 && Array.isArray(remote.data?.reports)) {
            remoteReports = remote.data.reports;
            saveLocalReports(remoteReports);
            renderReports();
            if (!silent) showToast('Reportes al día');
        } else if (remote?.status === 401 || remote?.status === 403) {
            demoteAdminSession();
            if (!silent) showToast('Tu acceso venció. Vuelve a entrar como administrador.');
        } else if (!silent) {
            showToast('No pudimos cargar los reportes. Inténtalo otra vez.');
        }
    } finally {
        setButtonBusy(btn, false);
    }
}
async function clearReports(btn) {
    if (!confirm('¿Borrar todos los reportes? También desaparecerán para los demás administradores.')) return;
    setButtonBusy(btn, true);
    try {
        localStorage.removeItem(REPORTS_KEY);
        remoteReports = [];
        const auth = getAdminAuth();
        let remoteOk = false;
        if (auth) {
            const r = await apiCall('/api/accounts', { action: 'clear-reports' }, auth);
            remoteOk = r?.status === 200;
        }
        renderReports();
        showToast(
            remoteOk || !auth
                ? 'Borramos los reportes.'
                : 'Borramos los de este dispositivo, pero no pudimos borrar los compartidos.'
        );
    } finally {
        setButtonBusy(btn, false);
    }
}

window.addEventListener('error', (e) => {
    if (!e.message || /ResizeObserver/.test(e.message)) return;
    addReport('error-js', e.message, `${(e.filename || '').split('/').pop()}:${e.lineno || 0}`);
});
window.addEventListener('unhandledrejection', (e) => {
    addReport('error-js', `Promesa rechazada: ${e.reason?.message || e.reason || 'desconocido'}`);
});

window.addEventListener('click', function(e) {
    if (e.target === document.getElementById('productModal')) closeModal();
    if (e.target === document.getElementById('authModal')) closeAuthModal();
    if (e.target === document.getElementById('adminModal')) closeAdminModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeCart();
        closeAuthModal();
        closeAdminModal();
        closeMobileMenu();
        document.getElementById('logoBadge')?.classList.remove('show');
    }
});

// 13. REVEAL, TICKER Y PRUEBA SOCIAL
// Reveal escalonado estilo Google: los elementos del mismo grupo entran en cascada (stagger)
function revealOnScroll() {
    const reveals = document.querySelectorAll('.reveal:not(.active)');
    const justActivated = new Set();
    let staggerIndex = 0;
    for (let i = 0; i < reveals.length; i++) {
        const el = reveals[i];
        if (el.style.display === 'none') continue;
        if (el.getBoundingClientRect().top < window.innerHeight - 50) {
            // Sigue la cascada si el elemento anterior es reveal y está en la misma fila
            const prev = el.previousElementSibling;
            const prevReveal = prev && prev.classList.contains('reveal');
            const sameRow = prevReveal && (
                justActivated.has(prev) ||
                (prev.classList.contains('active') &&
                    Math.abs(prev.getBoundingClientRect().top - el.getBoundingClientRect().top) < 8)
            );
            staggerIndex = sameRow ? staggerIndex + 1 : 0;
            el.style.setProperty('--reveal-delay', Math.min(staggerIndex * 70, 350) + 'ms');
            el.classList.add('active');
            justActivated.add(el);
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
            return el && el.classList.contains('is-open');
        });
        if (anyOpen) return;

        const randomCard = productCards[Math.floor(Math.random() * productCards.length)];
        const city = cities[Math.floor(Math.random() * cities.length)];
        const pieceName = randomCard.dataset.title || 'una pieza';
        lastCard = randomCard;

        toast.innerHTML = `✨ Alguien en <strong>${escapeHTML(city)}</strong> está viendo <strong>${escapeHTML(pieceName)}</strong>`;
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
    const cardBtn = document.getElementById('hookCard');
    const priceEl = document.getElementById('hookPrice');
    const coName = document.getElementById('hookCalloutName');
    const coPrice = document.getElementById('hookCalloutPrice');
    const coWa = document.getElementById('hookCalloutWa');
    const coView = document.getElementById('hookCalloutView');

    // Pieza protagonista del hero: la manilla roja con balines dorados.
    const FEATURED_SLUG = 'pulsera-roja-con-balines-y-medalla-de-angel-22';
    const pool = Array.from(productCards).filter(c => c.dataset.category !== 'cadenas' && c.querySelector('img'));
    if (!pool.length) return;
    // Solo la manilla roja protagonista: es la única pieza del hero
    // (sin rotación entre piezas del catálogo ni puntos — 19-dic-2026).
    const featured = pool.find(c => c.dataset.slug === FEATURED_SLUG) || pool[0];
    const picks = [featured];

    let idx = 0;

    // --- Recortes transparentes opcionales --------------------------------
    // Recortes con fondo transparente incluidos en assets/cutouts/<slug>.webp.
    // Si el slug está en esta lista el hero usa el recorte; si no, la foto
    // del catálogo. Sin peticiones de sondeo: cero ruido en consola y
    // funciona también al abrir index.html con doble clic (file://).
    // Para sumar un recorte nuevo: guárdalo en assets/cutouts/ y agrega su
    // slug a CUTOUT_SLUGS (ver assets/cutouts/README.md).
    const CUTOUT_DIR = 'assets/cutouts';
    const CUTOUT_SLUGS = new Set([
        'pulsera-roja-con-balines-y-medalla-de-angel-22'
    ]);
    const cutoutUrl = slug => `${CUTOUT_DIR}/${slug}.webp?v=20261221`;
    const imageFor = card => (card.dataset.slug && CUTOUT_SLUGS.has(card.dataset.slug))
        ? cutoutUrl(card.dataset.slug)
        : card.querySelector('img').getAttribute('src');

    function paint() {
        const card = picks[idx];
        const src = imageFor(card);
        const title = card.dataset.title || 'Pieza SF';
        const price = Number(card.dataset.price || 0);
        const priceText = price > 0 ? formatMoney(price) : 'Consultar precio';
        img.classList.toggle('is-cutout', src.indexOf(CUTOUT_DIR) === 0);
        if (img.getAttribute('src') !== src) img.src = src;
        img.alt = card.dataset.title || 'Manilla';
        nameEl.textContent = card.dataset.title || '';
        catEl.textContent = card.querySelector('.categoria')?.textContent || 'Colección';
        if (priceEl) priceEl.textContent = priceText;
        if (coName) coName.textContent = title;
        if (coPrice) coPrice.textContent = priceText;
        if (coWa) {
            coWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Hola! Vi "${title}" en la página de SF Joyería y quiero información.`)}`;
        }
        const next = new Image();
        next.src = imageFor(picks[(idx + 1) % picks.length]);
    }

    function show(n, animate) {
        idx = (n + picks.length) % picks.length;
        if (!animate) { paint(); return; }
        swing.classList.add('reeling');
        setTimeout(() => {
            paint();
            swing.classList.remove('reeling');
            // Entrada en 3D: la pieza nueva aparece girando hacia el frente
            cardBtn.classList.remove('entering');
            void cardBtn.offsetWidth; // reinicia la animación
            cardBtn.classList.add('entering');
            setTimeout(() => cardBtn.classList.remove('entering'), 700);
        }, 420);
    }

    // Sin rotación automática y sin puntos: la manilla roja protagonista
    // permanece fija en el hero girando en 3D. El click abre su ficha.
    cardBtn.addEventListener('click', () => picks[idx].click());
    if (coView) coView.addEventListener('click', () => picks[idx].click());

    show(0, false);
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
    const errs = loadReports().filter(r => r.type === 'error-js');

    if (has('error', 'fallo', 'falla', 'no carga', 'no abre', 'no funciona', 'bug', 'blanco', 'trabado', 'lento')) {
        addReport('reporte-cliente', text);
        const extra = errs.length ? `\n\nDetecté un fallo técnico en tu navegador ("${errs[0].message}") y ya lo envié al equipo para corregirlo.` : '\n\nYa dejé el reporte registrado para revisarlo de inmediato.';
        return `Prueba estos 3 pasos rápidos:\n1. Recarga la página (Ctrl+R o desliza hacia abajo).\n2. Si persiste, abre la tienda en modo incógnito o limpia la caché del navegador.\n3. Mientras tanto puedes pedir directo por WhatsApp (+57 350 709 8325).${extra}`;
    }
    if (has('cuenta', 'sesion', 'google', 'apple', 'facebook', 'tiktok', 'correo', 'clave', 'entrar', 'login')) {
        return 'Para entrar solo toca "Cuenta" arriba, elige Google, Apple, Facebook, TikTok o Correo, escribe tu dirección y listo. Tu carrito se guarda automáticamente. Si al entrar con tu correo te pide clave, es porque ese correo está registrado como administrador.';
    }
    if (has('envio', 'entrega', 'bogota', 'colombia', 'demora', 'tiempo', 'llega')) {
        return 'Hacemos envíos a toda Colombia desde Bogotá. El tiempo y valor exacto te lo confirmamos al instante por WhatsApp según tu ciudad.';
    }
    if (has('oro', 'laminado', '18k', 'garantia', 'agua', 'pela', 'oscurece', 'cuidado', 'rodio')) {
        return 'Nuestras piezas son en oro laminado 18k y rodio, con garantía de brillo y resistencia. Para conservarlas como nuevas: evita aplicar perfume directo sobre la pieza y límpiala con un paño suave después de usarla.';
    }
    if (has('precio', 'costo', 'vale', 'cuanto', 'pagar', 'pago', 'nequi', 'daviplata', 'transferencia')) {
        return 'Los precios y medios de pago (Nequi, Daviplata, transferencia y pago contraentrega según ciudad) los confirmamos directo en WhatsApp. Toca cualquier pieza o el botón verde para cotizar sin compromiso.';
    }
    if (has('personaliz', 'nombre', 'inicial', 'medida', 'talla', 'pareja')) {
        return '¡Sí! Hacemos manillas personalizadas con nombres, iniciales, colores de hilo y medidas a tu gusto. Cuéntanos tu idea por WhatsApp y te enviamos propuesta.';
    }
    return 'Con gusto te ayudo. Puedes preguntarme sobre envíos, cuidados del oro laminado 18k, pedidos personalizados, tu cuenta o reportar cualquier fallo de la página. Si quieres atención directa con un asesor, escríbenos por WhatsApp al +57 350 709 8325.';
}

async function askSupport(question) {
    const clean = (question || '').trim();
    if (!clean || supportBusy) return;
    supportBusy = true;
    addSupportBubble('user', clean);
    supportHistory.push({ role: 'user', text: clean });
    const typing = addSupportBubble('bot typing', 'Escribiendo...');

    let reply = null;
    try {
        const res = await fetch('/api/support', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: clean, history: supportHistory.slice(-6), context: getSupportContext() })
        });
        if (res.ok) {
            const data = await res.json();
            if (data?.reply) reply = data.reply;
        }
    } catch (_) {}

    if (!reply) reply = localSupportReply(clean);
    if (typing) typing.remove();
    addSupportBubble('bot', reply);
    supportHistory.push({ role: 'assistant', text: reply });
    supportBusy = false;
}

function sendSupportMessage(e) {
    e.preventDefault();
    const input = document.getElementById('supportInput');
    if (!input) return;
    const text = input.value;
    input.value = '';
    askSupport(text);
}

function quickReportIssue() {
    const desc = prompt('Cuéntanos qué falló (ejemplo: "no abre la foto" o "no carga en mi celular"):');
    if (!desc || !desc.trim()) return;
    addReport('reporte-cliente', desc.trim());
    addSupportBubble('user', `Reporte de fallo: ${desc.trim()}`);
    addSupportBubble('bot', '¡Gracias! Ya envié tu reporte con los datos técnicos de tu navegador para revisarlo y solucionarlo.');
    showToast('Reporte enviado. ¡Gracias por avisarnos!');
}

// Botón "Reportar" del chat de soporte (antes no existía y lanzaba un error en consola)
function reportProblem() {
    quickReportIssue();
}

// 16. MOVIMIENTO ESTILO NIKE
function initNikeMotion() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const mob = window.innerWidth <= 768;

    const ring = document.getElementById('cursorRing');
    const dot = document.getElementById('cursorDot');
    let cx = -100, cy = -100, rx = -100, ry = -100;
    if (!touch && ring && dot) {
        window.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            cx = e.clientX; cy = e.clientY;
            document.body.classList.add('cursor-on');
            const card = e.target.closest('.card-producto, .bs-card');
            const inter = e.target.closest('a,button,input,select,summary');
            ring.classList.toggle('big', !!card);
            ring.classList.toggle('small', !card && !!inter);
            ring.textContent = card ? 'VER' : '';
        }, { passive: true });
        document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-on'));
    }

    if (!touch) {
        document.querySelectorAll('.card-producto, .bs-card').forEach(card => {
            card.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'mouse') return;
                const r = card.getBoundingClientRect();
                const nx = (e.clientX - r.left) / r.width - .5;
                const ny = (e.clientY - r.top) / r.height - .5;
                card.style.setProperty('--rx', `${(-ny * 6).toFixed(2)}deg`);
                card.style.setProperty('--ry', `${(nx * 6).toFixed(2)}deg`);
            });
            card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
        });
    }

    const hero = document.querySelector('.hero');
    const heroGrid = hero?.querySelector('.hero-grid');
    const hookScene = document.getElementById('hookScene');
    const bt1 = document.getElementById('btRow1');
    const bt2 = document.getElementById('btRow2');
    const bigSec = document.getElementById('bigText');
    let mx = 0, my = 0, tx = 0, ty = 0, sy = 0, running = false;

    if (!touch) {
        window.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            mx = (e.clientX / window.innerWidth - .5) * 2;
            my = (e.clientY / window.innerHeight - .5) * 2;
            startLoop();
        }, { passive: true });
    }

    function frame() {
        sy += (window.scrollY - sy) * .14;
        tx += (mx - tx) * .08;
        ty += (my - ty) * .08;
        const moving = Math.abs(window.scrollY - sy) > .2 || Math.abs(mx - tx) > .003 || Math.abs(my - ty) > .003;

        if (hero && heroGrid && !mob) {
            const h = hero.offsetHeight || 1;
            const p = Math.min(1, Math.max(0, sy / h));
            heroGrid.style.transform = `translate3d(0, ${(p * 90).toFixed(1)}px, 0) scale(${(1 - p * .05).toFixed(4)})`;
            heroGrid.style.opacity = String(Math.max(0, 1 - p * 1.25).toFixed(3));
            hero.style.setProperty('--ox', `${(tx * 28).toFixed(1)}px`);
            hero.style.setProperty('--oy', `${(ty * 22).toFixed(1)}px`);
            if (hookScene) {
                hookScene.style.setProperty('--px', `${(tx * 16).toFixed(1)}px`);
                hookScene.style.setProperty('--py', `${(ty * 12).toFixed(1)}px`);
                // Parallax ligado al scroll: la manilla se desplaza en sentido
                // contrario al contenido del hero (respeta reduced-motion: si la
                // función no corre, --hys queda en su valor por defecto 0px).
                hookScene.style.setProperty('--hys', `${(p * -46).toFixed(1)}px`);
            }
        } else if (heroGrid) {
            heroGrid.style.transform = '';
            heroGrid.style.opacity = '';
        }

        if (bigSec && bt1 && bt2) {
            const r = bigSec.getBoundingClientRect();
            const vh = window.innerHeight || 1;
            const prog = Math.min(1.2, Math.max(-.2, (vh - r.top) / (vh + r.height)));
            bt1.style.transform = `translate3d(${(-prog * 22).toFixed(2)}%, 0, 0)`;
            bt2.style.transform = `translate3d(${(-36 + prog * 22).toFixed(2)}%, 0, 0)`;
        }

        if (!touch && ring && dot && document.body.classList.contains('cursor-on')) {
            rx += (cx - rx) * .22;
            ry += (cy - ry) * .22;
            dot.style.transform = `translate3d(${cx - 3}px, ${cy - 3}px, 0)`;
            ring.style.transform = `translate3d(${rx - ring.offsetWidth / 2}px, ${ry - ring.offsetHeight / 2}px, 0)`;
        }

        if (moving || document.body.classList.contains('cursor-on')) {
            requestAnimationFrame(frame);
        } else {
            running = false;
        }
    }

    function startLoop() {
        if (running) return;
        running = true;
        requestAnimationFrame(frame);
    }

    window.addEventListener('scroll', startLoop, { passive: true });
    startLoop();
    document.body.classList.add('loaded');

    document.querySelectorAll('.stat-big strong[data-count]').forEach(el => {
        const target = Number(el.dataset.count) || 0;
        const suffix = el.dataset.suffix || '';
        const prefix = el.dataset.prefix || '';
        new IntersectionObserver((entries, obs) => {
            if (!entries[0].isIntersecting) return;
            obs.disconnect();
            const start = performance.now();
            const dur = 1400;
            const step = (now) => {
                const k = Math.min(1, (now - start) / dur);
                const ease = 1 - Math.pow(1 - k, 4);
                el.textContent = prefix + Math.round(target * ease) + suffix;
                if (k < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }, { threshold: .4 }).observe(el);
    });
}

// 17. CARRUSEL "LO MÁS PEDIDO" (clona las piezas destacadas del catálogo)
function initBestsellers() {
    const section = document.getElementById('bestSellers');
    const track = document.getElementById('bsTrack');
    const viewport = document.getElementById('bsViewport');
    if (!section || !track || !viewport) return;

    // Piezas con la etiqueta "hot" del catálogo (Destacada, San Benito, Nueva, Oro 18k)
    const sources = Array.from(document.querySelectorAll('#productGrid .card-producto'))
        .filter(card => card.querySelector('.product-tag.hot'));
    if (!sources.length) { section.remove(); return; }

    const esc = (s) => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    let justDragged = false;

    sources.forEach((card, i) => {
        const slug = card.dataset.slug || '';
        const price = Number(card.dataset.price || 0);
        const title = card.querySelector('h3')?.textContent?.trim() || 'Pieza SF';
        const desc = card.querySelector('.card-info p')?.textContent?.trim() || '';
        const imgEl = card.querySelector('.img-box img');
        const src = imgEl ? imgEl.getAttribute('src') : '';
        const alt = imgEl ? (imgEl.getAttribute('alt') || title) : title;
        const cat = card.querySelector('.categoria')?.textContent?.trim() || '';
        const tagEl = card.querySelector('.product-tag');
        const tagText = tagEl ? tagEl.textContent.trim() : '';
        const tagClass = tagEl ? tagEl.className.replace('product-tag', '').trim() : '';

        const item = document.createElement('div');
        item.className = 'bs-item';
        item.style.setProperty('--i', String(i));
        item.innerHTML = `
            <div class="bs-card shine-card" data-slug="${esc(slug)}" data-title="${esc(title)}">
                <div class="img-box">
                    ${tagText ? `<span class="product-tag ${esc(tagClass)}">${esc(tagText)}</span>` : ''}
                    <img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">
                    <span class="bs-fav"><i class="fas fa-heart"></i> Favorita</span>
                    <button type="button" class="card-cart-btn" aria-label="Agregar ${esc(title)} al carrito" title="Agregar al carrito"><i class="fas fa-cart-plus"></i></button>
                </div>
                <div class="card-info">
                    <div class="card-meta-row"><span class="categoria">${esc(cat)}</span><span class="stock-pill"></span></div>
                    <h3>${esc(title)}</h3>
                    ${price > 0 ? `<div class="card-price-row"><strong class="card-price" data-cop="${price}"></strong><span class="price-code">COP</span></div>` : ''}
                    <span class="card-cta">Inspeccionar pieza <i class="fas fa-arrow-right"></i></span>
                </div>
            </div>`;

        const bsCard = item.querySelector('.bs-card');
        item.querySelector('.card-cart-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof toggleCartItem === 'function') toggleCartItem(slug);
        });
        bsCard.addEventListener('click', (e) => {
            if (justDragged) { justDragged = false; return; }
            if (e.target.closest('.card-cart-btn')) return;
            openModal(title, desc, src);
        });
        bsCard.addEventListener('pointermove', (e) => {
            const r = bsCard.getBoundingClientRect();
            bsCard.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
            bsCard.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
        });

        track.appendChild(item);
    });

    const items = Array.from(track.children);
    const prevBtn = document.getElementById('bsPrev');
    const nextBtn = document.getElementById('bsNext');
    const dotsWrap = document.getElementById('bsDots');
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const step = () => {
        const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
        return (items[0]?.getBoundingClientRect().width || 240) + gap;
    };

    // Animación propia: el scroll suave nativo se cancela con scroll-snap-type mandatory
    // (y se impulsa con setTimeout porque los rAF se aceleran si la pestaña queda oculta)
    let animTimer = 0;
    function targetFor(i) {
        const delta = items[i].getBoundingClientRect().left - viewport.getBoundingClientRect().left;
        const max = viewport.scrollWidth - viewport.clientWidth;
        return Math.max(0, Math.min(max, viewport.scrollLeft + delta));
    }
    function stopAnim() {
        if (!animTimer) return;
        clearTimeout(animTimer);
        animTimer = 0;
        viewport.style.scrollSnapType = '';
        viewport.style.scrollBehavior = '';
    }
    function animateTo(target) {
        stopAnim();
        viewport.style.scrollSnapType = 'none';
        viewport.style.scrollBehavior = 'auto';
        const from = viewport.scrollLeft;
        const dist = target - from;
        const finish = () => {
            viewport.scrollLeft = target;
            viewport.style.scrollSnapType = '';
            viewport.style.scrollBehavior = '';
            animTimer = 0;
            sync();
        };
        if (reduced || Math.abs(dist) < 2) { viewport.scrollLeft = target; finish(); return; }
        const t0 = performance.now();
        const tick = () => {
            const p = Math.min(1, (performance.now() - t0) / 460);
            viewport.scrollLeft = from + dist * (1 - Math.pow(1 - p, 3));
            if (p < 1) animTimer = setTimeout(tick, 16);
            else finish();
        };
        animTimer = setTimeout(tick, 16);
    }

    const dots = items.map((_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', `Ir a la pieza destacada ${i + 1} de ${items.length}`);
        b.addEventListener('click', () => {
            pinnedDot = i;
            animateTo(targetFor(i));
            restartAuto();
        });
        dotsWrap?.appendChild(b);
        return b;
    });

    // El dot elegido se queda activo aunque su destino quede clamped contra el final
    let pinnedDot = -1;

    const sync = () => {
        const max = viewport.scrollWidth - viewport.clientWidth;
        const x = viewport.scrollLeft;
        if (prevBtn) prevBtn.disabled = x <= 2;
        if (nextBtn) nextBtn.disabled = x >= max - 2;
        let idx = -1;
        if (pinnedDot >= 0 && Math.abs(targetFor(pinnedDot) - x) <= step() * 0.4) idx = pinnedDot;
        if (idx < 0) {
            pinnedDot = -1;
            let best = Infinity;
            items.forEach((_, i) => {
                const d = Math.abs(targetFor(i) - x);
                if (d < best) { best = d; idx = i; }
            });
            if (idx < 0) idx = 0;
        }
        dots.forEach((d, i) => {
            d.classList.toggle('active', i === idx);
            d.setAttribute('aria-selected', i === idx ? 'true' : 'false');
        });
    };

    let syncQueued = false;
    viewport.addEventListener('scroll', () => {
        if (syncQueued) return;
        syncQueued = true;
        requestAnimationFrame(() => { syncQueued = false; sync(); });
    }, { passive: true });

    prevBtn?.addEventListener('click', () => { animateTo(Math.max(0, viewport.scrollLeft - step())); restartAuto(); });
    nextBtn?.addEventListener('click', () => { animateTo(Math.min(viewport.scrollWidth - viewport.clientWidth, viewport.scrollLeft + step())); restartAuto(); });

    viewport.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); nextBtn?.click(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); prevBtn?.click(); }
    });

    // Arrastrar con el mouse (en celular ya funciona con el dedo)
    let dragging = false, startX = 0, startScroll = 0, moved = 0;
    viewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        stopAnim();
        dragging = true; moved = 0;
        startX = e.clientX;
        startScroll = viewport.scrollLeft;
        viewport.classList.add('dragging');
    });
    viewport.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        viewport.scrollLeft = startScroll - dx;
    });
    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove('dragging');
        if (moved > 6) {
            justDragged = true;
            setTimeout(() => { justDragged = false; }, 150);
        }
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    window.addEventListener('pointerup', endDrag);

    // Avance automático: se detiene al pasar el mouse, al ocultar la pestaña o si el usuario pide menos movimiento
    let autoTimer = 0, inView = false, hovering = false;
    function restartAuto() {
        clearInterval(autoTimer);
        autoTimer = 0;
        if (reduced || !inView || document.hidden) return;
        autoTimer = setInterval(() => {
            if (hovering || document.hidden) return;
            const max = viewport.scrollWidth - viewport.clientWidth;
            if (viewport.scrollLeft >= max - 4) animateTo(0);
            else animateTo(Math.min(max, viewport.scrollLeft + step()));
        }, 5200);
    }
    viewport.addEventListener('pointerenter', () => { hovering = true; });
    viewport.addEventListener('pointerleave', () => { hovering = false; });
    document.addEventListener('visibilitychange', restartAuto);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            inView = !!(entries[0] && entries[0].isIntersecting);
            restartAuto();
        }, { threshold: 0.2 }).observe(section);
    } else {
        inView = true;
        restartAuto();
    }

    // Disponibilidad de las piezas del carrusel (mismo dato que el catálogo)
    function syncBsStock() {
        track.querySelectorAll('.bs-card').forEach((card) => {
            const stock = getProductStock(card.dataset.slug, 0);
            card.classList.toggle('out-of-stock', stock === 0);
            const pill = card.querySelector('.stock-pill');
            if (!pill) return;
            pill.classList.remove('low', 'out');
            if (stock === 0) { pill.textContent = 'Agotado'; pill.classList.add('out'); }
            else if (stock <= 3) { pill.textContent = `Quedan ${stock}`; pill.classList.add('low'); }
            else { pill.textContent = `Stock: ${stock}`; }
        });
    }
    syncBsStock();
    window.__sfSyncBsStock = syncBsStock;

    section.hidden = false;
    sync();
}

// INICIALIZACIÓN
document.addEventListener('DOMContentLoaded', () => {
    // Cada paso se aísla para que un fallo puntual no deje la página "a medio cargar"
    const steps = [
        syncNavPosition, initSky, initCurrency, initBestsellers, initProductCardsEnhancements,
        initHeroHook, initNikeMotion, initScrollProgress, renderAuthUI,
        verifySession, armAdminIdle, renderReports, filterAndSearchCatalog,
        initVisitCounter, revealOnScroll, checkDeepLinkOnLoad, initSocialProof
    ];
    steps.forEach(fn => {
        try { if (typeof fn === 'function') fn(); }
        catch (err) { console.error('[SF] error en', fn.name, err); }
    });
    // Avisa a index.html (preloader) que script.js cargó bien y evita el aviso falso
    window.__sfReady = true;
});

window.addEventListener('scroll', revealOnScroll, { passive: true });

// 18. PWA: service worker + botón para instalar la app (PC y móvil).
// El botón SOLO aparece cuando el navegador permite instalar directo
// (beforeinstallprompt): un clic abre el diálogo nativo de instalación.
// Sin ese soporte (iOS, Firefox…) no se muestra nada ni se dan instrucciones.
(function initPWA() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch((err) => console.warn('[SF] SW no registrado', err));
    });

    const installBtn = document.getElementById('installAppBtn');
    if (!installBtn) return;

    // Oculto hasta que haya instalación directa disponible
    installBtn.hidden = true;

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (isStandalone) return;

    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installBtn.hidden = false;
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        installBtn.hidden = true;
        showToast('¡SF Joyería quedó instalada en tu dispositivo!');
    });

    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) { installBtn.hidden = true; return; }
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        promptEvent.prompt();
        const choice = await promptEvent.userChoice.catch(() => null);
        installBtn.hidden = true;
        if (choice && choice.outcome === 'accepted') {
            showToast('¡Listo! Se está instalando SF Joyería…');
        }
    });
})();

/* =========================================================
   AÑO NUEVO – anuncio gigante automático con fuegos artificiales
   Se activa solo cuando el reloj alcanza el 1 de enero a las 00:00
   (hora local del visitante, computadora o móvil).
   Vista previa en cualquier momento: index.html?nye=1
   ========================================================= */
(function () {
    'use strict';

    const overlay = document.getElementById('nyeOverlay');
    if (!overlay) return;
    const canvas = document.getElementById('nyeCanvas');
    const closeBtn = document.getElementById('nyeClose');
    const yearEl = document.getElementById('nyeYear');
    const ctx = (canvas && canvas.getContext) ? canvas.getContext('2d') : null;

    const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const SMALL = !!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
    const TAU = Math.PI * 2;

    /* ---------- Fecha objetivo: 1 de enero, 00:00 (hora local) ---------- */
    function objetivo() {
        const ahora = new Date();
        const anio = ahora.getFullYear();
        // Si la página se abrió ya entrado el 1 de enero (primeras horas),
        // la celebración acaba de pasar: se muestra de inmediato.
        if (ahora.getMonth() === 0 && ahora.getDate() === 1 && ahora.getHours() < 1) {
            return new Date(anio, 0, 1, 0, 0, 0, 0);
        }
        return new Date(anio + 1, 0, 1, 0, 0, 0, 0);
    }
    if (yearEl) yearEl.textContent = String(objetivo().getFullYear());

    /* ---------- Fuegos artificiales ---------- */
    const PALETAS = [
        ['#FFD98A', '#FFC24D', '#FFF7E2'],   // oro clásico
        ['#FFF3C4', '#FFE3A0', '#FFFFFF'],   // champagne
        ['#FF8A8A', '#FF4D6D', '#FFD9E0'],   // rojo
        ['#8FE3FF', '#4DB8FF', '#EEFAFF'],   // azul
        ['#9CFF9C', '#4FE08A', '#EAFFEF'],   // verde
        ['#E3AEFF', '#C77DFF', '#F7EBFF']    // violeta
    ];

    let W = 0, H = 0, DPR = 1;
    let cohets = [], chispas = [], destellos = [];
    let corriendo = false, raf = 0, ultimo = 0, proximoLanz = 0;
    const G = 0.30;                       // gravedad (px por cuadro de 60 fps)
    const MAX_CHISPAS = SMALL ? 460 : 900;

    function rgba(hex, a) {
        const n = parseInt(hex.slice(1), 16);
        const al = a < 0 ? 0 : (a > 1 ? 1 : a);
        return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + al.toFixed(3) + ')';
    }

    function medir() {
        if (!canvas || !ctx) return;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = canvas.clientWidth || window.innerWidth;
        H = canvas.clientHeight || window.innerHeight;
        canvas.width = Math.max(1, Math.round(W * DPR));
        canvas.height = Math.max(1, Math.round(H * DPR));
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.clearRect(0, 0, W, H);
    }

    function lanzar() {
        if (chispas.length > MAX_CHISPAS) return;
        const x0 = W * (0.07 + Math.random() * 0.86);
        const altoObjetivo = H * (0.12 + Math.random() * 0.33);
        const distancia = Math.max(60, (H + 14) - altoObjetivo);
        const v0 = Math.sqrt(2 * G * distancia) * (0.97 + Math.random() * 0.07);
        cohets.push({
            x: x0, y: H + 14, px: x0, py: H + 14,
            vx: (Math.random() - 0.5) * 0.7,
            vy: -v0,
            destino: altoObjetivo
        });
    }

    function micro(p) {
        if (chispas.length > MAX_CHISPAS + 140) return;
        for (let i = 0; i < 4; i++) {
            const ang = Math.random() * TAU;
            const v = 1.4 + Math.random() * 2.6;
            const lv = 30 + Math.random() * 22;
            chispas.push({
                x: p.x, y: p.y, px: p.x, py: p.y,
                vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
                g: 0.05, d: 0.965,
                vida: lv, max: lv,
                color: i === 0 ? '#FFFFFF' : p.color,
                size: 1.1 + Math.random() * 1.1,
                parpadeo: true, sem: Math.random() * TAU,
                estalla: 0
            });
        }
    }

    function estallar(c) {
        const paleta = PALETAS[(Math.random() * PALETAS.length) | 0];
        const r = Math.random();
        let total = 68, vel = 5.0, vida = 78, grav = 0.055, arr = 0.976, tipo = 'peonía';
        if (r < 0.32) { tipo = 'willow'; total = 78; vel = 3.9; vida = 132; grav = 0.072; arr = 0.982; }
        else if (r < 0.58) { tipo = 'crossette'; total = 54; vel = 6.2; vida = 92; grav = 0.058; arr = 0.974; }
        else if (r < 0.74) { tipo = 'anillo'; total = 84; vel = 5.6; vida = 88; grav = 0.050; arr = 0.978; }
        if (SMALL) { total = Math.round(total * 0.62); vel *= 0.94; }
        if (REDUCE) total = Math.round(total * 0.5);

        destellos.push({
            x: c.x, y: c.y, vida: 16, max: 16,
            radio: Math.min(W, H) * (0.10 + Math.random() * 0.07),
            color: paleta[1], onda: false
        });
        destellos.push({
            x: c.x, y: c.y, vida: 26, max: 26,
            radio: Math.min(W, H) * 0.02,
            color: '#FFFFFF', onda: true
        });

        for (let i = 0; i < total; i++) {
            const ang = (i / total) * TAU + (Math.random() - 0.5) * 0.16;
            let v = vel * (0.55 + Math.random() * 0.70);
            if (tipo === 'anillo') v = vel * (0.92 + Math.random() * 0.10);
            if (tipo === 'willow') v = vel * (0.50 + Math.random() * 0.55);
            const color = Math.random() < 0.22 ? '#FFFFFF' : paleta[(Math.random() * paleta.length) | 0];
            const lv = vida * (0.72 + Math.random() * 0.50);
            chispas.push({
                x: c.x, y: c.y, px: c.x, py: c.y,
                vx: Math.cos(ang) * v,
                vy: Math.sin(ang) * v,
                g: grav * (0.85 + Math.random() * 0.35),
                d: arr,
                vida: lv, max: lv,
                color: color,
                size: 1.5 + Math.random() * 1.7,
                parpadeo: Math.random() < 0.75,
                sem: Math.random() * TAU,
                estalla: (tipo === 'crossette' && Math.random() < 0.5) ? lv * 0.55 : 0
            });
        }
    }

    function pintar(t) {
        if (!ctx) return;
        const dt = Math.min(64, (t - ultimo) || 16.7);
        ultimo = t;
        const k = dt / 16.6667;

        // Desvanece los rastros sin tapar el cielo del CSS (mantiene transparencia)
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,' + (SMALL ? 0.20 : 0.17) + ')';
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';

        // Lanzamientos espaciados (ráfagas dobles ocasionales)
        proximoLanz -= dt;
        if (proximoLanz <= 0) {
            lanzar();
            if (Math.random() < 0.34) lanzar();
            proximoLanz = SMALL ? 640 + Math.random() * 760 : 430 + Math.random() * 540;
        }

        // Cohetes
        for (let i = cohets.length - 1; i >= 0; i--) {
            const c = cohets[i];
            c.px = c.x; c.py = c.y;
            c.vy += G * k;
            c.x += c.vx * k;
            c.y += c.vy * k;

            if (chispas.length < MAX_CHISPAS) {
                const n = SMALL ? 1 : 2;
                for (let s = 0; s < n; s++) {
                    const lv = 16 + Math.random() * 22;
                    chispas.push({
                        x: c.x + (Math.random() - 0.5) * 2.6,
                        y: c.y + (Math.random() - 0.5) * 2.6,
                        px: c.x, py: c.y,
                        vx: c.vx * 0.2 + (Math.random() - 0.5) * 0.5,
                        vy: c.vy * 0.16 + Math.random() * 0.5 + 0.3,
                        g: 0.05, d: 0.96,
                        vida: lv, max: lv,
                        color: Math.random() < 0.4 ? '#FFF3D6' : '#FFCE7A',
                        size: 1.1 + Math.random() * 1.2,
                        parpadeo: true, sem: Math.random() * TAU,
                        estalla: 0
                    });
                }
            }

            ctx.strokeStyle = 'rgba(255,244,220,0.95)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(c.px, c.py);
            ctx.lineTo(c.x, c.y);
            ctx.stroke();

            if (c.vy >= -0.45 || c.y <= c.destino) {
                estallar(c);
                cohets.splice(i, 1);
            }
        }

        // Destellos: fogonazo + onda expansiva
        for (let i = destellos.length - 1; i >= 0; i--) {
            const f = destellos[i];
            f.vida -= k;
            if (f.vida <= 0) { destellos.splice(i, 1); continue; }
            const a = f.vida / f.max;
            if (f.onda) {
                const rr = f.radio + (1 - a) * Math.min(W, H) * 0.26;
                ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.45).toFixed(3) + ')';
                ctx.lineWidth = 1.6 * a + 0.3;
                ctx.beginPath();
                ctx.arc(f.x, f.y, rr, 0, TAU);
                ctx.stroke();
            } else {
                const rr = Math.max(1, f.radio * (1.15 - a * 0.55));
                const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
                grd.addColorStop(0, 'rgba(255,255,255,' + (a * 0.85).toFixed(3) + ')');
                grd.addColorStop(0.35, rgba(f.color, a * 0.5));
                grd.addColorStop(1, rgba(f.color, 0));
                ctx.fillStyle = grd;
                ctx.beginPath();
                ctx.arc(f.x, f.y, rr, 0, TAU);
                ctx.fill();
            }
        }

        // Chispas
        for (let i = chispas.length - 1; i >= 0; i--) {
            const p = chispas[i];
            p.px = p.x; p.py = p.y;
            p.vy += p.g * k;
            const dr = Math.pow(p.d, k);
            p.vx *= dr;
            p.vy *= dr;
            p.x += p.vx * k;
            p.y += p.vy * k;
            p.vida -= k;
            if (p.vida <= 0 || p.y > H + 70) { chispas.splice(i, 1); continue; }
            if (p.estalla && p.vida <= p.estalla) { p.estalla = 0; micro(p); }

            const a = p.vida / p.max;
            const brillo = p.parpadeo ? (0.62 + 0.38 * Math.sin(p.sem + t * 0.022)) : 1;
            const al = Math.pow(a, 0.75) * brillo;
            if (al <= 0.03) continue;

            ctx.strokeStyle = rgba(p.color, al);
            ctx.lineWidth = p.size * (0.35 + 0.65 * a);
            ctx.beginPath();
            ctx.moveTo(p.px, p.py);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            if (al > 0.5) {
                const w = Math.min(1, (al - 0.5) * 1.7);
                ctx.fillStyle = 'rgba(255,255,255,' + w.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 0.75, 0, TAU);
                ctx.fill();
            }
        }
    }

    function bucle(t) {
        if (!corriendo) return;
        raf = requestAnimationFrame(bucle);
        pintar(t);
    }

    function reanudar() {
        if (!visible || corriendo || !ctx) return;
        corriendo = true;
        ultimo = performance.now();
        raf = requestAnimationFrame(bucle);
    }

    function pausar() {
        corriendo = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
    }

    function limpiar() {
        if (!ctx || !canvas) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function iniciarFuegos() {
        if (!ctx) return;
        cohets = []; chispas = []; destellos = [];
        medir();
        pausar();
        corriendo = true;
        ultimo = performance.now();
        proximoLanz = 80;
        lanzar();
        if (!SMALL) lanzar();
        raf = requestAnimationFrame(bucle);
    }

    /* ---------- Mostrar / ocultar ---------- */
    let visible = false;
    let reloj = 0;

    function mostrar() {
        if (visible) return;
        visible = true;
        overlay.hidden = false;
        overlay.setAttribute('aria-hidden', 'false');
        document.documentElement.classList.add('nye-open');
        if (document.body) document.body.classList.add('nye-open');
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { overlay.classList.add('is-on'); });
        });
        iniciarFuegos();
        if (closeBtn) {
            try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
        }
    }

    function cerrar() {
        if (!visible) return;
        visible = false;
        overlay.classList.remove('is-on');
        overlay.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('nye-open');
        if (document.body) document.body.classList.remove('nye-open');
        pausar();
        limpiar();
        setTimeout(function () { if (!visible) overlay.hidden = true; }, 750);
    }

    /* ---------- Disparo automático ---------- */
    function vigilar() {
        if (visible) return;
        const dif = objetivo().getTime() - Date.now();
        if (dif <= 0) {
            if (reloj) { clearInterval(reloj); reloj = 0; }
            mostrar();
            return;
        }
        if (dif < 4000) {
            // Cerca de la medianoche: alarma exacta en lugar de sondeo
            if (reloj) { clearInterval(reloj); reloj = 0; }
            setTimeout(function () { if (!visible) mostrar(); }, dif);
        }
    }

    /* ---------- Eventos ---------- */
    if (closeBtn) closeBtn.addEventListener('click', cerrar);

    document.addEventListener('keydown', function (e) {
        if (!visible) return;
        if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); cerrar(); return; }
        if (e.key === 'Tab' && closeBtn) { e.preventDefault(); closeBtn.focus(); }
    });

    document.addEventListener('visibilitychange', function () {
        if (!visible) return;
        if (document.hidden) pausar(); else reanudar();
    });

    function alRedimensionar() {
        if (!visible) return;
        medir();
    }
    window.addEventListener('resize', alRedimensionar, { passive: true });
    window.addEventListener('orientationchange', alRedimensionar, { passive: true });

    // Depuración / vista previa: window.__NYE.estado()
    window.__NYE = {
        mostrar: mostrar,
        cerrar: cerrar,
        objetivo: objetivo,
        estado: function () {
            return {
                visible: visible,
                proximo: objetivo().toISOString(),
                anio: objetivo().getFullYear(),
                cohets: cohets.length,
                chispas: chispas.length,
                destellos: destellos.length,
                corriendo: corriendo,
                lienzo: canvas ? (canvas.width + 'x' + canvas.height) : 'sin-canvas'
            };
        }
    };

    // Arranque
    const q = new URLSearchParams(location.search);
    const fuerza = q.get('nye') === '1' || q.get('nye') === 'on' || q.get('nye') === 'preview' || location.hash === '#nye';
    if (fuerza) {
        mostrar();
    } else {
        reloj = setInterval(vigilar, 700);
        vigilar();                      // por si la campana ya sonó (1 de enero temprano)
    }
})();