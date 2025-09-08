import { PageModule } from "@mediaflare/core";

const HomePage: PageModule = {
  loader: async ({ app }) => {
    const featuredArticles = await app.query(
      { _type: "article", featured: true },
      { limit: 3, sort: { published_at: -1 } }
    );
    
    const latestArticles = await app.query(
      { _type: "article" },
      { limit: 10, sort: { published_at: -1 } }
    );
    
    return {
      featuredArticles: featuredArticles.data || [],
      latestArticles: latestArticles.data || []
    };
  },

  meta: () => ({
    title: "Home - My News Site",
    description: "Latest news and updates from My News Site"
  }),

  default: ({ loaderData }) => {
    const { featuredArticles, latestArticles } = loaderData || { featuredArticles: [], latestArticles: [] };
    
    return (
      <>
        <div style={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
          color: 'white', 
          padding: '3rem 0', 
          marginBottom: '2rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <h2 style={{ fontSize: '2.5rem', margin: '0 0 1rem 0' }}>Welcome to My News Site</h2>
          <p style={{ fontSize: '1.125rem', margin: 0, opacity: 0.9 }}>Your source for the latest news and updates</p>
        </div>

        {featuredArticles.length > 0 && (
          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Featured Stories</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {featuredArticles.map((article: any) => (
                <article key={article.id} className="article-card">
                  {article.featured_image && (
                    <img src={article.featured_image} alt={article.title} style={{ 
                      width: '100%', 
                      height: '200px', 
                      objectFit: 'cover', 
                      borderRadius: '4px',
                      marginBottom: '1rem' 
                    }} />
                  )}
                  <h3><a href={`/article/${article.slug}`}>{article.title}</a></h3>
                  <p style={{ color: '#6b7280', margin: '0.5rem 0' }}>{article.excerpt}</p>
                  <div className="meta">
                    <span>By {article.author?.name}</span>
                    {article.category && <span> · {article.category}</span>}
                    <span> · {new Date(article.published_at).toLocaleDateString()}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        
        <section>
          <h2 style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Latest News</h2>
          {latestArticles.length > 0 ? (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {latestArticles.map((article: any) => (
                <article key={article.id} className="article-card">
                  <h3><a href={`/article/${article.slug}`}>{article.title}</a></h3>
                  <p style={{ color: '#6b7280', margin: '0.5rem 0' }}>{article.excerpt}</p>
                  <div className="meta">
                    <span>By {article.author?.name}</span>
                    {article.category && <span> · {article.category}</span>}
                    <span> · {new Date(article.published_at).toLocaleDateString()}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
              <p style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>No articles yet. Create your first article through the admin panel.</p>
              <p>
                <a href="/admin" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'medium' }}>Go to Admin →</a>
              </p>
            </div>
          )}
        </section>
      </>
    );
  }
};

export default HomePage;