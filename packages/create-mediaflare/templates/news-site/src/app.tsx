import { MediaFlare, field } from "@mediaflare/core";
import { Admin } from "@mediaflare/admin";

// Import all page modules
import LayoutModule from "./pages/_layout";
import HomePageModule from "./pages/index";
import ArticlePageModule from "./pages/article/[slug]";
import CategoryPageModule from "./pages/category/[slug]";

const app = new MediaFlare({
  site: {
    name: "My News Site",
    description: "A MediaFlare-powered news site",
  },
  content: {
    article: {
      fields: {
        title: field.text().required().build(),
        slug: field.slug('title').build(),
        excerpt: field.text().max(300).build(),
        content: field.markdown().required().build(),
        author: field.relation('author').required().build(),
        category: field.select(['news', 'tech', 'sports', 'politics']).build(),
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

// Register all pages using file-based routing
app.pages({
  'pages/_layout.tsx': LayoutModule,
  'pages/index.tsx': HomePageModule,
  'pages/article/[slug].tsx': ArticlePageModule,
  'pages/category/[slug].tsx': CategoryPageModule,
});

// Set up admin interface
const admin = new Admin(
  {
    brand: {
      name: "News Admin",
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

app.registerPlugin(admin);

export default app.export();