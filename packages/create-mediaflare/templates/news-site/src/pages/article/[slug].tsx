import { PageModule } from "@mediaflare/core";

const ArticlePage: PageModule = {
  loader: async ({ app, params }) => {
    const result = await app.query(
      { _type: "article", slug: params.slug },
      { limit: 1 }
    );
    
    return { article: result.data?.[0] || null };
  },

  meta: (data) => ({
    title: data?.article?.title || "Article Not Found",
    description: data?.article?.excerpt || "Article not found on My News Site"
  }),

  default: ({ loaderData }) => {
    const { article } = loaderData || {};
    
    if (!article) {
      return (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Article Not Found</h1>
          <p style={{ marginBottom: '2rem' }}>The article you're looking for doesn't exist.</p>
          <a href="/" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      );
    }
    
    return (
      <article>
        {article.featured_image && (
          <img 
            src={article.featured_image} 
            alt={article.title} 
            style={{ 
              width: '100%', 
              height: '400px', 
              objectFit: 'cover', 
              borderRadius: '8px',
              marginBottom: '2rem' 
            }} 
          />
        )}
        
        <header style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', lineHeight: '1.2' }}>{article.title}</h1>
          <div className="meta" style={{ fontSize: '1rem', marginBottom: '1rem' }}>
            <span>By {article.author?.name}</span>
            {article.category && <span> · {article.category}</span>}
            <span> · {new Date(article.published_at).toLocaleDateString()}</span>
          </div>
          {article.excerpt && (
            <p style={{ fontSize: '1.125rem', color: '#6b7280', fontStyle: 'italic' }}>{article.excerpt}</p>
          )}
        </header>
        
        <div 
          style={{ 
            fontSize: '1.125rem', 
            lineHeight: '1.7',
            maxWidth: '65ch',
            margin: '0 auto'
          }}
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
        
        {article.tags?.length > 0 && (
          <footer style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {article.tags.map((tag: string) => (
                <span key={tag} className="tag">{tag}</span>
              ))}
            </div>
          </footer>
        )}
        
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <a href="/" style={{ color: '#667eea', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      </article>
    );
  }
};

export default ArticlePage;