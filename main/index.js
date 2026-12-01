const CART_STORAGE_KEY = 'petjjang_cart';
let isAccountMenuOpen = false;
let bannerTimerId = null;

const TRENDING_SEARCH_ITEMS = [
    { name: '내츄럴코어 독 사료', brand: '내츄럴코어', price: '24,900원', icon: '🦴', keyword: '내츄럴코어' },
    { name: '로얄캐닌 인도어', brand: '로얄캐닌', price: '32,000원', icon: '🐱', keyword: '로얄캐닌' },
    { name: 'ANF 6Free 사료', brand: 'ANF', price: '28,500원', icon: '🐶', keyword: 'ANF' },
    { name: '템테이션 고양이 간식', brand: '템테이션', price: '5,900원', icon: '🐟', keyword: '템테이션' },
    { name: '펫짱 대용량 배변패드', brand: '펫짱', price: '13,900원', icon: '🧻', keyword: '배변패드' }
];

const PROMO_TICKER_MESSAGES = [
    {
        highlight: '한국애견연맹 공식복지몰',
        highlightClass: 'text-amber-300 font-black',
        text: ' 오픈기념 특별 할인이벤트(포인트 자동적립)'
    },
    {
        highlight: '떨이장터',
        highlightClass: 'text-emerald-400 font-black',
        text: ' : 깜짝 놀랄만한 파격세일을 경험해 보세요!'
    },
    {
        highlight: '인터넷 최저가',
        highlightClass: 'text-sky-300 font-black',
        text: '로 구매하고 포인트도 자동적립, 반려동물 복지로 활용'
    }
];

function escapeHtml(str) {
return String(str ?? '')
.replace(/&/g, '\u0026amp;')
.replace(/</g, '\u0026lt;')
.replace(/>/g, '\u0026gt;')
.replace(/"/g, '\u0026quot;')
.replace(/'/g, '\u0026#39;');
}

function resolveRelativeUrl(relativePath) {
    try {
        return new URL(relativePath, window.location.href).href;
    } catch (_) {
        return relativePath;
    }
}

function showNotice(message, onConfirm) {
    const modal = document.getElementById('petjjang-notice-modal');
    const msgEl = document.getElementById('petjjang-notice-message');
    const okBtn = document.getElementById('petjjang-notice-ok-btn');

    if (!modal || !msgEl || !okBtn) {
        alert(message);
        if (typeof onConfirm === 'function') onConfirm();
        return;
    }

    msgEl.textContent = message;
    modal.classList.remove('hidden');

    okBtn.onclick = () => {
        modal.classList.add('hidden');
        if (typeof onConfirm === 'function') onConfirm();
    };
}

// 1. 로그인 상태 및 계정 메뉴 제어
function checkIsLoggedIn() {
    return localStorage.getItem('isLoggedIn') === 'true' || sessionStorage.getItem('isLoggedIn') === 'true';
}

function getLoggedInUserName() {
    return sessionStorage.getItem('userName')
        || localStorage.getItem('userName')
        || sessionStorage.getItem('userUsername')
        || localStorage.getItem('userUsername')
        || '회원';
}

function consumeWelcomeNotice() {
    const justLoggedIn = sessionStorage.getItem('justLoggedIn') === 'true'
        || localStorage.getItem('justLoggedIn') === 'true';
    if (justLoggedIn) {
        sessionStorage.removeItem('justLoggedIn');
        localStorage.removeItem('justLoggedIn');
        showNotice('환영합니다.');
    }
}

function toggleAccountMenu(e) {
    if (e) e.stopPropagation();
    isAccountMenuOpen = !isAccountMenuOpen;
    syncAuthUI();
}

function closeAccountMenu() {
    if (!isAccountMenuOpen) return;
    isAccountMenuOpen = false;
    syncAuthUI();
}

function handleMyPageClick(e) {
    if (checkIsLoggedIn()) {
        if (e) e.preventDefault();
        window.location.href = resolveRelativeUrl('../mypage/my.html');
        return false;
    }

    if (e) e.preventDefault();
    const loginUrl = resolveRelativeUrl('../sign/login.html');
    showNotice('로그인이 필요합니다.', () => {
        window.location.href = loginUrl;
    });
    return false;
}

function syncAuthUI() {
    const loggedIn = checkIsLoggedIn();
    const userName = escapeHtml(getLoggedInUserName());
    const headerAuth = document.getElementById('header-auth-area');
    const drawerAuth = document.getElementById('drawer-auth-area');
    const bannerActionBtn = document.getElementById('banner-action-btn');

    if (headerAuth) {
        const labelText = loggedIn ? `${userName}님` : 'Account';
        const chevronClass = isAccountMenuOpen ? 'fa-chevron-up' : 'fa-chevron-down';
        const loginHref = resolveRelativeUrl('../sign/login.html');
        const signupHref = resolveRelativeUrl('../sign/signup.html');
        const myPageHref = resolveRelativeUrl('../mypage/my.html');

        const dropdownMenuHtml = isAccountMenuOpen
            ? (loggedIn
                ? `
                    <div id="account-dropdown-menu" onclick="event.stopPropagation()"
                         class="absolute right-0 top-[calc(100%+10px)] w-52 bg-white text-slate-900 rounded-md shadow-2xl border border-slate-200 p-3 z-50 space-y-2">
                        <a href="${myPageHref}" onclick="return handleMyPageClick(event)"
                           class="w-full h-11 bg-[#001952] hover:bg-blue-950 text-white text-xs sm:text-sm font-bold rounded-md flex items-center justify-center transition">
                            마이페이지
                        </a>
                        <button type="button" onclick="handleLogout()"
                                class="w-full h-11 bg-white hover:bg-slate-50 text-[#001952] border-[1.5px] border-[#001952] text-xs sm:text-sm font-bold rounded-md flex items-center justify-center transition">
                            로그아웃
                        </button>
                    </div>
                `
                : `
                    <div id="account-dropdown-menu" onclick="event.stopPropagation()"
                         class="absolute right-0 top-[calc(100%+10px)] w-52 bg-white text-slate-900 rounded-md shadow-2xl border border-slate-200 p-3 z-50 space-y-2">
                        <a href="${loginHref}"
                           class="w-full h-11 bg-[#001952] hover:bg-blue-950 text-white text-xs sm:text-sm font-bold rounded-md flex items-center justify-center transition">
                            로그인
                        </a>
                        <a href="${signupHref}" onclick="return handleSignupClick(event)"
                           class="w-full h-11 bg-white hover:bg-slate-50 text-[#001952] border-[1.5px] border-[#001952] text-xs sm:text-sm font-bold rounded-md flex items-center justify-center transition">
                            회원가입
                        </a>
                    </div>
                `)
            : '';

        headerAuth.innerHTML = `
            <button type="button" id="account-trigger-btn" onclick="toggleAccountMenu(event)"
                    aria-expanded="${isAccountMenuOpen}" aria-haspopup="true"
                    class="flex flex-col items-center justify-center text-white hover:text-amber-300 transition py-1 px-1.5 rounded-lg">
                <span class="relative inline-flex items-center justify-center">
                    <i class="fa-regular fa-user text-lg sm:text-xl"></i>
                    <i class="fa-solid ${chevronClass} text-[10px] ml-1.5"></i>
                </span>
                <span class="text-[11px] font-medium mt-0.5 leading-none">${labelText}</span>
            </button>
            ${dropdownMenuHtml}
        `;
    }

    if (drawerAuth) {
        drawerAuth.className = 'p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2';
        if (loggedIn) {
            drawerAuth.innerHTML = `
                <a href="../mypage/my.html" onclick="closeCategoryDrawer(); return handleMyPageClick(event);"
                   class="bg-[#001952] hover:bg-blue-900 text-white text-center text-xs font-extrabold py-2.5 rounded-lg transition">
                    마이페이지
                </a>
                <button type="button" onclick="closeCategoryDrawer(); handleLogout();"
                        class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-center text-xs font-extrabold py-2.5 rounded-lg transition">
                    로그아웃
                </button>
            `;
        } else {
            drawerAuth.innerHTML = `
                <a href="../sign/login.html" onclick="closeCategoryDrawer()"
                   class="bg-white border border-slate-300 text-[#001952] text-center text-xs font-extrabold py-2.5 rounded-lg hover:bg-slate-100 transition">
                    로그인
                </a>
                <a href="../sign/signup.html" onclick="closeCategoryDrawer(); return handleSignupClick(event);"
                   class="bg-[#001952] text-white text-center text-xs font-extrabold py-2.5 rounded-lg hover:bg-blue-900 transition">
                    회원가입
                </a>
            `;
        }
    }

    if (bannerActionBtn) {
        if (loggedIn) {
            bannerActionBtn.innerText = '마이페이지 바로가기';
            bannerActionBtn.href = '../mypage/my.html';
            bannerActionBtn.onclick = handleMyPageClick;
        } else {
            bannerActionBtn.innerText = '정회원 · 준회원 가입';
            bannerActionBtn.href = '../sign/signup.html';
            bannerActionBtn.onclick = handleSignupClick;
        }
    }
}

function handleLogout() {
    isAccountMenuOpen = false;
    ['isLoggedIn', 'justLoggedIn', 'userName', 'userPhone', 'userUsername'].forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    });
    sessionStorage.removeItem('guestEmail');
    syncAuthUI();
    showNotice('로그아웃되었습니다.', () => {
        window.location.href = resolveRelativeUrl('index.html');
    });
}

// 2. 좌우 가로 스크롤
function scrollCarousel(id, amount) {
    const el = document.getElementById(id);
    if (el) el.scrollBy({ left: amount, behavior: 'smooth' });
}

// 3. 장바구니 기능
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_STORAGE_KEY))
            || JSON.parse(localStorage.getItem('belluna_cart'))
            || [];
    } catch (_) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    updateHeaderCartBadge();
}

function updateHeaderCartBadge() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const badge = document.getElementById('header-cart-badge');
    if (badge) badge.innerText = count;
}

function addProductWithTier(name, price, savedPoint, tierLabel) {
    const cart = getCart();
    const fullName = `[${tierLabel}] ${name}`;
    const idx = cart.findIndex(item => item.name === fullName);
    if (idx > -1) {
        cart[idx].quantity = (cart[idx].quantity || 1) + 1;
    } else {
        cart.push({
            name: fullName,
            brand: '펫짱 특가',
            price: Number(price) || 0,
            saved: Number(savedPoint) || 0,
            quantity: 1
        });
    }
    saveCart(cart);
    showNotice('장바구니에 담았습니다.');
}

function openCartModal() {
    const modal = document.getElementById('cart-modal');
    if (!modal) {
        window.location.href = resolveRelativeUrl('../shopping/shopping.html');
        return;
    }
    renderCartItems();
    modal.classList.remove('hidden');
}

function closeCartModal() {
    document.getElementById('cart-modal')?.classList.add('hidden');
}

function renderCartItems() {
    const listEl = document.getElementById('cart-items-list');
    if (!listEl) return;

    const cart = getCart();
    listEl.innerHTML = '';

    if (cart.length === 0) {
        listEl.innerHTML = '<p class="text-center text-xs text-slate-400 py-6">장바구니에 담긴 상품이 없습니다.</p>';
        updateCartSummary();
        return;
    }

    cart.forEach((item, index) => {
        const qty = item.quantity || 1;
        const row = document.createElement('div');
        row.className = 'pt-2.5 first:pt-0 flex items-center justify-between gap-2 text-xs';
        row.innerHTML = `
            <div class="truncate">
                <p class="font-bold text-slate-900 truncate">${escapeHtml(item.name)}</p>
                <span class="text-slate-500">${Number(item.price || 0).toLocaleString()}원 × ${qty}개</span>
                <span class="text-emerald-600 font-bold ml-1">(+${((Number(item.saved) || 0) * qty).toLocaleString()}P 절약)</span>
            </div>
            <button type="button" onclick="removeCartItem(${index})" class="text-slate-400 hover:text-rose-500 p-1"><i class="fa-solid fa-trash-can"></i></button>
        `;
        listEl.appendChild(row);
    });
    updateCartSummary();
}

function removeCartItem(index) {
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
    renderCartItems();
}

function clearCart() {
    localStorage.removeItem(CART_STORAGE_KEY);
    localStorage.removeItem('belluna_cart');
    saveCart([]);
    renderCartItems();
}

function getUsedCareOptionPoints() {
    let used = 0;
    document.querySelectorAll('.care-option-chk:checked').forEach(chk => {
        used += Number(chk.getAttribute('data-cost') || 0);
    });
    return used;
}

function updateCartSummary() {
    const cart = getCart();
    const totalPrice = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
    const totalSaved = cart.reduce((sum, item) => sum + ((Number(item.saved) || 0) * (Number(item.quantity) || 1)), 0);
    const remainingPoints = totalSaved - getUsedCareOptionPoints();

    const totalPriceEl = document.getElementById('modal-total-price');
    const totalSavedEl = document.getElementById('modal-total-saved');
    const savedBadgeEl = document.getElementById('modal-saved-badge');

    if (totalPriceEl) totalPriceEl.innerText = totalPrice.toLocaleString() + '원';
    if (totalSavedEl) totalSavedEl.innerText = `${totalSaved.toLocaleString()}원 (잔여 ${remainingPoints.toLocaleString()}P)`;
    if (savedBadgeEl) savedBadgeEl.innerText = `절약 ${totalSaved.toLocaleString()}P`;
}

function checkoutOrder() {
    const cart = getCart();
    if (cart.length === 0) {
        showNotice('장바구니에 상품을 먼저 담아주세요.');
        return;
    }
    const totalSaved = cart.reduce((sum, item) => sum + ((Number(item.saved) || 0) * (Number(item.quantity) || 1)), 0);
    if (getUsedCareOptionPoints() > totalSaved) {
        showNotice('절약 포인트가 부족합니다.');
        return;
    }

    clearCart();
    closeCartModal();
    showNotice('주문이 완료되었습니다.');
}

// 4. 모달 제어
function openPartnerModal() {
    document.getElementById('partner-modal')?.classList.remove('hidden');
}

function closePartnerModal() {
    document.getElementById('partner-modal')?.classList.add('hidden');
}

function submitPartnerApply(e) {
    e.preventDefault();
    closePartnerModal();
    showNotice('입점 신청이 접수되었습니다.');
}

function openGiftCardModal() {
    document.getElementById('giftcard-modal')?.classList.remove('hidden');
}

function closeGiftCardModal() {
    document.getElementById('giftcard-modal')?.classList.add('hidden');
}

// 5. 모바일/PC 회원가입 분기
function isMobileDevice() {
    const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isSmallWidth = window.innerWidth <= 768;
    const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    return isMobileUA || (isSmallWidth && hasTouch);
}

function handleSignupClick(e) {
    if (checkIsLoggedIn()) return true;
    const signupUrl = resolveRelativeUrl('../sign/signup.html');
    if (isMobileDevice()) {
        window.location.href = signupUrl;
        return false;
    }
    if (e) e.preventDefault();

    const width = 400, height = 480;
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);
    const qrWindow = window.open('', 'QRWindow', `width=${width},height=${height},top=${top},left=${left},resizable=no`);

    if (!qrWindow) {
        window.location.href = signupUrl;
        return false;
    }

    qrWindow.document.write(`
        <!DOCTYPE html>
        <html lang="ko">
        <head>
            <meta charset="UTF-8">
            <title>펫짱 회원가입 QR코드</title>
            <script src="https://cdn.tailwindcss.com"><\/script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
        </head>
        <body class="bg-[#001952] text-white flex flex-col items-center justify-center min-h-screen p-6 text-center">
            <h2 class="text-lg font-black text-amber-300 mb-1">펫짱 회원가입 QR코드</h2>
            <p class="text-xs text-blue-100 mb-6">스마트폰 카메라로 스캔하시면<br>모바일 회원가입 페이지로 바로 이동합니다.</p>
            <div class="p-4 bg-white rounded-2xl shadow-xl mb-6"><div id="popup-qrcode"></div></div>
            <a href="${signupUrl}" target="_blank" class="text-xs text-amber-300 underline mb-4">PC에서 회원가입 계속하기</a>
            <button onclick="window.close()" class="w-full bg-white/15 text-white font-bold py-2 rounded-lg text-xs">창 닫기</button>
            <script>new QRCode(document.getElementById("popup-qrcode"), { text: "${signupUrl}", width: 160, height: 160 });<\/script>
        </body>
        </html>
    `);
    return false;
}

// 6. 히어로 슬라이더 제어
let currentSlide = 0;

function showSlide(index) {
    const slides = document.querySelectorAll('.banner-slide');
    const indicator = document.getElementById('slide-indicator');
    if (slides.length === 0) return;

    const safeIndex = ((index % slides.length) + slides.length) % slides.length;
    currentSlide = safeIndex;
    slides.forEach((slide, i) => {
        slide.classList.remove('active');
        if (i === safeIndex) slide.classList.add('active');
    });
    if (indicator) indicator.innerText = `${safeIndex + 1} / ${slides.length}`;
}

function changeBanner(direction) {
    const slides = document.querySelectorAll('.banner-slide');
    if (slides.length === 0) return;
    showSlide(currentSlide + direction);
}

// 7. 프로모션 티커 기능 (DEAL 제거 + 문구 연속 스크롤)
function buildTickerSegmentHtml(hotdealHref) {
    return PROMO_TICKER_MESSAGES.map(msg => `
        <a href="${hotdealHref}" class="font-bold hover:underline flex items-center gap-1.5 px-6 whitespace-nowrap">
            <span><strong class="${msg.highlightClass}">${msg.highlight}</strong>${msg.text}</span>
            <i class="fa-solid fa-arrow-right text-[11px]"></i>
        </a>
        <span class="text-white/30 select-none">|</span>
    `).join('');
}

function syncPromotionTicker() {
    const header = document.querySelector('header');
    const promoBar = document.querySelector('.bg-\\[\\#111111\\]') || (header ? header.previousElementSibling : null);
    if (!promoBar) return;

    const hotdealHref = resolveRelativeUrl('../main/index.html#today-hotdeal');
    const segment = buildTickerSegmentHtml(hotdealHref);

    promoBar.className = 'bg-[#111111] text-white text-xs py-2 overflow-hidden petjjang-ticker-wrap';
    promoBar.innerHTML = `
        <div class="petjjang-ticker-track items-center">
            <div class="flex items-center shrink-0">${segment}</div>
            <div class="flex items-center shrink-0" aria-hidden="true">${segment}</div>
        </div>
    `;
}

// 8. 모바일 검색창 레이아웃 및 한글 조합 실시간 검색 기능
function syncMobileSearchLayout() {
    const headerRow = document.querySelector('header > div.max-w-7xl');
    const searchWrapper = document.getElementById('search-box-wrapper');
    const input = document.getElementById('header-search-input');

    if (headerRow && searchWrapper) {
        headerRow.classList.remove('h-16', 'px-4', 'gap-3');
        headerRow.classList.add('px-3', 'py-2', 'sm:py-0', 'flex-wrap', 'sm:flex-nowrap', 'gap-2');

        const menuBtn = document.getElementById('category-menu-btn');
        const logoLink = headerRow.querySelector('a[href*="index.html"]');
        const rightGroup = document.getElementById('header-auth-area')?.parentElement;

        if (menuBtn && logoLink && menuBtn.parentElement === headerRow) {
            const leftGroup = document.createElement('div');
            leftGroup.className = 'flex items-center gap-2 sm:gap-3 shrink-0 order-1';
            headerRow.insertBefore(leftGroup, menuBtn);
            leftGroup.appendChild(menuBtn);
            leftGroup.appendChild(logoLink);
        }

        if (rightGroup && rightGroup.parentElement === headerRow) {
            rightGroup.classList.remove('gap-3');
            rightGroup.classList.add('gap-2.5', 'ml-auto', 'sm:ml-0', 'order-2', 'sm:order-3');
        }

        searchWrapper.classList.remove('flex-1');
        searchWrapper.classList.add('w-full', 'sm:w-auto', 'sm:flex-1', 'order-3', 'sm:order-2', 'mt-1', 'sm:mt-0');
    }

    if (input) {
        input.setAttribute('dir', 'ltr');
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('autocorrect', 'off');
        input.setAttribute('autocapitalize', 'off');
        input.setAttribute('spellcheck', 'false');
        input.classList.remove('text-xs', 'h-10');
        input.classList.add('text-sm', 'h-11');

        const triggerLive = () => handleLiveSearch(input.value);
        input.addEventListener('focus', () => openSearchDropdown());
        input.addEventListener('click', () => openSearchDropdown());
        input.addEventListener('compositionstart', triggerLive);
        input.addEventListener('compositionupdate', triggerLive);
        input.addEventListener('compositionend', triggerLive);
        input.addEventListener('input', triggerLive);
    }
}

function getSearchableProducts() {
    const baseItems = Array.isArray(TRENDING_SEARCH_ITEMS) ? TRENDING_SEARCH_ITEMS : [];
    const extraItems = [];

    if (Array.isArray(window.PRODUCTS)) {
        window.PRODUCTS.forEach(p => {
            extraItems.push({
                name: p.name || p.title || '',
                brand: p.brand || '',
                price: typeof p.price === 'number' ? `${p.price.toLocaleString()}원` : (p.price || ''),
                icon: p.icon || '🛍️',
                keyword: p.keyword || p.name || p.title || ''
            });
        });
    }

    return [...baseItems, ...extraItems];
}

function renderTrendingSearchProducts() {
    const container = document.getElementById('search-trending-products');
    if (!container) return;

    const shopBase = resolveRelativeUrl('../shopping/shopping.html');
    container.innerHTML = TRENDING_SEARCH_ITEMS.map(item => `
        <a href="${shopBase}?keyword=${encodeURIComponent(item.keyword)}"
           class="group text-left p-2.5 rounded-xl border border-slate-100 hover:border-[#001952]/30 hover:bg-slate-50 transition flex flex-col justify-between">
            <div class="w-full aspect-square rounded-lg bg-slate-100 flex items-center justify-center text-2xl mb-2 group-hover:scale-105 transition">
                ${escapeHtml(item.icon)}
            </div>
            <p class="text-[11px] font-bold text-slate-800 line-clamp-2 leading-snug">${escapeHtml(item.name)}</p>
            <p class="text-[11px] font-extrabold text-[#001952] mt-1">${escapeHtml(item.price)}</p>
        </a>
    `).join('');
}

function toggleSearchViewByKeyword(rawKeyword) {
    const inputEl = document.getElementById('header-search-input');
    const sourceText = rawKeyword !== undefined ? String(rawKeyword) : (inputEl ? inputEl.value : '');
    const keyword = sourceText.trim();

    const defaultView = document.getElementById('search-default-view');
    const liveView = document.getElementById('search-live-view');
    const summaryEl = document.getElementById('search-live-summary');
    const resultsEl = document.getElementById('search-live-results');
    const clearBtn = document.getElementById('search-clear-btn');

    if (clearBtn) {
        clearBtn.classList.toggle('hidden', sourceText.length === 0);
    }

    if (!defaultView || !liveView) return;

    if (!keyword) {
        defaultView.classList.remove('hidden');
        liveView.classList.add('hidden');
        return;
    }

    defaultView.classList.add('hidden');
    liveView.classList.remove('hidden');

    const lower = keyword.toLowerCase();
    const compactQuery = lower.replace(/\s+/g, '');
    const catalog = getSearchableProducts();
    const shopBase = resolveRelativeUrl('../shopping/shopping.html');

    const matches = catalog.filter(item => {
        const name = String(item.name || '').toLowerCase();
        const brand = String(item.brand || '').toLowerCase();
        const kw = String(item.keyword || '').toLowerCase();
        const compactTarget = `${name}${brand}${kw}`.replace(/\s+/g, '');

        return name.includes(lower)
            || brand.includes(lower)
            || kw.includes(lower)
            || (compactQuery.length > 0 && compactTarget.includes(compactQuery));
    });

    if (summaryEl) {
        summaryEl.textContent = `"${keyword}" 검색 결과 (${matches.length}건)`;
    }

    if (resultsEl) {
        if (matches.length === 0) {
            resultsEl.innerHTML = `
                <div class="py-6 text-center text-xs text-slate-500">
                    "${escapeHtml(keyword)}"와 일치하는 상품이 없습니다. 쇼핑몰에서 전체 상품을 검색해 보세요.
                </div>
            `;
        } else {
            resultsEl.innerHTML = matches.map(item => `
                <a href="${shopBase}?keyword=${encodeURIComponent(item.keyword || item.name)}"
                   class="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition">
                    <div class="flex items-center gap-3 min-w-0">
                        <span class="text-xl shrink-0">${escapeHtml(item.icon || '🛍️')}</span>
                        <div class="truncate">
                            <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(item.name)}</p>
                            <p class="text-[11px] text-slate-500">${escapeHtml(item.brand || '')}</p>
                        </div>
                    </div>
                    <span class="text-xs font-extrabold text-[#001952] shrink-0">${escapeHtml(item.price || '')}</span>
                </a>
            `).join('');
        }
    }
}

function handleLiveSearch(value) {
    const inputEl = document.getElementById('header-search-input');
    const currentValue = value !== undefined ? value : (inputEl ? inputEl.value : '');
    openSearchDropdown();
    toggleSearchViewByKeyword(currentValue);
}

function openSearchDropdown() {
    const dropdown = document.getElementById('search-dropdown');
    const input = document.getElementById('header-search-input');
    if (!dropdown) return;

    renderTrendingSearchProducts();
    dropdown.classList.remove('hidden');
    syncMobileSearchDropdownWidth();
    if (input) {
        toggleSearchViewByKeyword(input.value || '');
    }
}

function closeSearchDropdown() {
    const dropdown = document.getElementById('search-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
}

function clearSearchInput() {
    const input = document.getElementById('header-search-input');
    if (input) {
        input.value = '';
        input.focus();
    }
    toggleSearchViewByKeyword('');
}

function goToFullSearchPage() {
    const input = document.getElementById('header-search-input');
    const keyword = input ? input.value.trim() : '';
    const shopBase = resolveRelativeUrl('../shopping/shopping.html');
    window.location.href = keyword
        ? `${shopBase}?keyword=${encodeURIComponent(keyword)}`
        : shopBase;
}

function handleSearchFormSubmit(event) {
    const input = document.getElementById('header-search-input');
    const keyword = input ? input.value.trim() : '';
    if (!keyword) {
        if (event) event.preventDefault();
        window.location.href = resolveRelativeUrl('../shopping/shopping.html');
        return false;
    }
    return true;
}

function syncMobileSearchDropdownWidth() {
    const dropdown = document.getElementById('search-dropdown');
    if (!dropdown) return;

    if (window.innerWidth < 640) {
        const sideMargin = 12;
        const targetWidth = Math.max(260, document.documentElement.clientWidth - sideMargin * 2);

        dropdown.style.position = 'fixed';
        dropdown.style.top = '148px';
        dropdown.style.left = `${sideMargin}px`;
        dropdown.style.right = `${sideMargin}px`;
        dropdown.style.width = `${targetWidth}px`;
        dropdown.style.maxWidth = `${targetWidth}px`;
        dropdown.style.transform = 'none';
    } else {
        dropdown.style.position = '';
        dropdown.style.top = '';
        dropdown.style.left = '';
        dropdown.style.right = '';
        dropdown.style.width = '';
        dropdown.style.maxWidth = '';
        dropdown.style.transform = '';
    }
}

// 9. 공통 헤더 파셜 연동 및 앱 초기화
function normalizeHeaderLinks(rootEl) {
    if (!rootEl) return;
    const pathMap = {
        'index.html': '../main/index.html',
        'membership.html': '../main/membership.html',
        'hanacard.html': '../main/hanacard.html',
        'insurance.html': '../main/insurance.html',
        'insurance-cat.html': '../main/insurance-cat.html',
        'my.html': '../mypage/my.html',
        'shopping.html': '../shopping/shopping.html'
    };

    rootEl.querySelectorAll('a[href]').forEach(link => {
        const href = link.getAttribute('href');
        if (pathMap[href]) {
            link.setAttribute('href', resolveRelativeUrl(pathMap[href]));
        }
    });

    rootEl.querySelectorAll('form[action="shopping.html"]').forEach(form => {
        form.setAttribute('action', resolveRelativeUrl('../shopping/shopping.html'));
    });
}

async function loadSharedHeader() {
    const container = document.getElementById('shared-header-container');
    if (!container) return;

    try {
        const response = await fetch(resolveRelativeUrl('../main/partials/header-search.html'));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        container.innerHTML = await response.text();
        normalizeHeaderLinks(container);
    } catch (err) {
        console.warn('공통 헤더 파셜 로드 fallback:', err);
    }
}

function initPetjjangApp() {
    syncPromotionTicker();
    syncMobileSearchLayout();
    renderTrendingSearchProducts();
    syncAuthUI();
    updateHeaderCartBadge();
    consumeWelcomeNotice();
    syncMobileSearchDropdownWidth();
    showSlide(currentSlide);

    if (bannerTimerId) clearInterval(bannerTimerId);
    bannerTimerId = setInterval(() => changeBanner(1), 5000);
}

document.addEventListener('DOMContentLoaded', async () => {
    await loadSharedHeader();
    initPetjjangApp();
});

document.addEventListener('click', (e) => {
    const authArea = document.getElementById('header-auth-area');
    if (isAccountMenuOpen && authArea && !authArea.contains(e.target)) {
        closeAccountMenu();
    }

    const searchWrapper = document.getElementById('search-box-wrapper');
    const searchDropdown = document.getElementById('search-dropdown');
    const clickedInsideSearch =
        (searchWrapper && searchWrapper.contains(e.target)) ||
        (searchDropdown && searchDropdown.contains(e.target));

    if (!clickedInsideSearch && typeof closeSearchDropdown === 'function') {
        closeSearchDropdown();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAccountMenu();
        if (typeof closeSearchDropdown === 'function') closeSearchDropdown();
    }
});

window.addEventListener('resize', () => {
    const dropdown = document.getElementById('search-dropdown');
    if (dropdown && !dropdown.classList.contains('hidden')) {
        syncMobileSearchDropdownWidth();
    }
});