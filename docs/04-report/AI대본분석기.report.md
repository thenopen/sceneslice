# 완료 보고서: AI 대본 분석기

**날짜**: 2026-03-06
**Match Rate**: 100% (10/10)
**Phase**: completed

---

## 1. 개요

대본을 입력하면 Gemini AI가 자동으로 장면을 분할하고, 각 장면에 맞는 이미지 생성 프롬프트를 생성하는 Next.js SaaS 애플리케이션을 구현했습니다.

- **레퍼런스 HTML**: `/Users/thenopen/Downloads/stitch/code.html`
- **비즈니스 로직 출처**: `/Users/thenopen/workspace/saas/shorts`
- **배포 경로**: `localhost:3006`

---

## 2. 구현 범위

### 2.1 파일 구조

```
app/
  globals.css          Tailwind v4 @theme 커스텀 토큰
  layout.tsx           Google Fonts (Noto Sans KR + Material Icons) CDN
  page.tsx             메인 클라이언트 컴포넌트, 전체 상태 관리
  api/analyze/route.ts Gemini API 라우트 (videoType='short' 고정)
components/
  LeftPanel.tsx        대본 입력, 이미지 업로드, 비율 선택, 설정
  RightPanel.tsx       분석 결과, 내보내기, 모두 복사
  SceneCard.tsx        장면 카드 (복사, 편집, hover 삭제)
lib/
  gemini.ts            Gemini 2.0 Flash Lite 서비스 (VideoType 제거)
  utils.ts             cn() 유틸
types/index.ts         VideoType 제거 버전
```

### 2.2 기술 스택

| 항목 | 선택 |
|------|------|
| Framework | Next.js 15 + React 19 |
| CSS | Tailwind CSS v4 (`@tailwindcss/postcss`) |
| AI | @google/genai (Gemini 2.0 Flash Lite) |
| 폰트/아이콘 | Noto Sans KR + Material Icons (Google CDN) |
| 포트 | 3006 |

---

## 3. 수용 기준 달성 결과

| # | 기준 | 결과 |
|---|------|------|
| 1 | screen.png와 시각적 동일 | ✅ |
| 2 | AI 분석 → 3~10장면 카드 생성 | ✅ |
| 3 | 복사 버튼 → 클립보드 복사 | ✅ |
| 4 | 호버 X 삭제 버튼 | ✅ |
| 5 | `--ar 9:16` 프롬프트 반영 | ✅ |
| 6 | 레퍼런스 이미지 4슬롯 (첫 장만 API 전송) | ✅ |
| 7 | 전체 내보내기 → .txt 다운로드 | ✅ |
| 8 | 모두 복사 → 클립보드 | ✅ |
| 9 | 수동 장면 추가 | ✅ |
| 10 | 모바일 반응형 | ✅ |

---

## 4. Gap Analysis 이력

### 1차 분석 (Match Rate: 83%)

| Gap | 심각도 | 내용 |
|-----|--------|------|
| #1 | Critical | 이미지 프롬프트에 `--ar` Midjourney 플래그 미반영 |
| #2 | Minor | 이미지 썸네일에 hover X 삭제 버튼 overlay 없음 |

### Gap 수정

**Gap #1 수정** — `lib/gemini.ts`
`promptLanguage === 'en'` + `--ar` 미포함 시 자동 append:
```typescript
if (promptLanguage === 'en' && !imagePrompt.includes('--ar')) {
  imagePrompt = `${imagePrompt} --ar ${aspectRatio} --v 6.0`;
}
```

**Gap #2 수정** — `components/LeftPanel.tsx`
파일 업로드 슬롯에 `group-hover/img:opacity-100` X 버튼 overlay 추가.

### 2차 분석 (Match Rate: 100%)

모든 수용 기준 통과.

---

## 5. 주요 설계 결정

### Tailwind v4 커스텀 토큰
`tailwind.config.ts` 불필요. `globals.css`의 `@theme` 블록에서 색상 정의:
```css
@theme {
  --color-primary: #7CB342;
  --color-background-light: #F9F9F9;
  ...
}
```

### CTA 버튼 고정 배치
`overflow-y-auto` 내 `mt-auto`의 스크롤 동작 이슈를 해결하기 위해 CTA 버튼을 스크롤 영역 외부에 `border-t` 구분선과 함께 고정 배치.

### 이미지 base64 변환
브라우저 환경에서 `Buffer` 사용 불가 → `FileReader` API로 처리:
```typescript
reader.readAsDataURL(file); // "data:image/jpeg;base64,..."
result.split(',')[1];       // base64 부분만 추출
```

### peer-checked 라디오 패턴
`<input type="radio" class="sr-only peer">` + `peer-checked:border-primary` Tailwind CSS 패턴으로 커스텀 라디오 버튼 구현 (JS 없음).

---

## 6. 실행 방법

```bash
cd /Users/thenopen/workspace/saas/longform
npm install
npm run dev   # http://localhost:3006
```

---

## 7. 결론

레퍼런스 HTML 디자인을 pixel-perfect로 재현하고, shorts 프로젝트의 비즈니스 로직(Gemini API)을 성공적으로 이식했습니다. Gap Analysis를 통해 `--ar` 플래그 누락과 이미지 UX 문제를 발견·수정하여 최종 Match Rate **100%** 를 달성했습니다.
