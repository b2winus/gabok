# 가복청년 웹앱

보성교회 가복청년(대학·청년부)의 이번 주 예배 순서, 설교 말씀, 광고·소식을 보는 웹앱입니다.
관리자가 주보 파일(PDF·사진·Word·텍스트)을 올리면 Claude AI가 자동으로 정리하고, 확인·수정 후 게시합니다.

- 청년: 회원가입 → 임원 승인 → 이번 주 / 지난 주보 보기 (휴대폰 홈 화면에 추가 가능)
- 관리자: 파일 올리기 → AI 정리 → 미리보기·수정 → 게시, 회원 승인·관리자 지정

기술: Next.js 16 · Supabase(로그인, DB, 파일 보관) · Vercel(배포) · Claude API(`claude-opus-5-5`)

## 처음 설치 (한 번만)

### 1. Supabase
1. https://supabase.com 에서 새 프로젝트 만들기 (Region: Northeast Asia (Seoul))
2. 왼쪽 **SQL Editor** → `supabase/schema.sql` 내용을 통째로 붙여넣고 **Run**
3. **Authentication → Sign In / Providers → Email**: 켜져 있는지 확인
   - 가입할 때 인증 메일을 생략하려면 **Confirm email** 을 끄세요 (임원 승인이 따로 있어서 꺼도 안전합니다)
4. **Authentication → URL Configuration**
   - Site URL: Vercel 주소 (예: `https://gabok.vercel.app`)
   - Redirect URLs: `https://gabok.vercel.app/auth/callback` 추가
5. **Project Settings → API** 에서 Project URL, `anon` key, `service_role` key 복사

### 2. Anthropic API 키
https://console.anthropic.com → API Keys → Create Key. 크레딧을 조금(예: $5) 충전하면 수십 주 이상 쓸 수 있습니다.

### 3. Vercel
1. https://vercel.com → Add New → Project → GitHub `gabok` 저장소 Import
2. **Environment Variables** 에 `.env.example` 의 값 5개 입력
   - `ADMIN_EMAILS` 에 관리자 이메일 (쉼표로 여러 명)
3. Deploy

### 4. 첫 로그인
`ADMIN_EMAILS` 에 넣은 이메일로 회원가입하면 바로 관리자가 됩니다.
청년들에게 주소를 공유하고, 가입하면 **관리 → 회원 관리** 에서 승인하세요.

## 매주 사용법
1. **관리 → 새 주보 올리기** 에 파일을 올리고 **AI로 정리하기** (30초~1분)
2. 정리된 내용을 확인·수정하고 **미리보기**
3. **저장하고 게시** → 청년들 화면에 바로 나타납니다

한글(HWP) 파일은 한글에서 **PDF로 저장** 후 올려 주세요.

## 개발
```bash
cp .env.example .env.local   # 값 채우기
npm install
npm run dev
```
