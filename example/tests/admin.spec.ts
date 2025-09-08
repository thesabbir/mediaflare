import { test, expect } from '@playwright/test';

test.describe('Admin Interface', () => {
  test('should load admin dashboard', async ({ page }) => {
    await page.goto('/admin');
    
    // Check that the admin layout loads
    await expect(page.locator('h1')).toContainText('TechNews Admin');
    
    // Check navigation links
    await expect(page.locator('a[href="/admin"]')).toBeVisible();
    await expect(page.locator('a[href="/admin/media"]')).toBeVisible();
    await expect(page.locator('a[href="/admin/settings"]')).toBeVisible();
    
    // Check dashboard cards
    await expect(page.locator('h2').filter({ hasText: 'Quick Stats' })).toBeVisible();
    await expect(page.locator('h2').filter({ hasText: 'Content Types' })).toBeVisible();
  });

  test('should navigate to content list', async ({ page }) => {
    await page.goto('/admin');
    
    // Click on View All for article
    await page.locator('a[href="/admin/content/article"]').first().click();
    
    // Check we're on the content list page
    await expect(page.locator('h2')).toContainText('articles');
    
    // Check table structure
    await expect(page.locator('table.table')).toBeVisible();
    await expect(page.locator('th').filter({ hasText: 'Actions' })).toBeVisible();
  });

  test('should navigate to content form', async ({ page }) => {
    await page.goto('/admin');
    
    // Click on Create New for article
    await page.locator('a[href="/admin/content/article/new"]').first().click();
    
    // Check we're on the form page
    await expect(page.locator('h2')).toContainText('New article');
    
    // Check form fields are present
    await expect(page.locator('#content-form')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toContainText('Save');
    await expect(page.locator('a.btn-secondary')).toContainText('Cancel');
  });

  test('should load media library', async ({ page }) => {
    await page.goto('/admin/media');
    
    // Check media library page loads
    await expect(page.locator('h2')).toContainText('Media Library');
    await expect(page.locator('text=Drop files here or click to upload')).toBeVisible();
  });

  test('should load settings page', async ({ page }) => {
    await page.goto('/admin/settings');
    
    // Check settings page loads
    await expect(page.locator('h2')).toContainText('Settings');
    await expect(page.locator('h3')).toContainText('API Tokens');
    
    // Check tokens table
    await expect(page.locator('table.table')).toBeVisible();
    await expect(page.locator('td').filter({ hasText: 'admin' })).toBeVisible();
  });

  test('should serve client JavaScript', async ({ page }) => {
    const response = await page.goto('/admin/client.js');
    
    // Check that client.js is served correctly
    expect(response?.status()).toBe(200);
    expect(response?.headers()['content-type']).toContain('application/javascript');
    
    const content = await response?.text();
    expect(content).toContain('MediaFlareAdmin');
    expect(content).toContain('fetchContent');
    expect(content).toContain('initDashboard');
  });

  test('should serve admin styles', async ({ page }) => {
    const response = await page.goto('/admin/styles.css');
    
    // Check that styles.css is served correctly
    expect(response?.status()).toBe(200);
    expect(response?.headers()['content-type']).toContain('text/css');
    
    const content = await response?.text();
    expect(content).toContain('.admin-header');
    expect(content).toContain('.admin-nav');
    expect(content).toContain('.card');
  });
});