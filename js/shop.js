// 상품 목록 페이지 (index.html)
import { supabase, renderNav, won, escapeHtml, whenOnline } from './supabase.js';

const user = await renderNav('shop');
const box = document.getElementById('products');

const { data: products, error } = await whenOnline(supabase
  .from('products')
  .select('*')
  .order('id'));

if (error) {
  box.innerHTML = `<p class="empty">불러오지 못했어요: ${escapeHtml(error.message)}</p>`;
} else if (!products.length) {
  box.innerHTML = '<p class="empty">아직 상품이 없어요.</p>';
} else {
  box.innerHTML = products.map((p) => `
    <article class="card">
      <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}">
      <div class="body">
        <div class="name">${escapeHtml(p.name)}</div>
        <div class="desc">${escapeHtml(p.description)}</div>
        <div class="price">${won(p.price)}</div>
        <a class="btn block" href="${user ? `checkout.html?product=${p.id}` : `login.html?next=${encodeURIComponent(`checkout.html?product=${p.id}`)}`}">
          ${user ? '구매하기' : '로그인하고 구매하기'}
        </a>
      </div>
    </article>`).join('');
}
