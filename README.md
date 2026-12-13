# 가복청년 웹앱

보성교회 가복청년(대학·청년부)의 이번 주 예배 순서, 설교 말씀, 광고·소식을 보는 웹앱입니다.
관리자가 주보 파일(PDF·사진·Word·텍스트)을 올리면 Claude AI가 자동으로 정리하고, 확인·수정 후 게시합니다.

- 청년: 회원가입(이름·별명·이메일·연락처·생년월일·성별·세례 여부) → 임원 승인 → 이번 주 / 소식(가복청년 공지·보성교회 소식·이주민 사역부·고엘뱅크 분류별) / 지난 주보 보기, 내 정보 수정 (휴대폰 홈 화면에 추가 가능)
- 관리자: 파일 올리기 → AI 정리 → 미리보기·수정 → 게시, 회원 승인·관리자 지정

기술: Next.js 16 · Supabase(로그인, DB, 파일 보관) · Vercel(배포) · Claude API(`claude-haiku-5-5`, 선택)

## AI 정리 두 가지 방법
- **자동 (API 키 있을 때)**: 파일을 올리면 바로 정리. Haiku 기준 업로드 1번에 약 2원.
- **무료 복사·붙여넣기 (API 키 없어도 됨)**: 관리 화면에서 요청문을 복사 → claude.ai(Pro 구독)에 주보 파일과 함께 보내기 → 답변을 앱에 붙여넣기.
  `ANTHROPIC_API_KEY` 를 비워두면 이 방식만 보입니다.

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

### 2. Anthropic API 키 (선택)
자동 정리를 쓰려면 https://console.anthropic.com → API Keys → Create Key. Claude Pro 구독과는 별도 요금이며, 최소 충전액($5)으로 사실상 수년 쓸 수 있습니다.
건너뛰면 무료 복사·붙여넣기 방식으로 씁니다.

### 3. Vercel
1. https://vercel.com → Add New → Project → GitHub `gabok` 저장소 Import
2. **Environment Variables** 에 `.env.example` 의 값 입력 (API 키는 선택)
   - `ADMIN_EMAILS` 에 관리자 이메일 (쉼표로 여러 명)
3. Deploy

### 4. 첫 로그인
`ADMIN_EMAILS` 에 넣은 이메일로 회원가입하면 바로 관리자가 됩니다.
청년들에게 주소를 공유하고, 가입하면 **관리 → 회원 관리** 에서 승인하세요.

## 소식 접기·태그·검색
공지마다 제목과 한 줄 요약만 보이고, 누르면 펼쳐집니다. AI가 태그(#수련회 #모집 등)를 붙이고 관리자가 고칠 수 있으며,
**소식** 탭에서 글자나 태그로 지난 소식까지 검색할 수 있습니다.

## 캘린더
AI가 공지의 날짜·시각·기간을 읽어 캘린더에 올립니다(관리자가 수정 화면에서 고칠 수 있음). 주일 예배도 자동으로 표시됩니다.
**캘린더** 탭에서 월·주·일별로 보고, 공지의 🗓 날짜를 누르면 그날 캘린더로 이동합니다.

## 장소·지도
AI가 공지의 장소(와 교회 안 장소는 교회 주소)를 뽑습니다. 📍 장소를 누르면 네이버 지도·카카오맵·티맵·구글 지도·Apple 지도(아이폰) 중
골라 휴대폰에 설치된 앱에서 바로 열립니다(앱이 없으면 웹 지도). "다음부터 이 앱으로" 선택은 **내 정보 → 지도 앱 다시 고르기** 로 초기화합니다.
소식 검색은 장소 이름과 주소로도 됩니다.

## 설교 슬라이드
설교 슬라이드 PDF를 주보와 함께 올리거나, 주보 수정 화면의 **말씀 → 설교 슬라이드(PDF)로 채우기** 로 따로 올리면
설교 본문과 소그룹 나눔 질문이 말씀 칸에 채워집니다. 청년 화면에는 "소그룹 나눔" 카드로 보입니다.

## 매주 사용법
1. **관리 → 새 주보 올리기** 에 파일을 올리고 **AI로 정리하기** (30초~1분)
   - 또는 **복사·붙여넣기**: 요청문 복사 → claude.ai 에 파일과 함께 보내기 → 답변 붙여넣기
2. 정리된 내용을 확인·수정하고 **미리보기**
3. **저장하고 게시** → 청년들 화면에 바로 나타납니다

한글(HWP) 파일은 한글에서 **PDF로 저장** 후 올려 주세요.

## 개발
```bash
cp .env.example .env.local   # 값 채우기
npm install
npm run dev
```
