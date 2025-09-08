import { MediaFlare, field } from "@mediaflare/core";
import { Admin } from "@mediaflare/admin";

// Import all page modules
import LayoutModule from "./pages/_layout";
import HomePageModule from "./pages/index";
import PostPageModule from "./pages/post/[slug]";
import PageModule from "./pages/page/[slug]";
import AboutPageModule from "./pages/about";

const app = new MediaFlare({
  site: {
    name: "My Blog",
    description: "A MediaFlare-powered blog",
  },
  content: {
    post: {
      fields: {
        title: field.text().required().build(),
        slug: field.slug('title').build(),
        excerpt: field.text().max(200).build(),
        content: field.markdown().required().build(),
        tags: field.tags().build(),
        featured_image: field.image().build(),
        published_at: field.datetime().build(),
        published: field.boolean().default(false).build(),
      }
    },
    page: {
      fields: {
        title: field.text().required().build(),
        slug: field.slug('title').build(),
        content: field.markdown().required().build(),
        published: field.boolean().default(true).build(),
      }
    },
  },
});

// Register all pages using file-based routing
app.pages({
  'pages/_layout.tsx': LayoutModule,
  'pages/index.tsx': HomePageModule,
  'pages/post/[slug].tsx': PostPageModule,
  'pages/page/[slug].tsx': PageModule,
  'pages/about.tsx': AboutPageModule,
});

// Set up admin interface
const admin = new Admin(
  {
    brand: {
      name: "Blog Admin",
      primaryColor: "#4f46e5",
      accentColor: "#7c3aed",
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