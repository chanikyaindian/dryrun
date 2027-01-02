import { origin, type Mode } from './pages';

const id = 'G-3R0CVWXD0F';
type Action = 'run_code' | 'visualize_code' | 'watch_replay' | 'open_example' | 'open_problem' | 'export_gif';
type Page = { path: string; title: string; mode?: Mode };
type Tag = (...args: unknown[]) => void;
let current: Page | undefined;
let send: Tag | undefined;

export function trackAction(action: Action) {
  if (current) send?.('event', action, fields(current));
}

function fields(page: Page) {
  return { page_location: origin + page.path, page_title: page.title };
}

// Only use published page metadata. Never pass location.href, drafts or replay data.
export function trackPage({ path, title }: Page, mode?: Mode) {
  const changed = current?.path !== path;
  const entered = changed || current?.mode !== mode;
  current = { path, title, mode };
  if (changed) {
    send?.('set', fields(current));
    send?.('event', 'page_view', fields(current));
    if (path.startsWith('/problems/')) trackAction('open_problem');
    if (path.startsWith('/examples/') && path !== '/examples/') trackAction('open_example');
  }
  if (entered && mode === 'inspect') trackAction('visualize_code');
  if (entered && mode === 'watch') trackAction('watch_replay');
}

export function startAnalytics() {
  if (!import.meta.env.PROD || location.origin !== origin || window.top !== window || send) return;
  // Keep enhanced measurement away from editor forms, downloads and history.
  const host = document.createElement('iframe');
  // A zero-size viewport would trigger a spurious automatic scroll event.
  host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:100px;height:100px;border:0;visibility:hidden;pointer-events:none';
  host.setAttribute('aria-hidden', 'true');
  host.tabIndex = -1;
  host.title = 'Dryrun analytics';
  host.src = '/analytics.html';
  const queue: unknown[][] = [];
  send = (...args) => queue.push(args);
  send('config', id, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_domain: 'dryrun.cool', cookie_prefix: 'dryrun',
  });
  host.onload = () => {
    const doc = host.contentDocument;
    if (!doc || !host.contentWindow || doc.location.pathname !== '/analytics.html') return;
    // gtag expects configuration objects created in the tag's own window.
    const target = host.contentWindow as Window & { enqueue?: (command: string) => void };
    if (!target.enqueue) return;
    const enqueue = target.enqueue;
    send = (...args) => enqueue(JSON.stringify(args));
    queue.forEach(args => send?.(...args));
    const script = doc.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    doc.head.append(script);
  };
  document.body.append(host);
}
