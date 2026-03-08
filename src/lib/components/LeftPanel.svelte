<script lang="ts">
  import type { AspectRatio } from '$types';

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

  let {
    script,
    onScriptChange,
    aspectRatio,
    onAspectRatioChange,
    promptLanguage,
    onPromptLanguageChange,
    referenceImages,
    onReferenceImageChange,
    onAnalyze,
    isLoading
  }: Props = $props();

  const ASPECT_RATIOS = [
    { value: '9:16' as AspectRatio, label: '세로형\n(9:16)', iconW: 'w-4', iconH: 'h-6' },
    { value: '16:9' as AspectRatio, label: '가로형\n(16:9)', iconW: 'w-6', iconH: 'h-4' },
    { value: '1:1' as AspectRatio, label: '정사각형\n(1:1)', iconW: 'w-5', iconH: 'h-5' },
  ];

  let fileInputRefs: HTMLInputElement[] = $state([null!, null!, null!, null!]);

  function handleSlotClick(index: number) {
    if (referenceImages[index]) {
      onReferenceImageChange(index, null);
    } else {
      fileInputRefs[index]?.click();
    }
  }

  function handleFileChange(index: number, e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0] || null;
    onReferenceImageChange(index, file);
    input.value = '';
  }

  function fileInputAction(node: HTMLInputElement, index: number) {
    fileInputRefs[index] = node;
    return {
      destroy() {
        fileInputRefs[index] = null!;
      }
    };
  }
</script>

<section class="w-full md:w-1/3 flex flex-col bg-surface-light border border-border-light rounded-xl shadow-sm overflow-hidden h-full">
  <!-- 패널 헤더 -->
  <div class="p-4 border-b border-border-light bg-gray-50 flex items-center space-x-2">
    <span class="material-icons text-text-muted-light text-lg">description</span>
    <h2 class="font-semibold text-lg">대본 입력</h2>
  </div>

  <!-- 스크롤 영역 -->
  <div class="flex-grow flex flex-col overflow-hidden">
    <div class="p-4 flex flex-col space-y-4 overflow-y-auto flex-grow">
      <!-- 대본 textarea -->
      <div class="flex flex-col relative min-h-[200px]">
        <label class="sr-only" for="script-input">대본 내용을 입력하세요</label>
        <textarea
          id="script-input"
          class="flex-grow w-full resize-none p-4 rounded-xl border border-border-light bg-white text-text-main-light focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow text-base leading-relaxed placeholder-gray-400"
          placeholder="분석할 유튜브 쇼츠, 릴스, 틱톡 대본을 여기에 붙여넣으세요.
예시:
안녕하세요, 오늘은 한국 정치의 숨겨진 비밀에 대해 알아보겠습니다."
          bind:value={script}
          oninput={(e) => onScriptChange(e.currentTarget.value)}
        ></textarea>
        <div class="absolute bottom-3 right-3 text-xs bg-white/80 px-2 py-1 rounded-xl backdrop-blur-sm {script.length > 10000 ? 'text-orange-500' : 'text-text-muted-light'}">
          {script.length.toLocaleString()} 자{script.length > 7000 ? ' (롱폼 적합)' : ''}
        </div>
      </div>

      <!-- 레퍼런스 이미지 -->
      <div class="space-y-2">
        <h3 class="text-sm font-medium text-text-muted-light flex items-center">
          <span class="material-icons text-base mr-1">add_photo_alternate</span>
          레퍼런스 이미지 (최대 4장)
        </h3>
        <div class="grid grid-cols-4 gap-3">
          {#each referenceImages as file, index}
            <div>
              <input
                type="file"
                accept="image/*"
                class="hidden"
                onchange={(e) => handleFileChange(index, e)}
                use:fileInputAction={index}
              />
              {#if file}
                <div class="aspect-square w-full rounded-xl border border-border-light overflow-hidden relative group/img">
                  <img
                    src={URL.createObjectURL(file)}
                    alt="레퍼런스"
                    class="w-full h-full object-cover"
                  />
                  <button
                    aria-label="이미지 제거"
                    onclick={() => onReferenceImageChange(index, null)}
                    class="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity"
                  >
                    <span class="material-icons text-white text-base">close</span>
                  </button>
                </div>
              {:else}
                <button
                  aria-label="이미지 추가"
                  onclick={() => handleSlotClick(index)}
                  class="aspect-square w-full rounded-xl border border-dashed border-gray-300 flex items-center justify-center bg-gray-50 hover:bg-gray-100 hover:border-primary transition-colors text-gray-400 hover:text-primary"
                >
                  <span class="material-icons">add</span>
                </button>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <!-- 화면 비율 -->
      <div class="space-y-2">
        <h3 class="text-sm font-medium text-text-muted-light flex items-center">
          <span class="material-icons text-base mr-1">crop</span>
          화면 비율
        </h3>
        <div class="grid grid-cols-3 gap-2">
          {#each ASPECT_RATIOS as { value, label, iconW, iconH }}
            <label
              class="flex flex-col items-center justify-center p-3 rounded-xl border border-border-light hover:border-primary cursor-pointer transition-colors bg-gray-50 relative"
            >
              <input
                type="radio"
                name="aspect-ratio"
                class="sr-only peer"
                {value}
                checked={aspectRatio === value}
                onchange={() => onAspectRatioChange(value)}
              />
              <div
                class="{iconW} {iconH} border-2 border-gray-400 peer-checked:border-primary rounded-sm mb-2 transition-colors"
              ></div>
              <span class="text-xs text-center text-text-muted-light peer-checked:text-primary peer-checked:font-medium transition-colors whitespace-pre-line">
                {label}
              </span>
              <div class="absolute inset-0 border-2 border-transparent peer-checked:border-primary rounded-xl pointer-events-none transition-colors"></div>
            </label>
          {/each}
        </div>
      </div>

      <!-- 분석 설정 -->
      <div class="bg-gray-50 rounded-xl p-3 border border-border-light space-y-3">
        <h3 class="text-sm font-medium text-text-muted-light mb-2 flex items-center">
          <span class="material-icons text-base mr-1">tune</span>
          분석 설정
        </h3>
        <div class="flex items-center justify-between">
          <label for="prompt-language-select" class="text-sm">프롬프트 언어</label>
          <select
            id="prompt-language-select"
            class="text-sm border border-border-light bg-white rounded-xl px-2 py-1 focus:ring-primary focus:border-primary"
            bind:value={promptLanguage}
            onchange={(e) => onPromptLanguageChange(e.currentTarget.value as 'en' | 'ko')}
          >
            <option value="en">English (Midjourney 등)</option>
            <option value="ko">한국어</option>
          </select>
        </div>
      </div>
    </div>

    <!-- CTA 버튼 -->
    <div class="p-4 border-t border-border-light bg-surface-light">
      <button
        onclick={onAnalyze}
        disabled={isLoading || !script.trim()}
        class="w-full bg-primary hover:bg-[#689f38] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center space-x-2"
      >
        {#if isLoading}
          <span class="material-icons animate-spin text-base">refresh</span>
          <span>분석 중...</span>
        {:else}
          <span class="material-icons">auto_fix_high</span>
          <span>AI로 장면 나누고 프롬프트 생성</span>
        {/if}
      </button>
    </div>
  </div>
</section>
