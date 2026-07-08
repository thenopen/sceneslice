'use client';

import { useState } from 'react';
import { Scene } from '@/types';

interface Props {
  scene: Scene;
  index: number;
  onDelete: (id: number) => void;
  onUpdate: (id: number, updates: Partial<Scene>) => void;
}

export function SceneCard({ scene, index, onDelete, onUpdate }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(scene.imagePrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="bg-white border border-border-light rounded-xl p-5 shadow-sm hover:shadow transition-shadow relative group">
      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onDelete(scene.id)}
          className="text-text-muted-light hover:text-primary p-1 rounded-full hover:bg-primary/10 transition-colors"
          title="이 장면 삭제"
        >
          <span className="material-icons text-sm">close</span>
        </button>
      </div>

      <header className="flex items-center mb-3">
        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center mr-3 text-sm">
          #{index + 1}
        </div>
        <h3 className="text-sm font-medium text-text-muted-light">장면 {index + 1}</h3>
      </header>

      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold text-text-muted-light uppercase tracking-wider mb-1 flex items-center">
            <span className="material-icons text-[14px] mr-1">chat_bubble_outline</span> 대사/나레이션
          </h4>
          <p className="text-base text-text-main-light bg-gray-50 p-3 rounded-xl border border-gray-100 leading-relaxed">
            {scene.sceneText}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-xs font-semibold text-text-muted-light uppercase tracking-wider flex items-center">
              <span className="material-icons text-[14px] mr-1">image</span> 이미지 생성 프롬프트
            </h4>
            <button
              onClick={handleCopy}
              className="text-xs flex items-center text-primary hover:text-[#689f38] font-medium transition-colors"
            >
              <span className="material-icons text-[14px] mr-1">
                {copied ? 'check' : 'content_copy'}
              </span>
              {copied ? '복사됨' : '복사'}
            </button>
          </div>
          <textarea
            className="w-full text-sm font-mono text-gray-700 bg-gray-100 p-3 rounded-xl border border-border-light focus:ring-1 focus:ring-primary focus:border-primary resize-y min-h-[100px]"
            value={scene.imagePrompt}
            onChange={(e) => onUpdate(scene.id, { imagePrompt: e.target.value })}
          />
        </div>
      </div>
    </article>
  );
}
