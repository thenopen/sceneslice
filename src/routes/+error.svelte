<script lang="ts">
  interface Props {
    data: {
      message: string;
    };
  }

  let { data }: Props = $props();
</script>

<svelte:head>
  <title>Error</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50">
  <div class="text-center space-y-4">
    <span class="material-icons text-red-500 text-6xl">error_outline</span>
    <h1 class="text-2xl font-bold text-gray-800">오류가 발생했습니다</h1>
    <p class="text-gray-600">{data.message}</p>
    <a href="/" class="inline-block px-4 py-2 bg-primary text-white rounded-xl hover:bg-[#689f38] transition-colors">
      홈으로 돌아가기
    </a>
  </div>
</div>
