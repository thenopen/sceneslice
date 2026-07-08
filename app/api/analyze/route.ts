import { NextRequest, NextResponse } from 'next/server';
import { analyzeScript } from '@/lib/gemini';
import { AnalyzeRequest } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: AnalyzeRequest = await request.json();
    const { script, aspectRatio, promptLanguage = 'en', referenceImageBase64, referenceImageMimeType } = body;

    if (!script || typeof script !== 'string') {
      return NextResponse.json(
        { error: '대본을 입력해주세요.' },
        { status: 400 }
      );
    }

    if (!aspectRatio || !['9:16', '16:9', '1:1'].includes(aspectRatio)) {
      return NextResponse.json(
        { error: '유효하지 않은 화면 비율입니다.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API 키가 설정되지 않았습니다.' },
        { status: 500 }
      );
    }

    const referenceImage =
      referenceImageBase64 && referenceImageMimeType
        ? { base64: referenceImageBase64, mimeType: referenceImageMimeType }
        : undefined;

    const result = await analyzeScript(script.trim(), aspectRatio, apiKey, referenceImage, promptLanguage);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    const isAuthError = message.includes('API_KEY_INVALID') || message.includes('API key not valid');
    return NextResponse.json(
      {
        error: isAuthError
          ? 'Gemini API 키가 유효하지 않습니다. GEMINI_API_KEY 설정을 확인해주세요.'
          : '대본 분석 중 오류가 발생했습니다.',
        details: message
      },
      { status: isAuthError ? 401 : 500 }
    );
  }
}
