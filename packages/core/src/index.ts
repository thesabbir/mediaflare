// Main exports
export { MediaFlare } from './mediaflare';

// Re-export from split packages
export * from '@mediaflare/content';
export * from '@mediaflare/router';
export * from '@mediaflare/security';
export * from '@mediaflare/monitoring';
export * from '@mediaflare/seo';
export * from '@mediaflare/renderer';
export * from '@mediaflare/dev';

// Configuration Management (stays in core)
export { ConfigManager, createConfig, validateConfig } from './config';
export type { EnvConfig } from './config';

// Types (stays in core)
export * from './types';

// Backward compatibility
export { mql } from '@mediaflare/content';