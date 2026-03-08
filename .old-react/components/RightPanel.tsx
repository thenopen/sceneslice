'use client';

import { useState } from 'react';
import { Scene } from '@/types';
import { SceneCard } from './SceneCard';

interface Props {
  scenes: Scene[];
  suggestedTitles: string[];
  seoDescription: string;
  hashtags: string[];
  onDeleteScene: (id: number) => void;
  onUpdateScene: (id: number, updates: Partial<Scene>) => void;
  onAddScene: () => void;
  isLoading: boolean;
  error: string | null;
}

export function RightPanel({
  scenes,
  suggestedTitles,
  seoDescription,
  hashtags,
  onDeleteScene,
  onUpdateScene,
  onAddScene,
  isLoading,
  error,
}: Props) {
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedMarketing, setCopiedMarketing] = useState(false);

  const buildMarketingText = () => {
    if (suggestedTitles.length === 0) return '';
    return `=== 마케팅 정보 ===\n[어그로 끄는 제목]\n${suggestedTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n[태그]\n${hashtags.join(', ')}\n\n[SEO 설명]\n${seoDescription}`;
  };

  const handleExport = () => {
    const scenesText = scenes
      .map(
        (scene, i) =>
          `=== 장면 ${i + 1} ===\n[대사/나레이션]\n${scene.sceneText}\n\n[이미지 프롬프트]\n${scene.imagePrompt}\n`
      )
      .join('\n');
    const marketing = buildMarketingText();
    const text = marketing ? marketing + '\n\n' + scenesText : scenesText;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scene-prompts.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyAll = async () => {
    const scenesText = scenes
      .map((scene, i) => `[장면 ${i + 1}]\n${scene.imagePrompt}`)
      .join('\n\n');
    const text = scenesText + buildMarketingText();
    await navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleCopyMarketing = async () => {
    const text = buildMarketingText().trim();
    await navigator.clipboard.writeText(text);
    setCopiedMarketing(true);
    setTimeout(() => setCopiedMarketing(false), 2000);
  };

  return (
    <section className="w-full md:w-2/3 flex flex-col bg-surface-light border border-border-light rounded-xl shadow-sm h-full overflow-hidden">
      {/* 패널 헤더 */}
      <div className="p-4 border-b border-border-light flex items-center justify-between bg-gray-50">
        <div className="flex items-center space-x-2">
          <span className="material-icons text-text-muted-light text-lg">format_list_numbered</span>
          <h2 className="font-semibold text-lg">장면별 분석 결과</h2>
          {scenes.length > 0 && (
            <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-full ml-2">
              총 {scenes.length}장면
            </span>
          )}
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleExport}
            disabled={scenes.length === 0}
            className="flex items-center space-x-1 text-sm text-text-muted-light hover:text-text-main-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2 py-1 rounded-xl border border-transparent hover:border-border-light bg-white"
          >
            <span className="material-icons text-base">download</span>
            <span>전체 내보내기</span>
          </button>
          <button
            onClick={handleCopyAll}
            disabled={scenes.length === 0}
            className="flex items-center space-x-1 text-sm text-text-muted-light hover:text-text-main-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2 py-1 rounded-xl border border-transparent hover:border-border-light bg-white"
          >
            <span className="material-icons text-base">
              {copiedAll ? 'check' : 'content_copy'}
            </span>
            <span>{copiedAll ? '복사됨' : '모두 복사'}</span>
          </button>
        </div>
      </div>

      {/* 스크롤 영역 */}
      <div className="flex-grow p-4 overflow-y-auto space-y-6 bg-gray-50/50">
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-full space-y-4 py-16">
            <span className="material-icons text-primary text-5xl animate-spin">refresh</span>
            <p className="text-text-muted-light text-sm">AI가 대본을 분석하고 있습니다...</p>
          </div>
        )}

        {!isLoading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
            <div className="flex items-center space-x-2">
              <span className="material-icons text-base">error_outline</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {!isLoading && !error && scenes.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full space-y-4 py-16 text-center">
            <span className="material-icons text-gray-300 text-6xl">auto_awesome</span>
            <div>
              <p className="text-text-muted-light font-medium">아직 분석된 장면이 없습니다</p>
              <p className="text-text-muted-light text-sm mt-1">
                왼쪽에 대본을 입력하고 AI 분석 버튼을 눌러보세요
              </p>
            </div>
          </div>
        )}

        {!isLoading && suggestedTitles.length > 0 && (
          <div className="bg-white border border-border-light rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="material-icons text-primary text-lg">campaign</span>
                <h3 className="font-semibold text-sm">마케팅 정보</h3>
              </div>
              <button
                onClick={handleCopyMarketing}
                className="flex items-center space-x-1 text-xs text-text-muted-light hover:text-primary transition-colors px-2 py-1 rounded-lg border border-transparent hover:border-border-light"
              >
                <span className="material-icons text-sm">{copiedMarketing ? 'check' : 'content_copy'}</span>
                <span>{copiedMarketing ? '복사됨' : '전체 복사'}</span>
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-text-muted-light uppercase tracking-wide mb-1.5">어그로 끄는 제목</p>
              <ol className="space-y-1">
                {suggestedTitles.map((title, i) => (
                  <li key={i} className="text-sm text-text-main-light flex items-start space-x-2">
                    <span className="text-primary font-bold min-w-[1rem]">{i + 1}.</span>
                    <span>{title}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <p className="text-xs font-semibold text-text-muted-light uppercase tracking-wide mb-1.5">태그</p>
              <p className="text-sm text-text-main-light leading-relaxed">{hashtags.join(', ')}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-text-muted-light uppercase tracking-wide mb-1.5">SEO 끝내주는 설명</p>
              <p className="text-sm text-text-main-light leading-relaxed">{seoDescription}</p>
            </div>
          </div>
        )}

        {!isLoading && scenes.map((scene, index) => (
          <SceneCard
            key={scene.id}
            scene={scene}
            index={index}
            onDelete={onDeleteScene}
            onUpdate={onUpdateScene}
          />
        ))}

        {/* 장면 추가 버튼 */}
        {!isLoading && (
          <button
            onClick={onAddScene}
            className="w-full py-4 border-2 border-dashed border-border-light rounded-xl text-text-muted-light hover:text-primary hover:border-primary hover:bg-primary/5 transition-all flex flex-col items-center justify-center font-medium"
          >
            <span className="material-icons mb-1">add_circle_outline</span>
            수동으로 장면 추가하기
          </button>
        )}
      </div>
    </section>
  );
}
