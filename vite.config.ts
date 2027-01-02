import { buildPages } from './build/pages.ts';
import { defineConfig, type Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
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
      if (pathname === '/analytics.html') {
        response.setHeader('X-Robots-Tag', 'noindex, nofollow');
        response.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
        response.setHeader('X-Frame-Options', 'SAMEORIGIN');
      } else if (pathname.endsWith('/python-runner.html')) {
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

// Some static hosts serve WASM without Content-Encoding. Ship a verified,
// content-addressed gzip variant so the transfer cost is predictable.
function compressedPython(): Plugin {
  const id = 'virtual:dryrun-wasm';
  let build = false;
  return {
    name: 'dryrun-compressed-python',
    configResolved(config) { build = config.command === 'build'; },
    resolveId(source) { if (source === id) return '\0' + id; },
    async load(source) {
      if (source !== '\0' + id) return;
      if (!build) return `
        import wasm from 'pyodide/pyodide.asm.wasm?url&no-inline';
        import stdlib from 'pyodide/python_stdlib.zip?url&no-inline';
        export default {
          wasm: [wasm, 'sha256-VDCaWiz9dXsfD9vJCTySUD97NBUAEQMp2TJIcYORJxg=', true],
          stdlib: [stdlib, 'sha256-gx/R5TUIS5cvh8ajUnXePSNu/VFm9ed86JSXcQY15zw=', true]
        };
      `;
      const wasm = readFileSync(createRequire(import.meta.url).resolve('pyodide/pyodide.asm.wasm'));
      const digest = (bytes: Buffer) => 'sha256-' + createHash('sha256').update(bytes).digest('base64');
      if (digest(wasm) !== 'sha256-VDCaWiz9dXsfD9vJCTySUD97NBUAEQMp2TJIcYORJxg=') throw Error('Unexpected Python binary');
      const packed = gzipSync(wasm, { level: 9 });
      const original = readFileSync(createRequire(import.meta.url).resolve('pyodide/python_stdlib.zip'));
      if (digest(original) !== 'sha256-gx/R5TUIS5cvh8ajUnXePSNu/VFm9ed86JSXcQY15zw=') throw Error('Unexpected Python library');
      const { loadPyodide } = await import('pyodide');
      const py = await loadPyodide({ jsglobals: Object.create(null) });
      py.runPython(readFileSync('py/tracer.py', 'utf8'));
      py.runPython(readFileSync('build/precompile.py', 'utf8'));
      const library = Buffer.from(py.FS.readFile('/compiled.zip'));
      const stdlib = this.emitFile({ type: 'asset', name: 'python_stdlib.zip', source: library });
      const ref = this.emitFile({ type: 'asset', name: 'pyodide.asm.bin', source: packed });
      return `export default {
        compressed: true,
        wasm: [import.meta.ROLLUP_FILE_URL_${ref}, '${digest(packed)}', true],
        stdlib: [import.meta.ROLLUP_FILE_URL_${stdlib}, '${digest(library)}', true]
      }`;
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [securityHeaders(), rawPythonScripts(), compressedPython(), {
    name: 'dryrun-public-pages', apply: 'build', enforce: 'post',
    writeBundle({ dir }) { if (dir) buildPages(dir); },
  }],
});
