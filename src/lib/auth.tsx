'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { trpc } from './trpc';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  googleId?: string | null;
  avatar?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  signIn: (credential: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }
    
    const storedToken = localStorage.getItem('auth-token');
    if (storedToken) {
      setToken(storedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

  // Fetch user data when token is available
  const { data: userData, isLoading: userLoading, error: userError } = trpc.auth.me.useQuery(
    undefined,
    {
      enabled: !!token,
      retry: false,
    }
  );

  // Handle auth errors
  useEffect(() => {
    if (userError) {
      console.log('Auth error:', userError.message);
      signOut();
    }
  }, [userError]);

  useEffect(() => {
    if (userData) {
      setUser(userData);
      setIsLoading(false);
    } else if (!userLoading && token) {
      // If we have a token but no user data and not loading, token is invalid
      signOut();
    } else if (!userLoading && !token) {
      // If no token and not loading, we're done loading
      setIsLoading(false);
    }
  }, [userData, userLoading, token]);

  const loginMutation = trpc.auth.login.useMutation();
  const googleAuthMutation = trpc.auth.googleAuth.useMutation();

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const result = await loginMutation.mutateAsync({ email, password });
      const { user: userData, token: authToken } = result;
      
      setUser(userData);
      setToken(authToken);
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth-token', authToken);
      }
    } catch (error) {
      console.error('Email sign in failed:', error);
      throw error;
    }
  };

  const signIn = async (credential: string) => {
    try {
      const result = await googleAuthMutation.mutateAsync({ credential });
      const { user: userData, token: authToken } = result;
      
      setUser(userData);
      setToken(authToken);
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth-token', authToken);
      }
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  };

  const signOut = () => {
    setUser(null);
    setToken(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth-token');
    }
  };

  const isAuthenticated = !!user && !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        signIn,
        signInWithEmail,
        signOut,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
