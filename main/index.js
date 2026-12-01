const CART_STORAGE_KEY = 'petjjang_cart';
let isAccountMenuOpen = false;

// HTML 특수문자 이스케이프
function escapeHtml(str) {
    return String(str ?? '')
  .replace(/&/g, '\u0026amp;')
        .replace(/</g, '\u0026lt;')
        .replace(/>/g, '\u0026gt;')
        .replace(/"/g, '\u0026quot;')
        .replace(/'/g, '\u0026#39;');
}

// 현재 페이지 기준 상대 경로 안전 계산
function resolveRelativeUrl(relativePath) {
    try {
        return new URL(relativePath, window.location.href).href;
    } catch (_) {
        return relativePath;
    }
}

// 깔끔한 문구만 출력하는 알림 모달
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

// 1. 로그인 상태 확인 및 "환영합니다." 안내 처리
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

// 계정 드롭다운 토글 / 닫기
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

// 마이페이지 클릭 시 로그인 여부 및 경로 확인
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

// 헤더 / 드로어 / 히어로 버튼의 로그인·회원가입·마이페이지 UI 일괄 동기화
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
        if (loggedIn) {
            drawerAuth.className = "p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2";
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
            drawerAuth.className = "p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2";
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

// 2. 좌우 가로 스크롤 이동
function scrollCarousel(id, amount) {
    const el = document.getElementById(id);
    if (el) el.scrollBy({ left: amount, behavior: 'smooth' });
}

// 3. 장바구니 관리 (총 구입금액 + 절약포인트 연동)
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_STORAGE_KEY))
            || JSON.parse(localStorage.getItem('belluna_cart'))
            || [];
    } catch (e) {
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

function updateCartSummary() {
    const cart = getCart();
    const totalPrice = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
    const totalSaved = cart.reduce((sum, item) => sum + ((Number(item.saved) || 0) * (Number(item.quantity) || 1)), 0);

    let usedOptionPoints = 0;
    document.querySelectorAll('.care-option-chk:checked').forEach(chk => {
        usedOptionPoints += Number(chk.getAttribute('data-cost') || 0);
    });

    const remainingPoints = totalSaved - usedOptionPoints;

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
    const totalSaved = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
    let usedOptionPoints = 0;
    document.querySelectorAll('.care-option-chk:checked').forEach(chk => {
        usedOptionPoints += Number(chk.getAttribute('data-cost') || 0);
    });

    if (usedOptionPoints > totalSaved) {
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

// 6. 히어로 슬라이더 초기화 및 실행
let currentSlide = 0;

function showSlide(index) {
    const slides = document.querySelectorAll('.banner-slide');
    const indicator = document.getElementById('slide-indicator');
    slides.forEach((slide, i) => {
        slide.classList.remove('active');
        if (i === index) slide.classList.add('active');
    });
    if (indicator) indicator.innerText = `${index + 1} / ${slides.length}`;
}

function changeBanner(direction) {
    const slides = document.querySelectorAll('.banner-slide');
    if (slides.length === 0) return;
    currentSlide = (currentSlide + direction + slides.length) % slides.length;
    showSlide(currentSlide);
}

// 7. 검색 드롭다운 제어 (모바일에서 화면 가로폭에 맞춰 넓게 표시)
function syncMobileSearchDropdownWidth() {
    const dropdown = document.getElementById('search-dropdown');
    if (!dropdown) return;

    if (window.innerWidth < 640) {
        const sideMargin = 12;
        const targetWidth = Math.max(260, document.documentElement.clientWidth - sideMargin * 2);

        dropdown.style.position = 'fixed';
        dropdown.style.left = `${sideMargin}px`;
        dropdown.style.right = `${sideMargin}px`;
        dropdown.style.width = `${targetWidth}px`;
        dropdown.style.maxWidth = `${targetWidth}px`;
        dropdown.style.transform = 'none';
    } else {
        dropdown.style.position = '';
        dropdown.style.left = '';
        dropdown.style.right = '';
        dropdown.style.width = '';
        dropdown.style.maxWidth = '';
        dropdown.style.transform = '';
    }
}

function openSearchDropdown() {
    const dropdown = document.getElementById('search-dropdown');
    const input = document.getElementById('header-search-input');
    if (!dropdown) return;

    dropdown.classList.remove('hidden');
    syncMobileSearchDropdownWidth();

    if (input && typeof handleLiveSearch === 'function') {
        handleLiveSearch(input.value);
    }
}

function closeSearchDropdown() {
    document.getElementById('search-dropdown')?.classList.add('hidden');
}

function clearSearchInput() {
    const input = document.getElementById('header-search-input');
    if (!input) return;
    input.value = '';
    input.focus();
    if (typeof handleLiveSearch === 'function') {
        handleLiveSearch('');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    syncAuthUI();
    updateHeaderCartBadge();
    consumeWelcomeNotice();
    syncMobileSearchDropdownWidth();
    setInterval(() => changeBanner(1), 5000);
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

    if (!clickedInsideSearch) {
        closeSearchDropdown();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAccountMenu();
        closeSearchDropdown();
    }
});

window.addEventListener('resize', () => {
    const dropdown = document.getElementById('search-dropdown');
    if (dropdown && !dropdown.classList.contains('hidden')) {
        syncMobileSearchDropdownWidth();
    }
});
