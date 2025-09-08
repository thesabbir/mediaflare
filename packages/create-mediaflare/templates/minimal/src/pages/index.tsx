import { PageModule } from "@mediaflare/core";

const HomePage: PageModule = {
  meta: () => ({
    title: "My MediaFlare App",
    description: "A MediaFlare-powered application"
  }),

  default: ({ app }) => {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 0' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Welcome to MediaFlare!</h1>
        <p style={{ fontSize: '1.125rem', color: '#6b7280', marginBottom: '2rem' }}>Start building your edge-native application</p>
        
        <div style={{ 
          background: 'white', 
          borderRadius: '8px', 
          padding: '2rem', 
          maxWidth: '600px', 
          margin: '0 auto',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          textAlign: 'left'
        }}>
          <h2 style={{ marginBottom: '1rem' }}>Next Steps:</h2>
          <ol style={{ paddingLeft: '1.5rem', lineHeight: '1.8' }}>
            <li>Define content types in <code style={{ background: '#f3f4f6', padding: '0.125rem 0.25rem', borderRadius: '4px' }}>src/app.tsx</code></li>
            <li>Add pages with <code style={{ background: '#f3f4f6', padding: '0.125rem 0.25rem', borderRadius: '4px' }}>app.pages()</code></li>
            <li>Create API endpoints with <code style={{ background: '#f3f4f6', padding: '0.125rem 0.25rem', borderRadius: '4px' }}>app.api()</code></li>
            <li>Test the health endpoint: <a href="/api/health" style={{ color: '#3b82f6', textDecoration: 'none' }}>/api/health</a></li>
          </ol>
        </div>
        
        <div style={{ marginTop: '2rem', fontSize: '0.875rem', color: '#6b7280' }}>
          <p>Learn more in the <a href="https://mediaflare.dev" style={{ color: '#3b82f6', textDecoration: 'none' }}>MediaFlare documentation</a></p>
        </div>
      </div>
    );
  }
};

export default HomePage;