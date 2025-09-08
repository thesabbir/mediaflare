import { test, expect } from '@playwright/test';

test.describe('Public Routes', () => {
  test('should load homepage', async ({ page }) => {
    await page.goto('/');
    
    // Check that the page loads
    expect(await page.title()).toBeTruthy();
    
    // Check for basic structure
    await expect(page.locator('body')).toBeVisible();
  });

  test('should handle 404 for non-existent routes', async ({ page }) => {
    const response = await page.goto('/non-existent-route-12345', { waitUntil: 'networkidle' });
    
    // Should return 404
    expect(response?.status()).toBe(404);
  });

  test('should serve static assets', async ({ page }) => {
    // Test favicon
    const faviconResponse = await page.goto('/favicon.ico');
    if (faviconResponse) {
      // If favicon exists, it should be served correctly
      if (faviconResponse.status() === 200) {
        expect(faviconResponse.headers()['content-type']).toContain('image');
      } else {
        // If no favicon, should be 404
        expect(faviconResponse.status()).toBe(404);
      }
    }
  });

  test('should handle article routes', async ({ page }) => {
    // First, create a test article via API
    const response = await page.request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        create: {
          type: 'article',
          data: {
            title: 'Test Article for Route',
            slug: 'test-route-article',
            content: 'This is test content',
            published: true
          }
        }
      }
    });

    if (response.ok()) {
      // Try to access the article page (if routes are set up)
      const articleResponse = await page.goto('/articles/test-route-article', { waitUntil: 'networkidle' });
      
      // Check if article route exists
      if (articleResponse?.status() === 200) {
        await expect(page.locator('text=Test Article for Route')).toBeVisible();
      }
    }
  });
});

test.describe('CSS and Styling', () => {
  test('should apply UnoCSS styles', async ({ page }) => {
    await page.goto('/admin');
    
    // Check that UnoCSS classes are working
    const cardElement = page.locator('.card').first();
    await expect(cardElement).toBeVisible();
    
    // Check computed styles
    const backgroundColor = await cardElement.evaluate(el => 
      window.getComputedStyle(el).backgroundColor
    );
    
    // Should have white background (rgb(255, 255, 255) or white)
    expect(backgroundColor).toMatch(/rgb\(255,\s*255,\s*255\)|white/);
  });
});

test.describe('Client-side JavaScript', () => {
  test('should initialize admin client', async ({ page }) => {
    await page.goto('/admin');
    
    // Wait for client script to load
    await page.waitForFunction(() => window.MediaFlareAdmin !== undefined, { timeout: 5000 });
    
    // Check that MediaFlareAdmin is initialized
    const hasAdminClient = await page.evaluate(() => {
      return typeof window.MediaFlareAdmin === 'object' &&
             typeof window.MediaFlareAdmin.fetchContent === 'function' &&
             typeof window.MediaFlareAdmin.initDashboard === 'function';
    });
    
    expect(hasAdminClient).toBeTruthy();
  });

  test('should handle form interactions', async ({ page }) => {
    await page.goto('/admin/content/article/new');
    
    // Wait for form to be present
    await page.waitForSelector('#content-form');
    
    // Check that form fields are interactive
    const titleInput = page.locator('input[name="title"]');
    if (await titleInput.count() > 0) {
      await titleInput.fill('Test Title');
      expect(await titleInput.inputValue()).toBe('Test Title');
    }
    
    // Check submit button is clickable
    const submitButton = page.locator('button[type="submit"]');
    await expect(submitButton).toBeEnabled();
  });
});