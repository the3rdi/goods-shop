// 앱(PWA) 기능: 서비스워커 등록, 오프라인 안내, "홈 화면에 추가" 안내 띠
// js/supabase.js 가 맨 위에서 불러오므로 모든 페이지에 자동으로 적용된다.

// 1) 서비스워커 등록 (방문한 페이지 저장 → 오프라인에서도 열림)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('서비스워커 등록 실패', err));
}

// 2) 인터넷이 끊기면 화면 위쪽에 안내
function updateOfflineNotice() {
  let box = document.getElementById('offline-notice');
  if (navigator.onLine) { box?.remove(); return; }
  if (box) return;
  box = document.createElement('p');
  box.id = 'offline-notice';
  box.className = 'notice';
  box.textContent = '인터넷 연결이 끊겼어요. 저장해 둔 화면을 보여 드리고 있어요.';
  document.querySelector('main')?.prepend(box);
}
window.addEventListener('online', updateOfflineNotice);
window.addEventListener('offline', updateOfflineNotice);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', updateOfflineNotice);
} else {
  updateOfflineNotice();
}

// 3) "홈 화면에 추가" 안내 띠 (휴대폰 첫 방문 때 한 번)
const DISMISS_KEY = 'turingshop-install-dismissed';
const page = location.pathname.split('/').pop() || 'index.html';
const isPaymentPage = ['checkout.html', 'success.html', 'fail.html'].includes(page);
const isInstalled = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isMobile = matchMedia('(max-width: 720px)').matches || matchMedia('(pointer: coarse)').matches;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function dismissed() {
  try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
}
function remember() {
  try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* 저장 못 해도 괜찮다 */ }
}

const canShow = isMobile && !isInstalled && !isPaymentPage && !dismissed();
let deferredPrompt = null;

function showBanner({ ios }) {
  if (document.getElementById('install-banner')) return;
  const bar = document.createElement('div');
  bar.id = 'install-banner';
  bar.className = 'install-banner';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', '홈 화면에 추가 안내');
  bar.innerHTML = `
    <img src="images/icons/icon-192.png" alt="" class="install-icon">
    <div class="install-text">
      <strong>turingshop을 홈 화면에 추가해 보세요</strong>
      <span>${ios ? '공유 버튼 ⬆️ →\'홈 화면에 추가\'를 눌러 주세요.' : '앱처럼 바로 열 수 있어요.'}</span>
    </div>
    <div class="install-actions">
      ${ios ? '' : '<button type="button" class="btn small" data-act="install">설치</button>'}
      <button type="button" class="btn ghost small" data-act="close">닫기</button>
    </div>`;
  document.body.append(bar);
  requestAnimationFrame(() => bar.classList.add('show'));

  const hide = () => {
    bar.classList.remove('show');
    setTimeout(() => bar.remove(), 300);
  };
  bar.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') { remember(); hide(); }
    if (act === 'install' && deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      remember();
      hide();
    }
  });
}

if (canShow) {
  if (isIOS) {
    setTimeout(() => showBanner({ ios: true }), 3000);
  } else {
    // 안드로이드 크롬 등: 브라우저가 "설치 가능"을 알려 줄 때만 띄운다
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      setTimeout(() => showBanner({ ios: false }), 3000);
    });
  }
}
window.addEventListener('appinstalled', () => {
  remember();
  document.getElementById('install-banner')?.remove();
});
