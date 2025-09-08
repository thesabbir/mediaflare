#!/usr/bin/env node

import * as fs from 'fs-extra';
import * as path from 'path';
import prompts from 'prompts';
import chalk from 'chalk';
import { createProject } from './index';

async function main() {
  console.log(chalk.blue('🔥 Welcome to MediaFlare!'));
  console.log(chalk.gray('Create a new edge-native news site\n'));

  const response = await prompts([
    {
      type: 'text',
      name: 'projectName',
      message: 'Project name:',
      initial: 'my-news-site',
      validate: (value: string) => {
        if (!value.trim()) return 'Project name is required';
        if (!/^[a-z0-9-_]+$/i.test(value)) return 'Invalid project name (use letters, numbers, hyphens, underscores)';
        return true;
      }
    },
    {
      type: 'select',
      name: 'template',
      message: 'Choose a template:',
      choices: [
        { title: 'News Site', value: 'news-site', description: 'Full-featured news site with articles, categories' },
        { title: 'Blog', value: 'blog', description: 'Simple blog with posts and pages' },
        { title: 'Minimal', value: 'minimal', description: 'Basic setup with custom content types' }
      ],
      initial: 0
    },
    {
      type: 'text',
      name: 'siteName',
      message: 'Site name:',
      initial: (prev: string) => prev.split('-').map((word: string) => 
        word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
    },
    {
      type: 'text',
      name: 'description',
      message: 'Site description:',
      initial: 'A MediaFlare-powered news site'
    },
    {
      type: 'confirm',
      name: 'setupCloudflare',
      message: 'Set up Cloudflare resources now?',
      initial: false
    }
  ]);

  if (!response.projectName) {
    console.log(chalk.red('❌ Setup cancelled'));
    process.exit(1);
  }

  const targetDir = path.resolve(response.projectName);
  
  if (await fs.pathExists(targetDir)) {
    console.log(chalk.red(`❌ Directory ${response.projectName} already exists`));
    process.exit(1);
  }

  console.log(chalk.blue(`\n📦 Creating ${response.projectName}...`));
  
  try {
    await createProject(targetDir, response);
    
    console.log(chalk.green('\n✅ Project created successfully!'));
    console.log(chalk.blue('\n📋 Next steps:'));
    console.log(`  cd ${response.projectName}`);
    console.log('  npm install');
    console.log('  npm run dev');
    
    if (response.setupCloudflare) {
      console.log('\n🔧 Cloudflare setup:');
      console.log('  npx wrangler d1 create ' + response.projectName);
      console.log('  npx wrangler kv:namespace create KV');
    }
    
  } catch (error) {
    console.error(chalk.red('❌ Failed to create project:'), error);
    process.exit(1);
  }
}

main().catch(console.error);