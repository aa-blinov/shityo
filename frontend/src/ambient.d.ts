/**
 * Kit 3 генерирует типы $app/env/public только для переменных из
 * defineEnvVars в src/env.ts; именованный экспорт объявляем здесь,
 * чтобы svelte-check видел PUBLIC_API_BASE без генерации.
 */
declare module '$app/env/public' {
	export const PUBLIC_API_BASE: string | undefined;
}
