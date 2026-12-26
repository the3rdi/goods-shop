// 로그인(login.html)과 회원가입(signup.html) 페이지
import { supabase, renderNav, isAdmin, showMsg } from './supabase.js';

await renderNav();
const msg = document.getElementById('msg');

// 로그인 후 돌아갈 페이지. 같은 사이트 안의 페이지 이름만 허용 (다른 사이트로 튕기는 것 방지)
function nextPage(user) {
  if (isAdmin(user)) return 'admin.html';
  const next = new URLSearchParams(location.search).get('next');
  return next && /^[a-z]+\.html(\?[\w=&%-]*)?$/.test(next) ? next : 'index.html';
}

const loginForm = document.getElementById('login-form');
loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = loginForm.querySelector('button');
  btn.disabled = true;
  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginForm.email.value.trim(),
    password: loginForm.password.value,
  });
  btn.disabled = false;
  if (error) return showMsg(msg, '이메일 또는 비밀번호가 맞지 않아요.');
  location.href = nextPage(data.user);
});

const signupForm = document.getElementById('signup-form');
signupForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (signupForm.password.value !== signupForm.password2.value) {
    return showMsg(msg, '비밀번호 두 개가 서로 달라요.');
  }
  const btn = signupForm.querySelector('button');
  btn.disabled = true;
  const { data, error } = await supabase.auth.signUp({
    email: signupForm.email.value.trim(),
    password: signupForm.password.value,
  });
  btn.disabled = false;
  if (error) {
    const text = /registered/i.test(error.message) ? '이미 가입된 이메일이에요.' : `가입 실패: ${error.message}`;
    return showMsg(msg, text);
  }
  if (!data.session) {
    return showMsg(msg, '가입은 됐지만 자동 로그인이 안 됐어요. 로그인 페이지에서 로그인해 주세요.');
  }
  showMsg(msg, '가입 완료! 상품 페이지로 이동할게요.', 'ok');
  setTimeout(() => (location.href = 'index.html'), 800);
});
