import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { analyzeScript } from '$lib/gemini';
import { env } from '$env/dynamic/private';

export const POST: RequestHandler = async ({ request }) => {
  try {
    const { script, aspectRatio, promptLanguage, referenceImageBase64, referenceImageMimeType }
      = await request.json();

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      return json({ error: 'API key not configured' }, { status: 500 });
    }

    const referenceImage = referenceImageBase64 && referenceImageMimeType
      ? { base64: referenceImageBase64, mimeType: referenceImageMimeType }
      : undefined;

    const result = await analyzeScript(
      script,
      aspectRatio,
      apiKey,
      referenceImage,
      promptLanguage || 'en'
    );

    return json(result);
  } catch (err) {
    console.error('Analysis failed:', err);
    return json({ error: 'Analysis failed' }, { status: 500 });
  }
};
