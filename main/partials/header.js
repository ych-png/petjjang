/* =========================================================
   PETJJANG - SHARED HEADER JAVASCRIPT
   공통 Header 및 장바구니 모달 기능 관리
========================================================= */


/* =========================================================
1. 전역 변수
========================================================= */

let cachedSearchProducts = null;

let headerSearchRequestId = 0;

var CART_STORAGE_KEY = window.CART_STORAGE_KEY || 'petjjang_cart';
window.CART_STORAGE_KEY = CART_STORAGE_KEY;

const HEADER_CART_STORAGE_KEY = CART_STORAGE_KEY;

let headerSelectedCartIndexes = new Set();

let headerCartInitializedSelection = false;


/* =========================================================
2. HTML 보안 처리
========================================================= */

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = String(value ?? '');
    return div.innerHTML;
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
17. 장바구니 데이터 및 수량(최소 1개) 제어
========================================================= */

function normalizeCartQty(qty) {
    const parsed = parseInt(qty, 10);
    return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

function getHeaderCartItems() {
    try {
        const raw = JSON.parse(localStorage.getItem(HEADER_CART_STORAGE_KEY))
            || JSON.parse(localStorage.getItem('belluna_cart'))
            || [];
        return Array.isArray(raw)
            ? raw.map(item => ({
                ...item,
                price: Number(item.price) || 0,
                quantity: normalizeCartQty(item.quantity)
            }))
            : [];
    } catch (_) {
        return [];
    }
}

function saveHeaderCartItems(items) {
    const normalized = (Array.isArray(items) ? items : []).map(item => ({
        ...item,
        price: Number(item.price) || 0,
        quantity: normalizeCartQty(item.quantity)
    }));

    localStorage.setItem(HEADER_CART_STORAGE_KEY, JSON.stringify(normalized));
    updateHeaderCartBadge(normalized);
}

function updateHeaderCartBadge(items = null) {
    const list = Array.isArray(items) ? items : getHeaderCartItems();
    const totalQty = list.reduce((sum, item) => sum + normalizeCartQty(item.quantity), 0);

    const headerBadge = document.getElementById('header-cart-badge');
    if (headerBadge) headerBadge.innerText = totalQty;

    const cartBadge = document.getElementById('cart-badge');
    if (cartBadge) cartBadge.innerText = totalQty;

    const modalCountLabel = document.getElementById('cart-modal-count-label');
    if (modalCountLabel) modalCountLabel.innerText = `(${totalQty})`;
}

function syncHeaderCartSelection(items, selectAllByDefault = false) {
    if (!Array.isArray(items) || items.length === 0) {
        headerSelectedCartIndexes.clear();
        return;
    }

    if (selectAllByDefault) {
        headerSelectedCartIndexes = new Set(items.map((_, idx) => idx));
        return;
    }

    const next = new Set();
    headerSelectedCartIndexes.forEach(idx => {
        if (idx >= 0 && idx < items.length) {
            next.add(idx);
        }
    });
    headerSelectedCartIndexes = next;
}

function renderCartModalList() {
    const listEl = document.getElementById('cart-items-list');
    const selectAllEl = document.getElementById('cart-select-all');
    const summaryEl = document.getElementById('cart-selected-summary');
    const subtotalEl = document.getElementById('cart-subtotal-price');
    const shippingEl = document.getElementById('cart-shipping-fee');
    const totalPriceEl = document.getElementById('modal-total-price');
    const totalSavedEl = document.getElementById('modal-total-saved');
    const savedBadgeEl = document.getElementById('modal-saved-badge');
    const checkoutBtn = document.getElementById('cart-checkout-btn');

    const items = getHeaderCartItems();
    updateHeaderCartBadge(items);

    if (!listEl) return;

    if (!headerCartInitializedSelection && items.length > 0) {
        headerSelectedCartIndexes = new Set(items.map((_, idx) => idx));
        headerCartInitializedSelection = true;
    } else {
        syncHeaderCartSelection(items, false);
    }

    if (items.length === 0) {
        headerCartInitializedSelection = false;
        listEl.innerHTML = `
            <div class="py-12 text-center space-y-2">
                <p class="text-sm font-bold text-slate-500">장바구니에 담긴 상품이 없습니다.</p>
                <p class="text-xs text-slate-400">원하는 상품을 골라 담아보세요.</p>
            </div>
        `;

        if (selectAllEl) {
            selectAllEl.checked = false;
            selectAllEl.indeterminate = false;
        }
        if (summaryEl) summaryEl.innerText = '(0 / 0)';
        if (subtotalEl) subtotalEl.innerText = '0원';
        if (shippingEl) shippingEl.innerText = '+0원';
        if (totalPriceEl) totalPriceEl.innerText = '0원';
        if (totalSavedEl) totalSavedEl.innerText = '0원 (적립 0P)';
        if (savedBadgeEl) savedBadgeEl.innerText = '절약 0P';
        if (checkoutBtn) {
            checkoutBtn.disabled = true;
            checkoutBtn.innerText = '상품을 선택해주세요';
        }
        return;
    }

    let selectedSubtotal = 0;
    let selectedCount = 0;

    listEl.innerHTML = items.map((item, idx) => {
        const qty = normalizeCartQty(item.quantity);
        const unitPrice = Number(item.price) || 0;
        const lineTotal = unitPrice * qty;
        const isChecked = headerSelectedCartIndexes.has(idx);

        if (isChecked) {
            selectedSubtotal += lineTotal;
            selectedCount += 1;
        }

        const safeName = escapeHtml(item.name || '상품명 없음');
        const safeBrand = escapeHtml(item.brand || 'PetJjang');
        const safeOption = escapeHtml(item.option || `${safeBrand}, ${qty}개`);
        const safeImg = escapeHtml(item.image || 'https://via.placeholder.com/160?text=PetJjang');

        return `
            <div class="p-4 sm:p-5 flex items-start gap-3 sm:gap-4 bg-white">
                <input type="checkbox"
                       class="cart-item-checkbox mt-1 w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
                       data-index="${idx}"
                       ${isChecked ? 'checked' : ''}>

                <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                    <img src="${safeImg}"
                         alt="${safeName}"
                         class="w-full h-full object-cover"
                         onerror="this.src='https://via.placeholder.com/160?text=No+Img';">
                </div>

                <div class="flex-1 min-w-0 space-y-1.5">
                    <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                            <p class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${safeName}</p>
                            <p class="text-[11px] text-slate-500 font-medium mt-0.5">옵션: ${safeOption}</p>
                        </div>
                        <button type="button"
                                class="cart-remove-btn text-xs font-bold text-slate-400 hover:text-slate-800 underline shrink-0"
                                data-index="${idx}">
                            삭제
                        </button>
                    </div>

                    <div class="pt-1">
                        <p class="text-sm sm:text-base font-black text-slate-900">${lineTotal.toLocaleString()}원</p>
                        <p class="text-[11px] text-slate-400">(1개당 ${unitPrice.toLocaleString()}원)</p>
                    </div>

                    <div class="pt-2 flex items-center">
                        <div class="inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-white">
                            <button type="button"
                                    class="cart-qty-minus w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 text-xs font-bold"
                                    data-index="${idx}"
                                    aria-label="수량 감소">
                                -
                            </button>
                            <span class="px-3 text-xs font-extrabold text-slate-900 select-none">${qty}</span>
                            <button type="button"
                                    class="cart-qty-plus w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 text-xs font-bold"
                                    data-index="${idx}"
                                    aria-label="수량 증가">
                                +
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    if (selectAllEl) {
        selectAllEl.checked = selectedCount === items.length && items.length > 0;
        selectAllEl.indeterminate = selectedCount > 0 && selectedCount < items.length;
    }
    if (summaryEl) {
        summaryEl.innerText = `(${selectedCount} / ${items.length})`;
    }

    const shippingFee = selectedCount > 0 && selectedSubtotal < 30000 ? 3000 : 0;
    const finalPay = selectedSubtotal + shippingFee;
    const savedPoint = Math.floor(selectedSubtotal * 0.05);

    if (subtotalEl) subtotalEl.innerText = `${selectedSubtotal.toLocaleString()}원`;
    if (shippingEl) shippingEl.innerText = `+${shippingFee.toLocaleString()}원`;
    if (totalPriceEl) totalPriceEl.innerText = `${finalPay.toLocaleString()}원`;
    if (totalSavedEl) totalSavedEl.innerText = `${savedPoint.toLocaleString()}원 (적립 ${savedPoint.toLocaleString()}P)`;
    if (savedBadgeEl) savedBadgeEl.innerText = `절약 ${savedPoint.toLocaleString()}P`;

    if (checkoutBtn) {
        checkoutBtn.disabled = selectedCount === 0;
        checkoutBtn.innerText = selectedCount === 0
            ? '상품을 선택해주세요'
            : `${finalPay.toLocaleString()}원 주문하기`;
    }
}

function openCartModal() {
    const items = getHeaderCartItems();
    syncHeaderCartSelection(items, true);
    headerCartInitializedSelection = true;

    const modal = document.getElementById('cart-modal');
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    renderCartModalList();
}

function closeCartModal() {
    const modal = document.getElementById('cart-modal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = '';
    }
}

function clearCart() {
    saveHeaderCartItems([]);
    headerSelectedCartIndexes.clear();
    headerCartInitializedSelection = false;
    renderCartModalList();
}

function checkoutOrder() {
    const items = getHeaderCartItems();
    const selectedItems = items.filter((_, idx) => headerSelectedCartIndexes.has(idx));

    if (selectedItems.length === 0) {
        if (typeof window.showPetjjangNotice === 'function') {
            window.showPetjjangNotice('주문할 상품을 선택해 주세요.');
        } else {
            alert('주문할 상품을 선택해 주세요.');
        }
        return;
    }

    const remainingItems = items.filter((_, idx) => !headerSelectedCartIndexes.has(idx));
    saveHeaderCartItems(remainingItems);
    headerSelectedCartIndexes.clear();
    headerCartInitializedSelection = false;
    renderCartModalList();
    closeCartModal();

    if (typeof window.showPetjjangNotice === 'function') {
        window.showPetjjangNotice('주문이 접수되었습니다.');
    } else {
        alert('주문이 접수되었습니다.');
    }
}


/* =========================================================
18. Header 및 장바구니 내부 이벤트 초기화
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

    if (!document.body.dataset.headerCartDelegationInitialized) {

        document.body.dataset.headerCartDelegationInitialized = 'true';

        document.addEventListener('change', event => {
            if (event.target && event.target.id === 'cart-select-all') {
                const items = getHeaderCartItems();
                if (event.target.checked) {
                    headerSelectedCartIndexes = new Set(items.map((_, idx) => idx));
                } else {
                    headerSelectedCartIndexes.clear();
                }
                headerCartInitializedSelection = true;
                renderCartModalList();
                return;
            }

            if (event.target && event.target.classList.contains('cart-item-checkbox')) {
                const idx = Number(event.target.getAttribute('data-index'));
                if (event.target.checked) {
                    headerSelectedCartIndexes.add(idx);
                } else {
                    headerSelectedCartIndexes.delete(idx);
                }
                headerCartInitializedSelection = true;
                renderCartModalList();
            }
        });

        document.addEventListener('click', event => {
            const minusBtn = event.target.closest('.cart-qty-minus');
            if (minusBtn) {
                const idx = Number(minusBtn.getAttribute('data-index'));
                const items = getHeaderCartItems();
                if (!items[idx]) return;
                items[idx].quantity = Math.max(1, normalizeCartQty(items[idx].quantity) - 1);
                saveHeaderCartItems(items);
                renderCartModalList();
                return;
            }

            const plusBtn = event.target.closest('.cart-qty-plus');
            if (plusBtn) {
                const idx = Number(plusBtn.getAttribute('data-index'));
                const items = getHeaderCartItems();
                if (!items[idx]) return;
                items[idx].quantity = normalizeCartQty(items[idx].quantity) + 1;
                saveHeaderCartItems(items);
                renderCartModalList();
                return;
            }

            const removeBtn = event.target.closest('.cart-remove-btn');
            if (removeBtn) {
                const idx = Number(removeBtn.getAttribute('data-index'));
                const items = getHeaderCartItems().filter((_, i) => i !== idx);
                saveHeaderCartItems(items);
                syncHeaderCartSelection(items, false);
                renderCartModalList();
                return;
            }

            const deleteSelectedBtn = event.target.closest('#cart-delete-selected-btn');
            if (deleteSelectedBtn) {
                if (headerSelectedCartIndexes.size === 0) return;
                const items = getHeaderCartItems().filter((_, i) => !headerSelectedCartIndexes.has(i));
                saveHeaderCartItems(items);
                headerSelectedCartIndexes.clear();
                renderCartModalList();
            }
        });
    }

    if (!document.body.dataset.headerClickInitialized) {

        document.body.dataset.headerClickInitialized = 'true';

        document.addEventListener('click', event => {

            const wrapper = document.getElementById('search-box-wrapper');

            if (wrapper && !wrapper.contains(event.target)) {
                closeSearchDropdown();
            }
        });
    }

    if (!document.body.dataset.headerEscapeInitialized) {

        document.body.dataset.headerEscapeInitialized = 'true';

        document.addEventListener('keydown', event => {

            if (event.key === 'Escape') {
                closeSearchDropdown();
                closeCategoryDrawer();
                closeCartModal();
            }
        });
    }

    console.log('[Header] 이벤트 초기화 완료');
}


/* =========================================================
19. Header 로드 완료 및 DOM 준비 이벤트
========================================================= */

async function syncHeaderCartOnReady() {
    const items = getHeaderCartItems();
    updateHeaderCartBadge(items);
    if (!headerCartInitializedSelection && items.length > 0) {
        syncHeaderCartSelection(items, true);
        headerCartInitializedSelection = true;
    }
    renderCartModalList();
}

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

    await syncHeaderCartOnReady();

});

window.addEventListener('DOMContentLoaded', () => {
    syncHeaderCartOnReady();
});


/* =========================================================
20. 다른 JS 파일에서 사용할 수 있도록 전역 등록
========================================================= */

const headerPublicExports = {
    escapeHtml,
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

    normalizeCartQty,
    getHeaderCartItems,
    saveHeaderCartItems,
    updateHeaderCartBadge,
    renderCartModalList,
    openCartModal,
    closeCartModal,
    clearCart,
    checkoutOrder,

    initHeaderEvents
};

Object.assign(window, headerPublicExports);

window.addEventListener('load', () => {
    Object.assign(window, headerPublicExports);
    syncHeaderCartOnReady();
});
