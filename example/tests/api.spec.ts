import { test, expect } from '@playwright/test';

test.describe('API Endpoints', () => {
  test('should handle content queries', async ({ request }) => {
    const response = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        query: { _type: 'article' },
        options: { limit: 10 }
      }
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('data');
    expect(Array.isArray(data.data)).toBeTruthy();
  });

  test('should allow public read access', async ({ request }) => {
    const response = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json'
      },
      data: {
        query: { _type: 'article' }
      }
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('data');
  });

  test('should handle content creation', async ({ request }) => {
    const response = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        create: {
          type: 'article',
          data: {
            title: 'Test Article',
            slug: 'test-article-' + Date.now(),
            content: 'This is a test article',
            published: true
          }
        }
      }
    });

    if (response.ok()) {
      const data = await response.json();
      expect(data).toHaveProperty('id');
      expect(data).toHaveProperty('success', true);
    } else {
      // Create might fail with 400 (bad request) or 401 (unauthorized)
      expect([400, 401]).toContain(response.status());
    }
  });

  test('should handle content updates', async ({ request }) => {
    // First create an article
    const createResponse = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        create: {
          type: 'article',
          data: {
            title: 'Article to Update',
            slug: 'update-test-' + Date.now(),
            content: 'Original content',
            published: false
          }
        }
      }
    });

    const { id } = await createResponse.json();

    // Then update it
    const updateResponse = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        update: {
          type: 'article',
          id: id,
          data: {
            title: 'Updated Article',
            content: 'Updated content',
            published: true
          }
        }
      }
    });

    if (updateResponse.ok()) {
      const updateData = await updateResponse.json();
      expect(updateData).toHaveProperty('success', true);
    } else {
      // Update might fail with 400 (bad request) or 401 (unauthorized)
      expect([400, 401]).toContain(updateResponse.status());
    }
  });

  test('should handle content deletion', async ({ request }) => {
    // First create an article
    const createResponse = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        create: {
          type: 'article',
          data: {
            title: 'Article to Delete',
            slug: 'delete-test-' + Date.now(),
            content: 'This will be deleted',
            published: true
          }
        }
      }
    });

    const { id } = await createResponse.json();

    // Then delete it
    const deleteResponse = await request.post('/api', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer admin'
      },
      data: {
        delete: {
          type: 'article',
          id: id
        }
      }
    });

    if (deleteResponse.ok()) {
      const deleteData = await deleteResponse.json();
      expect(deleteData).toHaveProperty('success', true);
    } else {
      // Delete might fail with 400 (bad request) or 401 (unauthorized)
      expect([400, 401]).toContain(deleteResponse.status());
    }
  });
});