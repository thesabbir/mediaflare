# @mediaflare/tsconfig

Shared TypeScript configuration presets for MediaFlare projects.

## Installation

```bash
pnpm add -D @mediaflare/tsconfig
```

## Usage

### For MediaFlare Applications

Create a `tsconfig.json` in your project root:

```json
{
  "extends": "@mediaflare/tsconfig/app"
}
```

### For Core Framework Development

```json
{
  "extends": "@mediaflare/tsconfig/core"
}
```

### For CLI Tools

```json
{
  "extends": "@mediaflare/tsconfig/cli"
}
```

### For Custom Configuration

```json
{
  "extends": "@mediaflare/tsconfig/base",
  "compilerOptions": {
    "outDir": "./build"
  }
}
```

## Available Presets

### `@mediaflare/tsconfig/base`
Base configuration with common TypeScript settings for all MediaFlare projects.

### `@mediaflare/tsconfig/app`
For MediaFlare applications with JSX support and Cloudflare Workers types.

### `@mediaflare/tsconfig/core` 
For framework core development with React JSX and library output.

### `@mediaflare/tsconfig/cli`
For Node.js CLI tools with CommonJS output.

## Features

- ✅ ES2022 target with modern JavaScript features
- ✅ Strict TypeScript checking
- ✅ JSX support where needed
- ✅ Cloudflare Workers types for apps
- ✅ Proper module resolution
- ✅ Source maps and declarations
- ✅ Optimized for bundlers