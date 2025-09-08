export const templates = {
  'news-site': {
    name: 'News Site',
    description: 'Full-featured news site with articles, categories, and authors'
  },
  'blog': {
    name: 'Blog',
    description: 'Simple blog with posts and pages'
  },
  'minimal': {
    name: 'Minimal',
    description: 'Basic setup with custom content types'
  }
} as const;

export type TemplateKey = keyof typeof templates;