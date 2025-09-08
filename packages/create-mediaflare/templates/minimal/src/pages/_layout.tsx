import { PageModule } from "@mediaflare/core";

const Layout: PageModule = {
  default: ({ children, app }) => (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>My MediaFlare App</title>
        <style>{`
          body { font-family: system-ui, sans-serif; margin: 0; background: #f9fafb; }
          .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
          .header { background: #111827; color: white; padding: 1rem 0; }
          .main { min-height: calc(100vh - 140px); padding: 2rem 0; }
          .footer { background: #e5e7eb; padding: 1rem 0; text-align: center; color: #6b7280; }
        `}</style>
      </head>
      <body>
        <header className="header">
          <div className="container">
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>My MediaFlare App</h1>
          </div>
        </header>
        
        <main className="main">
          <div className="container">
            {children}
          </div>
        </main>
        
        <footer className="footer">
          <div className="container">
            <p>Built with MediaFlare</p>
          </div>
        </footer>
      </body>
    </html>
  )
};

export default Layout;