import { MediaFlare, field } from "@mediaflare/core";

// Import page modules
import LayoutModule from "./pages/_layout";
import HomePageModule from "./pages/index";

const app = new MediaFlare({
  site: {
    name: "My MediaFlare App",
    description: "A MediaFlare-powered application",
  },
  content: {
    // Define your content types here
    // Example:
    // item: {
    //   fields: {
    //     title: field.text().required().build(),
    //     slug: field.slug('title').build(),
    //     description: field.text().build(),
    //   }
    // },
  },
});

// Register pages using file-based routing
app.pages({
  'pages/_layout.tsx': LayoutModule,
  'pages/index.tsx': HomePageModule,
});

// Example API endpoint
app.api('/api/health', async () => {
  return app.render.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    site: app.config.site.name
  });
});

export default app.export();