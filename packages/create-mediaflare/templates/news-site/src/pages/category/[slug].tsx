import { PageModule } from "@mediaflare/core";

const CategoryPage: PageModule = {
  loader: async ({ app, params }) => {
    const articles = await app.query(
      { _type: "article", category: params.slug },
      { sort: { published_at: -1 } }
    );
    
    return { 
      articles: articles.data || [],
      category: params.slug 
    };
  },

  meta: (data) => ({
    title: `${data?.category?.charAt(0).toUpperCase() + data?.category?.slice(1)} News - My News Site`,
    description: `Latest ${data?.category} news and updates`
  }),

  default: ({ loaderData }) => {
    const { articles, category } = loaderData || { articles: [], category: '' };
    
    return (
      <>
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', textTransform: 'capitalize' }}>
            {category} News
          </h1>
          <p style={{ color: '#6b7280', fontSize: '1.125rem' }}>
            Latest articles in {category}
          </p>
        </div>
        
        {articles.length > 0 ? (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {articles.map((article: any) => (
              <article key={article.id} className="article-card">
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  {article.featured_image && (
                    <img 
                      src={article.featured_image} 
                      alt={article.title}
                      style={{ 
                        width: '200px', 
                        height: '120px', 
                        objectFit: 'cover', 
                        borderRadius: '4px',
                        flexShrink: 0
                      }} 
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0' }}>
                      <a href={`/article/${article.slug}`}>{article.title}</a>
                    </h2>
                    <p style={{ color: '#6b7280', margin: '0 0 0.75rem 0' }}>{article.excerpt}</p>
                    <div className="meta">
                      <span>By {article.author?.name}</span>
                      <span> · {new Date(article.published_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>No articles found</h2>
            <p style={{ marginBottom: '2rem' }}>There are no articles in the {category} category yet.</p>
            <a href="/" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
          </div>
        )}
        
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <a href="/" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      </>
    );
  }
};

export default CategoryPage;