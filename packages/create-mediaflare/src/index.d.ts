export interface ProjectOptions {
    projectName: string;
    template: string;
    siteName: string;
    description: string;
    setupCloudflare: boolean;
}
export declare function createProject(targetDir: string, options: ProjectOptions): Promise<void>;
export * from './templates';
