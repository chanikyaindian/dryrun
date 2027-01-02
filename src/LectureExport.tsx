import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { Download, X } from 'lucide-react';
import { trackAction } from './analytics';

const width = 960, height = 540;
const limit = 300;
type Props = {
  title: string; count: number; speed: number; highlights: boolean;
  renderFrame: (position: number) => ReactNode; close: () => void;
};

// Render a separate, fixed-size scene. Only pixels from the canvas reach the file.
async function encode({ renderFrame, speed }: Props, first: number, last: number, signal: AbortSignal, progress: (n: number) => void) {
  const host = document.createElement('div');
  host.className = 'lecture-stage app-shell is-watching';
  host.inert = true;
  document.body.append(host);
  const root = createRoot(host);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas unavailable');
    const gif = GIFEncoder();
    const xml = new XMLSerializer();
    const styles = Array.from(document.styleSheets).flatMap(sheet => {
      if (sheet.href && new URL(sheet.href).origin !== location.origin) return [];
      return Array.from(sheet.cssRules, rule => rule.cssText).filter(rule =>
        !rule.startsWith('@font-face') && !rule.startsWith('@import') && !/url\(["']?(?!#)[a-z/]/i.test(rule));
    }).join('\n');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    const box = document.createElementNS(svg.namespaceURI, 'foreignObject');
    box.setAttribute('width', '100%');
    box.setAttribute('height', '100%');
    const wrapper = document.createElement('div');
    wrapper.dataset.theme = document.documentElement.dataset.theme;
    wrapper.toggleAttribute('data-pure-dark', document.documentElement.hasAttribute('data-pure-dark'));
    const style = document.createElement('style');
    style.textContent = styles.replaceAll(':root', '.lecture-root');
    wrapper.className = 'lecture-root';
    svg.append(box);
    box.append(wrapper);
    const scene = document.createElement('div');
    scene.className = host.className;
    wrapper.append(style, scene);
    for (let i = first; i <= last; i++) {
      signal.throwIfAborted();
      flushSync(() => root.render(renderFrame(i)));
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      signal.throwIfAborted();
      const live = host.querySelector<HTMLElement>('.watch-canvas');
      if (!live) throw new Error('Missing replay frame');
      const frame = live.cloneNode(true) as HTMLElement;
      const player = document.createElement('div');
      player.className = 'watch-player';
      player.append(frame);
      scene.replaceChildren(player);
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml.serializeToString(svg));
      await img.decode();
      ctx.fillStyle = getComputedStyle(live).backgroundColor;
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const palette = quantize(pixels, 128);
      if (palette.length < 2) throw new Error('Frame did not render');
      gif.writeFrame(applyPalette(pixels, palette), width, height,
        { palette, delay: i === last ? Math.max(1500, speed) : speed, repeat: 0 });
      progress(i - first + 1);
    }
    gif.finish();
    return new Blob([gif.bytes()], { type: 'image/gif' });
  } finally {
    root.unmount();
    host.remove();
  }
}

export default function LectureExport(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const task = useRef<AbortController | null>(null);
  const offset = props.highlights ? 1 : 0;
  const max = props.count - 1 + offset;
  const [start, setStart] = useState(String(offset));
  const [end, setEnd] = useState(String(Math.min(max, limit - 1 + offset)));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const total = Number(end) - Number(start) + 1;
  const busy = progress !== null;
  const unit = props.highlights ? 'highlight' : 'step';
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => { task.current?.abort(); el.close(); };
  }, []);
  async function prepare() {
    const work = new AbortController();
    task.current = work;
    setError('');
    setProgress(0);
    try {
      const file = await encode(props, Number(start) - offset, Number(end) - offset, work.signal, setProgress);
      const reader = new FileReader();
      reader.onload = () => { if (!work.signal.aborted) setUrl(String(reader.result)); };
      reader.onerror = () => setError('Could not open the preview. Try a shorter range.');
      reader.readAsDataURL(file);
    } catch (reason) {
      if (!work.signal.aborted) {
        console.error('Animation export failed', reason);
        setError('Unable to render this GIF. Try a shorter range or another browser.');
      }
    } finally {
      if (!work.signal.aborted) setProgress(null);
    }
  }
  return <dialog className="lecture-dialog" ref={dialog} aria-labelledby="export-title" onCancel={props.close}>
    <header><h2 id="export-title">Download animation</h2>
      <button className="icon-button" aria-label="Close download" onClick={props.close}><X /></button></header>
    {url ? <>
      <img src={url} alt="Animated preview of the selected replay" />
      <a className="button primary" download={'Dryrun-' + (props.title.replace(/[^a-z0-9_-]+/gi, '-').slice(0, 60) || 'lesson') + '.gif'} href={url} onClick={() => trackAction('export_gif')}>
        <Download />Download GIF</a>
    </> : <form onSubmit={event => { event.preventDefault(); void prepare(); }}>
      <p>Looping GIF · 960 × 540 · {Math.round(2240 / props.speed) / 4}× speed</p>
      <p>The animation includes the diagram, explanation and visible source line. Preview it before sharing.</p>
      <fieldset disabled={busy}>
        <label>First {unit}<input type="number" required min={offset} max={max - 1} value={start} onChange={e => setStart(e.target.value)} /></label>
        <label>Last {unit}<input type="number" required min={Number(start) + 1} max={max} value={end} onChange={e => setEnd(e.target.value)} /></label>
      </fieldset>
      {props.count > limit && <p>Choose up to {limit} frames per GIF. The full replay contains {props.count}.</p>}
      {error && <p role="alert">{error}</p>}
      {busy ? <><progress aria-label="Preparing GIF" max={total} value={progress} />
        <button className="button neutral" type="button" onClick={props.close}>Cancel · {progress} / {total}</button></> :
        <button className="button primary" disabled={total > limit || total < 2}>Create GIF</button>}
    </form>}
  </dialog>;
}
