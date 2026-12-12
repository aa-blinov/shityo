import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');
	const backend = env.BACKEND_ORIGIN ?? 'http://127.0.0.1:8000';
	const proxy = {
		'/api': {
			target: backend,
			changeOrigin: true
		}
	};

	return {
		// Kit 3 убрал $lib из коробки (#lib); проект на $lib по-прежнему -
		// держим алиас явно, пока импорт не переедет на #lib.
		plugins: [
			sveltekit({ adapter: adapter(), preprocess: vitePreprocess(), alias: { $lib: 'src/lib' } })
		],
		server: {
			port: 5173,
			strictPort: false,
			proxy
		},
		preview: {
			port: 5173,
			proxy
		}
	};
});
