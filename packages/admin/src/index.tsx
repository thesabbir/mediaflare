// Clean Admin UI with separate client-side JavaScript
import type { MediaFlareConfig } from '@mediaflare/core';
type ContentConfig = MediaFlareConfig['content'];
import type { MQL } from '@mediaflare/core';
import type { Auth } from '@mediaflare/core';
import { Router, Renderer } from '@mediaflare/core';
import { 
  AdminLayout, 
  AdminDashboard, 
  ContentList, 
  ContentForm 
} from './components';

export interface AdminConfig {
  brand?: {
    name?: string;
    logo?: string;
    primaryColor?: string;
    accentColor?: string;
  };
  features?: {
    analytics?: boolean;
    mediaLibrary?: boolean;
    aiAssist?: boolean;
  };
}

export class Admin {
  private config: AdminConfig;
  private contentTypes: ContentConfig;
  private mql: MQL;
  private auth: Auth;
  private renderer: Renderer;

  constructor(config: AdminConfig, contentTypes: ContentConfig, mql: MQL, auth: Auth) {
    this.config = config;
    this.contentTypes = contentTypes;
    this.mql = mql;
    this.auth = auth;
    this.renderer = new Renderer(config.brand?.name);
  }

  generateRoutes(router: Router) {
    // Serve client-side JavaScript
    router.get('/admin/client.js', () => {
      // For now, return the client script as a string
      const script = this.getClientScript();
      return new Response(script, {
        headers: {
          'Content-Type': 'application/javascript',
          'Cache-Control': 'public, max-age=3600'
        }
      });
    });

    // Serve CSS (could be generated with UnoCSS)
    router.get('/admin/styles.css', () => {
      return new Response(this.getAdminStyles(), {
        headers: {
          'Content-Type': 'text/css',
          'Cache-Control': 'public, max-age=3600'
        }
      });
    });
    
    // Admin dashboard
    router.get('/admin', () => this.renderDashboard());
    
    // Content list pages
    for (const [type] of Object.entries(this.contentTypes || {})) {
      router.get(`/admin/content/${type}`, () => this.renderContentList(type));
      router.get(`/admin/content/${type}/new`, () => this.renderContentForm(type, null));
      router.get(`/admin/content/${type}/:id`, (ctx) => this.renderContentForm(type, ctx.params?.id || ''));
    }

    // Media library
    router.get('/admin/media', () => this.renderMediaLibrary());
    
    // Settings
    router.get('/admin/settings', () => this.renderSettings());
  }

  private async renderDashboard() {
    const element = (
      <AdminLayout title="Dashboard" brand={this.config.brand}>
        <AdminDashboard contentTypes={this.contentTypes} />
      </AdminLayout>
    );
    
    return this.renderer.streamJSX(element, {
      title: 'Dashboard'
    });
  }

  private async renderContentList(type: string) {
    const definition = this.contentTypes?.[type];
    if (!definition) {
      return new Response('Content type not found', { status: 404 });
    }

    const element = (
      <AdminLayout title={`${type}s`} brand={this.config.brand}>
        <ContentList contentType={type} definition={definition} />
      </AdminLayout>
    );
    
    return this.renderer.streamJSX(element, {
      title: `${type}s`
    });
  }

  private async renderContentForm(type: string, id: string | null) {
    const definition = this.contentTypes?.[type];
    if (!definition) {
      return new Response('Content type not found', { status: 404 });
    }

    const element = (
      <AdminLayout title={id ? `Edit ${type}` : `New ${type}`} brand={this.config.brand}>
        <ContentForm contentType={type} definition={definition} id={id || undefined} />
      </AdminLayout>
    );
    
    return this.renderer.streamJSX(element, {
      title: id ? `Edit ${type}` : `New ${type}`
    });
  }

  private async renderMediaLibrary() {
    const element = (
      <AdminLayout title="Media Library" brand={this.config.brand}>
        <div class="container">
          <div class="card">
            <div class="card-header">
              <h2>Media Library</h2>
            </div>
            <div class="card-body">
              <p>Upload and manage your media files here.</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-8">
                <div class="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <p class="text-gray-500">Drop files here or click to upload</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
    
    return this.renderer.streamJSX(element, {
      title: 'Media Library'
    });
  }

  private async renderSettings() {
    const element = (
      <AdminLayout title="Settings" brand={this.config.brand}>
        <div class="container">
          <div class="card">
            <div class="card-header">
              <h2>Settings</h2>
            </div>
            <div class="card-body">
              <h3 class="text-lg font-semibold mb-4">API Tokens</h3>
              <p class="text-gray-600 mb-6">Manage API access tokens for your application.</p>
              
              <div class="mb-8">
                <h4 class="font-medium mb-4">Current Tokens</h4>
                <table class="table">
                  <thead>
                    <tr>
                      <th class="table-header">Token ID</th>
                      <th class="table-header">Permissions</th>
                      <th class="table-header">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="table-cell">admin</td>
                      <td class="table-cell">Full access</td>
                      <td class="table-cell">System token</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
    
    return this.renderer.streamJSX(element, {
      title: 'Settings'
    });
  }

  private getClientScript(): string {
    // Return the client-side JavaScript as a string
    return `
      // Admin Client JavaScript
      class AdminClient {
        constructor() {
          this.apiToken = 'admin';
        }
        
        async fetchContent(contentType, options = {}) {
          const response = await fetch('/api', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + this.apiToken
            },
            body: JSON.stringify({
              query: { _type: contentType },
              options: { limit: 100, ...options }
            })
          });
          return response.json();
        }
        
        async deleteItem(contentType, id) {
          if (!confirm('Are you sure you want to delete this item?')) {
            return false;
          }
          
          const response = await fetch('/api', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + this.apiToken
            },
            body: JSON.stringify({
              delete: { type: contentType, id }
            })
          });
          return response.ok;
        }
        
        async saveItem(contentType, id, data) {
          const body = id 
            ? { update: { type: contentType, id, data } }
            : { create: { type: contentType, data } };
          
          const response = await fetch('/api', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + this.apiToken
            },
            body: JSON.stringify(body)
          });
          return response.json();
        }
        
        initContentList(contentType, columns) {
          const loadContent = async () => {
            const tbody = document.getElementById('content-list');
            if (!tbody) return;
            
            try {
              const result = await this.fetchContent(contentType);
              
              if (!result.data || result.data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="' + (columns.length + 1) + '" class="text-center py-8">No ' + contentType + 's found</td></tr>';
                return;
              }
              
              tbody.innerHTML = result.data.map(item => {
                const cols = columns.map(col => '<td class="table-cell">' + (item[col] || '-') + '</td>').join('');
                return '<tr>' + cols + '<td class="table-cell">' +
                  '<a href="/admin/content/' + contentType + '/' + item.id + '" class="btn btn-primary btn-sm">Edit</a> ' +
                  '<button data-delete="' + item.id + '" class="btn btn-danger btn-sm ml-2">Delete</button>' +
                  '</td></tr>';
              }).join('');
              
              // Attach delete handlers
              tbody.querySelectorAll('[data-delete]').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                  const id = e.target.dataset.delete;
                  if (id && await this.deleteItem(contentType, id)) {
                    loadContent();
                  }
                });
              });
            } catch (error) {
              console.error('Failed to load content:', error);
              tbody.innerHTML = '<tr><td colspan="' + (columns.length + 1) + '" class="text-center py-8 text-red-600">Failed to load content</td></tr>';
            }
          };
          
          if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', loadContent);
          } else {
            loadContent();
          }
        }
        
        initContentForm(contentType, id) {
          const form = document.getElementById('content-form');
          if (!form) return;
          
          // Load existing data if editing
          if (id) {
            this.fetchContent(contentType, { 
              query: { _type: contentType, id },
              limit: 1 
            }).then(result => {
              if (result.data && result.data[0]) {
                const data = result.data[0];
                Object.entries(data).forEach(([key, value]) => {
                  const field = form.elements.namedItem(key);
                  if (field) {
                    if (field.type === 'checkbox') {
                      field.checked = value;
                    } else {
                      field.value = value;
                    }
                  }
                });
              }
            });
          }
          
          // Handle form submission
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const data = {};
            
            for (const [key, value] of formData.entries()) {
              const field = form.elements.namedItem(key);
              if (field?.type === 'checkbox') {
                data[key] = field.checked;
              } else {
                data[key] = value;
              }
            }
            
            try {
              await this.saveItem(contentType, id, data);
              window.location.href = '/admin/content/' + contentType;
            } catch (error) {
              console.error('Failed to save:', error);
              alert('Error saving content');
            }
          });
        }
        
        initDashboard(contentTypes) {
          contentTypes.forEach(async (type) => {
            try {
              const result = await this.fetchContent(type);
              const countEl = document.getElementById('count-' + type);
              if (countEl && result.data) {
                countEl.textContent = result.data.length.toString();
              }
            } catch (error) {
              console.error('Failed to load ' + type + ' count:', error);
            }
          });
        }
      }
      
      // Initialize global instance
      window.MediaFlareAdmin = new AdminClient();
    `;
  }

  private getAdminStyles(): string {
    // Basic admin styles - could be enhanced with UnoCSS
    return `
      /* Admin Base Styles */
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        background: #f5f5f5;
        color: #333;
      }
      
      .admin-header {
        background: white;
        border-bottom: 1px solid #e5e5e5;
        padding: 1rem 2rem;
      }
      
      .admin-nav {
        display: flex;
        align-items: center;
        gap: 2rem;
      }
      
      .admin-nav h1 {
        font-size: 1.5rem;
        font-weight: 600;
      }
      
      .admin-nav a {
        color: #666;
        text-decoration: none;
        transition: color 0.2s;
      }
      
      .admin-nav a:hover {
        color: #0066cc;
      }
      
      .admin-main {
        padding: 2rem;
      }
      
      .container {
        max-width: 1200px;
        margin: 0 auto;
      }
      
      .card {
        background: white;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        margin-bottom: 2rem;
      }
      
      .card-header {
        padding: 1.5rem;
        border-bottom: 1px solid #e5e5e5;
      }
      
      .card-body {
        padding: 1.5rem;
      }
      
      .card-footer {
        padding: 1.5rem;
        border-top: 1px solid #e5e5e5;
        background: #f9f9f9;
      }
      
      .btn {
        display: inline-block;
        padding: 0.5rem 1rem;
        border-radius: 4px;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
        font-size: 0.875rem;
      }
      
      .btn-primary {
        background: #0066cc;
        color: white;
      }
      
      .btn-primary:hover {
        background: #0052a3;
      }
      
      .btn-secondary {
        background: #e5e5e5;
        color: #333;
      }
      
      .btn-danger {
        background: #dc3545;
        color: white;
      }
      
      .table {
        width: 100%;
        border-collapse: collapse;
      }
      
      .table-header {
        text-align: left;
        padding: 0.75rem;
        border-bottom: 2px solid #e5e5e5;
        font-weight: 600;
      }
      
      .table-cell {
        padding: 0.75rem;
        border-bottom: 1px solid #e5e5e5;
      }
      
      .form-group {
        margin-bottom: 1.5rem;
      }
      
      .form-label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
      }
      
      .form-control {
        width: 100%;
        padding: 0.5rem;
        border: 1px solid #d1d5db;
        border-radius: 4px;
        font-size: 0.875rem;
      }
      
      .form-text {
        display: block;
        margin-top: 0.25rem;
        color: #6b7280;
        font-size: 0.875rem;
      }
      
      /* Utility classes */
      .grid { display: grid; }
      .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
      .gap-4 { gap: 1rem; }
      .text-center { text-align: center; }
      .capitalize { text-transform: capitalize; }
      .ml-2 { margin-left: 0.5rem; }
      .mb-2 { margin-bottom: 0.5rem; }
      .mb-4 { margin-bottom: 1rem; }
      .mb-8 { margin-bottom: 2rem; }
      .py-8 { padding-top: 2rem; padding-bottom: 2rem; }
      .text-gray-600 { color: #4b5563; }
      .text-red-600 { color: #dc2626; }
      .text-2xl { font-size: 1.5rem; }
      .font-bold { font-weight: 700; }
      .font-semibold { font-weight: 600; }
      .text-lg { font-size: 1.125rem; }
      .text-xl { font-size: 1.25rem; }
      .flex { display: flex; }
      .flex-1 { flex: 1; }
      .justify-between { justify-content: space-between; }
      .items-center { align-items: center; }
      .bg-gray-50 { background: #f9fafb; }
      .rounded-lg { border-radius: 0.5rem; }
      .p-4 { padding: 1rem; }
      
      @media (min-width: 640px) {
        .sm\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      
      @media (min-width: 768px) {
        .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .md\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }
      
      @media (min-width: 1024px) {
        .lg\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .lg\\:grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      }
    `;
  }
}

export { Admin as default };