import { Course } from '../src/Course.tsx';
import { coursePages, courseSchema } from '../src/curriculum.ts';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeStudy, StudyNote, StudyPage } from '../src/Study.tsx';
import { Landing } from '../src/Landing.tsx';
import { library } from '../src/pages.ts';
import { origin, roadmap, visualizer, pages, compiler, interview, examples, examplePath, topics, pageSchema } from '../src/pages.ts';
import { SAMPLES } from '../js/samples.js';
import { InterviewStudy, problems, problemByPath } from '../src/InterviewStudy.tsx';

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function buildPages(out: string) {
  const shell = readFileSync(join(out, 'index.html'), 'utf8');
  const links = topics.map(([name, group, summary]) =>
    `<li><a href="${examplePath(name)}">${escape(name)}</a> · ${escape(group)}<p>${escape(summary)}</p></li>`).join('');
  const nav = `<nav><a href="/">Dryrun</a> · <a href="${library}">Examples</a> · <a href="${compiler}">Python compiler</a> · <a href="${interview}">Top Interview 150</a></nav>`;
  const published = [...pages, ...coursePages, ...problems.map(problem => problem.page)];
  for (const { path, title, heading, description } of published) {
    const url = origin + path;
    const sample = examples.get(path);
    const problem = problemByPath.get(path);
    const content = problem ? renderToStaticMarkup(createElement(InterviewStudy, { problem })) +
      `<h2>Python solution</h2><pre><code>${escape(problem.code)}</code></pre>` :
      sample ? `<pre><code>${escape(SAMPLES[sample])}</code></pre><a href="${path}#inspect">Visualize ${escape(sample)}</a>` :
      path === interview ? '<ol>' + problems.map(({ page, title, difficulty, topic }) =>
        `<li><a href="${page.path}">${escape(title)}</a> · ${escape(topic)} · ${difficulty}</li>`).join('') + '</ol>' :
      path === library ? '<h2>Python algorithm examples</h2><ul>' + links + '</ul>' : '';
    const course = path.startsWith(roadmap);
    const extra = sample || path === compiler ? renderToStaticMarkup(createElement(StudyNote, { sample }))
      : path === library ? renderToStaticMarkup(createElement(HomeStudy)) : '';
    const body = path === '/' ? renderToStaticMarkup(createElement(Landing)) :
      course ? renderToStaticMarkup(createElement(Course, { path })) :
      path === visualizer ? renderToStaticMarkup(createElement(StudyPage)) :
      `<main class="boot-page">${nav}<h1>${escape(heading)}</h1>${problem ? '' : '<p>' + escape(description) + '</p>'}
      <noscript>Enable JavaScript to run Python or play an animation.</noscript>${content}${extra}</main>`;
    const data = { ...pageSchema({ path, title, heading, description }, problem?.code), ...(course ? courseSchema(path) : {}) };
    const head = `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <link rel="canonical" href="${url}">
    <meta name="robots" content="index,follow,max-image-preview:large">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Dryrun">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:image" content="${origin}/dryrun-preview.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Learn DSA with Python on Dryrun. A bar chart shows five array values.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${origin}/dryrun-preview.png">
    <meta name="twitter:image:alt" content="Learn DSA with Python on Dryrun. A bar chart shows five array values.">
    <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
    const html = shell.replace(/<meta name="description"[^>]*>\s*<title>.*?<\/title>/, () => head)
      .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
    if (!html.includes('rel="canonical"') || !html.includes('<main class=')) throw Error('Missing page template');
    mkdirSync(join(out, path), { recursive: true });
    writeFileSync(join(out, path, 'index.html'), html);
  }
  writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
  writeFileSync(join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    published.map(page => '<url><loc>' + origin + page.path + '</loc></url>').join('\n') + '\n</urlset>\n');
  writeFileSync(join(out, '404.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found · Dryrun</title><main><h1>That page isn't here.</h1>${nav}</main></html>`);
}
