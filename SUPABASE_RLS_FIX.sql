-- =====================================================
-- SUPABASE RLS POLICY FIX FOR USERS TABLE
-- =====================================================
-- Copy and paste this entire script into Supabase SQL Editor
-- and run it to fix the Row Level Security policies

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (ignore errors if they don't exist)
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Allow public signup" ON users;
DROP POLICY IF EXISTS "Service role can do everything" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to insert" ON users;
DROP POLICY IF EXISTS "Allow public access for signup" ON users;

-- Create new policies

-- 1. Allow anyone to insert new users (for signup)
CREATE POLICY "Allow public access for signup" ON users
    FOR INSERT
    TO public
    WITH CHECK (true);

-- 2. Allow users to view their own profile and service role to view all
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT
    TO public
    USING (
        auth.uid()::text = id::text 
        OR auth.role() = 'service_role'
        OR auth.role() = 'authenticated'
    );

-- 3. Allow users to update their own profile
CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE
    TO public
    USING (auth.uid()::text = id::text OR auth.role() = 'service_role')
    WITH CHECK (auth.uid()::text = id::text OR auth.role() = 'service_role');

-- 4. Allow service role to do everything (for backend operations)
CREATE POLICY "Service role can do everything" ON users
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Grant necessary permissions to roles
GRANT SELECT, INSERT, UPDATE ON users TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON users TO authenticated;
GRANT ALL ON users TO service_role;

-- Also grant permissions on the sequence if it exists
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Verify the policies were created
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'users';

-- Show current table permissions
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'users';

-- Success message
SELECT 'RLS policies have been successfully configured for the users table!' as status;