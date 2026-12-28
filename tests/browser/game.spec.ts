import { expect, test } from '@playwright/test';

test('portrait game fills a small and a large iPhone viewport during a run', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  const start = page.locator('#start');
  await expect(start).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Choose a member' })).toBeVisible();
  await expect(page.locator('input')).toHaveCount(0);
  await expect(page.locator('#member-detail')).toContainText('fastest climber');
  await page.locator('[data-member="dylan"]').click();
  await expect(page.locator('#member-detail')).toContainText('Rain disables electricity');
  await expect(start).toBeInViewport();
  await start.click();

  for (const { width, height } of [{ width: 375, height: 667 }, { width: 430, height: 932 }]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.locator('#phaser canvas').boundingBox().then(box => box?.width)).toBeGreaterThan(width - 2);
    await expect.poll(() => page.locator('#phaser canvas').evaluate(canvas =>
      Math.abs(canvas.getBoundingClientRect().height - canvas.parentElement!.getBoundingClientRect().height)
    )).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    const grip = page.locator('#grip');
    await expect(grip).toBeInViewport({ ratio: 1 });
    await expect(grip).toHaveCSS('font-size', '16px');
  }

  const branch = page.getByRole('button', { name: /Climb .*thick branch.*higher/ }).first();
  const reached = await branch.getAttribute('data-target');
  await branch.click();
  await expect(page.locator('#grip')).toBeEnabled();
  await expect(page.locator(`[data-target="${reached}"]`)).toHaveCount(0);
});

test('mobile selection, seeded climbing and grip work without runtime errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Let’s save some cats' })).toBeVisible();
  await page.locator('[data-member="mason"]').click();
  await expect(page.locator('[data-member="mason"]')).toHaveAttribute('aria-pressed', 'true');
  const meow = page.waitForResponse(response => response.url().endsWith('/audio/meow.mp3') && response.ok());
  await page.getByRole('button', { name: 'Let’s save some cats' }).click();
  await meow;
  const music = page.waitForResponse(response => response.url().endsWith('/audio/music.mp3') && response.ok());
  await page.getByRole('button', { name: 'Music off' }).click();
  await music;
  await expect(page.getByRole('button', { name: 'Music on' })).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sing to cats' })).toBeEnabled();
  await expect(page.locator('.branch-target')).not.toHaveCount(0);
  const first = page.getByRole('button', { name: /Climb .*thick branch/ }).first();
  await first.click();
  await expect(page.locator('#grip')).toBeEnabled();
  await expect(page.locator('#map-button, #altitude')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sing to cats' }).click();
  await expect(page.locator('#power')).toHaveText('Song used');
  await page.locator('#grip').focus();
  await page.keyboard.down('Space');
  await expect(page.locator('#grip')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.up('Space');
  await expect(page.locator('#grip')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Pause game' }).click();
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep climbing' }).click();
  expect(errors).toEqual([]);
});

test('switching to Ethan from pause starts a fresh playable run on the same canvas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Let’s save some cats' });
  await page.locator('[data-member="cameron"]').click();
  await start.click();
  await page.clock.runFor(1500);
  const canvas = page.locator('#phaser canvas');
  await canvas.evaluate(node => node.setAttribute('data-original-canvas', ''));
  const climb = page.getByRole('button', { name: /Climb .*thick branch.*higher/ }).first();
  await climb.click();
  await page.clock.runFor(1200);
  await page.getByRole('button', { name: 'Pause game' }).click();
  await page.getByRole('button', { name: 'Choose another member' }).click();
  await page.locator('[data-member="ethan"]').click();
  const restartedTime = await start.evaluate((button: HTMLButtonElement) => {
    button.click();
    return document.querySelector('#time-left')?.textContent;
  });
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute('data-original-canvas', '');
  await expect(page.locator('#member-label')).toContainText('Ethan');
  await expect(page.locator('#power')).toHaveText('Light & speedy');
  expect(restartedTime).toBe('1:05');
  await expect(page.getByRole('button', { name: /Climb .*lower/ })).toHaveCount(0);
  const reached = await climb.getAttribute('data-target');
  await climb.click();
  await expect(page.locator('#grip')).toBeDisabled();
  await page.clock.runFor(1200);
  await expect(page.locator('#grip')).toBeEnabled();
  await expect(page.locator(`[data-target="${reached}"]`)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('all five levels rescue cats on landing and accumulate a persistent high score', async ({ page }) => {
  test.setTimeout(360_000);
  page.on('pageerror', error => { throw error });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await page.locator('[data-member="cameron"]').click();
  await page.getByRole('button', { name: 'Let’s save some cats' }).click();
  await page.clock.runFor(250);
  let score = 0;
  for (let level = 1; level <= 5; level++) {
    for (let step = 0; step < 45; step++) {
      if (await page.locator('#continue').isVisible()) break;
      await expect(page.locator('#grip')).toBeEnabled({ timeout: 5000 });
      if (await page.locator('#hazard').isVisible()) {
        await page.locator('#grip').focus(); await page.keyboard.down('Space');
        await page.clock.runFor(6500);
        await expect(page.locator('#hazard')).toBeHidden({ timeout: 15000 });
        await page.keyboard.up('Space');
      }
      const branches = page.getByRole('button', { name: /Climb .*thick branch.*higher/ });
      await expect(branches.first()).toBeEnabled();
      await branches.first().click();
      await page.clock.runFor(1200);
      if (await page.locator('#saved-toast').isVisible()) {
        if (level === 1) await expect(page.locator('#saved-toast')).toHaveText('Hobbs saved!');
        await expect(page.locator('#continue')).toHaveCount(0);
        await page.clock.runFor(1600);
      }
      await expect(page.locator('#grip:enabled, #continue')).toBeVisible({ timeout: 5000 });
    }
    await expect(page.locator('#continue')).toBeVisible();
    await expect(page.locator('#rescue-count')).toHaveText(`${level} / ${level}`);
    await expect(page.locator('.celebration-cats svg')).toHaveCount(level);
    const nextScore = Number((await page.locator('#score').textContent())?.replace(/\D/g, ''));
    expect(nextScore).toBeGreaterThan(score + level * 250);
    score = nextScore;
    if (level < 5) await page.locator('#continue').click();
  }
  await expect(page.getByRole('heading', { name: 'A purrfect encore.' })).toBeVisible();
  const best = await page.locator('#best-score').textContent();
  await page.reload();
  await expect(page.locator('#best-score')).toHaveText(best!);
});

test('countdown is paused in the menu, flashes at ten, and retries from the ground', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.goto('/');
  await page.locator('[data-member="cameron"]').click();
  await page.getByRole('button', { name: 'Let’s save some cats' }).click();
  await page.clock.runFor(1200);
  await page.getByRole('button', { name: 'Pause game' }).click();
  const paused = await page.locator('#time-left').textContent();
  await page.clock.runFor(3500);
  await expect(page.locator('#time-left')).toHaveText(paused!);
  await page.getByRole('button', { name: 'Keep climbing' }).click();
  await page.clock.fastForward(55_000);
  await expect(page.locator('#timer')).toHaveClass(/urgent/);
  await expect(page.locator('#time-left')).toHaveText(/0:(10|0[1-9])/);
  await page.clock.fastForward(11_000);
  await expect(page.locator('#time-left')).toHaveText('0:00');
  await expect(page.getByRole('heading', { name: 'Time’s up.' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry level 1' }).click();
  await expect(page.locator('#time-left')).toHaveText('1:05');
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.getByRole('button', { name: /Climb .*lower/ })).toHaveCount(0);
});

test('a thin branch cracks and a lower branch allows backtracking', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.locator('[data-member="cameron"]').click();
  await page.getByRole('button', { name: 'Let’s save some cats' }).click();
  await page.clock.runFor(250);
  const targetIds = () => page.locator('.branch-target').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-target')).sort());
  const ground = await targetIds();
  expect(ground.length).toBeGreaterThan(0);
  const thin = page.getByRole('button', { name: /Climb .*thin branch.*higher/ }).first();
  const broken = await thin.getAttribute('data-target');
  await thin.click();
  await page.clock.runFor(2000);
  await expect(page.locator('#message')).toContainText('Crack!');
  expect(await targetIds()).toEqual(ground.filter(id => id !== broken));
  await page.getByRole('button', { name: /Climb .*thick branch.*higher/ }).first().click();
  await page.clock.runFor(1200);
  const firstTargets = await targetIds();
  expect(firstTargets).not.toEqual(ground.filter(id => id !== broken));
  await page.getByRole('button', { name: /Climb .*thick branch.*higher/ }).first().click();
  await page.clock.runFor(1200);
  await page.getByRole('button', { name: /Climb .*thick branch.*lower/ }).first().click();
  await page.clock.runFor(1200);
  expect(await targetIds()).toEqual(firstTargets);
});
