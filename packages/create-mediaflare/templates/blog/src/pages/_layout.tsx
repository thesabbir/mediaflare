import { PageModule } from "@mediaflare/core";

const Layout: PageModule = {
  default: ({ children, app }) => (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>My Blog</title>
        <style>{`
          body { font-family: system-ui, sans-serif; margin: 0; background: #f9fafb; line-height: 1.6; }
          .container { max-width: 800px; margin: 0 auto; padding: 0 1rem; }
          .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 1rem 0; }
          .nav { display: flex; gap: 2rem; }
          .nav a { color: rgba(255,255,255,0.9); text-decoration: none; }
          .nav a:hover { color: white; }
          .main { min-height: calc(100vh - 200px); padding: 2rem 0; }
          .footer { background: #e5e7eb; padding: 2rem 0; text-align: center; color: #6b7280; }
          .post-card { background: white; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .post-card h2 { margin: 0 0 0.5rem 0; }
          .post-card h2 a { color: #111827; text-decoration: none; }
          .post-card h2 a:hover { color: #4f46e5; }
          .meta { color: #6b7280; font-size: 0.875rem; margin: 0.5rem 0; }
          .tag { background: #ede9fe; color: #6d28d9; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; margin-right: 0.5rem; }
        `}</style>
      </head>
      <body>
        <header className="header">
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>My Blog</h1>
              <nav className="nav">
                <a href="/">Home</a>
                <a href="/about">About</a>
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
            <p>© 2024 My Blog. Built with MediaFlare.</p>
          </div>
        </footer>
      </body>
    </html>
  )
};

export default Layout;