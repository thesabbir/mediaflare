import { PageModule } from "@mediaflare/core";

const StaticPage: PageModule = {
  loader: async ({ app, params }) => {
    const result = await app.query(
      { _type: "page", slug: params.slug, published: true },
      { limit: 1 }
    );
    
    return { page: result.data?.[0] || null };
  },

  meta: (data) => ({
    title: data?.page?.title || "Page Not Found",
    description: `${data?.page?.title} - My Blog`
  }),

  default: ({ loaderData }) => {
    const { page } = loaderData || {};
    
    if (!page) {
      return (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Page Not Found</h1>
          <p style={{ marginBottom: '2rem' }}>The page you're looking for doesn't exist.</p>
          <a href="/" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      );
    }
    
    return (
      <div>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>{page.title}</h1>
        <div 
          style={{ fontSize: '1.125rem', lineHeight: '1.7' }}
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
        
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <a href="/" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      </div>
    );
  }
};

export default StaticPage;