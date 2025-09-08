// Clean admin UI components - server-side rendered
// Client functionality is handled by separate admin.js bundle

import type { MediaFlareConfig, ContentTypeDefinition } from '@mediaflare/core';

type ContentConfig = MediaFlareConfig['content'];
type FieldDefinition = any;

interface AdminLayoutProps {
  title: string;
  brand?: {
    name?: string;
    primaryColor?: string;
    accentColor?: string;
  };
  children: any;
}

export function AdminLayout({ title, brand, children }: AdminLayoutProps) {
  const brandName = brand?.name || 'MediaFlare Admin';

  return (
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title} - {brandName}</title>
        <script src="/admin/client.js" type="module"></script>
        <link rel="stylesheet" href="/admin/styles.css" />
      </head>
      <body class="admin-layout">
        <header class="admin-header">
          <nav class="admin-nav">
            <h1 style={`color: ${brand?.primaryColor || '#0066cc'}`}>{brandName}</h1>
            <a href="/admin">Dashboard</a>
            <a href="/admin/media">Media</a>
            <a href="/admin/settings">Settings</a>
          </nav>
        </header>
        <main class="admin-main">
          {children}
        </main>
      </body>
    </html>
  );
}

interface DashboardProps {
  contentTypes: ContentConfig;
}

export function AdminDashboard({ contentTypes }: DashboardProps) {
  const types = contentTypes ? Object.keys(contentTypes) : [];
  
  return (
    <div class="container">
      <div class="card">
        <div class="card-header">
          <h2>Quick Stats</h2>
        </div>
        <div class="card-body">
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {types.map(type => (
              <div class="text-center p-4 bg-gray-50 rounded-lg">
                <div class="text-2xl font-bold mb-2" id={`count-${type}`}>-</div>
                <div class="capitalize text-gray-600">{type}s</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2>Content Types</h2>
        </div>
        <div class="card-body">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {types.map(type => (
              <div class="card">
                <div class="card-body">
                  <h3 class="capitalize mb-4 text-lg font-semibold">{type}</h3>
                  <div class="flex gap-2">
                    <a href={`/admin/content/${type}`} class="btn btn-primary flex-1">
                      View All
                    </a>
                    <a href={`/admin/content/${type}/new`} class="btn btn-secondary flex-1">
                      Create New
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <script dangerouslySetInnerHTML={{
        __html: `
          // Initialize dashboard with clean API
          if (window.MediaFlareAdmin) {
            window.MediaFlareAdmin.initDashboard(${JSON.stringify(types)});
          }
        `
      }} />
    </div>
  );
}

interface ContentListProps {
  contentType: string;
  definition: ContentTypeDefinition;
}

export function ContentList({ contentType, definition }: ContentListProps) {
  const columns = definition.admin?.list?.columns || 
    Object.keys(definition.fields).slice(0, 5);

  return (
    <div class="container">
      <div class="card">
        <div class="card-header flex justify-between items-center">
          <h2 class="capitalize text-xl font-bold">{contentType}s</h2>
          <a href={`/admin/content/${contentType}/new`} class="btn btn-primary">
            + New {contentType}
          </a>
        </div>
        <div class="card-body">
          <table class="table">
            <thead>
              <tr>
                {columns.map(col => (
                  <th class="table-header capitalize">{col.replace(/_/g, ' ')}</th>
                ))}
                <th class="table-header">Actions</th>
              </tr>
            </thead>
            <tbody id="content-list">
              <tr>
                <td colspan={columns.length + 1} class="table-cell text-center py-8">
                  Loading...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <script dangerouslySetInnerHTML={{
        __html: `
          // Initialize content list with clean API
          if (window.MediaFlareAdmin) {
            window.MediaFlareAdmin.initContentList('${contentType}', ${JSON.stringify(columns)});
          }
        `
      }} />
    </div>
  );
}

interface ContentFormProps {
  contentType: string;
  definition: ContentTypeDefinition;
  id?: string;
}

export function ContentForm({ contentType, definition, id }: ContentFormProps) {
  const title = id ? `Edit ${contentType}` : `New ${contentType}`;
  
  return (
    <div class="container">
      <div class="card">
        <div class="card-header">
          <h2 style="text-transform: capitalize;">{title}</h2>
        </div>
        <form id="content-form">
          <div class="card-body">
            {Object.entries(definition.fields).map(([name, field]) => (
              <FormField name={name} field={field} />
            ))}
          </div>
          <div class="card-footer">
            <button type="submit" class="btn btn-primary">Save</button>
            <a href={`/admin/content/${contentType}`} class="btn btn-secondary ml-2">
              Cancel
            </a>
          </div>
        </form>
      </div>

      <script dangerouslySetInnerHTML={{
        __html: `
          // Initialize form with clean API
          if (window.MediaFlareAdmin) {
            window.MediaFlareAdmin.initContentForm('${contentType}', ${id ? `'${id}'` : 'null'});
          }
        `
      }} />
    </div>
  );
}

interface FormFieldProps {
  name: string;
  field: FieldDefinition;
  value?: any;
}

export function FormField({ name, field, value }: FormFieldProps) {
  const label = name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const hint = field.admin?.hint;
  const placeholder = field.admin?.placeholder || '';
  const isRequired = field.validation.some((v: any) => v.type === 'required');

  switch (field.type) {
    case 'markdown':
      const rows = field.admin?.rows || 10;
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <textarea 
            name={name} 
            id={name} 
            class="form-control"
            rows={rows} 
            placeholder={placeholder}
            required={isRequired}
          >{value}</textarea>
        </div>
      );

    case 'text':
    case 'email':
    case 'url':
    case 'slug':
      const inputType = field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text';
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <input 
            type={inputType}
            name={name}
            id={name}
            class="form-control"
            placeholder={placeholder}
            required={isRequired}
            value={value}
          />
        </div>
      );

    case 'boolean':
      return (
        <div class="form-group">
          <label class="checkbox">
            <input 
              type="checkbox"
              name={name}
              id={name}
              value="1"
              checked={value}
            />
            {label}
          </label>
          {hint && <small class="form-text">{hint}</small>}
        </div>
      );

    case 'number':
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <input 
            type="number"
            name={name}
            id={name}
            class="form-control"
            required={isRequired}
            value={value}
          />
        </div>
      );

    case 'datetime':
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <input 
            type="datetime-local"
            name={name}
            id={name}
            class="form-control"
            required={isRequired}
            value={value}
          />
        </div>
      );

    case 'select':
      const patternRule = field.validation.find((v: any) => v.type === 'pattern');
      const options = patternRule?.value?.source?.match(/\((.*?)\)/)?.[1]?.split('|') || [];
      
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <select 
            name={name}
            id={name}
            class="form-control"
            required={isRequired}
          >
            <option value="">Select...</option>
            {options.map((opt: string) => (
              <option value={opt} selected={value === opt}>
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
        </div>
      );

    default:
      return (
        <div class="form-group">
          <label for={name} class="form-label">
            {label}{isRequired && ' *'}
          </label>
          {hint && <small class="form-text">{hint}</small>}
          <input 
            type="text"
            name={name}
            id={name}
            class="form-control"
            required={isRequired}
            value={value}
          />
        </div>
      );
  }
}