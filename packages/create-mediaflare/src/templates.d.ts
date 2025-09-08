export declare const templates: {
    readonly 'news-site': {
        readonly name: "News Site";
        readonly description: "Full-featured news site with articles, categories, and authors";
    };
    readonly blog: {
        readonly name: "Blog";
        readonly description: "Simple blog with posts and pages";
    };
    readonly minimal: {
        readonly name: "Minimal";
        readonly description: "Basic setup with custom content types";
    };
};
export type TemplateKey = keyof typeof templates;
