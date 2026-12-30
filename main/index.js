/* =========================================================
   PETJJANG - INDEX / SHARED APP JAVASCRIPT
========================================================= */

var CART_STORAGE_KEY = window.CART_STORAGE_KEY || 'petjjang_cart';
window.CART_STORAGE_KEY = CART_STORAGE_KEY;

let isAccountMenuOpen = false;
let bannerTimerId = null;
let currentSlide = 0;

// HTML 특수문자 이스케이프 (DOM 텍스트 노드 방식)
if (typeof window.escapeHtml !== 'function') {
    window.escapeHtml = function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = String(str ?? '');
        return div.innerHTML;
    };
}

// 현재 페이지 기준 상대 경로 안전 계산
function resolveRelativeUrl(relativePath) {
    try {
        return new URL(relativePath, window.location.href).href;
    } catch (_) {
        return relativePath;
    }
}

// 로그인 후 현재 페이지로 돌아오도록 redirect 쿼리를 붙인 로그인 URL 생성
function getLoginRedirectUrl() {
    const loginBase = resolveRelativeUrl('../sign/login.html');
    if (/\/sign\/(login|signup)\.html/i.test(window.location.pathname)) {
        return loginBase;
    }

    try {
        const url = new URL(loginBase);
        url.searchParams.set('redirect', window.location.href);
        return url.toString();
    } catch (_) {
        return loginBase;
    }
}
window.getLoginRedirectUrl = getLoginRedirectUrl;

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

// 1. 로그인 상태 확인 및 안내 처리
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
    const loginUrl = getLoginRedirectUrl();
    showNotice('로그인이 필요합니다.', () => {
        window.location.href = loginUrl;
    });
    return false;
}

function syncAuthUI() {
    const loggedIn = checkIsLoggedIn();
    const userName = window.escapeHtml(getLoggedInUserName());
    const headerAuth = document.getElementById('header-auth-area');
    const drawerAuth = document.getElementById('drawer-auth-area');
    const bannerActionBtn = document.getElementById('banner-action-btn');

    if (headerAuth) {
        const labelText = loggedIn ? `${userName}님` : 'Account';
        const chevronClass = isAccountMenuOpen ? 'fa-chevron-up' : 'fa-chevron-down';
        const loginHref = getLoginRedirectUrl();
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
                    class="flex flex-col items-center justify-center text-sky-500 hover:text-sky-600 transition py-1 px-1.5 rounded-lg">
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
            const drawerLoginHref = getLoginRedirectUrl();
            drawerAuth.className = "p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2";
            drawerAuth.innerHTML = `
                <a href="${drawerLoginHref}" onclick="closeCategoryDrawer()"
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
    updateHeaderCartBadge();
    showNotice('로그아웃되었습니다.', () => {
        // 마이페이지처럼 로그인 필수 페이지라면 메인으로 보내고, 그 외에는 현재 페이지 유지
        if (/\/mypage\/my\.html$/i.test(window.location.pathname)) {
            window.location.href = resolveRelativeUrl('../main/index.html');
            return;
        }
        window.location.reload();
    });
}

// 2. 좌우 가로 스크롤 이동
function scrollCarousel(id, amount) {
    const el = document.getElementById(id);
    if (el) el.scrollBy({ left: amount, behavior: 'smooth' });
}

// 3. 장바구니 데이터 및 헤더 배지 관리 (header.js와 단일화)
function getCart() {
    if (typeof window.getHeaderCartItems === 'function') {
        return window.getHeaderCartItems();
    }
    try {
        return JSON.parse(localStorage.getItem(window.CART_STORAGE_KEY))
            || JSON.parse(localStorage.getItem('belluna_cart'))
            || [];
    } catch (_) {
        return [];
    }
}

async function saveCart(cart, options = {}) {
    const list = Array.isArray(cart) ? cart : [];
    if (typeof window.saveHeaderCartItems === 'function') {
        const saved = await window.saveHeaderCartItems(list, options);
        if (typeof window.renderCartModalList === 'function') {
            window.renderCartModalList();
        }
        return saved;
    }

    localStorage.setItem(window.CART_STORAGE_KEY, JSON.stringify(list));
    updateHeaderCartBadge(list);
    if (typeof window.renderCartModalList === 'function') {
        window.renderCartModalList();
    }
    return list;
}

function updateHeaderCartBadge(items = null) {
    if (typeof window.updateHeaderCartBadge === 'function' && window.updateHeaderCartBadge !== updateHeaderCartBadge) {
        window.updateHeaderCartBadge(items);
        return;
    }
    const cart = Array.isArray(items) ? items : getCart();
    const count = cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    const badge = document.getElementById('header-cart-badge');
    if (badge) badge.innerText = count;
    const cartBadge = document.getElementById('cart-badge');
    if (cartBadge) cartBadge.innerText = count;
}

async function addProductWithTier(name, price, savedPoint, tierLabel) {
    const cart = [...getCart()];
    const fullName = `[${tierLabel}] ${String(name || '').trim()}`;
    const brand = '펫짱 특가';
    const option = String(tierLabel || brand).trim();
    const productKey = `${fullName}::${option}`;

    const idx = cart.findIndex(item => {
        const key = String(item.product_key || `${String(item.name || '').trim()}::${String(item.option || item.option_label || item.brand || '').trim()}`).trim();
        return key === productKey || String(item.name || '').trim() === fullName;
    });

    if (idx > -1) {
        cart[idx] = {
            ...cart[idx],
            quantity: (Number(cart[idx].quantity) || 1) + 1,
            product_key: cart[idx].product_key || productKey
        };
    } else {
        cart.push({
            name: fullName,
            brand,
            option,
            product_key: productKey,
            price: Number(price) || 0,
            saved: Number(savedPoint) || 0,
            quantity: 1,
            image: ''
        });
    }

    await saveCart(cart);
    showNotice('장바구니에 담았습니다.');
}

// header.js가 없는 단독 페이지용 폴백 모달 함수들
if (typeof window.openCartModal !== 'function') {
    window.openCartModal = function () {
        const modal = document.getElementById('cart-modal');
        if (!modal) {
            window.location.href = resolveRelativeUrl('../shopping/shopping.html');
            return;
        }
        if (typeof window.renderCartModalList === 'function') {
            window.renderCartModalList();
        }
        modal.classList.remove('hidden');
    };
}

if (typeof window.closeCartModal !== 'function') {
    window.closeCartModal = function () {
        document.getElementById('cart-modal')?.classList.add('hidden');
    };
}

if (typeof window.clearCart !== 'function') {
    window.clearCart = async function () {
        await saveCart([]);
    };
}

if (typeof window.checkoutOrder !== 'function') {
    window.checkoutOrder = async function () {
        const cart = getCart();
        if (cart.length === 0) {
            showNotice('장바구니에 상품을 먼저 담아주세요.');
            return;
        }
        await saveCart([]);
        window.closeCartModal();
        showNotice('주문이 완료되었습니다.');
    };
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

// 7. 검색 드롭다운 제어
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

function initPetjjangApp() {
    syncAuthUI();
    updateHeaderCartBadge();
    consumeWelcomeNotice();
    syncMobileSearchDropdownWidth();
    showSlide(currentSlide);

    if (bannerTimerId) clearInterval(bannerTimerId);
    bannerTimerId = setInterval(() => changeBanner(1), 5000);
}

// 파셜을 쓰는 페이지(header:loaded 발송)에서는 중복 초기화하지 않도록 가드
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (!window.__petjjangHeaderLoaded) {
            initPetjjangApp();
        }
    }, 0);
});

document.addEventListener('header:loaded', () => {
    window.__petjjangHeaderLoaded = true;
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