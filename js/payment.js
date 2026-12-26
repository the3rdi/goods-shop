// 결제 화면 (checkout.html) — 토스페이먼츠 결제위젯 v2
import { supabase, renderNav, requireLogin, won, escapeHtml, showMsg } from './supabase.js';
import { TOSS_CLIENT_KEY } from './config.js';

await renderNav('shop');
const user = await requireLogin();
const msg = document.getElementById('msg');
const payBtn = document.getElementById('pay');
const summary = document.getElementById('summary');

const productId = Number(new URLSearchParams(location.search).get('product'));
const { data: product } = await supabase.from('products').select('*').eq('id', productId).maybeSingle();

if (user && !product) {
  summary.innerHTML = '<p class="empty">상품을 찾을 수 없어요. <a href="index.html">상품 목록으로</a></p>';
} else if (user) {
  summary.innerHTML = `
    <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}">
    <h2>${escapeHtml(product.name)}</h2>
    <p class="sub">${escapeHtml(product.description)}</p>
    <h2>${won(product.price)}</h2>`;

  // 1) 결제위젯 화면 그리기 (결제수단 선택 + 약관 동의)
  const tossPayments = TossPayments(TOSS_CLIENT_KEY);
  const widgets = tossPayments.widgets({ customerKey: user.id });
  await widgets.setAmount({ currency: 'KRW', value: product.price });
  await Promise.all([
    widgets.renderPaymentMethods({ selector: '#payment-method', variantKey: 'DEFAULT' }),
    widgets.renderAgreement({ selector: '#agreement', variantKey: 'AGREEMENT' }),
  ]);
  payBtn.disabled = false;

  // 2) 결제하기 버튼
  let orderId = null; // 결제창을 닫았다가 다시 눌러도 같은 주문을 다시 쓴다 (주문이 여러 개 생기지 않게)
  payBtn.addEventListener('click', async () => {
    payBtn.disabled = true;
    msg.className = 'msg';
    if (!orderId) {
      // 주문서를 DB에 먼저 만든다. 금액은 서버(DB 함수)가 상품 가격으로 정한다.
      const { data, error } = await supabase.rpc('create_order', { p_product_id: product.id });
      if (error) {
        payBtn.disabled = false;
        return showMsg(msg, `주문을 만들지 못했어요: ${error.message}`);
      }
      orderId = data;
    }
    try {
      // 토스 결제창 띄우기 → 성공하면 success.html, 실패하면 fail.html 로 이동
      await widgets.requestPayment({
        orderId,
        orderName: product.name,
        customerEmail: user.email,
        successUrl: new URL('success.html', location.href).href,
        failUrl: new URL('fail.html', location.href).href,
      });
    } catch (err) {
      // 사용자가 결제창을 닫은 경우 등
      payBtn.disabled = false;
      const canceled = err?.code === 'USER_CANCEL' || err?.code === 'PAY_PROCESS_CANCELED';
      showMsg(msg, canceled ? '결제를 취소했어요. 다시 결제하려면 "결제하기"를 눌러 주세요.' : (err?.message ?? '결제 중 문제가 생겼어요.'));
    }
  });
}
