import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Kit 3: переменные окружения объявляются здесь, а не читаются из воздуха.
 * PUBLIC_API_BASE необязателен: без него браузер ходит в относительный /api,
 * SSR - напрямую в бэкенд (см. apiBase в $lib/api).
 */
export const variables = defineEnvVars({
	PUBLIC_API_BASE: {
		public: true,
		description: 'Explicit public API base URL; unset means same-origin /api',
		schema: (value: string | undefined) => value || undefined
	}
});
