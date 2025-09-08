import * as fs from 'fs-extra';
import * as path from 'path';

export interface ProjectOptions {
  projectName: string;
  template: string;
  siteName: string;
  description: string;
  setupCloudflare: boolean;
}

export async function createProject(targetDir: string, options: ProjectOptions) {
  const templateDir = path.join(__dirname, '..', 'templates', options.template);
  
  // Copy template files
  await fs.copy(templateDir, targetDir);
  
  // Update package.json
  const packageJsonPath = path.join(targetDir, 'package.json');
  const packageJson = await fs.readJson(packageJsonPath);
  
  packageJson.name = options.projectName;
  packageJson.description = options.description;
  
  await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
  
  // Update wrangler.toml
  const wranglerPath = path.join(targetDir, 'wrangler.toml');
  if (await fs.pathExists(wranglerPath)) {
    let wranglerContent = await fs.readFile(wranglerPath, 'utf8');
    wranglerContent = wranglerContent.replace(/name = ".*"/, `name = "${options.projectName}"`);
    await fs.writeFile(wranglerPath, wranglerContent);
  }
  
  // Update site configuration in index.ts
  const indexPath = path.join(targetDir, 'src', 'index.ts');
  if (await fs.pathExists(indexPath)) {
    let indexContent = await fs.readFile(indexPath, 'utf8');
    indexContent = indexContent.replace(
      /name: '.*'/,
      `name: '${options.siteName}'`
    );
    indexContent = indexContent.replace(
      /description: '.*'/,
      `description: '${options.description}'`
    );
    await fs.writeFile(indexPath, indexContent);
  }
}

export * from './templates';