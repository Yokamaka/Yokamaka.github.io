/* ============================================================
   红鸢万事屋 Scarlet Kite's Nest · script.js
   功能：菜单分页切换、移动端菜单、飘落花瓣、
         统计数字动画、滚动显现、复制到剪贴板、
         服务器状态检测（第三方公共 API，无后端）
   ============================================================ */

/* ---------- 站点配置（请按需修改） ---------- */
const CONFIG = {
    mcServerAddress: 'frp-use.com:52242',   // 你的 MC 服务器地址（域名/IP:端口）
    qqGroup: '123456789',                   // 群号（与 HTML 中保持一致）
    petalCount: 18,                         // 飘落花瓣数量（0 可关闭）
};

/* ============================================================
   0. 核心 DOM 引用（需在其它逻辑之前声明）
   ============================================================ */
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

/* ============================================================
   1. 菜单分页切换
   ============================================================ */
const pages = document.querySelectorAll('.page');
const navLinks = document.querySelectorAll('[data-page]');
const pageMap = {};
pages.forEach(p => { pageMap[p.id] = p; });

function goToPage(id, updateHash = true) {
    const target = pageMap['page-' + id];
    if (!target) return;

    pages.forEach(p => p.classList.remove('active'));
    target.classList.add('active');

    // 导航高亮
    navLinks.forEach(l => {
        const on = l.dataset.page === id;
        l.classList.toggle('active', on);
    });

    // 关闭移动端菜单
    closeMobileMenu();

    if (updateHash) {
        history.replaceState(null, '', '#home');
        history.pushState(null, '', '#' + id);
    }

    // 触发页面内动画
    revealOnScroll();
    animateCounters();

    // 回顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 事件委托：任何带 data-page 的元素点击后切换分页
document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-page]');
    if (trigger) {
        e.preventDefault();
        goToPage(trigger.dataset.page);
    }
});

// 支持浏览器前进 / 后退
window.addEventListener('popstate', () => {
    const hash = location.hash.replace('#', '') || 'home';
    goToPage(hash, false);
});

/* ============================================================
   2. 移动端菜单
   ============================================================ */
function closeMobileMenu() {
    navToggle.classList.remove('open');
    navMenu.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
}

navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
});

/* ============================================================
   3. 顶部导航滚动效果
   ============================================================ */
const siteHeader = document.getElementById('siteHeader');

window.addEventListener('scroll', () => {
    siteHeader.classList.toggle('scrolled', window.scrollY > 24);
}, { passive: true });

/* ============================================================
   4. 飘落花瓣
   ============================================================ */
const petalColors = ['#9D2F2F', '#A9586B', '#7A2424', '#DB8B70'];

function spawnPetals(count) {
    for (let i = 0; i < count; i++) {
        const petal = document.createElement('span');
        petal.className = 'petal';
        const size = 6 + Math.random() * 10;
        petal.style.width = size + 'px';
        petal.style.height = size + 'px';
        petal.style.left = Math.random() * 100 + 'vw';
        petal.style.background = petalColors[i % petalColors.length];
        petal.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
        petal.style.animationDuration = (9 + Math.random() * 10) + 's';
        petal.style.animationDelay = (-Math.random() * 18) + 's';
        petal.style.opacity = (0.3 + Math.random() * 0.4).toFixed(2);
        document.body.appendChild(petal);
    }
}

if (CONFIG.petalCount > 0) spawnPetals(CONFIG.petalCount);

/* ============================================================
   5. 统计数字滚动动画
   ============================================================ */
const counters = document.querySelectorAll('.stat-num');
let countersDone = new Set();

function animateCounters() {
    counters.forEach(counter => {
        if (countersDone.has(counter)) return;
        const rect = counter.getBoundingClientRect();
        if (rect.top > window.innerHeight || rect.bottom < 0) return;

        countersDone.add(counter);
        const target = parseInt(counter.dataset.count, 10) || 0;
        const duration = 1400;
        const start = performance.now();

        function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
            counter.textContent = Math.round(eased * target);
            if (p < 1) requestAnimationFrame(tick);
            else counter.textContent = target;
        }
        requestAnimationFrame(tick);
    });
}

/* ============================================================
   6. 滚动显现动画
   ============================================================ */
const revealEls = document.querySelectorAll('.section-head, .card, .banner, .server-status, .timeline, .join-card, .rules, .steps');

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    revealEls.forEach(el => {
        el.classList.add('reveal');
        observer.observe(el);
    });
} else {
    revealEls.forEach(el => el.classList.add('visible'));
}

function revealOnScroll() {
    if ('IntersectionObserver' in window) {
        revealEls.forEach(el => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                el.classList.add('visible');
            }
        });
    }
}

/* ============================================================
   7. 复制到剪贴板 + Toast
   ============================================================ */
const toast = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        // 降级方案
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
        document.body.removeChild(ta);
        return ok;
    }
}

document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.dataset.copy;
    const ok = await copyText(text);
    showToast(ok ? `已复制：${text}` : '复制失败，请手动复制');
});

/* ============================================================
   8. 服务器状态检测（可选）
   使用公开的 mcsrvstat.us API，无需自建后端。
   若无法访问或服务器离线，会显示占位信息。
   ============================================================ */
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const bigPlayers = document.getElementById('bigPlayers');
const serverPlayers = document.getElementById('serverPlayers');
const serverVersion = document.getElementById('serverVersion');

async function loadServerStatus() {
    if (!statusDot) return;
    const address = CONFIG.mcServerAddress;

    // 展示配置中的版本信息
    try {
        const res = await fetch(`https://api.mcsrvstat.us/3/${address}`, {
            signal: AbortSignal.timeout(6000)
        });
        const data = await res.json();

        if (data && data.online) {
            statusDot.classList.add('online');
            statusText.textContent = '在线运行中';
            if (bigPlayers) bigPlayers.textContent = data.players && data.players.online != null ? data.players.online : '?';
            if (serverPlayers) serverPlayers.textContent = data.players && data.players.online != null
                ? `${data.players.online} / ${data.players.max != null ? data.players.max : '?'}`
                : '--';
            if (serverVersion && data.version) serverVersion.textContent = data.version;
        } else {
            statusText.textContent = '离线 / 未公开';
            statusDot.classList.remove('online');
            if (bigPlayers) bigPlayers.textContent = '--';
        }
    } catch (e) {
        // 网络不可达或跨域受限时静默降级
        statusText.textContent = '离线 / 未公开';
        statusDot.classList.remove('online');
    }
}

loadServerStatus();

/* ============================================================
   9. 初始定位（置于文件末尾，确保所有变量已就绪）
   ============================================================ */
const initialHash = location.hash.replace('#', '');
goToPage(initialHash && pageMap['page-' + initialHash] ? initialHash : 'home', false);
