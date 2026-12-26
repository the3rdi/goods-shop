// 모든 페이지가 같이 쓰는 공통 코드: Supabase 연결, 로그인 확인, 상단 메뉴, 숫자/날짜 표시
import './pwa.js'; // 앱(PWA) 설치·오프라인 캐시
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 지금 로그인한 사람 (없으면 null)
export async function getUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

// 관리자인지: Supabase에서 app_metadata.role = 'admin' 으로 지정한 계정만 true
export function isAdmin(user) {
  return user?.app_metadata?.role === 'admin';
}

// 로그인이 필요한 페이지에서 호출. 로그인 안 했으면 로그인 페이지로 보냄
export async function requireLogin() {
  const user = await getUser();
  if (!user) {
    const back = encodeURIComponent(location.pathname.split('/').pop() + location.search);
    location.href = `login.html?next=${back}`;
    return null;
  }
  return user;
}

// 상단 메뉴 그리기
export async function renderNav(active) {
  const user = await getUser();
  const nav = document.createElement('header');
  nav.className = 'nav';
  const link = (href, label, key) =>
    `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`;

  nav.innerHTML = `
    <a class="logo" href="index.html">turing<span>shop</span></a>
    <nav class="links">
      ${link('index.html', '상품', 'shop')}
      ${user ? link('orders.html', '내 결제 내역', 'orders') : ''}
      ${isAdmin(user) ? link('admin.html', '관리자', 'admin') : ''}
    </nav>
    <div class="user">
      ${user
        ? `<span class="email">${escapeHtml(user.email)}</span><button class="btn ghost small" id="logout">로그아웃</button>`
        : `<a class="btn ghost small" href="login.html">로그인</a><a class="btn small" href="signup.html">회원가입</a>`}
    </div>`;
  document.body.prepend(nav);

  nav.querySelector('#logout')?.addEventListener('click', async () => {
    await supabase.auth.signOut();
    location.href = 'index.html';
  });
  return user;
}

// DB 조회를 감싸서, 인터넷이 끊겼으면 기다리지 않고 바로 "연결 안 됨" 오류를 돌려준다.
// (supabase-js 는 연결이 끊기면 여러 번 다시 시도해서, 그냥 두면 "불러오는 중…"에 오래 멈춘다)
// 사용법: const { data, error } = await whenOnline(supabase.from('products').select('*'));
export function whenOnline(query) {
  if (navigator.onLine) return query;
  return Promise.resolve({ data: null, error: { message: '인터넷에 연결되지 않았어요' } });
}

export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;

export const fmtDate = (s) =>
  s ? new Date(s).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' }) : '-';

export const STATUS_LABEL = { paid: '결제 완료', pending: '결제 대기', failed: '결제 실패', canceled: '결제 취소' };

export function statusBadge(status) {
  return `<span class="badge ${status}">${STATUS_LABEL[status] ?? status}</span>`;
}

// 사용자가 입력한 글자를 화면에 안전하게 표시 (HTML 코드로 해석되지 않게)
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function showMsg(el, text, type = 'error') {
  el.textContent = text;
  el.className = `msg show ${type}`;
}
