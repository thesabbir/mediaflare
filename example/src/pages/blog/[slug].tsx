import { PageModule } from "@mediaflare/core";

const BlogPostPage: PageModule = {
  loader: async ({ app, params }) => {
    const result = await app.query(
      { _type: "article", slug: params?.slug },
      { limit: 1 }
    );
    
    const article = Array.isArray(result.data) ? result.data[0] : result.data;
    
    if (!article) {
      return { notFound: true };
    }
    
    return { article };
  },

  meta: (data) => {
    if (data?.notFound) {
      return { title: "Article Not Found" };
    }
    return {
      title: `${data.article.title} - TechNews Daily`,
      description: data.article.excerpt
    };
  },

  default: ({ loaderData }) => {
    if (loaderData?.notFound) {
      return (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <h1>Article Not Found</h1>
          <p style={{ marginTop: '1rem', color: '#666' }}>
            The article you're looking for doesn't exist.
          </p>
          <p style={{ marginTop: '2rem' }}>
            <a href="/blog" style={{ color: '#667eea' }}>← Back to Blog</a>
          </p>
        </div>
      );
    }

    const { article } = loaderData;
    
    return (
      <>
        <style>{`
          .article-header {
            margin-bottom: 2rem;
            padding-bottom: 2rem;
            border-bottom: 1px solid #e0e0e0;
          }
          .article-header h1 {
            font-size: 2.5rem;
            line-height: 1.2;
            color: #333;
            margin-bottom: 1rem;
          }
          .article-meta {
            display: flex;
            gap: 1rem;
            color: #666;
            font-size: 0.95rem;
          }
          .article-meta span {
            display: flex;
            align-items: center;
          }
          .featured-image {
            width: 100%;
            max-height: 400px;
            object-fit: cover;
            border-radius: 8px;
            margin-bottom: 2rem;
          }
          .article-content {
            font-size: 1.1rem;
            line-height: 1.8;
            color: #444;
          }
          .article-content h2 {
            margin-top: 2rem;
            margin-bottom: 1rem;
            color: #333;
          }
          .article-content h3 {
            margin-top: 1.5rem;
            margin-bottom: 0.75rem;
            color: #555;
          }
          .article-content p {
            margin-bottom: 1.25rem;
          }
          .article-content ul, .article-content ol {
            margin-bottom: 1.25rem;
            padding-left: 2rem;
          }
          .article-content li {
            margin-bottom: 0.5rem;
          }
          .article-content blockquote {
            border-left: 4px solid #667eea;
            padding-left: 1rem;
            margin: 1.5rem 0;
            font-style: italic;
            color: #666;
          }
          .article-content code {
            background: #f4f4f4;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            font-size: 0.9em;
          }
          .article-content pre {
            background: #f4f4f4;
            padding: 1rem;
            border-radius: 8px;
            overflow-x: auto;
            margin-bottom: 1.25rem;
          }
          .article-content pre code {
            background: none;
            padding: 0;
          }
          .article-footer {
            margin-top: 3rem;
            padding-top: 2rem;
            border-top: 1px solid #e0e0e0;
          }
          .tags {
            display: flex;
            gap: 0.5rem;
            flex-wrap: wrap;
            margin-bottom: 2rem;
          }
          .tag {
            background: #f0f0f0;
            padding: 0.3rem 0.8rem;
            border-radius: 20px;
            font-size: 0.9rem;
            color: #666;
          }
          .back-link {
            display: inline-block;
            color: #667eea;
            text-decoration: none;
            margin-top: 2rem;
          }
          .back-link:hover {
            text-decoration: underline;
          }
        `}</style>
        
        <article>
          <div className="article-header">
            <h1>{article.title}</h1>
            <div className="article-meta">
              <span>By {article.author}</span>
              <span>•</span>
              <span>{new Date(article.published_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</span>
              <span>•</span>
              <span>{article.category}</span>
            </div>
          </div>
          
          {article.featured_image && (
            <img 
              src={article.featured_image} 
              alt={article.title}
              className="featured-image"
            />
          )}
          
          {article.tags && (
            <div className="tags">
              {article.tags.split(',').map((tag: string) => (
                <span key={tag} className="tag">
                  {tag.trim()}
                </span>
              ))}
            </div>
          )}
          
          <div 
            className="article-content"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />
          
          <div className="article-footer">
            <a href="/blog" className="back-link">
              ← Back to Blog
            </a>
          </div>
        </article>
      </>
    );
  }
};

export default BlogPostPage;