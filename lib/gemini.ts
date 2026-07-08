import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, AspectRatio, Scene } from "@/types";
import { buildSceneUnits, chunkSceneUnits, SceneChunk } from "./segment";

function getAiClient(apiKey: string) {
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: 120000 } });
}

function safeParseJson(text: string): unknown {
  if (!text) throw new Error("Empty response from AI");

  const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  const cleanText = jsonMatch ? jsonMatch[0] : text;

  try {
    return JSON.parse(cleanText);
  } catch {
    let repaired = cleanText.trim();
    const quotes = repaired.match(/"/g) || [];
    if (quotes.length % 2 !== 0) {
      repaired += '"';
    }
    const openBraces = (repaired.match(/\{/g) || []).length;
    const closeBraces = (repaired.match(/\}/g) || []).length;
    const openBrackets = (repaired.match(/\[/g) || []).length;
    const closeBrackets = (repaired.match(/\]/g) || []).length;

    for (let i = 0; i < openBrackets - closeBrackets; i++) repaired += ']';
    for (let i = 0; i < openBraces - closeBraces; i++) repaired += '}';

    try {
      return JSON.parse(repaired);
    } catch {
      console.error("JSON repair failed. Raw text:", text);
      throw new Error("Failed to parse AI response as valid JSON.");
    }
  }
}

/** 폴백으로 가려서는 안 되는 오류 (API 키 무효 등) — 사용자에게 그대로 알려야 한다 */
function isAuthError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('API key not valid') ||
    msg.includes('PERMISSION_DENIED')
  );
}

// ─────────────────────────────────────────────
// 형식(화면 비율)별 구도 프리셋
// ─────────────────────────────────────────────

const COMPOSITION_PRESETS: Record<AspectRatio, string[]> = {
  '9:16': [
    '인물 클로즈업, 얼굴·표정 중심의 세로 구도',
    '상반신 미디엄 샷, 인물을 프레임 중앙~하단에 배치',
    '로우앵글 전신 샷, 수직선 강조로 웅장한 느낌',
    '오브젝트 클로즈업, 상하 여백을 활용한 집중 구도',
    '탑다운(부감) 샷, 위에서 내려다보는 수직 구도',
    '배경 상단 + 피사체 하단의 2단 세로 분할 구도',
  ],
  '16:9': [
    '와이드 익스트림 롱샷, 장소·분위기를 설정하는 파노라마 구도',
    '미디엄 샷, 3분할 법칙으로 피사체를 좌/우 1/3 지점에 배치',
    '오버 더 숄더 샷, 대화·대립 상황의 깊이감 표현',
    '클로즈업 + 넓은 네거티브 스페이스, 여백으로 감정 강조',
    '측면 트래킹 구도, 수평 이동감과 진행 방향 표현',
    '심도 깊은 원근 구도, 소실점을 향한 시선 유도',
  ],
  '1:1': [
    '중앙 집중 대칭 구도, 피사체를 정중앙에 배치',
    '플랫레이(탑뷰) 구도, 오브젝트를 균형 있게 배열',
    '인물 상반신 중앙 크롭, 배경 최소화',
    '원형·방사형 구도, 시선을 중심으로 모으는 프레임',
    '대각선 구도, 정방형 프레임에 역동성 부여',
  ],
};

// ─────────────────────────────────────────────
// 1단계: 스타일 가이드 (대본 전체 1회 분석)
// ─────────────────────────────────────────────

interface StyleGuide {
  summary: string;
  visualStyle: string;
  characters: string;
  setting: string;
  mood: string;
}

const FALLBACK_STYLE_GUIDE: StyleGuide = {
  summary: '',
  visualStyle: 'cinematic, photorealistic, high detail',
  characters: '',
  setting: '',
  mood: 'neutral documentary tone',
};

async function generateStyleGuide(
  ai: GoogleGenAI,
  script: string,
  referenceImage?: { base64: string; mimeType: string }
): Promise<StyleGuide> {
  const prompt = `당신은 영상 아트디렉터입니다. 아래 대본 전체를 읽고, 모든 장면 이미지에 일관되게 적용할 스타일 가이드를 JSON으로 작성하세요.
${referenceImage ? '첨부된 참조 이미지의 색감·분위기·아트 스타일을 visualStyle에 구체적으로 반영하세요.\n' : ''}
- summary: 대본 전체 내용 2~3문장 요약
- visualStyle: 이미지 생성에 쓸 일관된 아트 스타일 (화풍, 색감, 조명, 렌즈 느낌 등)
- characters: 반복 등장하는 인물/화자의 외형 묘사 (없으면 빈 문자열)
- setting: 주요 배경/장소/시대
- mood: 전체적인 감정 톤

# 대본
---
${script}
---`;

  const contents = referenceImage
    ? [
        { inlineData: { data: referenceImage.base64, mimeType: referenceImage.mimeType } },
        { text: prompt },
      ]
    : prompt;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            visualStyle: { type: Type.STRING },
            characters: { type: Type.STRING },
            setting: { type: Type.STRING },
            mood: { type: Type.STRING },
          },
          required: ['summary', 'visualStyle', 'characters', 'setting', 'mood'],
        },
      },
    });
    return safeParseJson(response.text || '') as StyleGuide;
  } catch (error) {
    if (isAuthError(error)) throw error;
    console.error('Style guide generation failed, using fallback:', error);
    return FALLBACK_STYLE_GUIDE;
  }
}

// ─────────────────────────────────────────────
// 2단계: 청크별 장면 프롬프트 생성 (병렬)
// ─────────────────────────────────────────────

interface ChunkSceneResult {
  imagePrompt: string;
  compositionHint: string;
}

function createChunkPrompt(
  chunk: SceneChunk,
  totalScenes: number,
  styleGuide: StyleGuide,
  aspectRatio: AspectRatio,
  promptLanguage: 'en' | 'ko',
  prevSceneText: string | null,
  nextSceneText: string | null
): string {
  const presets = COMPOSITION_PRESETS[aspectRatio]
    .map((p, i) => `${i + 1}. ${p}`)
    .join('\n');

  const langInstruction = promptLanguage === 'ko'
    ? '각 장면의 imagePrompt는 상세한 **한국어**로 작성하세요. (나노바나나 등 한국어 지원 모델 기준)'
    : 'Write each imagePrompt in detailed **English** (for Midjourney-style models).';

  const sceneList = chunk.units
    .map((text, i) => `[장면 ${chunk.startIndex + i + 1}] ${text}`)
    .join('\n');

  return `당신은 롱폼 영상 제작 전문가입니다.
전체 ${totalScenes}개 장면 중 ${chunk.startIndex + 1}~${chunk.startIndex + chunk.units.length}번 장면의 이미지 생성 프롬프트를 작성합니다.

# 전체 스타일 가이드 (모든 장면에 일관 적용)
- 내용 요약: ${styleGuide.summary}
- 아트 스타일: ${styleGuide.visualStyle}
- 등장인물: ${styleGuide.characters || '(특정 인물 없음)'}
- 배경/장소: ${styleGuide.setting}
- 감정 톤: ${styleGuide.mood}

# 문맥 (이 장면들의 앞뒤 내용 — 프롬프트를 생성하지는 마세요)
- 직전 장면: ${prevSceneText ?? '(대본의 시작입니다)'}
- 직후 장면: ${nextSceneText ?? '(대본의 끝입니다)'}

# 화면 비율: ${aspectRatio}
아래 구도 프리셋을 참고해 장면마다 어울리는 구도를 선택·변형하세요.
${presets}

# 요구사항
1. 입력된 장면 순서 그대로, **정확히 ${chunk.units.length}개**의 결과를 배열로 출력하세요.
2. ${langInstruction}
3. imagePrompt에는 스타일 가이드의 아트 스타일·인물 외형을 반영해 장면 간 시각적 일관성을 유지하세요.
4. compositionHint는 해당 장면에 선택한 구도를 한국어 한 문장으로 쓰세요. 같은 구도가 3장면 이상 연속되지 않게 리듬감 있게 배치하세요.
5. 직전·직후 장면과 자연스럽게 이어지는 시각적 흐름(장소·시간·인물 연속성)을 고려하세요.

# 입력 장면
${sceneList}`;
}

async function generateChunkPrompts(
  ai: GoogleGenAI,
  chunk: SceneChunk,
  totalScenes: number,
  styleGuide: StyleGuide,
  aspectRatio: AspectRatio,
  promptLanguage: 'en' | 'ko',
  prevSceneText: string | null,
  nextSceneText: string | null
): Promise<ChunkSceneResult[]> {
  const prompt = createChunkPrompt(
    chunk, totalScenes, styleGuide, aspectRatio, promptLanguage, prevSceneText, nextSceneText
  );

  const request = () =>
    ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  imagePrompt: { type: Type.STRING },
                  compositionHint: { type: Type.STRING },
                },
                required: ['imagePrompt', 'compositionHint'],
              },
            },
          },
          required: ['scenes'],
        },
      },
    });

  // 장면 수가 어긋나면 1회 재시도, 그래도 실패하면 폴백으로 채운다
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await request();
      const data = safeParseJson(response.text || '') as { scenes?: ChunkSceneResult[] };
      const scenes = data.scenes || [];
      if (scenes.length === chunk.units.length) {
        return scenes;
      }
      console.warn(
        `Chunk ${chunk.startIndex}: expected ${chunk.units.length} scenes, got ${scenes.length} (attempt ${attempt + 1})`
      );
      if (scenes.length > chunk.units.length) {
        return scenes.slice(0, chunk.units.length);
      }
      if (attempt === 1 && scenes.length > 0) {
        // 부족한 만큼 폴백으로 채워 전체 분석이 실패하지 않게 한다
        return chunk.units.map((_, i) => scenes[i] ?? buildFallbackScene(styleGuide, aspectRatio));
      }
    } catch (error) {
      if (isAuthError(error)) throw error;
      console.error(`Chunk ${chunk.startIndex} generation failed (attempt ${attempt + 1}):`, error);
    }
  }

  return chunk.units.map(() => buildFallbackScene(styleGuide, aspectRatio));
}

function buildFallbackScene(styleGuide: StyleGuide, aspectRatio: AspectRatio): ChunkSceneResult {
  return {
    imagePrompt: styleGuide.visualStyle,
    compositionHint: COMPOSITION_PRESETS[aspectRatio][0],
  };
}

// ─────────────────────────────────────────────
// 제목/SEO/해시태그 제안
// ─────────────────────────────────────────────

function createSuggestionsPrompt(script: string): string {
  return `당신은 유튜브 롱폼 마케팅 전문가입니다.
다음 대본을 바탕으로 아래 3가지를 생성하세요.

1. **제목 3개**: 클릭/시청을 강하게 유도하는 어그로성 제목 (숫자, 의문문, 충격 키워드 활용)

2. **SEO 유튜브 설명 (상세)**:
   - 훅 문장 (2~3줄, 시청자가 왜 봐야 하는지)
   - 목차/챕터 (대본 구조 기반, 타임스탬프 예시 포함 — 실제 시간은 모르므로 00:00 형식 예시로 작성)
   - 핵심 내용 불릿 (✅ 기호로 5~7개)
   - 면책 고지 (⚠️)
   - 구독/알림 CTA 1줄
   총 400~800자 수준의 풍부한 설명 작성

3. **해시태그 20개**: # 기호 없이 단어만 생성 (예: 대한민국, 정치)
   — 대주제 태그 + 세부 키워드 태그 혼합

대본: ${script}`;
}

async function generateSuggestions(ai: GoogleGenAI, script: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    contents: createSuggestionsPrompt(script),
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggested_titles: { type: Type.ARRAY, items: { type: Type.STRING } },
          seo_description: { type: Type.STRING },
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['suggested_titles', 'seo_description', 'hashtags'],
      },
    },
  });
  return safeParseJson(response.text || '') as {
    suggested_titles?: string[];
    seo_description?: string;
    hashtags?: string[];
  };
}

// ─────────────────────────────────────────────
// 메인 파이프라인
// ─────────────────────────────────────────────

export async function analyzeScript(
  script: string,
  aspectRatio: AspectRatio,
  apiKey: string,
  referenceImage?: { base64: string; mimeType: string },
  promptLanguage: 'en' | 'ko' = 'en'
): Promise<AnalysisResult> {
  const ai = getAiClient(apiKey);

  // 1) 코드에서 결정론적으로 장면 분할 → 원문 누락/중복 없음
  const units = buildSceneUnits(script);
  if (units.length === 0) {
    throw new Error('대본에서 장면을 추출하지 못했습니다.');
  }
  const chunks = chunkSceneUnits(units);

  // 2) 스타일 가이드 1회 생성 후, 청크별 프롬프트 생성 + 제안 생성을 병렬 실행
  const styleGuidePromise = generateStyleGuide(ai, script, referenceImage);
  const suggestionsPromise = generateSuggestions(ai, script).catch((error) => {
    console.error('Suggestions generation failed:', error);
    return {} as { suggested_titles?: string[]; seo_description?: string; hashtags?: string[] };
  });

  const styleGuide = await styleGuidePromise;

  const chunkResults = await Promise.all(
    chunks.map((chunk, i) => {
      const prevSceneText = chunk.startIndex > 0 ? units[chunk.startIndex - 1] : null;
      const endIndex = chunk.startIndex + chunk.units.length;
      const nextSceneText = endIndex < units.length ? units[endIndex] : null;
      return generateChunkPrompts(
        ai, chunk, units.length, styleGuide, aspectRatio, promptLanguage, prevSceneText, nextSceneText
      );
    })
  );

  const suggestionsData = await suggestionsPromise;

  // 3) 청크 결과를 순서대로 합치고 --ar 플래그 부여
  const scenes: Scene[] = [];
  chunks.forEach((chunk, chunkIndex) => {
    chunk.units.forEach((sceneText, i) => {
      const result = chunkResults[chunkIndex][i];
      let imagePrompt = result.imagePrompt;
      // --ar 플래그는 언어 무관 항상 추가, --v 6.0은 영어(Midjourney)일 때만 추가
      if (!imagePrompt.includes('--ar')) {
        const mjSuffix = promptLanguage === 'en' ? ' --v 6.0' : '';
        imagePrompt = `${imagePrompt} --ar ${aspectRatio}${mjSuffix}`;
      }
      scenes.push({
        id: chunk.startIndex + i,
        sceneText,
        imagePrompt,
        compositionHint: result.compositionHint,
      });
    });
  });

  return {
    numScenes: scenes.length,
    scenes,
    suggestedTitles: suggestionsData.suggested_titles || [],
    seoDescription: suggestionsData.seo_description || '',
    hashtags: suggestionsData.hashtags || [],
  };
}
