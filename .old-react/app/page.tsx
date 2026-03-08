'use client';

import { useState } from 'react';
import { LeftPanel } from '@/components/LeftPanel';
import { RightPanel } from '@/components/RightPanel';
import { AspectRatio, Scene } from '@/types';

async function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [script, setScript] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [promptLanguage, setPromptLanguage] = useState<'en' | 'ko'>('ko');
  const [referenceImages, setReferenceImages] = useState<(File | null)[]>([null, null, null, null]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [suggestedTitles, setSuggestedTitles] = useState<string[]>([]);
  const [seoDescription, setSeoDescription] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReferenceImageChange = (index: number, file: File | null) => {
    setReferenceImages((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const handleAnalyze = async () => {
    if (!script.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const firstImage = referenceImages.find((img) => img !== null);
      let referenceImageBase64: string | undefined;
      let referenceImageMimeType: string | undefined;

      if (firstImage) {
        referenceImageBase64 = await toBase64(firstImage);
        referenceImageMimeType = firstImage.type;
      }

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          script,
          aspectRatio,
          promptLanguage,
          referenceImageBase64,
          referenceImageMimeType,
        }),
      });

      if (!res.ok) {
        let errorMessage = '분석 중 오류가 발생했습니다.';
        try {
          const data = await res.json();
          errorMessage = data.error || errorMessage;
        } catch {
          // JSON이 아닌 응답 (HTML 에러 페이지 등)
        }
        throw new Error(errorMessage);
      }

      const data = await res.json();
      setScenes(data.scenes || []);
      setSuggestedTitles(data.suggestedTitles || []);
      setSeoDescription(data.seoDescription || '');
      setHashtags((data.hashtags || []).map((t: string) => t.replace(/^#/, '')));
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteScene = (id: number) => {
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateScene = (id: number, updates: Partial<Scene>) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const handleAddScene = () => {
    setScenes((prev) => [
      ...prev,
      {
        id: Date.now(),
        sceneText: '',
        imagePrompt: '',
        compositionHint: '',
      },
    ]);
  };

  return (
    <>
      {/* 헤더 */}
      <header className="bg-surface-light border-b border-border-light py-4 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center space-x-3">
          <span className="material-icons text-primary text-3xl">auto_awesome</span>
          <h1 className="text-xl font-bold tracking-tight">AI 대본 분석기</h1>
        </div>
        <div className="flex items-center space-x-4">
          <button className="text-text-muted-light hover:text-primary transition-colors flex items-center space-x-1 text-sm font-medium">
            <span className="material-icons text-xl">help_outline</span>
            <span>사용법 가이드</span>
          </button>
          <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
            <span className="material-icons text-text-main-light text-sm">settings</span>
          </button>
        </div>
      </header>

      {/* 메인 레이아웃 */}
      <main className="flex-grow flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6 h-[calc(100vh-73px)]">
        <LeftPanel
          script={script}
          onScriptChange={setScript}
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          promptLanguage={promptLanguage}
          onPromptLanguageChange={setPromptLanguage}
          referenceImages={referenceImages}
          onReferenceImageChange={handleReferenceImageChange}
          onAnalyze={handleAnalyze}
          isLoading={isLoading}
        />
        <RightPanel
          scenes={scenes}
          suggestedTitles={suggestedTitles}
          seoDescription={seoDescription}
          hashtags={hashtags}
          onDeleteScene={handleDeleteScene}
          onUpdateScene={handleUpdateScene}
          onAddScene={handleAddScene}
          isLoading={isLoading}
          error={error}
        />
      </main>
    </>
  );
}
