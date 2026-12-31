import { pythonAssets } from './python-runtime';
import { expect, test, type Page } from '@playwright/test';
import { openWatchOptions } from './watch-helpers';

const runActions = (page: Page) => page.getByRole('complementary', { name: 'Run your Python' });

test('starting the compiler replaces homepage search and social metadata', async ({ page }) => {
  test.skip(process.env.DRYRUN_PREVIEW !== '1', 'The static page generator runs during production builds.');
  await page.goto('/');
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', 'https://dryrun.cool/');
  await page.getByRole('link', { name: 'Start coding' }).click();
  const url = 'https://dryrun.cool/python-compiler/';
  await expect(canonical).toHaveAttribute('href', url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', await page.title());
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(schema.url).toBe(url);
  expect(schema.mainEntityOfPage.breadcrumb.itemListElement.at(-1).item).toBe(url);
});

test('the landing demo can be stepped and the examples library has its own URL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const demo = page.getByRole('region', { name: 'Interactive bubble sort demo' });
  await expect(demo.getByRole('button', { name: 'Play demo' })).toBeVisible();
  await expect(demo).toContainText('Compare 8 and 4');
  await demo.getByRole('button', { name: 'Next step' }).click();
  await expect(demo).toContainText('Swap 8 and 4');
  await page.getByRole('link', { name: 'Explore examples' }).click();
  await expect(page).toHaveURL(/\/examples\/$/);
  await expect(page.getByRole('searchbox', { name: 'Filter examples' })).toBeVisible();
  await page.getByRole('link', { name: 'Dryrun home' }).click();
  await expect(demo).toBeVisible();
  await page.getByRole('link', { name: 'Start coding' }).click();
  await expect(page).toHaveURL(/\/python-compiler\/$/);
});

test('the example library prepares one sandbox on intent for the first custom run', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.goto('/examples/');
  await expect(page.getByRole('heading', { name: 'Learn DSA with Python.' })).toBeVisible();
  const runner = page.locator('iframe[title="Isolated Python runtime"]');
  await expect(runner).toHaveCount(0);
  await page.getByRole('button', { name: 'Custom code', exact: true }).hover();
  await expect(runner).toHaveCount(1);
  const prepared = await runner.elementHandle();
  await page.getByRole('navigation', { name: 'Dryrun pages' }).getByRole('button', { name: 'Custom code' }).click();
  await expect(runner).toHaveCount(1);
  expect(await prepared!.evaluate(frame => frame.isConnected)).toBe(true);
  await page.getByRole('textbox', { name: 'Python code' }).fill('print("First run ready")');
  await runActions(page).getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Output', exact: true })).toContainText('First run ready', { timeout: 90000 });
});

test('a stalled first broker recovers once and consecutive submissions isolate Python globals', async ({ page }) => {
  let frames = 0;
  await page.route(/\/python-runner\.html(?:\?.*)?$/, route => {
    if (++frames === 1) return route.fulfill({ contentType: 'text/html', body: '<title>Silent sandbox</title>' });
    return route.continue();
  });
  await page.goto('/python-compiler/');
  const editor = page.getByRole('textbox', { name: 'Python code' });
  const run = runActions(page).getByRole('button', { name: 'Run code', exact: true });
  const output = page.getByRole('region', { name: 'Output', exact: true });
  await editor.fill('import random\nrandom.dryrun_probe = 51\nprint(random.dryrun_probe)');
  await run.click();
  await expect(output.locator('pre')).toHaveText('51', { timeout: 90000 });
  await editor.fill('import random\nprint(hasattr(random, "dryrun_probe"))');
  await run.click();
  await expect(output.locator('pre')).toHaveText('False');
  expect(frames).toBe(2);
});

test('stopping Python startup frees the console to retry in a fresh sandbox', async ({ page }) => {
  await page.route(/\/python-runner\.html(?:\?.*)?$/, route => route.fulfill({
    contentType: 'text/html', body: '<title>Sandbox that does not respond</title>',
  }), { times: 1 });
  await page.goto('/#write');
  await page.getByRole('textbox', { name: 'Python code' }).fill('print("Retry worked")');
  await runActions(page).getByRole('button', { name: 'Run code', exact: true }).click();
  await runActions(page).getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Output', exact: true })).toContainText('Run stopped.');
  await expect(page.locator('iframe[title="Isolated Python runtime"]')).toHaveCount(0);
  await runActions(page).getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Output', exact: true })).toContainText('Retry worked', { timeout: 20000 });
});

test('Data Saver defers Python downloads until Custom code opens', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  let requests = 0;
  await page.route(pythonAssets, route => { requests++; return route.abort(); });
  await page.clock.install();
  await page.goto('/examples/');
  const custom = page.getByRole('navigation', { name: 'Dryrun pages' }).getByRole('button', { name: 'Custom code' });
  await custom.hover();
  await page.clock.runFor(3000);
  expect(requests).toBe(0);
  await custom.click();
  await expect.poll(() => requests).toBeGreaterThan(0);
});

test('library keyboard search opens one match and preserves the chosen layout', async ({ page }) => {
  await page.goto('/examples/');
  await page.getByRole('button', { name: 'List view' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('/');
  const search = page.getByRole('searchbox', { name: 'Filter examples' });
  await expect(search).toBeFocused();
  await search.fill('no matches here');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await search.fill('binary search tree');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/examples\/binary-search-tree\/$/);
  await page.goBack();
  await expect(search).toHaveValue('binary search tree');
});

test('the example catalog filters by topic and browser Back restores the search', async ({ page }) => {
  await page.context().route(pythonAssets, route => route.abort());
  await page.goto('/examples/');
  await expect(page.getByRole('heading', { name: 'Learn DSA with Python.' })).toBeVisible();
  await page.getByRole('button', { name: 'Graphs and trees', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Filter examples' }).fill('queue');
  await expect(page.locator('.catalog-card')).toHaveCount(1);
  await page.getByRole('link', { name: 'BFS with queue', exact: true }).click();
  await expect(page).toHaveURL(/\/examples\/bfs-with-queue\/$/);
  await expect(page.getByRole('heading', { name: 'BFS with queue', exact: true })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Watch event' })).toBeHidden();
  await expect(page.getByLabel('Python code', { exact: true })).toContainText('deque');
  await runActions(page).getByRole('button', { name: 'Watch', exact: true }).click();
  await expect(page).toHaveURL(/\/examples\/bfs-with-queue\/#watch$/);
  await expect(page.getByRole('img', { name: 'Graph and active traversal' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'BFS with queue', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('searchbox', { name: 'Filter examples' })).toHaveValue('queue');
  await expect(page.getByRole('button', { name: 'Graphs and trees', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('searchbox', { name: 'Filter examples' }).fill('zzzz');
  await expect(page.getByText('No examples match those filters.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use custom code' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.catalog-card')).toHaveCount(18);
  await page.getByRole('searchbox', { name: 'Filter examples' }).fill('permutation');
  await page.getByRole('link', { name: 'Permutations', exact: true }).click();
  await runActions(page).getByRole('button', { name: 'Watch', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Permutations', exact: true })).toBeVisible();
  await expect(page.locator('[data-scene="backtracking"]')).toBeVisible();
});

test('prediction reveals the next actual event and Visualize keeps the same step', async ({ page }) => {
  await page.context().route(pythonAssets, route => route.abort());
  await page.goto('/#watch');
  await page.getByRole('button', { name: 'Next event' }).click();
  await openWatchOptions(page);
  await page.getByRole('button', { name: 'Predict next' }).click();
  await expect(page.getByText('What happens to the highlighted values?')).toBeVisible();
  await page.getByRole('button', { name: 'They swap' }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  await expect(page.locator('.watch-caption')).toHaveText('Swap 5 and 2.');
  await page.locator('header').getByRole('button', { name: 'Visualize', exact: true }).click();
  const slider = page.getByRole('slider', { name: 'Playback step' });
  const current = Number(await slider.inputValue());
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(slider).toHaveValue(String(current + 1));
  await expect(page.getByText('Find line', { exact: true })).toBeHidden();
  await expect(page.getByLabel('Jump to event', { exact: true })).toBeHidden();
});

test('Custom code shows output and orders its run actions and protects the draft when editing a sample', async ({ page }) => {
  await page.context().route(pythonAssets, route => route.abort());
  await page.goto('/#write');
  const editor = page.getByLabel('Python code', { exact: true });
  const actions = page.getByRole('complementary', { name: 'Run your Python' });
  const commands = actions.locator('.write-toolbar button');
  await expect(commands).toHaveText(['Run code', 'Visualize', 'Watch', 'Visualize in full screen']);
  for (const action of await commands.all()) await expect(action).toBeDisabled();
  await expect(page.getByRole('banner').getByRole('complementary', { name: 'Run your Python' })).toBeVisible();
  await editor.fill('print("draft")');
  await expect(actions.getByRole('button', { name: 'Visualize', exact: true })).toBeEnabled();
  await page.getByRole('link', { name: 'Dryrun home' }).click();
  await page.getByRole('link', { name: 'Explore examples' }).click();
  await page.getByRole('button', { name: 'Open Bubble sort code' }).click();
  await expect(page).toHaveURL(/\/examples\/bubble-sort\/$/);
  await expect(editor).toContainText('arr = [5, 2, 9, 1, 6]');
  await actions.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Output', exact: true })).toContainText('[1, 2, 5, 6, 9]');
  await expect(page).toHaveURL(/\/examples\/bubble-sort\/$/);
  await runActions(page).getByRole('button', { name: 'Visualize', exact: true }).click();
  const edit = page.getByRole('button', { name: 'Edit a copy' });
  await edit.click();
  await expect(page.getByRole('dialog', { name: 'Replace your draft?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep draft' }).click();
  await expect(page).toHaveURL(/\/examples\/bubble-sort\/#inspect$/);
  await edit.click();
  await page.getByRole('button', { name: 'Replace draft' }).click();
  await expect(editor).toContainText('arr = [5, 2, 9, 1, 6]');
  await page.reload();
  await expect(editor).toContainText('arr = [5, 2, 9, 1, 6]');
  await page.getByRole('link', { name: 'Dryrun home' }).click();
  await page.getByRole('link', { name: 'Explore examples' }).click();
  await page.getByRole('button', { name: 'Open Bubble sort code' }).click();
  await editor.fill('print("edited example")');
  await page.reload();
  await expect(editor).toHaveText('print("edited example")');
  await page.getByRole('banner').getByRole('button', { name: 'Custom code', exact: true }).click();
  await expect(editor).toContainText('arr = [5, 2, 9, 1, 6]');
});

test('compact Watch opens the matching window in Visualize and keeps the return path', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 760 });
  await page.context().route(pythonAssets, route => route.abort());
  await page.goto('/examples/');
  await page.getByRole('link', { name: 'Sliding window', exact: true }).click();
  await runActions(page).getByRole('button', { name: 'Watch', exact: true }).click();
  await page.getByRole('button', { name: 'Next event' }).click();
  const canvas = page.locator('.watch-canvas');
  await expect(canvas.locator('[data-in-window] code')).toHaveText('2');
  await expect(canvas.locator('[data-topic-pointer="Input:left"]')).toBeVisible();
  await expect(canvas.locator('[data-topic-pointer="Input:right"]')).toBeVisible();
  await expect(canvas.locator('[data-related="true"] code')).toHaveText('2');
  await openWatchOptions(page);
  await expect(page.getByRole('link', { name: 'Back to examples' })).toBeVisible();
  await openWatchOptions(page);
  await page.getByRole('button', { name: 'Visualize this step' }).click();
  await expect(page.getByRole('navigation', { name: 'Workspace sections' }).getByRole('button', { name: 'Canvas', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#stage [data-in-window] code')).toHaveText('2');
  await expect(page.locator('#stage .row[data-bars]')).toBeVisible();
  await expect(page.locator('#stage .summary-card')).toHaveCount(0);
  await expect(page.locator('#stage').getByRole('button', { name: 'Drag card to reorder' })).toBeHidden();
});

test('the visual picker suggests Python bindings and skips imports, callables and references', async ({ page }) => {
  await page.route(pythonAssets, route => route.abort());
  await page.goto('/#write');
  await page.getByRole('textbox', { name: 'Python code' }).fill(`from collections import defaultdict
n, m = map(int, input().split())
graph = defaultdict(list)
for _ in range(m):
    u, v = map(int, input().split())
    graph[u].append(v)

def dfs(node, start=initial):
    for neighbor in graph[node]:
        if (end := neighbor):
            print(end)
`);
  await runActions(page).locator('.visual-picker summary').click();
  const variables = page.getByRole('group', { name: 'Variables in your code' });
  await expect(variables.locator('code')).toHaveText(['n', 'm', 'graph', 'u', 'v', 'node', 'start', 'neighbor', 'end']);
});

test('the Custom code console shares the workspace and keeps its split size', async ({ page }) => {
  await page.route(pythonAssets, route => route.abort());
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#write');
  const splitter = page.getByRole('separator', { name: 'Resize editor and console' });
  const original = (await splitter.boundingBox())!.x;
  await splitter.press('ArrowLeft');
  await expect.poll(async () => (await splitter.boundingBox())!.x).toBeLessThan(original - 15);
  const resized = (await splitter.boundingBox())!.x;
  await page.reload();
  await expect.poll(async () => Math.abs((await splitter.boundingBox())!.x - resized)).toBeLessThan(5);

  const picker = runActions(page).locator('.visual-picker summary');
  await picker.click();
  await expect(runActions(page).getByRole('group', { name: 'Variables in your code' })).toBeVisible();
  await picker.press('Escape');
  await expect(runActions(page).getByRole('group', { name: 'Variables in your code' })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 700 });
  await expect(splitter).toBeHidden();
  const editor = await page.getByRole('region', { name: 'Code editor' }).boundingBox();
  const output = await page.getByRole('region', { name: 'Output', exact: true }).boundingBox();
  expect(output!.y).toBeGreaterThanOrEqual(editor!.y + editor!.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('program input and a pre-run visual selection work in both players', async ({ page }) => {
  await page.goto('/#write');
  await page.getByRole('textbox', { name: 'Python code' }).fill(`def sum_input(nums):
    total = sum(nums)
    return total

print("Add two numbers")
first = int(input("First: "))
second = int(input("Second: "))
values = [first, second]
ignored = [100, 200]
total = sum_input(values)
print(total)`);
  await runActions(page).locator('.visual-picker summary').click();
  await page.getByRole('checkbox', { name: 'values', exact: true }).check();
  await page.getByRole('checkbox', { name: 'total', exact: true }).check();
  await runActions(page).getByRole('button', { name: 'Run code', exact: true }).click();
  const output = page.getByRole('region', { name: 'Output', exact: true });
  const stdin = output.getByRole('textbox', { name: 'Terminal input' });
  await expect(stdin).toBeFocused({ timeout: 90000 });
  await expect(output.locator('pre')).toHaveText('Add two numbers\nFirst:');
  await stdin.fill('3');
  await stdin.press('Enter');
  await expect(output.locator('pre')).toHaveText('Add two numbers\nFirst: 3\nSecond:');
  await stdin.fill('4');
  await output.getByRole('button', { name: 'Send' }).click();
  await expect(output.locator('pre')).toHaveText('Add two numbers\nFirst: 3\nSecond: 4\n7');
  await expect(stdin).toBeHidden();
  await runActions(page).getByRole('button', { name: 'Watch', exact: true }).click();
  await expect(stdin).toHaveCount(0);
  const watch = page.getByRole('main', { name: 'Algorithm player' });
  await expect(watch).toBeVisible({ timeout: 90000 });
  await watch.getByRole('slider').press('End');
  await expect(watch.getByRole('region', { name: 'values', exact: true })).toContainText('3');
  await expect(watch.locator('.selected-values dd')).toHaveText('7');
  await expect(watch.getByRole('region', { name: 'ignored' })).toHaveCount(0);
  await watch.getByRole('tab', { name: 'Call tree' }).click();
  await expect(watch.getByRole('img', { name: 'Call tree' })).toBeVisible();
  await expect(watch.getByRole('region', { name: 'values', exact: true })).toBeHidden();
  await page.locator('header').getByRole('button', { name: 'Visualize', exact: true }).click();
  await expect(page.locator('#stage .hd')).toContainText('values');
  await expect(page.locator('#stage .hd')).toHaveCount(1);
});
