import { PageModule } from "@mediaflare/core";

const Layout: PageModule = {
  default: ({ children, app }) => (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>TechNews Daily</title>
      </head>
      <body class="bg-gray-50 font-sans">
        <header class="bg-gradient-to-r from-primary-600 to-accent-600 text-white py-4 shadow-md">
          <div class="container flex items-center justify-between">
            <h1 class="text-2xl font-bold">TechNews Daily</h1>
            <nav class="flex gap-6">
              <a href="/" class="text-white/90 hover:text-white transition-colors">Home</a>
              <a href="/blog" class="text-white/90 hover:text-white transition-colors">Blog</a>
              <a href="/about" class="text-white/90 hover:text-white transition-colors">About</a>
              <a href="/admin" class="text-white/90 hover:text-white transition-colors">Admin</a>
            </nav>
          </div>
        </header>
        
        <main class="min-h-[calc(100vh-200px)] py-8">
          <div class="container">
            {children}
          </div>
        </main>
        
        <footer class="bg-gray-100 py-8 mt-12 text-center text-gray-600">
          <div class="container">
            <p>© 2024 TechNews Daily. Built with MediaFlare.</p>
          </div>
        </footer>
      </body>
    </html>
  )
};

export default Layout;