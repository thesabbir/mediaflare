import { PageModule } from "@mediaflare/core";

const HomePage: PageModule = {
  loader: async ({ app }) => {
    const posts = await app.query(
      { _type: "post", published: true },
      { limit: 10, sort: { published_at: -1 } }
    );
    
    return { posts: posts.data || [] };
  },

  meta: () => ({
    title: "My Blog - Home",
    description: "Welcome to my blog powered by MediaFlare"
  }),

  default: ({ loaderData }) => {
    const { posts } = loaderData || { posts: [] };
    
    return (
      <>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Welcome to My Blog</h1>
          <p style={{ fontSize: '1.125rem', color: '#6b7280' }}>Thoughts, stories and ideas</p>
        </div>
        
        {posts.length > 0 ? (
          <div>
            {posts.map((post: any) => (
              <article key={post.id} className="post-card">
                {post.featured_image && (
                  <img 
                    src={post.featured_image} 
                    alt={post.title} 
                    style={{ 
                      width: '100%', 
                      height: '200px', 
                      objectFit: 'cover', 
                      borderRadius: '4px',
                      marginBottom: '1rem' 
                    }} 
                  />
                )}
                <h2><a href={`/post/${post.slug}`}>{post.title}</a></h2>
                <div className="meta">
                  <time>{new Date(post.published_at).toLocaleDateString()}</time>
                  {post.tags?.length > 0 && (
                    <div style={{ marginTop: '0.5rem' }}>
                      {post.tags.map((tag: string) => (
                        <span key={tag} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
                <p style={{ color: '#6b7280', margin: '1rem 0' }}>{post.excerpt}</p>
                <a href={`/post/${post.slug}`} style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>Read more →</a>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
            <p style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>No posts yet. Create your first post!</p>
            <a href="/admin" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>Go to Admin →</a>
          </div>
        )}
      </>
    );
  }
};

export default HomePage;