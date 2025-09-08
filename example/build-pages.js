#!/usr/bin/env node

/**
 * Build script to generate a pages manifest for file-based routing.
 * This would typically be integrated into a bundler plugin.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Find all page files
function findPages(dir, baseDir = dir) {
  const pages = {};
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      Object.assign(pages, findPages(fullPath, baseDir));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      const relativePath = path.relative(baseDir, fullPath);
      const importPath = './' + relativePath.replace(/\\/g, '/');
      pages[`pages/${relativePath.replace(/\\/g, '/')}`] = importPath;
    }
  }

  return pages;
}

// Generate pages manifest
const pagesDir = path.join(__dirname, 'src', 'pages');
const pages = findPages(pagesDir, pagesDir);

// Create manifest file
const manifestContent = `// Auto-generated pages manifest
${Object.entries(pages).map(([key, value]) => 
  `import ${key.replace(/[^a-zA-Z0-9]/g, '_')} from '${value}';`
).join('\n')}

export const pages = {
${Object.entries(pages).map(([key, value]) => 
  `  '${key}': ${key.replace(/[^a-zA-Z0-9]/g, '_')},`
).join('\n')}
};
`;

const manifestPath = path.join(__dirname, 'src', 'pages-manifest.ts');
fs.writeFileSync(manifestPath, manifestContent);

console.log(`✅ Generated pages manifest with ${Object.keys(pages).length} pages`);
console.log('Pages found:');
Object.keys(pages).forEach(page => {
  console.log(`  - ${page}`);
});