// Example of using MediaFlare with the Admin plugin
import { MediaFlare, field } from '@mediaflare/core';
import { Admin } from '@mediaflare/admin';

// Create MediaFlare app with content configuration
const app = new MediaFlare({
  site: {
    name: "TechNews",
    domain: "technews.example.com",
    description: "Your source for tech news and insights",
  },
  content: {
    article: {
      fields: {
        title: field.text().required().build(),
        slug: field.slug('title').unique().build(),
        content: field.markdown().required().build(),
        excerpt: field.text().max(200).build(),
        author: field.relation('author').required().build(),
        category: field.relation('category').required().build(),
        tags: field.tags().max(5).build(),
        featured_image: field.image().build(),
        published_at: field.datetime().default(() => new Date()).build(),
        status: field.select(['draft', 'published', 'archived']).default('draft').build(),
        views: field.number().default(0).build()
      }
    },
    author: {
      fields: {
        name: field.text().required().unique().build(),
        slug: field.slug('name').build(),
        email: field.email().unique().build(),
        bio: field.markdown().build(),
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

// Create admin instance with configuration
const adminConfig = {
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
};

// Initialize admin with app's content types
const admin = new Admin(
  adminConfig,
  app.getContentTypes(), // Method we'll need to add to MediaFlare
  app.getMQL(),           // Method we'll need to add to MediaFlare
  app.getAuth()           // Method we'll need to add to MediaFlare
);

// Register admin routes with the app
app.registerPlugin(admin);

// Export the configured app
export default app;