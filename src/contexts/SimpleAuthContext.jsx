// Simple AuthContext that won't block app loading
import React, { createContext, useContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const supabaseAuth = localStorage.getItem('supabaseAuth');
    const userData = localStorage.getItem('user');
    
    if ((token || supabaseAuth) && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        localStorage.removeItem('supabaseAuth');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      // Sign in with Supabase Auth
      const { supabase } = await import('../supabaseClient');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
      });

      if (error) throw error;
      if (!data?.user) throw new Error('No user data returned');

      // Get user profile from the database
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      // Prepare user data
      const userData = {
        id: data.user.id,
        email: data.user.email,
        role: profile?.role || 'user',
        name: profile?.name || data.user.email.split('@')[0],
        ...profile
      };

      // Update state and localStorage
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('supabaseAuth', 'true');

      return { user: userData, error: null };
    } catch (error) {
      console.error('Login error:', error);
      return { user: null, error: error.message || 'Failed to log in' };
    }
  };

  const signup = async (email, password, userData) => {
    // This is handled in SignupPage
    console.log('Signup attempt:', email);
    return { user: null, error: null };
  };

  const logout = async () => {
    // If using Supabase auth, sign out from Supabase too
    const supabaseAuth = localStorage.getItem('supabaseAuth');
    if (supabaseAuth) {
      try {
        const { supabase } = await import('../supabaseClient');
        await supabase.auth.signOut();
      } catch (error) {
        console.warn('Error signing out from Supabase:', error);
      }
    }

    setUser(null);
    setUserProfile(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('supabaseAuth');
    localStorage.removeItem('supabaseSession');
  };

  const getUserRole = () => {
    if (!user) return null;
    return user.role || 'user';
  };

  const isAuthenticated = !!user;

  const value = {
    user,
    userProfile,
    loading,
    login,
    signup,
    logout,
    getUserRole,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}