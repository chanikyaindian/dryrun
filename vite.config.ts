import { buildPages } from './build/pages.ts';
import { defineConfig, type Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const policy = (dev = false) => [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "frame-src 'self'",
  "worker-src 'none'",
  "connect-src 'self'" + (dev ? ' ws: wss:' : ''),
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function securityHeaders(): Plugin {
  function headers(dev: boolean) {
    return (request: IncomingMessage, response: ServerResponse, next: () => void) => {
      const pathname = (request.url ?? '/').split('?')[0];
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Referrer-Policy', 'no-referrer');
      response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
      if (pathname.endsWith('/python-runner.html')) {
        response.setHeader('X-Robots-Tag', 'noindex, nofollow');
        response.setHeader('Content-Security-Policy', "frame-ancestors 'self'; sandbox allow-scripts");
        response.setHeader('X-Frame-Options', 'SAMEORIGIN');
      } else if (pathname.endsWith('/') || pathname.endsWith('.html') || request.headers.accept?.includes('text/html')) {
        response.setHeader('Content-Security-Policy', policy(dev) + "; frame-ancestors 'none'");
        response.setHeader('X-Frame-Options', 'DENY');
      }
      next();
    };
  }

  return {
    name: 'dryrun-security-headers',
    configureServer(server) { server.middlewares.use(headers(true)); },
    configurePreviewServer(server) { server.middlewares.use(headers(false)); },
    transformIndexHtml(_html, context) {
      return context.server ? [] : [{
        tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy() }, injectTo: 'head-prepend',
      }, {
        tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head',
      }];
    },
  };
}

function rawPythonScripts(): Plugin {
  const require = createRequire(import.meta.url);
  return {
    name: 'dryrun-raw-python-scripts',
    configureServer(server) {
      // Vite transforms .js requests in development. The sandbox needs the original verified bytes.
      const scripts = new Map(['pyodide.js', 'pyodide.asm.js'].map(name =>
        ['/node_modules/pyodide/' + name, readFileSync(require.resolve('pyodide/' + name))]));
      server.middlewares.use((request, response, next) => {
        const [path, query] = (request.url ?? '').split('?');
        if (query && query !== 'no-inline') return next();
        const bytes = scripts.get(path);
        if (!bytes || request.method !== 'GET') return next();
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        response.setHeader('Content-Length', bytes.length);
        response.end(bytes);
      });
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [securityHeaders(), rawPythonScripts(), {
    name: 'dryrun-public-pages', apply: 'build', enforce: 'post',
    writeBundle({ dir }) { if (dir) buildPages(dir); },
  }],
});
