const { supabase } = require('../supabase');
const jwt = require('jsonwebtoken');

/**
 * Creates a test user in the database
 * @param {Object} userData - User data
 * @returns {Promise<Object>} Created user data
 */
const createTestUser = async (userData) => {
  const { email, password, role = 'user' } = userData;
  
  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  
  if (authError) {
    console.error('Error creating test user (auth):', authError);
    throw authError;
  }
  
  const userId = authData.user.id;
  
  // Create user profile
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .insert([
      {
        id: userId,
        email,
        full_name: 'Test User',
        role,
        phone_number: '+1234567890',
      },
    ])
    .select()
    .single();
  
  if (profileError) {
    console.error('Error creating test user (profile):', profileError);
    await supabase.auth.admin.deleteUser(userId);
    throw profileError;
  }
  
  return { ...authData.user, ...profileData };
};

/**
 * Gets an auth token for a test user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<string>} JWT token
 */
const getAuthToken = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) {
    console.error('Error getting auth token:', error);
    throw error;
  }
  
  return data.session.access_token;
};

/**
 * Creates a test parking lot
 * @param {Object} parkingLotData - Parking lot data
 * @param {string} ownerId - Owner user ID
 * @returns {Promise<Object>} Created parking lot data
 */
const createTestParkingLot = async (parkingLotData, ownerId) => {
  const defaultData = {
    name: 'Test Parking Lot',
    location: '123 Test St',
    total_spaces: 50,
    available_spaces: 50,
    price_per_hour: 5.50,
    is_24_hours: true,
    is_active: true,
    owner_id: ownerId,
    features: ['covered', 'security'],
  };
  
  const parkingLot = { ...defaultData, ...parkingLotData };
  
  const { data, error } = await supabase
    .from('parking_lots')
    .insert([parkingLot])
    .select()
    .single();
  
  if (error) {
    console.error('Error creating test parking lot:', error);
    throw error;
  }
  
  return data;
};

/**
 * Cleans up test data
 * @param {string} userId - User ID to clean up
 * @param {string} parkingLotId - Parking lot ID to clean up
 */
const cleanupTestData = async (userId, parkingLotId) => {
  if (parkingLotId) {
    await supabase
      .from('parking_lots')
      .delete()
      .eq('id', parkingLotId);
  }
  
  if (userId) {
    await supabase.auth.admin.deleteUser(userId);
    await supabase
      .from('profiles')
      .delete()
      .eq('id', userId);
  }
};

module.exports = {
  createTestUser,
  getAuthToken,
  createTestParkingLot,
  cleanupTestData,
};
