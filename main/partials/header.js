
/* =========================================================
   PETJJANG - SHARED HEADER JAVASCRIPT
   공통 Header 기능 관리
========================================================= */


/* =========================================================
   1. 전역 변수
========================================================= */

let cachedSearchProducts = null;

let headerSearchRequestId = 0;


/* =========================================================
   2. HTML 보안 처리
========================================================= */

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => {
        const entities = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };

        return entities[char];
    });
}

function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightKeyword(text, keyword) {
    const safeText = String(text || '');
    const trimmed = String(keyword || '').trim();

    if (!trimmed) return safeText;

    const regex = new RegExp(
        `(${escapeRegExp(trimmed)})`,
        'gi'
    );

    return safeText.replace(
        regex,
        '<mark class="bg-amber-200 text-[#001952] px-0.5 rounded font-black">$1</mark>'
    );
}


/* =========================================================
   3. 상품 데이터 불러오기
========================================================= */

async function loadSearchProducts() {

    if (Array.isArray(cachedSearchProducts)) {
        return cachedSearchProducts;
    }

    const candidates = [
        '../goods_list/products.json',
        './goods_list/products.json',
        'products.json'
    ];

    for (const url of candidates) {

        try {
            const response = await fetch(url);

            if (!response.ok) continue;

            const products = await response.json();

            cachedSearchProducts = Array.isArray(products)
                ? products
                : [];

            return cachedSearchProducts;

        } catch (error) {
            console.warn('[Header] 상품 데이터 경로 확인:', url);
        }
    }

    cachedSearchProducts = [];

    return cachedSearchProducts;
}


/* =========================================================
   4. 추천 상품 출력
========================================================= */

async function renderTrendingProducts(products = null) {

    const container = document.getElementById(
        'search-trending-products'
    );

    if (!container) return;

    const productList = products || await loadSearchProducts();

    const picks = productList.slice(0, 5);

    if (picks.length === 0) {

        container.innerHTML = `
            <p class="col-span-full text-xs text-slate-400 py-4">
                추천 상품을 불러올 수 없습니다.
            </p>
        `;

        return;
    }

    container.innerHTML = picks.map((item, idx) => {

        const priceText =
            (Number(item.price) || 0).toLocaleString() + '원';

        const safeName = escapeHtml(item.name || '상품명 없음');
        const safeImg = escapeHtml(item.image || '');

        return `
            <a href="../shopping/detail.html?id=${idx}"
               onclick="closeSearchDropdown()"
               class="group flex flex-col justify-between p-2 rounded-xl hover:bg-slate-50 transition text-left">

                <div>
                    <div class="w-full h-24 rounded-lg bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center mb-2">

                        <img src="${safeImg}"
                             alt="${safeName}"
                             class="w-full h-full object-cover group-hover:scale-105 transition-transform"
                             onerror="this.src='https://via.placeholder.com/160?text=PetJjang';">

                    </div>

                    <p class="text-[11px] font-bold text-slate-800 line-clamp-2 leading-snug">
                        ${safeName}
                    </p>
                </div>

                <p class="text-xs font-black text-[#001952] mt-1.5 pt-1 border-t border-slate-100">
                    ${priceText}
                </p>

            </a>
        `;

    }).join('');
}


/* =========================================================
   5. 검색창 열기
========================================================= */

async function openSearchDropdown() {

    const dropdown = document.getElementById('search-dropdown');
    const input = document.getElementById('header-search-input');

    if (!dropdown || !input) return;

    dropdown.classList.remove('hidden');

    if (typeof syncMobileSearchDropdownWidth === 'function') {
        syncMobileSearchDropdownWidth();
    }

    const products = await loadSearchProducts();

    await renderTrendingProducts(products);

    handleLiveSearch(input.value, {
        isComposing: false
    });
}


/* =========================================================
   6. 검색창 닫기
========================================================= */

function closeSearchDropdown() {

    const dropdown = document.getElementById('search-dropdown');

    dropdown?.classList.add('hidden');
}


/* =========================================================
   7. 검색어 초기화
========================================================= */

function clearSearchInput() {

    const input = document.getElementById('header-search-input');

    if (!input) return;

    input.value = '';

    input.focus();

    handleLiveSearch('', {
        isComposing: false
    });
}


/* =========================================================
   8. 추천 검색어 선택
========================================================= */

function selectSearchKeyword(keyword) {

    const input = document.getElementById('header-search-input');

    if (!input) return;

    input.value = keyword;

    input.focus();

    handleLiveSearch(keyword, {
        isComposing: false
    });
}


/* =========================================================
   9. 전체 검색 페이지 이동
========================================================= */

function goToFullSearchPage() {

    const input = document.getElementById('header-search-input');

    const keyword = input?.value.trim() || '';

    window.location.href =
        `../shopping/shopping.html?keyword=${encodeURIComponent(keyword)}`;
}


/* =========================================================
   10. 검색 폼 제출
========================================================= */

function handleSearchFormSubmit(event) {

    if (event) {
        event.preventDefault();
    }

    goToFullSearchPage();

    return false;
}


/* =========================================================
   11. 실시간 검색
========================================================= */

async function handleLiveSearch(rawValue, event) {

    if (event && event.isComposing) {
        return;
    }

    const requestId = ++headerSearchRequestId;

    const clearBtn = document.getElementById('search-clear-btn');
    const defaultView = document.getElementById('search-default-view');
    const liveView = document.getElementById('search-live-view');
    const summaryEl = document.getElementById('search-live-summary');
    const resultsEl = document.getElementById('search-live-results');

    if (!defaultView || !liveView || !summaryEl || !resultsEl) {
        return;
    }

    const keyword = String(rawValue || '').trim();

    if (clearBtn) {
        clearBtn.classList.toggle('hidden', keyword.length === 0);
    }

    if (!keyword) {

        defaultView.classList.remove('hidden');
        liveView.classList.add('hidden');

        return;
    }

    defaultView.classList.add('hidden');
    liveView.classList.remove('hidden');

    const products = await loadSearchProducts();

    // 이전 검색 요청의 결과가 늦게 도착하는 경우 방지
    if (requestId !== headerSearchRequestId) {
        return;
    }

    const lower = keyword.toLowerCase();

    const matched = products
        .map((item, idx) => ({
            item,
            idx
        }))
        .filter(({ item }) => {

            const name = String(item.name || '').toLowerCase();
            const brand = String(item.brand || '').toLowerCase();

            return (
                name.includes(lower) ||
                brand.includes(lower)
            );
        });

    const safeKeyword = escapeHtml(keyword);

    summaryEl.innerHTML = `
        "<span class="text-orange-600">${safeKeyword}</span>"
        검색 결과
        <span class="text-slate-500 font-bold">
            (${matched.length}개)
        </span>
    `;

    if (matched.length === 0) {

        resultsEl.innerHTML = `
            <div class="py-8 text-center space-y-2">

                <p class="text-xs font-bold text-slate-500">
                    "${safeKeyword}"가 포함된 제품을 찾지 못했습니다.
                </p>

                <button type="button"
                        onclick="goToFullSearchPage()"
                        class="text-xs font-extrabold text-[#001952] underline">
                    전체 쇼핑몰에서 검색하기
                </button>

            </div>
        `;

        return;
    }

    resultsEl.innerHTML = matched
        .slice(0, 12)
        .map(({ item, idx }) => {

            const priceText =
                (Number(item.price) || 0).toLocaleString() + '원';

            const safeBrand = highlightKeyword(
                escapeHtml(item.brand || 'PetJjang'),
                safeKeyword
            );

            const safeName = highlightKeyword(
                escapeHtml(item.name || '상품명 없음'),
                safeKeyword
            );

            const safeAlt = escapeHtml(item.name || '상품');
            const safeImg = escapeHtml(item.image || '');

            return `
                <a href="../shopping/detail.html?id=${idx}"
                   onclick="closeSearchDropdown()"
                   class="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition">

                    <div class="flex items-center gap-3 min-w-0">

                        <img src="${safeImg}"
                             alt="${safeAlt}"
                             class="w-11 h-11 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                             onerror="this.src='https://via.placeholder.com/100?text=No+Img';">

                        <div class="min-w-0">

                            <span class="block text-[10px] font-extrabold text-orange-600 truncate">
                                ${safeBrand}
                            </span>

                            <p class="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                ${safeName}
                            </p>

                        </div>

                    </div>

                    <span class="text-xs sm:text-sm font-black text-[#001952] shrink-0">
                        ${priceText}
                    </span>

                </a>
            `;

        }).join('');
}


/* =========================================================
   12. 카테고리 메뉴 열기
========================================================= */

function openCategoryDrawer() {

    const drawer = document.getElementById('category-drawer');
    const backdrop = document.getElementById('category-drawer-backdrop');
    const btn = document.getElementById('category-menu-btn');
    const icon = document.getElementById('category-menu-icon');

    if (!drawer || !backdrop || !btn || !icon) return;

    drawer.classList.remove('-translate-x-full');

    backdrop.classList.remove('hidden');

    btn.setAttribute('aria-expanded', 'true');

    icon.classList.replace('fa-bars', 'fa-xmark');

    document.body.style.overflow = 'hidden';
}


/* =========================================================
   13. 카테고리 메뉴 닫기
========================================================= */

function closeCategoryDrawer() {

    const drawer = document.getElementById('category-drawer');
    const backdrop = document.getElementById('category-drawer-backdrop');
    const btn = document.getElementById('category-menu-btn');
    const icon = document.getElementById('category-menu-icon');

    if (!drawer || !backdrop || !btn || !icon) return;

    drawer.classList.add('-translate-x-full');

    backdrop.classList.add('hidden');

    btn.setAttribute('aria-expanded', 'false');

    icon.classList.replace('fa-xmark', 'fa-bars');

    document.body.style.overflow = '';
}


/* =========================================================
   14. 카테고리 메뉴 토글
========================================================= */

function toggleCategoryDrawer() {

    const drawer = document.getElementById('category-drawer');

    if (!drawer) return;

    if (drawer.classList.contains('-translate-x-full')) {
        openCategoryDrawer();
    } else {
        closeCategoryDrawer();
    }
}


/* =========================================================
   15. 하위 카테고리 메뉴
========================================================= */

function toggleSubMenu(subId, btnEl) {

    const sub = document.getElementById(subId);

    const arrow = btnEl?.querySelector('i');

    if (!sub) return;

    sub.classList.toggle('hidden');

    if (arrow) {
        arrow.classList.toggle('rotate-90');
    }
}


/* =========================================================
   16. 마이페이지
   기존 index.js에 기능이 있으면 해당 기능을 우선 사용
========================================================= */

function handleMyPageClick() {

    if (typeof window.openMyPage === 'function') {
        window.openMyPage();
        return;
    }

    if (typeof window.showPetjjangNotice === 'function') {
        window.showPetjjangNotice('로그인 후 이용할 수 있습니다.');
        return;
    }

    console.warn('[Header] 마이페이지 기능이 연결되지 않았습니다.');
}


/* =========================================================
   17. Header 내부 이벤트 초기화
========================================================= */

function initHeaderEvents() {

    const input = document.getElementById('header-search-input');

    if (input && !input.dataset.headerInitialized) {

        input.dataset.headerInitialized = 'true';

        input.addEventListener('input', event => {
            handleLiveSearch(event.target.value, event);
        });

        input.addEventListener('focus', () => {
            openSearchDropdown();
        });

        input.addEventListener('keydown', event => {

            if (event.key === 'Escape') {
                closeSearchDropdown();
            }

            if (event.key === 'Enter') {
                event.preventDefault();
                goToFullSearchPage();
            }
        });
    }

    // Header 외부 클릭 시 검색창 닫기
    if (!document.body.dataset.headerClickInitialized) {

        document.body.dataset.headerClickInitialized = 'true';

        document.addEventListener('click', event => {

            const wrapper = document.getElementById('search-box-wrapper');

            if (wrapper && !wrapper.contains(event.target)) {
                closeSearchDropdown();
            }
        });
    }

    // ESC 키 처리
    if (!document.body.dataset.headerEscapeInitialized) {

        document.body.dataset.headerEscapeInitialized = 'true';

        document.addEventListener('keydown', event => {

            if (event.key === 'Escape') {
                closeSearchDropdown();
                closeCategoryDrawer();
            }
        });
    }

    console.log('[Header] 이벤트 초기화 완료');
}


/* =========================================================
   18. Header 로드 완료 이벤트
========================================================= */

document.addEventListener('header:loaded', async () => {

    console.log('[Header] 공통 Header 로드 확인');

    initHeaderEvents();

    const products = await loadSearchProducts();

    renderTrendingProducts(products);

    if (typeof syncMobileSearchLayout === 'function') {
        syncMobileSearchLayout();
    }

    if (typeof syncMobileSearchDropdownWidth === 'function') {
        syncMobileSearchDropdownWidth();
    }

    if (typeof syncAuthUI === 'function') {
        syncAuthUI();
    }

    if (typeof updateHeaderCartBadge === 'function') {
        updateHeaderCartBadge();
    }

});


/* =========================================================
   19. 다른 JS 파일에서 사용할 수 있도록 전역 등록
========================================================= */

Object.assign(window, {
    loadSearchProducts,
    renderTrendingProducts,

    openSearchDropdown,
    closeSearchDropdown,
    clearSearchInput,
    selectSearchKeyword,

    goToFullSearchPage,
    handleSearchFormSubmit,
    handleLiveSearch,

    openCategoryDrawer,
    closeCategoryDrawer,
    toggleCategoryDrawer,
    toggleSubMenu,

    handleMyPageClick,

    initHeaderEvents
});
