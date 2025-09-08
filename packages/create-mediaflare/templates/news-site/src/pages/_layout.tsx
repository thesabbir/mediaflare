import { PageModule } from "@mediaflare/core";

const Layout: PageModule = {
  default: ({ children, app }) => (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>My News Site</title>
        <style>{`
          body { font-family: system-ui, sans-serif; margin: 0; background: #f9fafb; }
          .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 1rem 0; }
          .nav { display: flex; gap: 2rem; }
          .nav a { color: rgba(255,255,255,0.9); text-decoration: none; }
          .nav a:hover { color: white; }
          .main { min-height: calc(100vh - 200px); padding: 2rem 0; }
          .footer { background: #e5e7eb; padding: 2rem 0; text-align: center; color: #6b7280; }
          .article-card { background: white; border-radius: 8px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .article-card h3 { margin: 0 0 0.5rem 0; }
          .article-card h3 a { color: #111827; text-decoration: none; }
          .article-card h3 a:hover { color: #667eea; }
          .meta { color: #6b7280; font-size: 0.875rem; margin: 0.5rem 0; }
          .tag { background: #e0e7ff; color: #3730a3; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; }
        `}</style>
      </head>
      <body>
        <header className="header">
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>My News Site</h1>
              <nav className="nav">
                <a href="/">Home</a>
                <a href="/category/news">News</a>
                <a href="/category/tech">Tech</a>
                <a href="/admin">Admin</a>
              </nav>
            </div>
          </div>
        </header>
        
        <main className="main">
          <div className="container">
            {children}
          </div>
        </main>
        
        <footer className="footer">
          <div className="container">
            <p>© 2024 My News Site. Built with MediaFlare.</p>
          </div>
        </footer>
      </body>
    </html>
  )
};

export default Layout;