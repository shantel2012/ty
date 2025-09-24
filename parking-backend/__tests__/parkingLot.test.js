const request = require('supertest');
const app = require('../app');
const { supabase } = require('../supabase');
const { createTestUser, getAuthToken } = require('./testUtils');

describe('Parking Lot API', () => {
  let testUser;
  let authToken;
  let testParkingLot;

  beforeAll(async () => {
    // Create a test user and get auth token
    testUser = await createTestUser({
      email: 'testowner@example.com',
      password: 'testpass123',
      role: 'owner'
    });
    authToken = await getAuthToken('testowner@example.com', 'testpass123');
  });

  afterAll(async () => {
    // Clean up test data
    if (testParkingLot?.id) {
      await supabase
        .from('parking_lots')
        .delete()
        .eq('id', testParkingLot.id);
    }
    
    if (testUser?.id) {
      await supabase.auth.admin.deleteUser(testUser.id);
      await supabase
        .from('profiles')
        .delete()
        .eq('id', testUser.id);
    }
  });

  describe('POST /api/parking-lots', () => {
    it('should create a new parking lot', async () => {
      const parkingLotData = {
        name: 'Test Parking Lot',
        location: '123 Test St, Test City',
        description: 'A test parking lot',
        total_spaces: 50,
        price_per_hour: 5.50,
        is_24_hours: true,
        features: ['covered', 'security']
      };

      const res = await request(app)
        .post('/api/parking-lots')
        .set('Authorization', `Bearer ${authToken}`)
        .send(parkingLotData);

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('parkingLot');
      expect(res.body.parkingLot.name).toBe(parkingLotData.name);
      expect(res.body.parkingLot.owner_id).toBe(testUser.id);
      
      // Save for other tests
      testParkingLot = res.body.parkingLot;
    });

    it('should return 400 for invalid data', async () => {
      const res = await request(app)
        .post('/api/parking-lots')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Invalid Parking Lot',
          // Missing required fields
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/parking-lots', () => {
    it('should get all parking lots', async () => {
      const res = await request(app)
        .get('/api/parking-lots')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.parkingLots)).toBe(true);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('limit');
      expect(res.body).toHaveProperty('offset');
    });

    it('should filter parking lots by location', async () => {
      const res = await request(app)
        .get('/api/parking-lots?location=Test')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.parkingLots.some(lot => lot.id === testParkingLot.id)).toBe(true);
    });
  });

  describe('GET /api/parking-lots/:id', () => {
    it('should get a single parking lot by ID', async () => {
      const res = await request(app)
        .get(`/api/parking-lots/${testParkingLot.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(testParkingLot.id);
      expect(res.body.name).toBe(testParkingLot.name);
    });

    it('should return 404 for non-existent parking lot', async () => {
      const res = await request(app)
        .get('/api/parking-lots/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/parking-lots/:id', () => {
    it('should update a parking lot', async () => {
      const updates = {
        name: 'Updated Test Parking',
        price_per_hour: 6.00
      };

      const res = await request(app)
        .put(`/api/parking-lots/${testParkingLot.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updates);

      expect(res.statusCode).toBe(200);
      expect(res.body.parkingLot.name).toBe(updates.name);
      expect(parseFloat(res.body.parkingLot.price_per_hour)).toBe(updates.price_per_hour);
      
      // Update local test data
      testParkingLot = res.body.parkingLot;
    });
  });

  describe('GET /api/parking-lots/:id/stats', () => {
    it('should get parking lot statistics', async () => {
      const res = await request(app)
        .get(`/api/parking-lots/${testParkingLot.id}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('parkingLot');
      expect(res.body).toHaveProperty('bookingStats');
      expect(res.body.bookingStats).toHaveProperty('totalBookings');
      expect(res.body.bookingStats).toHaveProperty('totalRevenue');
    });
  });

  describe('DELETE /api/parking-lots/:id', () => {
    it('should deactivate a parking lot', async () => {
      const res = await request(app)
        .delete(`/api/parking-lots/${testParkingLot.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toContain('deactivated');
      expect(res.body.parkingLot.is_active).toBe(false);
    });
  });
});
