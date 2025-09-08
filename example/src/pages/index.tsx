import { PageModule } from "@mediaflare/core";

const HomePage: PageModule = {
  // Loader function to fetch data
  loader: async ({ app }) => {
    const result = await app.query(
      { _type: "article" },
      { 
        sort: { published_at: -1 },
        limit: 10 
      }
    );
    return { articles: result.data || [] };
  },

  // Meta function for SEO
  meta: (data) => ({
    title: "Latest Tech News - TechNews Daily",
    description: "Stay updated with the latest technology news and insights"
  }),

  // Page component
  default: ({ loaderData }) => {
    const { articles } = loaderData || { articles: [] };
    
    return (
      <>
        <div class="bg-gradient-to-br from-primary-500 to-accent-500 text-white py-12 -mx-4 -mt-8 mb-8 text-center">
          <h2 class="text-4xl font-bold mb-4">Welcome to TechNews Daily</h2>
          <p class="text-xl text-primary-50">Your source for the latest in technology and innovation</p>
        </div>

        <h2 class="text-3xl font-bold mb-8">Latest Articles</h2>
        
        {articles.length > 0 ? (
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article: any) => (
              <article key={article.id} class="card hover:shadow-lg transition-shadow">
                <div class="card-body">
                  <h3 class="text-xl font-semibold mb-2 line-height-tight">
                    <a href={`/blog/${article.slug}`} class="text-gray-900 hover:text-primary-600 no-underline">
                      {article.title}
                    </a>
                  </h3>
                  <p class="text-gray-600 mb-4">{article.excerpt}</p>
                  <div class="text-sm text-gray-500">
                    By {article.author} · {article.category}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div class="text-center py-12 text-gray-600">
            <p class="text-lg mb-4">No articles yet. Create your first article through the admin panel.</p>
            <p>
              <a href="/admin" class="text-primary-600 hover:text-primary-700 font-medium">Go to Admin →</a>
            </p>
          </div>
        )}
      </>
    );
  }
};

export default HomePage;