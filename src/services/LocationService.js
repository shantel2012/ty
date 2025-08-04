import { supabase } from '../supabaseClient';

class LocationService {
  // Get user's current location using browser geolocation API
  static async getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          let errorMessage = 'Unable to get your location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  // Calculate distance between two points using Haversine formula
  static calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in kilometers
    return distance;
  }

  static deg2rad(deg) {
    return deg * (Math.PI / 180);
  }

  // Format distance for display
  static formatDistance(distance) {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    }
    return `${distance.toFixed(1)}km`;
  }

  // Get all parking lots from database
  static async getAllParkingLots() {
    try {
      const { data, error } = await supabase
        .from('parking_lots')
        .select(`
          id,
          name,
          location,
          latitude,
          longitude,
          price_per_hour,
          total_spaces,
          available_spaces,
          is_active,
          created_at
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching parking lots:', error);
        // Return mock data if database fails
        return this.getMockParkingLots();
      }

      return data || [];
    } catch (error) {
      console.error('Database connection error:', error);
      // Return mock data if database fails
      return this.getMockParkingLots();
    }
  }

  // Get nearby parking lots within specified radius
  static async getNearbyParkingLots(userLat, userLng, radiusKm = 10) {
    try {
      const allLots = await this.getAllParkingLots();
      
      const nearbyLots = allLots
        .map(lot => {
          if (lot.latitude && lot.longitude) {
            const distance = this.calculateDistance(
              userLat, 
              userLng, 
              lot.latitude, 
              lot.longitude
            );
            return {
              ...lot,
              distance_km: distance
            };
          }
          return null;
        })
        .filter(lot => lot && lot.distance_km <= radiusKm)
        .sort((a, b) => a.distance_km - b.distance_km);

      return nearbyLots;
    } catch (error) {
      console.error('Error getting nearby parking lots:', error);
      return [];
    }
  }

  // Search parking lots by query and location
  static searchParkingLots(query = '', userLocation = null) {
    const mockData = this.getMockParkingLots();
    
    let filteredData = mockData;

    // Filter by search query
    if (query.trim()) {
      const searchTerm = query.toLowerCase();
      filteredData = filteredData.filter(lot =>
        lot.name.toLowerCase().includes(searchTerm) ||
        lot.location.toLowerCase().includes(searchTerm)
      );
    }

    // Add distance if user location is available
    if (userLocation && userLocation.latitude && userLocation.longitude) {
      filteredData = filteredData.map(lot => ({
        ...lot,
        distance_km: this.calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          lot.latitude,
          lot.longitude
        )
      })).sort((a, b) => a.distance_km - b.distance_km);
    }

    return filteredData;
  }

  // Get Zimbabwe location suggestions
  static getZimbabweLocationSuggestions() {
    return [
      { name: 'Harare CBD', latitude: -17.8216, longitude: 31.0492 },
      { name: 'Mufakose', latitude: -17.8667, longitude: 30.9833 },
      { name: 'Avondale', latitude: -17.8047, longitude: 31.0669 },
      { name: 'Borrowdale', latitude: -17.7833, longitude: 31.0833 },
      { name: 'Eastlea', latitude: -17.8333, longitude: 31.0833 },
      { name: 'Highlands', latitude: -17.7833, longitude: 31.0500 },
      { name: 'Mount Pleasant', latitude: -17.7833, longitude: 31.0667 },
      { name: 'Newlands', latitude: -17.8000, longitude: 31.0833 },
      { name: 'Waterfalls', latitude: -17.9000, longitude: 31.0167 },
      { name: 'Chitungwiza', latitude: -18.0167, longitude: 31.0833 },
      { name: 'Epworth', latitude: -17.8833, longitude: 31.1500 },
      { name: 'Glen View', latitude: -17.8833, longitude: 30.9500 }
    ];
  }

  // Mock parking lots data for development/fallback
  static getMockParkingLots() {
    return [
      {
        id: 1,
        name: 'Harare CBD Central Parking',
        location: 'Corner First Street & Nelson Mandela Avenue, Harare',
        latitude: -17.8216,
        longitude: 31.0492,
        price_per_hour: 2.50,
        total_spaces: 150,
        available_spaces: 45,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        name: 'Mufakose Shopping Center',
        location: 'Mufakose Shopping Center, Harare',
        latitude: -17.8667,
        longitude: 30.9833,
        price_per_hour: 1.50,
        total_spaces: 80,
        available_spaces: 22,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 3,
        name: 'Avondale Shopping Centre',
        location: 'Avondale Shopping Centre, Harare',
        latitude: -17.8047,
        longitude: 31.0669,
        price_per_hour: 2.00,
        total_spaces: 120,
        available_spaces: 67,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 4,
        name: 'Borrowdale Village Mall',
        location: 'Borrowdale Village Mall, Harare',
        latitude: -17.7833,
        longitude: 31.0833,
        price_per_hour: 3.00,
        total_spaces: 200,
        available_spaces: 89,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 5,
        name: 'Eastgate Mall Parking',
        location: 'Eastgate Mall, Harare',
        latitude: -17.8333,
        longitude: 31.0833,
        price_per_hour: 2.75,
        total_spaces: 180,
        available_spaces: 34,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 6,
        name: 'Highlands Sports Club',
        location: 'Highlands Sports Club, Harare',
        latitude: -17.7833,
        longitude: 31.0500,
        price_per_hour: 1.75,
        total_spaces: 60,
        available_spaces: 18,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 7,
        name: 'Mount Pleasant Shopping Center',
        location: 'Mount Pleasant Shopping Center, Harare',
        latitude: -17.7833,
        longitude: 31.0667,
        price_per_hour: 2.25,
        total_spaces: 90,
        available_spaces: 41,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 8,
        name: 'Newlands Shopping Centre',
        location: 'Newlands Shopping Centre, Harare',
        latitude: -17.8000,
        longitude: 31.0833,
        price_per_hour: 2.50,
        total_spaces: 110,
        available_spaces: 56,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 9,
        name: 'Waterfalls Market Parking',
        location: 'Waterfalls Market, Harare',
        latitude: -17.9000,
        longitude: 31.0167,
        price_per_hour: 1.25,
        total_spaces: 70,
        available_spaces: 28,
        is_active: true,
        created_at: new Date().toISOString()
      },
      {
        id: 10,
        name: 'Chitungwiza Town Centre',
        location: 'Chitungwiza Town Centre',
        latitude: -18.0167,
        longitude: 31.0833,
        price_per_hour: 1.00,
        total_spaces: 100,
        available_spaces: 73,
        is_active: true,
        created_at: new Date().toISOString()
      }
    ];
  }
}

export default LocationService;