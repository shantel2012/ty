-- Fix Row Level Security policies for users table
-- This allows public signup while maintaining security

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Allow public signup" ON users;

-- Allow anyone to insert new users (for signup)
CREATE POLICY "Allow public signup" ON users
    FOR INSERT
    WITH CHECK (true);

-- Allow users to view their own profile
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT
    USING (auth.uid()::text = id::text OR auth.role() = 'service_role');

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE
    USING (auth.uid()::text = id::text OR auth.role() = 'service_role')
    WITH CHECK (auth.uid()::text = id::text OR auth.role() = 'service_role');

-- Allow service role to do everything (for backend operations)
CREATE POLICY "Service role can do everything" ON users
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON users TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON users TO authenticated;
GRANT ALL ON users TO service_role;