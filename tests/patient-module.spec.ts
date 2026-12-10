import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * Highlights the target input and displays a non-blocking countdown badge
 * while waiting for manual user entry without modifying the field value.
 */
async function waitForManualInput(
  page: Page,
  locator: Locator,
  label: string,
  seconds: number,
): Promise<void> {
  await expect(locator).toBeVisible();
  await locator.click();

  await locator.evaluate((el) => {
    const target = el as HTMLElement;
    target.style.outline = '3px solid #2563eb';
    target.style.boxShadow = '0 0 12px rgba(37, 99, 235, 0.55)';
  });

  for (let remaining = seconds; remaining > 0; remaining--) {
    await page.evaluate(
      ({ text, secs }) => {
        let badge = document.getElementById('pw-manual-indicator');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'pw-manual-indicator';
          Object.assign(badge.style, {
            position: 'fixed',
            top: '16px',
            right: '16px',
            zIndex: '999999',
            padding: '10px 16px',
            borderRadius: '8px',
            background: '#1d4ed8',
            color: '#ffffff',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
            pointerEvents: 'none',
          });
          document.body.appendChild(badge);
        }
        badge.textContent = `${text} (${secs}s)`;
      },
      { text: label, secs: remaining },
    );
    await page.waitForTimeout(1_000);
  }

  await locator.evaluate((el) => {
    const target = el as HTMLElement;
    target.style.outline = '3px solid #16a34a';
    target.style.boxShadow = '0 0 10px rgba(22, 163, 74, 0.45)';
  });
}

test('patient module login with manual input', async ({ page }) => {
  // Allow enough time for manual inputs, waits, appointment booking, and logout
  test.setTimeout(120_000);

  await page.goto('https://icdextract.emedlogix.com/#/login');

  const mobileInput = page.locator('xpath=//*[@id="mobile"]');
  const passwordInput = page.locator('xpath=//*[@id="password"]/div/input');
  const captchaInput = page.locator('xpath=//*[@id="captchaAnswer"]');
  const submitButton = page.locator('xpath=//*[@id="root"]/div[3]/div[3]/div/div[1]/form/button');

  // 10s manual mobile entry with visual indication mark
  await waitForManualInput(page, mobileInput, 'Enter Mobile Number', 10);

  // 10s manual password entry with visual indication mark
  await waitForManualInput(page, passwordInput, 'Enter Password', 10);

  // Immediately verify both mobile and password fields are populated
  await expect(mobileInput).not.toHaveValue('');
  await expect(passwordInput).not.toHaveValue('');

  // 10s manual CAPTCHA entry with visual indication mark (never automated/bypassed)
  await waitForManualInput(page, captchaInput, 'Enter CAPTCHA', 10);

  // Remove floating indicator badge before clicking Sign In
  await page.evaluate(() => {
    document.getElementById('pw-manual-indicator')?.remove();
  });

  // Verify all fields are populated, then immediately click Sign In
  await expect(mobileInput).not.toHaveValue('');
  await expect(passwordInput).not.toHaveValue('');
  await expect(captchaInput).not.toHaveValue('');

  await submitButton.click();

  // Wait until navigation leaves the login page
  await expect(page).not.toHaveURL(/#\/login(?:\?.*)?$/, { timeout: 30_000 });

  // Open the profile dropdown and click Logout
  const profileDropdown = page
    .locator('xpath=//*[@id="root"]/div[3]/div[2]/div[1]/div[2]/div')
    .first();
  await expect(profileDropdown).toBeVisible({ timeout: 30_000 });
  await profileDropdown.click();

  const logoutButton = page.locator(
    'xpath=//*[@id="root"]/div[3]/div[2]/div[1]/div[2]/div[2]/button[4]',
  );
  await expect(logoutButton).toBeVisible({ timeout: 30_000 });

  const authenticatedUrl = page.url();
  await logoutButton.click();

  // Wait until logout navigates to the next page and settles, then wait 3s before exiting
  await page.waitForURL((url) => url.href !== authenticatedUrl, { timeout: 30_000 });
  await page.waitForLoadState('domcontentloaded');
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(3_000);
});
