import { PageModule } from "@mediaflare/core";

const PostPage: PageModule = {
  loader: async ({ app, params }) => {
    const result = await app.query(
      { _type: "post", slug: params.slug, published: true },
      { limit: 1 }
    );
    
    return { post: result.data?.[0] || null };
  },

  meta: (data) => ({
    title: data?.post?.title || "Post Not Found",
    description: data?.post?.excerpt || "Post not found"
  }),

  default: ({ loaderData }) => {
    const { post } = loaderData || {};
    
    if (!post) {
      return (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Post Not Found</h1>
          <p style={{ marginBottom: '2rem' }}>The post you're looking for doesn't exist.</p>
          <a href="/" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      );
    }
    
    return (
      <article>
        {post.featured_image && (
          <img 
            src={post.featured_image} 
            alt={post.title} 
            style={{ 
              width: '100%', 
              height: '300px', 
              objectFit: 'cover', 
              borderRadius: '8px',
              marginBottom: '2rem' 
            }} 
          />
        )}
        
        <header style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', lineHeight: '1.2' }}>{post.title}</h1>
          <div className="meta" style={{ fontSize: '1rem' }}>
            <time>{new Date(post.published_at).toLocaleDateString()}</time>
            {post.tags?.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                {post.tags.map((tag: string) => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </header>
        
        <div 
          style={{ 
            fontSize: '1.125rem', 
            lineHeight: '1.7',
            marginBottom: '2rem'
          }}
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
        
        <div style={{ textAlign: 'center', paddingTop: '2rem', borderTop: '1px solid #e5e7eb' }}>
          <a href="/" style={{ color: '#4f46e5', textDecoration: 'none', fontWeight: 'medium' }}>← Back to Home</a>
        </div>
      </article>
    );
  }
};

export default PostPage;