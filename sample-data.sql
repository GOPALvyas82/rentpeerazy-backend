-- Sample Data for RentPEasy
-- Run this if automatic seeding doesn't work

-- Clear existing data (optional)
-- TRUNCATE TABLE favorites, refresh_tokens, property_amenities, property_images, properties, users CASCADE;

-- Insert Users (passwords are hashed for: admin123, john123, sarah123, demo123)
INSERT INTO users (id, username, email, password, full_name, phone_number, role, enabled, created_at, updated_at)
VALUES
    (gen_random_uuid(), 'admin', 'admin@rentpeeasy.com', '$2a$10$N9qo8uLOickgx2ZMRZoMye/JDMYqKNUqHDKpT8/AJ7gP9P.QXdyKe', 'Admin User', '919876543210', 'ADMIN', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'john', 'john@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMye/JDMYqKNUqHDKpT8/AJ7gP9P.QXdyKe', 'John Doe', '919876543211', 'OWNER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'sarah', 'sarah@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMye/JDMYqKNUqHDKpT8/AJ7gP9P.QXdyKe', 'Sarah Smith', '919876543212', 'OWNER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'demo', 'demo@rentpeeasy.com', '$2a$10$N9qo8uLOickgx2ZMRZoMye/JDMYqKNUqHDKpT8/AJ7gP9P.QXdyKe', 'Demo User', '919876543213', 'USER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (username) DO NOTHING;

-- Insert Properties
DO $$
DECLARE
    john_id uuid;
    sarah_id uuid;
    prop_id1 uuid;
    prop_id2 uuid;
    prop_id3 uuid;
    prop_id4 uuid;
    prop_id5 uuid;
BEGIN
    -- Get user IDs
    SELECT id INTO john_id FROM users WHERE username = 'john';
    SELECT id INTO sarah_id FROM users WHERE username = 'sarah';

    -- Property 1: Luxury Apartment
    INSERT INTO properties (id, title, description, type, city, locality, price, price_unit, beds, baths, square_feet, is_featured, is_verified, owner_id, contact_number, status, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Luxury 3BHK Apartment in Koramangala', 'Spacious 3BHK apartment with modern amenities', 'APARTMENT', 'Bangalore', 'Koramangala', 35000, 'month', 3, 3, 1800, true, true, john_id, '919876543211', 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO prop_id1;

    INSERT INTO property_images (property_id, image_url) VALUES
    (prop_id1, 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800'),
    (prop_id1, 'https://images.unsplash.com/photo-1502672260066-6bc35f0af07e?w=800');

    INSERT INTO property_amenities (property_id, amenity) VALUES
    (prop_id1, 'Parking'), (prop_id1, 'Gym'), (prop_id1, 'Swimming Pool'), (prop_id1, '24/7 Security');

    -- Property 2: Cozy Flat
    INSERT INTO properties (id, title, description, type, city, locality, price, price_unit, beds, baths, square_feet, is_featured, is_verified, owner_id, contact_number, status, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Cozy 2BHK Flat in Indiranagar', 'Well-maintained 2BHK flat near metro', 'FLAT', 'Bangalore', 'Indiranagar', 28000, 'month', 2, 2, 1200, true, true, john_id, '919876543211', 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO prop_id2;

    INSERT INTO property_images (property_id, image_url) VALUES
    (prop_id2, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800');

    INSERT INTO property_amenities (property_id, amenity) VALUES
    (prop_id2, 'Parking'), (prop_id2, 'Security'), (prop_id2, 'Power Backup');

    -- Property 3: Premium PG
    INSERT INTO properties (id, title, description, type, city, locality, price, price_unit, beds, baths, square_feet, is_featured, is_verified, owner_id, contact_number, status, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Premium PG for Working Professionals', 'Fully furnished PG with food', 'PG', 'Bangalore', 'HSR Layout', 12000, 'month', 1, 1, 200, false, true, john_id, '919876543211', 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO prop_id3;

    INSERT INTO property_images (property_id, image_url) VALUES
    (prop_id3, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800');

    INSERT INTO property_amenities (property_id, amenity) VALUES
    (prop_id3, 'WiFi'), (prop_id3, 'Food'), (prop_id3, 'Laundry'), (prop_id3, 'AC');

    -- Property 4: Villa
    INSERT INTO properties (id, title, description, type, city, locality, price, price_unit, beds, baths, square_feet, is_featured, is_verified, owner_id, contact_number, status, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Spacious 4BHK Villa in Whitefield', 'Independent villa with garden', 'VILLA', 'Bangalore', 'Whitefield', 75000, 'month', 4, 4, 3000, true, true, sarah_id, '919876543212', 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO prop_id4;

    INSERT INTO property_images (property_id, image_url) VALUES
    (prop_id4, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800');

    INSERT INTO property_amenities (property_id, amenity) VALUES
    (prop_id4, 'Garden'), (prop_id4, 'Parking'), (prop_id4, 'Security');

    -- Property 5: Commercial
    INSERT INTO properties (id, title, description, type, city, locality, price, price_unit, beds, baths, square_feet, is_featured, is_verified, owner_id, contact_number, status, created_at, updated_at)
    VALUES (gen_random_uuid(), 'Commercial Space in MG Road', 'Prime commercial space', 'COMMERCIAL', 'Bangalore', 'MG Road', 150000, 'month', 0, 2, 2500, true, true, sarah_id, '919876543212', 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id INTO prop_id5;

    INSERT INTO property_images (property_id, image_url) VALUES
    (prop_id5, 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800');

    INSERT INTO property_amenities (property_id, amenity) VALUES
    (prop_id5, 'Parking'), (prop_id5, 'Elevator'), (prop_id5, '24/7 Security');

END $$;

-- Verify data
SELECT 'Users created:' as info, COUNT(*) as count FROM users;
SELECT 'Properties created:' as info, COUNT(*) as count FROM properties;
