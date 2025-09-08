import { PageModule } from "@mediaflare/core";

const AboutPage: PageModule = {
  loader: async ({ app }) => {
    // Try to find an 'about' page from content
    const result = await app.query(
      { _type: "page", slug: "about" },
      { limit: 1 }
    );
    
    return { aboutPage: result.data?.[0] || null };
  },

  meta: () => ({
    title: "About - My Blog",
    description: "About My Blog"
  }),

  default: ({ loaderData }) => {
    const { aboutPage } = loaderData || {};
    
    if (aboutPage) {
      return (
        <div>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>{aboutPage.title}</h1>
          <div 
            style={{ fontSize: '1.125rem', lineHeight: '1.7' }}
            dangerouslySetInnerHTML={{ __html: aboutPage.content }}
          />
        </div>
      );
    }
    
    return (
      <div>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>About</h1>
        <div style={{ fontSize: '1.125rem', lineHeight: '1.7', color: '#374151' }}>
          <p>Welcome to my blog! This is a default about page.</p>
          <p>This blog is built with MediaFlare, an edge-native web framework designed for content-driven sites.</p>
          <p>You can customize this page by:</p>
          <ul style={{ paddingLeft: '1.5rem', marginBottom: '2rem' }}>
            <li>Creating an "about" page in the admin panel</li>
            <li>Or editing this template directly in <code style={{ background: '#f3f4f6', padding: '0.125rem 0.25rem', borderRadius: '4px' }}>src/pages/about.tsx</code></li>
          </ul>
          <p>
            <a href="/admin" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>Go to Admin Panel →</a>
          </p>
        </div>
      </div>
    );
  }
};

export default AboutPage;