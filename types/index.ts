export interface Scene {
  id: number;
  sceneText: string;
  imagePrompt: string;
  compositionHint: string;
}

export interface AnalysisResult {
  numScenes: number;
  scenes: Scene[];
  suggestedTitles: string[];
  seoDescription: string;
  hashtags: string[];
}

export type AspectRatio = '9:16' | '16:9' | '1:1';

export interface AnalyzeRequest {
  script: string;
  aspectRatio: AspectRatio;
  promptLanguage?: 'en' | 'ko';
  referenceImageBase64?: string;
  referenceImageMimeType?: string;
}
