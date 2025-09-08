import { PageModule } from "@mediaflare/core";

const BlogIndexPage: PageModule = {
  loader: async ({ app }) => {
    const result = await app.query(
      { _type: "article" },
      { 
        sort: { published_at: -1 },
        limit: 20 
      }
    );
    return { articles: result.data || [] };
  },

  meta: () => ({
    title: "Blog - TechNews Daily",
    description: "Browse all our technology articles and insights"
  }),

  default: ({ loaderData }) => {
    const { articles } = loaderData || { articles: [] };
    
    return (
      <>
        <style>{`
          .blog-header {
            margin-bottom: 2rem;
          }
          .blog-header h1 {
            font-size: 2.5rem;
            color: #333;
            margin-bottom: 0.5rem;
          }
          .blog-header p {
            color: #666;
            font-size: 1.1rem;
          }
          .article-list {
            display: flex;
            flex-direction: column;
            gap: 2rem;
          }
          .article-item {
            background: white;
            border-radius: 8px;
            padding: 2rem;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            transition: transform 0.2s, box-shadow 0.2s;
          }
          .article-item:hover {
            transform: translateX(4px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          }
          .article-item h2 {
            margin-bottom: 0.5rem;
          }
          .article-item h2 a {
            color: #333;
            text-decoration: none;
          }
          .article-item h2 a:hover {
            color: #667eea;
          }
          .article-excerpt {
            color: #666;
            margin-bottom: 1rem;
            line-height: 1.6;
          }
          .article-meta {
            display: flex;
            gap: 1rem;
            font-size: 0.9rem;
            color: #999;
          }
          .tag {
            background: #f0f0f0;
            padding: 0.2rem 0.5rem;
            border-radius: 4px;
            font-size: 0.85rem;
          }
        `}</style>
        
        <div className="blog-header">
          <h1>Blog</h1>
          <p>Explore our latest articles and insights</p>
        </div>
        
        {articles.length > 0 ? (
          <div className="article-list">
            {articles.map((article: any) => (
              <article key={article.id} className="article-item">
                <h2>
                  <a href={`/blog/${article.slug}`}>{article.title}</a>
                </h2>
                <p className="article-excerpt">{article.excerpt}</p>
                <div className="article-meta">
                  <span>By {article.author}</span>
                  <span>•</span>
                  <span>{article.category}</span>
                  {article.tags && (
                    <>
                      <span>•</span>
                      {article.tags.split(',').map((tag: string) => (
                        <span key={tag} className="tag">{tag.trim()}</span>
                      ))}
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: '#666' }}>
            <p>No blog posts yet.</p>
            <p style={{ marginTop: '1rem' }}>
              <a href="/admin" style={{ color: '#667eea' }}>Create your first post →</a>
            </p>
          </div>
        )}
      </>
    );
  }
};

export default BlogIndexPage;