import { PageModule } from "@mediaflare/core";

const AboutPage: PageModule = {
  meta: () => ({
    title: "About - TechNews Daily",
    description: "Learn more about TechNews Daily and our mission"
  }),

  default: () => (
    <>
      <style>{`
        .about-content {
          max-width: 800px;
          margin: 0 auto;
        }
        .about-content h1 {
          color: #333;
          margin-bottom: 2rem;
          font-size: 2.5rem;
        }
        .about-content h2 {
          color: #555;
          margin-top: 2rem;
          margin-bottom: 1rem;
        }
        .about-content p {
          margin-bottom: 1rem;
          line-height: 1.8;
          color: #666;
        }
        .features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 2rem;
          margin: 2rem 0;
        }
        .feature {
          background: #f8f9fa;
          padding: 1.5rem;
          border-radius: 8px;
        }
        .feature h3 {
          color: #667eea;
          margin-bottom: 0.5rem;
        }
      `}</style>
      
      <div className="about-content">
        <h1>About TechNews Daily</h1>
        
        <p>
          Welcome to TechNews Daily, your premier destination for technology news and insights.
          Built with MediaFlare, the edge-native framework for modern media sites.
        </p>
        
        <h2>Our Mission</h2>
        <p>
          We're dedicated to bringing you the latest developments in technology,
          from breakthrough innovations to industry trends that shape our digital future.
        </p>
        
        <h2>Why MediaFlare?</h2>
        <p>
          This site demonstrates the power of MediaFlare's edge-native architecture:
        </p>
        
        <div className="features">
          <div className="feature">
            <h3>⚡ Lightning Fast</h3>
            <p>Content served from 300+ edge locations worldwide</p>
          </div>
          <div className="feature">
            <h3>🚀 Zero Config</h3>
            <p>No database setup or server management required</p>
          </div>
          <div className="feature">
            <h3>📝 Content First</h3>
            <p>Focus on content while the framework handles infrastructure</p>
          </div>
          <div className="feature">
            <h3>🌍 Global Scale</h3>
            <p>Automatic scaling for viral content without configuration</p>
          </div>
        </div>
        
        <h2>File-Based Routing</h2>
        <p>
          This page you're reading was created simply by adding an <code>about.tsx</code> file
          to the <code>pages/</code> directory. No route configuration needed!
        </p>
        
        <h2>Get Started</h2>
        <p>
          Want to build your own media site with MediaFlare? Check out our{" "}
          <a href="https://github.com/mediaflare/mediaflare" style={{ color: '#667eea' }}>
            GitHub repository
          </a>{" "}
          for documentation and examples.
        </p>
      </div>
    </>
  )
};

export default AboutPage;