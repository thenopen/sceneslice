<script lang="ts">
  import LeftPanel from '$lib/components/LeftPanel.svelte';
  import RightPanel from '$lib/components/RightPanel.svelte';
  import { toBase64 } from '$lib/utils';
  import type { Scene, AspectRatio } from '$types';

  let script = $state('');
  let aspectRatio = $state<AspectRatio>('16:9');
  let promptLanguage = $state<'en' | 'ko'>('ko');
  let referenceImages = $state<(File | null)[]>([null, null, null, null]);
  let scenes = $state<Scene[]>([]);
  let suggestedTitles = $state<string[]>([]);
  let seoDescription = $state('');
  let hashtags = $state<string[]>([]);
  let isLoading = $state(false);
  let error = $state<string | null>(null);

  function handleReferenceImageChange(index: number, file: File | null) {
    referenceImages = referenceImages.map((img, i) => (i === index ? file : img));
  }

  async function handleAnalyze() {
    if (!script.trim()) return;
    isLoading = true;
    error = null;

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
      scenes = data.scenes || [];
      suggestedTitles = data.suggestedTitles || [];
      seoDescription = data.seoDescription || '';
      hashtags = (data.hashtags || []).map((t: string) => t.replace(/^#/, ''));
    } catch (err) {
      error = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
    } finally {
      isLoading = false;
    }
  }

  function handleDeleteScene(id: number) {
    scenes = scenes.filter((s) => s.id !== id);
  }

  function handleUpdateScene(id: number, updates: Partial<Scene>) {
    scenes = scenes.map((s) => (s.id === id ? { ...s, ...updates } : s));
  }

  function handleAddScene() {
    scenes = [
      ...scenes,
      {
        id: Date.now(),
        sceneText: '',
        imagePrompt: '',
        compositionHint: '',
      },
    ];
  }
</script>

<svelte:head>
  <title>AI 대본 분석기 - SceneSlice</title>
  <meta name="description" content="유튜브 롱폼 영상을 위한 AI 대본 분석 및 장면별 이미지 프롬프트 생성기" />
</svelte:head>

<div class="min-h-screen flex flex-col bg-background-light">
  <!-- 헤더 -->
  <header class="bg-surface-light border-b border-border-light py-4 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
    <div class="flex items-center space-x-3">
      <span class="material-icons text-primary text-3xl">auto_awesome</span>
      <h1 class="text-xl font-bold tracking-tight">AI 대본 분석기</h1>
    </div>
    <div class="flex items-center space-x-4">
      <button class="text-text-muted-light hover:text-primary transition-colors flex items-center space-x-1 text-sm font-medium">
        <span class="material-icons text-xl">help_outline</span>
        <span>사용법 가이드</span>
      </button>
      <button class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
        <span class="material-icons text-text-main-light text-sm">settings</span>
      </button>
    </div>
  </header>

  <!-- 메인 레이아웃 -->
  <main class="flex-grow flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6 h-[calc(100vh-73px)]">
    <LeftPanel
      {script}
      onScriptChange={(value: string) => (script = value)}
      {aspectRatio}
      onAspectRatioChange={(value: AspectRatio) => (aspectRatio = value)}
      {promptLanguage}
      onPromptLanguageChange={(value: 'en' | 'ko') => (promptLanguage = value)}
      {referenceImages}
      onReferenceImageChange={handleReferenceImageChange}
      onAnalyze={handleAnalyze}
      {isLoading}
    />
    <RightPanel
      {scenes}
      {suggestedTitles}
      {seoDescription}
      {hashtags}
      onDeleteScene={handleDeleteScene}
      onUpdateScene={handleUpdateScene}
      onAddScene={handleAddScene}
      {isLoading}
      {error}
    />
  </main>
</div>
