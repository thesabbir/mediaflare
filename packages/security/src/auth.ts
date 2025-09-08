// Dead simple ACL - token defines what you can do

export interface Token {
  id: string;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export class Auth {
  private tokens: Map<string, Token> = new Map();

  constructor() {
    // Default tokens
    this.tokens.set('admin', {
      id: 'admin',
      create: true,
      read: true,
      update: true,
      delete: true
    });

    this.tokens.set('public', {
      id: 'public',
      create: false,
      read: true,
      update: false,
      delete: false
    });
  }

  // Add a token
  addToken(token: Token) {
    this.tokens.set(token.id, token);
  }

  // Check permission
  can(tokenId: string | null, operation: 'create' | 'read' | 'update' | 'delete'): boolean {
    // No token = public access
    const token = this.tokens.get(tokenId || 'public');
    if (!token) return false;
    
    return token[operation];
  }

  // Get token from request
  getToken(request: Request): string | null {
    // Check Authorization: Bearer <token>
    const auth = request.headers.get('Authorization');
    if (auth?.startsWith('Bearer ')) {
      return auth.substring(7);
    }

    // Check ?token=<token>
    const url = new URL(request.url);
    return url.searchParams.get('token');
  }
}