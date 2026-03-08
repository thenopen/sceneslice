import adapter from '@sveltejs/adapter-auto';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    alias: {
      $types: './src/types.ts',
      $lib: './src/lib'
    }
  }
};

export default config;
