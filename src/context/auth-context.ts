import { createContext, useContext } from 'react';
import {
  type AuthResponse,
  type AuthTokenResponsePassword,
  type OAuthResponse,
  type Session,
  type User,
} from '@supabase/supabase-js';

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<AuthResponse>;
  signIn: (email: string, password: string) => Promise<AuthTokenResponsePassword>;
  signInWithGoogle: () => Promise<OAuthResponse>;
  signOut: () => Promise<void>;
  login: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  signUp: async () => ({ data: { user: null, session: null }, error: null }),
  // Placeholders for use outside <AuthProvider>; never real auth results.
  signIn: async () => ({ data: { user: null, session: null }, error: null }) as unknown as AuthTokenResponsePassword,
  signInWithGoogle: async () => ({ data: { provider: 'google', url: null }, error: null }) as unknown as OAuthResponse,
  signOut: async () => {},
  login: () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
