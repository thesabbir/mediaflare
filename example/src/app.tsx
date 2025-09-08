import { MediaFlare, field } from "@mediaflare/core";
import { Admin } from "@mediaflare/admin";

// Import all page modules
import LayoutModule from "./pages/_layout";
import HomePageModule from "./pages/index";
import AboutPageModule from "./pages/about";
import BlogIndexModule from "./pages/blog/index";
import BlogPostModule from "./pages/blog/[slug]";

// Create the app with configuration
const app = new MediaFlare({
  site: {
    name: "TechNews Daily",
    description: "Your source for tech news and insights",
  },
  content: {
    article: {
      fields: {
        title: field.text().required().build(),
        slug: field.slug('title').build(),
        excerpt: field.text().max(300).build(),
        content: field.markdown().required().build(),
        author: field.relation('author').required().build(),
        category: field.select(['tech', 'news', 'opinion']).build(),
        tags: field.tags().build(),
        featured_image: field.image().build(),
        published_at: field.datetime().build(),
        featured: field.boolean().default(false).build(),
      }
    },
    author: {
      fields: {
        name: field.text().required().build(),
        bio: field.markdown().build(),
        email: field.email().required().build(),
        avatar: field.image().build()
      }
    },
    category: {
      fields: {
        name: field.text().required().unique().build(),
        slug: field.slug('name').build(),
        description: field.text().build(),
      }
    },
  },
});

// Add custom tokens for different user roles
app.addToken({
  id: "editor",
  create: true,
  read: true,
  update: true,
  delete: false,
});

app.addToken({
  id: "writer",
  create: true,
  read: true,
  update: false,
  delete: false,
});

// Register all pages using file-based routing
app.pages({
  'pages/_layout.tsx': LayoutModule,
  'pages/index.tsx': HomePageModule,
  'pages/about.tsx': AboutPageModule,
  'pages/blog/index.tsx': BlogIndexModule,
  'pages/blog/[slug].tsx': BlogPostModule,
});

// Set up admin interface
const admin = new Admin(
  {
    brand: {
      name: "TechNews Admin",
      primaryColor: "#667eea",
      accentColor: "#764ba2",
    },
    features: {
      analytics: true,
      mediaLibrary: true,
      aiAssist: false,
    },
  },
  app.getContentTypes(),
  app.getMQL(),
  app.getAuth()
);

// Register admin plugin
app.registerPlugin(admin);

// Export the worker
export default app.export();