const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
  throw new Error('Missing required Supabase environment variables');
}

// Create different client instances for different use cases
const supabase = createClient(supabaseUrl, supabaseAnonKey);
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Helper function to handle Supabase errors
const handleSupabaseError = (error, context = '') => {
  console.error(`Supabase Error${context ? ` (${context})` : ''}:`, error);
  throw error;
};

// Helper function to handle row-level security (RLS) policies
const withRLS = (userId) => {
  return {
    headers: {
      'Authorization': `Bearer ${userId}`,
      'Prefer': 'return=representation',
    },
  };
};

// Database operations
const db = {
  // Fetch data with RLS
  fetch: async (table, select = '*', eq = {}) => {
    try {
      let query = supabase.from(table).select(select);
      
      // Add equality conditions if provided
      Object.entries(eq).forEach(([column, value]) => {
        query = query.eq(column, value);
      });
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, `fetching from ${table}`);
    }
  },

  // Insert data with RLS
  insert: async (table, payload, userId) => {
    try {
      const { data, error } = await supabase
        .from(table)
        .insert(payload)
        .select()
        .match(withRLS(userId));
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, `inserting into ${table}`);
    }
  },

  // Update data with RLS
  update: async (table, id, updates, userId) => {
    try {
      const { data, error } = await supabase
        .from(table)
        .update(updates)
        .eq('id', id)
        .select()
        .match(withRLS(userId));
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, `updating ${table} with id ${id}`);
    }
  },

  // Delete data with RLS
  remove: async (table, id, userId) => {
    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
        .match(withRLS(userId));
      
      if (error) throw error;
      return true;
    } catch (error) {
      handleSupabaseError(error, `deleting from ${table} with id ${id}`);
    }
  },
};

// Authentication helpers
const auth = {
  // Sign up a new user
  signUp: async (email, password, userData = {}) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData
        }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, 'user signup');
    }
  },

  // Sign in a user
  signIn: async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, 'user signin');
    }
  },

  // Sign out the current user
  signOut: async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return true;
    } catch (error) {
      handleSupabaseError(error, 'user signout');
    }
  },

  // Get the current user session
  getSession: async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    } catch (error) {
      handleSupabaseError(error, 'getting user session');
    }
  },

  // Get the current user
  getUser: async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      handleSupabaseError(error, 'getting user');
    }
  },
};

// Storage helpers
const storage = {
  // Upload a file
  uploadFile: async (bucket, path, file, options = {}) => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, options);
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, `uploading file to ${bucket}/${path}`);
    }
  },

  // Get a public URL for a file
  getPublicUrl: (bucket, path) => {
    try {
      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);
      
      return data.publicUrl;
    } catch (error) {
      handleSupabaseError(error, `getting public URL for ${bucket}/${path}`);
    }
  },

  // Delete a file
  deleteFile: async (bucket, paths) => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .remove(paths);
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleSupabaseError(error, `deleting files from ${bucket}`);
    }
  },
};

module.exports = {
  supabase,        // Regular client with anon key
  supabaseAdmin,   // Admin client with service role key
  db,              // Database operations
  auth,            // Authentication helpers
  storage,         // Storage operations
  handleSupabaseError,
  withRLS,
};
