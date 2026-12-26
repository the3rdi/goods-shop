// 관리자 페이지 (admin.html) — 모든 사람의 결제 내역
// 화면에서 막는 것은 "보기 편하라고" 하는 것이고, 진짜 보안은 Supabase RLS 규칙이 지킨다.
// (관리자가 아닌 사람이 이 페이지를 열어도 DB가 남의 주문을 돌려주지 않는다)
import { supabase, renderNav, requireLogin, isAdmin, won, fmtDate, statusBadge, escapeHtml, whenOnline } from './supabase.js';

await renderNav('admin');
const user = await requireLogin();
const box = document.getElementById('content');
const FILTERS = [['all', '전체'], ['paid', '결제 완료'], ['closed', '취소·실패'], ['pending', '결제 대기']];
let orders = [];

if (user && !isAdmin(user)) {
  box.innerHTML = '<p class="empty">관리자만 볼 수 있는 페이지예요.</p>';
} else if (user) {
  const { data, error } = await whenOnline(supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false }));

  if (error) {
    box.innerHTML = `<p class="empty">불러오지 못했어요: ${escapeHtml(error.message)}</p>`;
  } else {
    orders = data;
    const paid = orders.filter((o) => o.status === 'paid');
    const total = paid.reduce((sum, o) => sum + o.amount, 0);
    const buyers = new Set(paid.map((o) => o.user_id)).size;

    box.innerHTML = `
      <div class="stats">
        <div class="stat"><div class="label">결제 완료 건수</div><div class="value">${paid.length}건</div></div>
        <div class="stat"><div class="label">총 매출</div><div class="value">${won(total)}</div></div>
        <div class="stat"><div class="label">구매한 회원 수</div><div class="value">${buyers}명</div></div>
      </div>
      ${!orders.length ? '<p class="empty">아직 주문이 없어요.</p>' : `
      <div class="filters" id="filters">
        ${FILTERS.map(([key, label]) => `<button class="chip ${key === 'all' ? 'on' : ''}" data-f="${key}">${label} <span>${count(key)}</span></button>`).join('')}
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>주문일시</th><th>회원 이메일</th><th>상품</th><th class="num">금액</th><th>상태</th><th>결제 완료 시각</th><th>주문번호</th></tr></thead>
        <tbody>
          ${orders.map((o) => `
            <tr data-status="${o.status}">
              <td data-label="주문일시">${fmtDate(o.created_at)}</td>
              <td data-label="회원" class="title">${escapeHtml(o.user_email)}</td>
              <td data-label="상품">${escapeHtml(o.product_name)}</td>
              <td data-label="금액" class="num">${won(o.amount)}</td>
              <td data-label="상태">${statusBadge(o.status)}</td>
              <td data-label="결제 완료">${fmtDate(o.paid_at)}</td>
              <td data-label="주문번호" class="muted">${o.id.slice(0, 8)}</td>
            </tr>`).join('')}
        </tbody>
      </table></div>`}`;

    // 상태별로 골라 보기
    box.querySelector('#filters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      box.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === btn));
      box.querySelectorAll('tbody tr').forEach((tr) => {
        tr.hidden = !match(btn.dataset.f, tr.dataset.status);
      });
    });
  }

  function match(filter, status) {
    if (filter === 'all') return true;
    if (filter === 'closed') return status === 'failed' || status === 'canceled';
    return status === filter;
  }
  function count(filter) {
    return orders.filter((o) => match(filter, o.status)).length;
  }
}
