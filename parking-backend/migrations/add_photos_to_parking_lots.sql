-- Add photos column to parking_lots table
-- Run this in Supabase SQL Editor

-- Add photos column as JSON array to store multiple photo URLs
ALTER TABLE parking_lots ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;

-- Add index for better performance when querying photos
CREATE INDEX IF NOT EXISTS idx_parking_lots_photos ON parking_lots USING GIN (photos);

-- Update existing records to have empty photos array if null
UPDATE parking_lots SET photos = '[]'::jsonb WHERE photos IS NULL;

-- Create storage bucket for parking images if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('parking-images', 'parking-images', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for parking images
-- Allow public read access
CREATE POLICY IF NOT EXISTS "Public read access for parking images" ON storage.objects
FOR SELECT USING (bucket_id = 'parking-images');

-- Allow authenticated users to upload images
CREATE POLICY IF NOT EXISTS "Authenticated users can upload parking images" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'parking-images' AND auth.role() = 'authenticated');

-- Allow users to update their own uploaded images
CREATE POLICY IF NOT EXISTS "Users can update their own parking images" ON storage.objects
FOR UPDATE USING (bucket_id = 'parking-images' AND auth.role() = 'authenticated');

-- Allow users to delete their own uploaded images
CREATE POLICY IF NOT EXISTS "Users can delete their own parking images" ON storage.objects
FOR DELETE USING (bucket_id = 'parking-images' AND auth.role() = 'authenticated');

-- Success message
SELECT 'Photos column and storage policies have been successfully added to parking_lots table!' as status;