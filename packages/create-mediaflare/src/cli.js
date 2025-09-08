#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const prompts_1 = __importDefault(require("prompts"));
const chalk_1 = __importDefault(require("chalk"));
const index_1 = require("./index");
async function main() {
    console.log(chalk_1.default.blue('🔥 Welcome to MediaFlare!'));
    console.log(chalk_1.default.gray('Create a new edge-native news site\n'));
    const response = await (0, prompts_1.default)([
        {
            type: 'text',
            name: 'projectName',
            message: 'Project name:',
            initial: 'my-news-site',
            validate: (value) => {
                if (!value.trim())
                    return 'Project name is required';
                if (!/^[a-z0-9-_]+$/i.test(value))
                    return 'Invalid project name (use letters, numbers, hyphens, underscores)';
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
            initial: (prev) => prev.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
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
        console.log(chalk_1.default.red('❌ Setup cancelled'));
        process.exit(1);
    }
    const targetDir = path.resolve(response.projectName);
    if (await fs.pathExists(targetDir)) {
        console.log(chalk_1.default.red(`❌ Directory ${response.projectName} already exists`));
        process.exit(1);
    }
    console.log(chalk_1.default.blue(`\n📦 Creating ${response.projectName}...`));
    try {
        await (0, index_1.createProject)(targetDir, response);
        console.log(chalk_1.default.green('\n✅ Project created successfully!'));
        console.log(chalk_1.default.blue('\n📋 Next steps:'));
        console.log(`  cd ${response.projectName}`);
        console.log('  npm install');
        console.log('  npm run dev');
        if (response.setupCloudflare) {
            console.log('\n🔧 Cloudflare setup:');
            console.log('  npx wrangler d1 create ' + response.projectName);
            console.log('  npx wrangler kv:namespace create KV');
        }
    }
    catch (error) {
        console.error(chalk_1.default.red('❌ Failed to create project:'), error);
        process.exit(1);
    }
}
main().catch(console.error);
