'use client';

import { useRef } from 'react';
import { AspectRatio } from '@/types';

interface Props {
  script: string;
  onScriptChange: (value: string) => void;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (value: AspectRatio) => void;
  promptLanguage: 'en' | 'ko';
  onPromptLanguageChange: (value: 'en' | 'ko') => void;
  referenceImages: (File | null)[];
  onReferenceImageChange: (index: number, file: File | null) => void;
  onAnalyze: () => void;
  isLoading: boolean;
}

const ASPECT_RATIOS: { value: AspectRatio; label: string; iconW: string; iconH: string }[] = [
  { value: '9:16', label: '세로형\n(9:16)', iconW: 'w-4', iconH: 'h-6' },
  { value: '16:9', label: '가로형\n(16:9)', iconW: 'w-6', iconH: 'h-4' },
  { value: '1:1', label: '정사각형\n(1:1)', iconW: 'w-5', iconH: 'h-5' },
];

export function LeftPanel({
  script,
  onScriptChange,
  aspectRatio,
  onAspectRatioChange,
  promptLanguage,
  onPromptLanguageChange,
  referenceImages,
  onReferenceImageChange,
  onAnalyze,
  isLoading,
}: Props) {
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([null, null, null, null]);

  const handleSlotClick = (index: number) => {
    if (referenceImages[index]) {
      onReferenceImageChange(index, null);
    } else {
      fileInputRefs.current[index]?.click();
    }
  };

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    onReferenceImageChange(index, file);
    e.target.value = '';
  };

  return (
    <section className="w-full md:w-1/3 flex flex-col bg-surface-light border border-border-light rounded-xl shadow-sm overflow-hidden h-full">
      {/* 패널 헤더 */}
      <div className="p-4 border-b border-border-light bg-gray-50 flex items-center space-x-2">
        <span className="material-icons text-text-muted-light text-lg">description</span>
        <h2 className="font-semibold text-lg">대본 입력</h2>
      </div>

      {/* 스크롤 영역 */}
      <div className="flex-grow flex flex-col overflow-hidden">
      <div className="p-4 flex flex-col space-y-4 overflow-y-auto flex-grow">
        {/* 대본 textarea */}
        <div className="flex flex-col relative min-h-[200px]">
          <label className="sr-only" htmlFor="script-input">대본 내용을 입력하세요</label>
          <textarea
            id="script-input"
            className="flex-grow w-full resize-none p-4 rounded-xl border border-border-light bg-white text-text-main-light focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow text-base leading-relaxed placeholder-gray-400"
            placeholder={`분석할 유튜브 쇼츠, 릴스, 틱톡 대본을 여기에 붙여넣으세요.\n예시:\n안녕하세요, 오늘은 한국 정치의 숨겨진 비밀에 대해 알아보겠습니다.`}
            value={script}
            onChange={(e) => onScriptChange(e.target.value)}
          />
          <div className={`absolute bottom-3 right-3 text-xs bg-white/80 px-2 py-1 rounded-xl backdrop-blur-sm ${script.length > 10000 ? 'text-orange-500' : 'text-text-muted-light'}`}>
            {script.length.toLocaleString()} 자{script.length > 7000 && ' (롱폼 적합)'}
          </div>
        </div>

        {/* 레퍼런스 이미지 */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-text-muted-light flex items-center">
            <span className="material-icons text-base mr-1">add_photo_alternate</span>
            레퍼런스 이미지 (최대 4장)
          </h3>
          <div className="grid grid-cols-4 gap-3">
            {referenceImages.map((file, index) => (
              <div key={index}>
                <input
                  ref={(el) => { fileInputRefs.current[index] = el; }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(index, e)}
                />
                {file ? (
                  <div className="aspect-square w-full rounded-xl border border-border-light overflow-hidden relative group/img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={URL.createObjectURL(file)}
                      alt="레퍼런스"
                      className="w-full h-full object-cover"
                    />
                    <button
                      aria-label="이미지 제거"
                      onClick={() => onReferenceImageChange(index, null)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity"
                    >
                      <span className="material-icons text-white text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <button
                    aria-label="이미지 추가"
                    onClick={() => handleSlotClick(index)}
                    className="aspect-square w-full rounded-xl border border-dashed border-gray-300 flex items-center justify-center bg-gray-50 hover:bg-gray-100 hover:border-primary transition-colors text-gray-400 hover:text-primary"
                  >
                    <span className="material-icons">add</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 화면 비율 */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-text-muted-light flex items-center">
            <span className="material-icons text-base mr-1">crop</span>
            화면 비율
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {ASPECT_RATIOS.map(({ value, label, iconW, iconH }) => (
              <label
                key={value}
                className="flex flex-col items-center justify-center p-3 rounded-xl border border-border-light hover:border-primary cursor-pointer transition-colors bg-gray-50 relative"
              >
                <input
                  className="sr-only peer"
                  type="radio"
                  name="aspect-ratio"
                  value={value}
                  checked={aspectRatio === value}
                  onChange={() => onAspectRatioChange(value)}
                />
                <div
                  className={`${iconW} ${iconH} border-2 border-gray-400 peer-checked:border-primary rounded-sm mb-2 transition-colors`}
                />
                <span className="text-xs text-center text-text-muted-light peer-checked:text-primary peer-checked:font-medium transition-colors whitespace-pre-line">
                  {label}
                </span>
                <div className="absolute inset-0 border-2 border-transparent peer-checked:border-primary rounded-xl pointer-events-none transition-colors" />
              </label>
            ))}
          </div>
        </div>

        {/* 분석 설정 */}
        <div className="bg-gray-50 rounded-xl p-3 border border-border-light space-y-3">
          <h3 className="text-sm font-medium text-text-muted-light mb-2 flex items-center">
            <span className="material-icons text-base mr-1">tune</span>
            분석 설정
          </h3>
          <div className="flex items-center justify-between">
            <label className="text-sm">프롬프트 언어</label>
            <select
              className="text-sm border border-border-light bg-white rounded-xl px-2 py-1 focus:ring-primary focus:border-primary"
              value={promptLanguage}
              onChange={(e) => onPromptLanguageChange(e.target.value as 'en' | 'ko')}
            >
              <option value="en">English (Midjourney 등)</option>
              <option value="ko">한국어</option>
            </select>
          </div>
        </div>

      </div>

      {/* CTA 버튼 — 스크롤 영역 밖에 항상 고정 */}
      <div className="p-4 border-t border-border-light bg-surface-light">
        <button
          onClick={onAnalyze}
          disabled={isLoading || !script.trim()}
          className="w-full bg-primary hover:bg-[#689f38] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <span className="material-icons animate-spin text-base">refresh</span>
              <span>분석 중...</span>
            </>
          ) : (
            <>
              <span className="material-icons">auto_fix_high</span>
              <span>AI로 장면 나누고 프롬프트 생성</span>
            </>
          )}
        </button>
      </div>
      </div>
    </section>
  );
}
