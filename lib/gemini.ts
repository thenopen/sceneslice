import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, AspectRatio } from "@/types";

function getAiClient(apiKey: string) {
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: 120000 } });
}

function safeParseJson(text: string): unknown {
  if (!text) throw new Error("Empty response from AI");

  const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  let cleanText = jsonMatch ? jsonMatch[0] : text;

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
    } catch (finalError) {
      console.error("JSON repair failed. Raw text:", text);
      throw new Error("Failed to parse AI response as valid JSON.");
    }
  }
}

function estimateSceneCount(script: string): number {
  const lines = script.split(/\n+/).filter(l => l.trim().length > 5);
  let count = 0;
  for (const line of lines) {
    const sentences = line.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 5);
    count += Math.max(1, sentences.length);
  }
  return Math.max(10, Math.min(150, count));
}

function getCompositionHint(aspectRatio: AspectRatio): string {
  switch (aspectRatio) {
    case '9:16':
      return '세로 중심 구도, 인물 상반신, 상하 시각적 흐름';
    case '16:9':
      return '가로 파노라마 구도, 풍경, 넓은 배경 활용';
    case '1:1':
      return '중앙 집중 구도, 균형 잡힌 정방형 프레임';
    default:
      return '균형 잡힌 구도';
  }
}

function createAnalysisPrompt(
  script: string,
  aspectRatio: AspectRatio,
  promptLanguage: 'en' | 'ko' = 'en'
): string {
  const compositionHint = getCompositionHint(aspectRatio);
  const estimatedScenes = estimateSceneCount(script);

  const promptLangInstruction = promptLanguage === 'ko'
    ? "3. **프롬프트 작성**: 각 장면에 대한 상세한 **한국어** 이미지 생성 프롬프트를 작성하세요. (나노바나나 등 한국어 지원 모델 기준)"
    : "3. **Prompt writing**: Write detailed **English** image generation prompts for each scene.";

  return `당신은 롱폼 영상 제작 전문가입니다.
주어진 대본을 분석하여 **최적의 장면 수를 자동 결정**하고 각 장면별로 이미지 생성 프롬프트를 작성하세요.

# 요구사항
1. **문장 단위 장면 분할 (필수 규칙)**:
   - 대본을 문장(마침표·느낌표·물음표) 또는 줄바꿈 단위로 분할하세요.
   - **각 문장은 반드시 독립된 장면입니다. 어떤 경우에도 2문장 이상을 하나의 장면으로 묶지 마세요.**
   - 이 대본은 약 ${estimatedScenes}개의 장면으로 나뉘어야 합니다.
   - 모든 대본 내용이 빠짐없이 sceneText에 포함되어야 합니다.
2. **텍스트 발췌**: 'sceneText' 필드에는 원본 대본에서 해당 장면의 텍스트를 요약 없이 그대로 발췌하세요.
${promptLangInstruction}
4. **화면 비율 고려**: ${aspectRatio} 비율에 맞는 구도 제안 (${compositionHint})

# 입력 대본
---
${script}
---

# 응답 형식 (JSON)
{
  "numScenes": 5,
  "scenes": [
    {
      "sceneText": "대본에서 발췌한 텍스트",
      "imagePrompt": "이미지 생성 프롬프트",
      "compositionHint": "${compositionHint}"
    }
  ]
}`;
}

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

export async function analyzeScript(
  script: string,
  aspectRatio: AspectRatio,
  apiKey: string,
  referenceImage?: { base64: string; mimeType: string },
  promptLanguage: 'en' | 'ko' = 'en'
): Promise<AnalysisResult> {
  const ai = getAiClient(apiKey);

  const analysisPromptText = createAnalysisPrompt(script, aspectRatio, promptLanguage);
  const imageRefInstruction = referenceImage
    ? '\n\n첨부된 참조 이미지의 색감, 분위기, 구도 스타일을 각 장면의 이미지 프롬프트에 반영하세요.'
    : '';
  const promptWithImageHint = analysisPromptText + imageRefInstruction;

  const sceneContents = referenceImage
    ? [
        { inlineData: { data: referenceImage.base64, mimeType: referenceImage.mimeType } },
        { text: promptWithImageHint },
      ]
    : promptWithImageHint;

  const [sceneResponse, suggestionsResponse] = await Promise.all([
    ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: sceneContents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            numScenes: { type: Type.NUMBER },
            scenes: {
              type: Type.ARRAY,
              maxItems: Math.ceil(script.length / 50),
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneText: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                  compositionHint: { type: Type.STRING },
                },
                required: ['sceneText', 'imagePrompt', 'compositionHint'],
              },
            },
          },
          required: ['numScenes', 'scenes'],
        },
      },
    }),
    ai.models.generateContent({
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
    }),
  ]);

  const sceneData = safeParseJson(sceneResponse.text || '') as {
    numScenes?: number;
    scenes?: Array<{ sceneText: string; imagePrompt: string; compositionHint: string; id?: number }>;
  };
  const suggestionsData = safeParseJson(suggestionsResponse.text || '') as {
    suggested_titles?: string[];
    seo_description?: string;
    hashtags?: string[];
  };

  // sceneText 기준 중복 제거 (Gemini가 동일 내용을 두 번 출력하는 케이스 방어)
  const seen = new Set<string>();
  const dedupedScenes = (sceneData.scenes || []).filter(scene => {
    const key = scene.sceneText.trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const scenesWithIds = dedupedScenes.map((scene, index) => {
    let imagePrompt = scene.imagePrompt;
    // --ar 플래그는 언어 무관 항상 추가, --v 6.0은 영어(Midjourney)일 때만 추가
    if (!imagePrompt.includes('--ar')) {
      const mjSuffix = promptLanguage === 'en' ? ' --v 6.0' : '';
      imagePrompt = `${imagePrompt} --ar ${aspectRatio}${mjSuffix}`;
    }
    return { ...scene, imagePrompt, id: scene.id ?? index };
  });

  return {
    numScenes: sceneData.numScenes || scenesWithIds.length || 5,
    scenes: scenesWithIds,
    suggestedTitles: suggestionsData.suggested_titles || [],
    seoDescription: suggestionsData.seo_description || '',
    hashtags: suggestionsData.hashtags || [],
  };
}
