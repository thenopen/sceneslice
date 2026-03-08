<script lang="ts">
  import SceneCard from './SceneCard.svelte';
  import type { Scene } from '$types';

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

  let {
    scenes,
    suggestedTitles,
    seoDescription,
    hashtags,
    onDeleteScene,
    onUpdateScene,
    onAddScene,
    isLoading,
    error
  }: Props = $props();

  let copiedAll = $state(false);
  let copiedMarketing = $state(false);

  function buildMarketingText() {
    if (suggestedTitles.length === 0) return '';
    return `=== 마케팅 정보 ===\n[어그로 끄는 제목]\n${suggestedTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n[태그]\n${hashtags.join(', ')}\n\n[SEO 설명]\n${seoDescription}`;
  }

  function handleExport() {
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
  }

  async function handleCopyAll() {
    const scenesText = scenes
      .map((scene, i) => `[장면 ${i + 1}]\n${scene.imagePrompt}`)
      .join('\n\n');
    const text = scenesText + buildMarketingText();
    await navigator.clipboard.writeText(text);
    copiedAll = true;
    setTimeout(() => (copiedAll = false), 2000);
  }

  async function handleCopyMarketing() {
    const text = buildMarketingText().trim();
    await navigator.clipboard.writeText(text);
    copiedMarketing = true;
    setTimeout(() => (copiedMarketing = false), 2000);
  }
</script>

<section class="w-full md:w-2/3 flex flex-col bg-surface-light border border-border-light rounded-xl shadow-sm h-full overflow-hidden">
  <!-- 패널 헤더 -->
  <div class="p-4 border-b border-border-light flex items-center justify-between bg-gray-50">
    <div class="flex items-center space-x-2">
      <span class="material-icons text-text-muted-light text-lg">format_list_numbered</span>
      <h2 class="font-semibold text-lg">장면별 분석 결과</h2>
      {#if scenes.length > 0}
        <span class="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-full ml-2">
          총 {scenes.length}장면
        </span>
      {/if}
    </div>
    <div class="flex space-x-2">
      <button
        onclick={handleExport}
        disabled={scenes.length === 0}
        class="flex items-center space-x-1 text-sm text-text-muted-light hover:text-text-main-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2 py-1 rounded-xl border border-transparent hover:border-border-light bg-white"
      >
        <span class="material-icons text-base">download</span>
        <span>전체 내보내기</span>
      </button>
      <button
        onclick={handleCopyAll}
        disabled={scenes.length === 0}
        class="flex items-center space-x-1 text-sm text-text-muted-light hover:text-text-main-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2 py-1 rounded-xl border border-transparent hover:border-border-light bg-white"
      >
        <span class="material-icons text-base">
          {copiedAll ? 'check' : 'content_copy'}
        </span>
        <span>{copiedAll ? '복사됨' : '모두 복사'}</span>
      </button>
    </div>
  </div>

  <!-- 마케팅 정보 고정 섹션 -->
  {#if !isLoading && suggestedTitles.length > 0}
    <div class="p-4 border-b border-border-light bg-gradient-to-r from-purple-50 to-pink-50">
      <div class="bg-white border border-purple-200 rounded-xl p-4 space-y-3 shadow-sm">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <span class="material-icons text-purple-600 text-lg">campaign</span>
            <h3 class="font-semibold text-sm text-gray-800">어그로 끄는 제목 & 태그</h3>
          </div>
          <button
            onclick={handleCopyMarketing}
            class="flex items-center space-x-1 text-xs text-purple-600 hover:text-purple-800 transition-colors px-2 py-1 rounded-lg border border-purple-200 hover:border-purple-400 bg-white"
          >
            <span class="material-icons text-sm">{copiedMarketing ? 'check' : 'content_copy'}</span>
            <span>{copiedMarketing ? '복사됨' : '복사'}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- 제목 -->
          <div class="space-y-2">
            <p class="text-xs font-bold text-purple-700 uppercase tracking-wide flex items-center">
              <span class="material-icons text-sm mr-1">title</span>
              조회수 폭발 제목 3가지
            </p>
            <ol class="space-y-1.5">
              {#each suggestedTitles.slice(0, 3) as title, i}
                <li class="text-sm text-gray-800 flex items-start space-x-2 bg-purple-50 rounded-lg p-2 border border-purple-100">
                  <span class="text-purple-600 font-bold min-w-[1.2rem] text-sm">{i + 1}.</span>
                  <span class="font-medium">{title}</span>
                </li>
              {/each}
            </ol>
          </div>

          <!-- 태그 -->
          <div class="space-y-2 md:col-span-2">
            <p class="text-xs font-bold text-purple-700 uppercase tracking-wide flex items-center">
              <span class="material-icons text-sm mr-1">tag</span>
              관련 태그 20개
            </p>
            <div class="bg-gray-50 rounded-lg p-2.5 border border-gray-200">
              <p class="text-sm text-gray-800 leading-relaxed">{hashtags.slice(0, 20).join(', ')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}

  <!-- 스크롤 영역 -->
  <div class="flex-grow p-4 overflow-y-auto space-y-6 bg-gray-50/50">
    {#if isLoading}
      <div class="flex flex-col items-center justify-center h-full space-y-4 py-16">
        <span class="material-icons text-primary text-5xl animate-spin">refresh</span>
        <p class="text-text-muted-light text-sm">AI가 대본을 분석하고 있습니다...</p>
      </div>
    {/if}

    {#if !isLoading && error}
      <div class="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
        <div class="flex items-center space-x-2">
          <span class="material-icons text-base">error_outline</span>
          <span>{error}</span>
        </div>
      </div>
    {/if}

    {#if !isLoading && !error && scenes.length === 0}
      <div class="flex flex-col items-center justify-center h-full space-y-4 py-16 text-center">
        <span class="material-icons text-gray-300 text-6xl">auto_awesome</span>
        <div>
          <p class="text-text-muted-light font-medium">아직 분석된 장면이 없습니다</p>
          <p class="text-text-muted-light text-sm mt-1">
            왼쪽에 대본을 입력하고 AI 분석 버튼을 눌러보세요
          </p>
        </div>
      </div>
    {/if}

    {#each scenes as scene, index (scene.id)}
      <SceneCard
        {scene}
        {index}
        onDelete={onDeleteScene}
        onUpdate={onUpdateScene}
      />
    {/each}
  </div>
</section>
