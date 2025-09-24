-- Add contact_number column to bookings table
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS contact_number TEXT;

-- Update existing rows with a default value if needed
-- UPDATE bookings SET contact_number = 'default@example.com' WHERE contact_number IS NULL;
