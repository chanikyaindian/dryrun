import { test, expect } from '@playwright/test';
import { join } from 'node:path';

test('production analytics starts automatically and uses public page metadata only', async ({ page }) => {
  test.skip(process.env.DRYRUN_PREVIEW !== '1', 'Requires a production build');
  const origin = 'https://dryrun.cool';
  const external: string[] = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) {
      const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      return route.fulfill({ path: join('dist', file) });
    }
    external.push(url.href);
    return route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  await page.goto(origin + '/?secret=PRIVATE_QUERY');
  await expect.poll(() => external).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-3R0CVWXD0F']);
  const commands = () => page.evaluate(() => {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[src="/analytics.html"]');
    const tag = frame?.contentWindow as unknown as { dataLayer?: IArguments[] };
    return tag?.dataLayer?.map(args => Array.from(args)) ?? [];
  });
  const events = async () => (await commands()).filter(row => row[0] === 'event').map(row => row[1]);
  const startup = await commands();
  expect(startup[0]).toEqual(['set', expect.objectContaining({ send_page_view: false, cookie_prefix: 'dryrun' })]);
  expect(startup[1][0]).toBe('js');
  expect(startup[2][0]).toBe('config');
  await page.getByRole('link', { name: 'Start coding' }).click();
  await page.getByRole('textbox', { name: 'Python code' }).fill('print("PRIVATE_CODE")');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect.poll(events).toEqual(['page_view', 'page_view', 'run_code']);
  expect(JSON.stringify(await commands())).not.toContain('PRIVATE_');
  await page.goto(origin + '/examples/binary-search/#inspect');
  await expect.poll(events).toEqual(['page_view', 'open_example', 'visualize_code']);
  await page.getByRole('button', { name: 'Watch', exact: true }).first().click();
  await expect.poll(events).toEqual(['page_view', 'open_example', 'visualize_code', 'watch_replay']);
  await page.getByRole('button', { name: 'Download animation' }).click();
  const range = page.getByRole('spinbutton');
  await range.last().fill(String(Number(await range.first().inputValue()) + 1));
  await page.getByRole('button', { name: 'Create GIF' }).click();
  await page.getByRole('link', { name: 'Download GIF' }).click();
  await expect.poll(events).toContain('export_gif');
  await page.goto(origin + '/problems/two-sum/');
  await expect.poll(events).toEqual(['page_view', 'open_problem']);
});
