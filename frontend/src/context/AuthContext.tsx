'use client'; // This MUST be a client component

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/api/axios';
import { useRouter } from 'next/navigation';

// Define the User type based on your backend
interface User {
  _id: string;
  name: string;
  email: string;
  role: 'traveler' | 'admin' | 'airline_moderator' | 'hotel_moderator';
  phone?: string;            // <-- ADD THIS
  preferredCurrency?: string; // <-- ADD THIS
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userData: User) => void;
  logout: () => Promise<void>;
  updateUser: (userData: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();


  // Check if user is logged in on page load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data);
      } catch (error) {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = (userData: User) => {
    // If your backend uses HttpOnly cookies, the browser handles the token.
    // If it uses Bearer tokens, you would save the token to localStorage here.
    setUser(userData);
    router.push('/'); // Redirect to home after login
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateUser: (userData: User) => setUser(userData) }}>
      {children}
    </AuthContext.Provider>
  );
    const updateUser = (userData: User) => {
    setUser(userData);
  };
}

// Custom hook so members can easily use auth
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};