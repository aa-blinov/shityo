/**
 * Скрины для README и docs/screenshots в английской локали.
 *
 * Поднимает настоящие бэкенд и собранный фронтенд, регистрирует демо-ателье
 * через API, ставит язык en и снимает страницы. Заодно печатает строки
 * с кириллицей из видимого текста: это и есть список дыр локализации.
 *
 * Использование: сначала `npm run build --prefix frontend`, нужна MongoDB
 * (docker compose up -d mongo). Порты: SCREENSHOT_API_PORT /
 * SCREENSHOT_UI_PORT, каталог: SCREENSHOTS_OUT (по умолчанию
 * docs/screenshots).
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const apiPort = process.env.SCREENSHOT_API_PORT ?? '8000';
const uiPort = process.env.SCREENSHOT_UI_PORT ?? '5173';
const python =
	process.env.TEST_PYTHON ??
	path.join(repoRoot, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const outDir = process.env.SCREENSHOTS_OUT ?? path.join(repoRoot, 'docs', 'screenshots');
const uiBase = `http://127.0.0.1:${uiPort}`;

if (!existsSync(path.join(repoRoot, 'frontend', 'build', 'handler.js'))) {
	throw new Error('frontend/build not found: run npm run build --prefix frontend first');
}

const children: ChildProcess[] = [];
function start(command: string, args: string[], cwd: string, env: Record<string, string>) {
	const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: 'ignore' });
	children.push(child);
	return child;
}

async function waitFor(url: string, label: string) {
	const deadline = Date.now() + 90_000;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url);
			if (response.ok) return;
		} catch {
			// сервер ещё поднимается
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(`timed out waiting for ${label}: ${url}`);
}

function stopAll() {
	for (const child of children) {
		if (process.platform === 'win32' && child.pid) {
			spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
		} else {
			child.kill('SIGTERM');
		}
	}
}

async function cyrillicLeaks(page: import('@playwright/test').Page, label: string) {
	const text = await page.evaluate(() => document.body.innerText);
	const lines = text
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => /[А-Яа-яЁё]/.test(line));
	console.log(`[${label}] cyrillic lines: ${lines.length}`);
	for (const line of lines.slice(0, 20)) console.log(`  RU: ${line}`);
}

const mongoDb = `shityo_shots_${Date.now()}`;
start(python, ['-m', 'uvicorn', 'app.main:app', '--app-dir', path.join(repoRoot, 'backend'), '--port', apiPort], repoRoot, {
	CORS_ORIGINS: `http://localhost:${uiPort},http://127.0.0.1:${uiPort}`,
	MONGO_DB: mongoDb
});
// npm start — это node server.js; прямой путь убирает spawn .cmd под Windows.
start(process.execPath, [path.join(repoRoot, 'frontend', 'server.js')], path.join(repoRoot, 'frontend'), {
	PORT: uiPort,
	HOST: '127.0.0.1',
	BACKEND_ORIGIN: `http://127.0.0.1:${apiPort}`
});

let browser;
try {
	await waitFor(`http://127.0.0.1:${apiPort}/api/health`, 'backend');
	await waitFor(`${uiBase}/login`, 'frontend');
	mkdirSync(outDir, { recursive: true });
	browser = await chromium.launch();
	const context = await browser.newContext({
		baseURL: uiBase,
		viewport: { width: 1440, height: 900 },
		locale: 'en-US'
	});
	await context.addInitScript(() => {
		localStorage.setItem('shityo.locale', 'en');
		localStorage.setItem('shityo.onboarding.v1', 'done');
	});
	const request = context.request;
	const register = await request.post('/api/auth/register', {
		data: {
			atelier: 'Demo Atelier',
			name: 'Anna Taylor',
			email: `shots-${Date.now()}@example.com`,
			password: 'demo-password-1'
		}
	});
	if (register.status() !== 201) throw new Error(`register failed: ${register.status()} ${await register.text()}`);

	const catalog = await (await request.get('/api/catalog')).json();
	const tee = catalog.items.find((item: { id: string }) => item.id === 'tee');
	const measurements = tee.default_measurements as Record<string, number>;

	const clientResponse = await request.post('/api/clients', { data: { name: 'Anna Demo', phone: '+1 555 0100' } });
	const client = await clientResponse.json();
	const snapshot = await request.post(`/api/clients/${client.id}/snapshots`, {
		data: { label: 'First fitting', values: measurements }
	});
	if (!snapshot.ok()) throw new Error(`snapshot failed: ${snapshot.status()} ${await snapshot.text()}`);
	const project = await request.put('/api/projects/demo-tee', {
		data: { version: 1, name: 'Tee for Anna', model: 'tee', clientId: client.id, stage: 'draft', measurements, params: {}, overrides: {} }
	});
	if (!project.ok()) throw new Error(`project failed: ${project.status()} ${await project.text()}`);

	const page = await context.newPage();
	await page.goto(`/pattern/tee?project=demo-tee`);
	await page.locator('.workspace').waitFor({ state: 'visible' });
	await page.waitForFunction(() => document.querySelector('.workspace')?.getAttribute('data-ready') === 'true');
	await page.waitForTimeout(1500);
	await cyrillicLeaks(page, 'editor');
	await page.screenshot({ path: path.join(outDir, 'editor.png') });

	await page.goto('/');
	await page.getByTestId('my-designs').getByText('Tee for Anna').waitFor();
	await cyrillicLeaks(page, 'home');
	await page.screenshot({ path: path.join(outDir, 'home.png') });

	await page.goto('/clients');
	await page.getByText('Anna Demo').first().waitFor();
	await page.waitForTimeout(800);
	await cyrillicLeaks(page, 'clients');
	await page.screenshot({ path: path.join(outDir, 'clients.png') });

	await page.goto('/guide');
	await page.waitForTimeout(1000);
	await cyrillicLeaks(page, 'guide');
	await page.screenshot({ path: path.join(outDir, 'guide.png') });

	await page.goto('/guide/blocks');
	// Сервер считает отчёт по всем основам один раз за запуск - это небыстро.
	await page.waitForFunction(
		() => !document.body.innerText.includes('Checking blocks') && !document.body.innerText.includes('Проверяем основы'),
		undefined,
		{ timeout: 180_000 }
	);
	await page.locator('details.block summary').first().click();
	await page.waitForTimeout(1000);
	await cyrillicLeaks(page, 'blocks');
	await page.screenshot({ path: path.join(outDir, 'blocks.png') });

	const anon = await browser.newContext({ baseURL: uiBase, viewport: { width: 1440, height: 900 }, locale: 'en-US' });
	await anon.addInitScript(() => localStorage.setItem('shityo.locale', 'en'));
	const loginPage = await anon.newPage();
	await loginPage.goto('/login');
	await loginPage.waitForTimeout(800);
	await cyrillicLeaks(loginPage, 'login');
	await loginPage.screenshot({ path: path.join(outDir, 'login.png') });
	await anon.close();

	console.log(`screenshots written to ${outDir}`);
} finally {
	if (browser) await browser.close().catch(() => {});
	stopAll();
}
