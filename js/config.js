// 공개해도 되는 설정값만 여기에 둔다. (비밀 키는 절대 넣지 말 것!)
// anon 키는 "손님용 출입증" 같은 것이라 공개돼도 괜찮다. 실제 보안은 Supabase RLS 규칙이 지킨다.
export const SUPABASE_URL = 'https://zzgfjjxxrjpfqzjjqefk.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp6Z2Zqanh4cmpwZnF6ampxZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUwNTk1MTEsImV4cCI6MjEwMDYzNTUxMX0.y0Lc5P4ZEE2Pb4um_ekjPn83_tRMS4Bd917cwaHuwX4';

// 토스페이먼츠 결제위젯 "테스트" 클라이언트 키 (토스 개발자 문서 공개 키)
// 내 토스 계정 키로 바꾸면 Edge Function 의 TOSS_SECRET_KEY 도 같은 짝으로 바꿔야 한다.
export const TOSS_CLIENT_KEY = 'test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm';
