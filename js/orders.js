// 내 결제 내역 페이지 (orders.html)
import { supabase, renderNav, requireLogin, won, fmtDate, statusBadge, escapeHtml, whenOnline } from './supabase.js';

await renderNav('orders');
const user = await requireLogin();
const box = document.getElementById('list');

if (user) {
  // 관리자도 이 페이지에서는 "내 주문"만 보이게 user_id로 한 번 더 거른다
  const { data: orders, error } = await whenOnline(supabase
    .from('orders')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false }));

  if (error) {
    box.innerHTML = `<p class="empty">불러오지 못했어요: ${escapeHtml(error.message)}</p>`;
  } else if (!orders.length) {
    box.innerHTML = '<p class="empty">아직 결제 내역이 없어요. <a href="index.html">상품 목록으로</a></p>';
  } else {
    box.innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>주문일시</th><th>상품</th><th class="num">금액</th><th>상태</th><th>주문번호</th></tr></thead>
        <tbody>
          ${orders.map((o) => `
            <tr>
              <td data-label="주문일시">${fmtDate(o.created_at)}</td>
              <td data-label="상품" class="title">${escapeHtml(o.product_name)}</td>
              <td data-label="금액" class="num">${won(o.amount)}</td>
              <td data-label="상태">${statusBadge(o.status)}</td>
              <td data-label="주문번호" class="muted">${o.id.slice(0, 8)}</td>
            </tr>`).join('')}
        </tbody>
      </table></div>`;
  }
}
