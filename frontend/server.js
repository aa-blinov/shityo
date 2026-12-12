/**
 * Прод-сервер фронтенда.
 *
 * Отдаёт собранное приложение и проксирует /api на бэкенд: из браузера
 * запросы идут относительные, поэтому CORS не нужен и адрес бэкенда не
 * зашит в бандл.
 */
import http from 'node:http';
import { handler } from './build/handler.js';

const port = Number(process.env.PORT ?? 5173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
	throw new Error(`invalid PORT: ${process.env.PORT}`);
}
const host = process.env.HOST ?? '127.0.0.1';
const backend = process.env.BACKEND_ORIGIN ?? 'http://127.0.0.1:8000';
const backendUrl = new URL(backend);
if (!['http:', 'https:'].includes(backendUrl.protocol)) {
	throw new Error(`invalid BACKEND_ORIGIN: ${backend}`);
}
// Генерация и экспорт PDF могут идти дольше минуты; ждём до двух.
const UPSTREAM_TIMEOUT_MS = 120_000;

function sendJson(res, status, detail) {
	res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
	res.end(JSON.stringify({ detail }));
}

function proxyApi(req, res) {
	const upstream = http.request(
		backend + req.url,
		{ method: req.method, headers: { ...req.headers, host: backendUrl.host } },
		(upstreamRes) => {
			res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
			upstreamRes.pipe(res);
		}
	);
	upstream.setTimeout(UPSTREAM_TIMEOUT_MS, () => {
		upstream.destroy(new Error(`backend timed out after ${UPSTREAM_TIMEOUT_MS}ms`));
	});
	upstream.on('error', (err) => {
		if (!res.headersSent) {
			sendJson(res, 502, `бэкенд недоступен: ${err.message}`);
		} else {
			res.destroy(err);
		}
	});
	req.pipe(upstream);
}

function isApiPath(url) {
	try {
		const { pathname } = new URL(url ?? '/', 'http://internal');
		return pathname === '/api' || pathname.startsWith('/api/');
	} catch {
		return false;
	}
}

const server = http.createServer((req, res) => {
	if (isApiPath(req.url)) {
		proxyApi(req, res);
		return;
	}
	res.setHeader('X-Content-Type-Options', 'nosniff');
	res.setHeader('Referrer-Policy', 'same-origin');
	res.setHeader('X-Frame-Options', 'SAMEORIGIN');
	handler(req, res, () => {
		res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
		res.end('not found');
	});
});

server.listen(port, host, () => {
	console.log(`frontend on http://${host}:${port}, backend ${backend}`);
});

// Docker и systemd останавливают процесс сигналом: даём ответам дослать
// тело, но не висим вечно, если соединение не закрывается.
let shuttingDown = false;
function shutdown(signal) {
	if (shuttingDown) return;
	shuttingDown = true;
	console.log(`received ${signal}, shutting down`);
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
