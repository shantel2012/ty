import React, { useState, useEffect } from 'react';
import ParkingMap from './ParkingMap';
import LocationService from '../services/LocationService';

const MapDemo = () => {
  const [userLocation, setUserLocation] = useState(null);
  const [nearbySpaces, setNearbySpaces] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Get user's current location
  const getCurrentLocation = async () => {
    setIsLoading(true);
    try {
      const location = await LocationService.getCurrentLocation();
      setUserLocation(location);
      
      // Get nearby parking spaces
      const nearby = await LocationService.getNearbyParkingLots(
        location.latitude, 
        location.longitude, 
        10
      );
      setNearbySpaces(nearby);
      
      console.log('User location:', location);
      console.log('Nearby spaces:', nearby);
    } catch (error) {
      console.error('Location error:', error);
      alert(error.message);
    }
    setIsLoading(false);
  };

  // Set location to Mufakose for demo
  const setMufakoseLocation = async () => {
    const mufakoseCoords = { latitude: -17.8667, longitude: 30.9833 };
    setUserLocation(mufakoseCoords);
    
    // Get nearby parking spaces
    const nearby = await LocationService.getNearbyParkingLots(
      mufakoseCoords.latitude, 
      mufakoseCoords.longitude, 
      10
    );
    setNearbySpaces(nearby);
    
    console.log('Mufakose location set:', mufakoseCoords);
    console.log('Nearby spaces from Mufakose:', nearby);
  };

  // Handle parking space selection
  const handleParkingSpaceClick = (space) => {
    setSelectedLocation(space);
    
    // Show directions option
    if (userLocation) {
      const distance = LocationService.calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        space.latitude,
        space.longitude
      );
      
      const message = `Selected: ${space.name}\nLocation: ${space.location}\nDistance: ${distance.toFixed(2)} km\nPrice: $${space.price_per_hour}/hr\nAvailable: ${space.available_spaces}/${space.total_spaces}\n\nWould you like directions?`;
      
      if (confirm(message)) {
        // Open Google Maps with directions
        const googleMapsUrl = `https://www.google.com/maps/dir/${userLocation.latitude},${userLocation.longitude}/${space.latitude},${space.longitude}`;
        window.open(googleMapsUrl, '_blank');
      }
    } else {
      alert(`Selected: ${space.name}\nLocation: ${space.location}\nPrice: $${space.price_per_hour}/hr\nAvailable: ${space.available_spaces}/${space.total_spaces}`);
    }
  };

  // Load mock data on component mount
  useEffect(() => {
    const loadMockData = async () => {
      const mockSpaces = await LocationService.getAllParkingLots();
      setNearbySpaces(mockSpaces);
      console.log('Loaded mock parking spaces:', mockSpaces);
    };
    
    loadMockData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container-responsive py-6 sm:py-8 lg:py-12">
        <h1 className="text-responsive-lg font-bold mb-6 sm:mb-8">🗺️ Parking Map Demo</h1>
        
        {/* Location Controls */}
        <div className="card-responsive mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-semibold mb-4 sm:mb-6">Location Controls</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <button
              onClick={getCurrentLocation}
              disabled={isLoading}
              className="btn-responsive bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span className="hidden sm:inline">Getting Location...</span>
                  <span className="sm:hidden">Loading...</span>
                </>
              ) : (
                <>
                  <span>📍</span>
                  <span className="hidden sm:inline">Get My Location</span>
                  <span className="sm:hidden">My Location</span>
                </>
              )}
            </button>
            
            <button
              onClick={setMufakoseLocation}
              className="btn-responsive bg-green-600 text-white hover:bg-green-700 flex items-center justify-center gap-2"
            >
              <span>🏪</span>
              <span className="hidden sm:inline">Set to Mufakose</span>
              <span className="sm:hidden">Mufakose</span>
            </button>
            
            <button
              onClick={() => {
                setUserLocation({ latitude: -17.8216, longitude: 31.0492 });
                LocationService.getNearbyParkingLots(-17.8216, 31.0492, 10).then(setNearbySpaces);
              }}
              className="btn-responsive bg-purple-600 text-white hover:bg-purple-700 flex items-center justify-center gap-2 sm:col-span-2 lg:col-span-1"
            >
              <span>🏢</span>
              <span className="hidden sm:inline">Set to Harare CBD</span>
              <span className="sm:hidden">Harare CBD</span>
            </button>
          </div>
        </div>

        {/* Location Status */}
        {userLocation && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            <h3 className="font-semibold text-sm sm:text-base">📍 Current Location</h3>
            <p className="text-xs sm:text-sm">
              Latitude: {userLocation.latitude.toFixed(4)}, Longitude: {userLocation.longitude.toFixed(4)}
            </p>
            <p className="text-xs sm:text-sm">Found {nearbySpaces.length} nearby parking spaces</p>
          </div>
        )}

        {/* Selected Space Info */}
        {selectedLocation && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-blue-100 border border-blue-400 text-blue-700 rounded-lg">
            <h3 className="font-semibold text-sm sm:text-base">🚗 Selected Parking Space</h3>
            <p className="text-sm sm:text-base"><strong>{selectedLocation.name}</strong></p>
            <p className="text-xs sm:text-sm">{selectedLocation.location}</p>
            <p className="text-xs sm:text-sm">Price: ${selectedLocation.price_per_hour}/hr</p>
            <p className="text-xs sm:text-sm">Available: {selectedLocation.available_spaces}/{selectedLocation.total_spaces}</p>
            {userLocation && selectedLocation.distance_km && (
              <p className="text-xs sm:text-sm">Distance: {selectedLocation.distance_km.toFixed(2)} km away</p>
            )}
          </div>
        )}

        {/* Map */}
        <div className="mb-6 sm:mb-8">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <ParkingMap
              userLocation={userLocation}
              parkingSpaces={nearbySpaces}
              onLocationFound={setUserLocation}
              onParkingSpaceClick={handleParkingSpaceClick}
              height="400px"
              showUserLocation={!!userLocation}
            />
          </div>
        </div>

        {/* Nearby Spaces List */}
        {nearbySpaces.length > 0 && (
          <div className="mt-6 sm:mt-8">
            <h2 className="text-responsive-md font-semibold mb-4 sm:mb-6">Nearby Parking Spaces</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {nearbySpaces.map((space) => (
                <div
                  key={space.id}
                  className="bg-white border rounded-lg p-4 sm:p-6 hover:shadow-lg transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
                  onClick={() => handleParkingSpaceClick(space)}
                >
                  <h3 className="font-bold text-base sm:text-lg mb-2">{space.name}</h3>
                  <p className="text-gray-600 text-xs sm:text-sm mb-3 line-clamp-2">{space.location}</p>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-green-600 font-semibold text-sm sm:text-base">
                      ${space.price_per_hour}/hr
                    </span>
                    <span className="text-xs sm:text-sm text-gray-500">
                      {space.available_spaces}/{space.total_spaces} available
                    </span>
                  </div>
                  {userLocation && space.distance_km && (
                    <p className="text-blue-600 text-xs sm:text-sm">
                      📍 {space.distance_km.toFixed(2)} km away
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="mt-8 sm:mt-12 p-4 sm:p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h3 className="font-semibold text-yellow-800 mb-3 sm:mb-4 text-sm sm:text-base">How to Use:</h3>
          <ol className="list-decimal list-inside text-yellow-700 space-y-2 sm:space-y-3 text-xs sm:text-sm">
            <li>Click "Get My Location" to use your actual GPS coordinates</li>
            <li>Or click "Set to Mufakose" to simulate being in Mufakose</li>
            <li>The map will show nearby parking spaces with different colors:
              <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                <li>🟢 Green: Available spaces</li>
                <li>🟡 Yellow: Nearly full</li>
                <li>🔴 Red: Full</li>
                <li>🔵 Blue: Your location</li>
              </ul>
            </li>
            <li>Click on any parking marker to see details and get directions</li>
            <li>The "Get Directions" button will open Google Maps with turn-by-turn directions</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default MapDemo;