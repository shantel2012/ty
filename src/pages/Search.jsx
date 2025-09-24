import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import ParkingMap from "../components/ParkingMap";
import LocationService from "../services/LocationService";
import api from "../services/api";
import { Search as SearchIcon, MapPin, Filter, Star } from "lucide-react";

const SearchListingPage = () => {
  const [parkingLots, setParkingLots] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [viewMap, setViewMap] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Real parking lot images from Unsplash
  const parkingLotImages = {
    // Shopping mall/covered parking
    covered: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Multi-level parking garage
    garage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Underground parking
    underground: "https://images.unsplash.com/photo-1525107239900-3d0f4ca2d0c1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Outdoor/open parking
    outdoor: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Premium/luxury parking
    luxury: "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Street level parking
    street: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    // Default fallback
    default: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
  };

  // Function to get appropriate image based on parking lot features
  const getParkingLotImage = (parkingLot) => {
    if (parkingLot.image) return parkingLot.image;
    if (parkingLot.photos && parkingLot.photos.length > 0) return parkingLot.photos[0];
    
    const features = parkingLot.features || [];
    const name = parkingLot.name?.toLowerCase() || '';
    const location = parkingLot.location?.toLowerCase() || '';
    
    // Determine image based on features and context
    if (features.includes('valet_parking') || features.includes('luxury_shopping') || name.includes('borrowdale')) {
      return parkingLotImages.luxury;
    } else if (features.includes('covered') || features.includes('shopping_mall_access')) {
      return parkingLotImages.covered;
    } else if (features.includes('underground') || name.includes('underground')) {
      return parkingLotImages.underground;
    } else if (features.includes('outdoor') || features.includes('event_parking')) {
      return parkingLotImages.outdoor;
    } else if (name.includes('garage') || location.includes('garage')) {
      return parkingLotImages.garage;
    } else if (location.includes('street') || features.includes('street_parking')) {
      return parkingLotImages.street;
    } else {
      return parkingLotImages.default;
    }
  };
  
  // New state for enhanced functionality
  const [userLocation, setUserLocation] = useState(null);
  const [nearbySpaces, setNearbySpaces] = useState([]);
  const [searchRadius, setSearchRadius] = useState(10);
  const [locationError, setLocationError] = useState(null);
  const [sortBy, setSortBy] = useState('distance'); // distance, price, rating, availability
  const [showFilters, setShowFilters] = useState(false);

  // Enhanced fetch function with real and mock data
  const fetchParkingLots = async (
    query = "",
    locationQuery = "",
    priceMin = "",
    priceMax = ""
  ) => {
    console.log("fetchParkingLots called with:", { query, locationQuery, priceMin, priceMax });
    setLoading(true);
    setError(null);
    
    try {
      // First try to get from backend API
      let dbData = null;
      let error = null;

      try {
        console.log("Trying backend API...");
        dbData = await api.getParkingLots();
        
        // Apply client-side filtering since backend doesn't support search params yet
        if (dbData && Array.isArray(dbData)) {
          if (query.trim()) {
            dbData = dbData.filter(lot => 
              lot.name?.toLowerCase().includes(query.toLowerCase())
            );
          }
          if (locationQuery.trim()) {
            dbData = dbData.filter(lot => 
              lot.location?.toLowerCase().includes(locationQuery.toLowerCase())
            );
          }
          if (priceMin) {
            dbData = dbData.filter(lot => lot.price_per_hour >= Number(priceMin));
          }
          if (priceMax) {
            dbData = dbData.filter(lot => lot.price_per_hour <= Number(priceMax));
          }
        }
        
        console.log("Backend API successful, filtered data:", dbData);
      } catch (apiError) {
        console.log("Backend API failed, trying Supabase...");
        
        // Fallback to Supabase
        let supabaseQuery = supabase.from("parking_lots").select(`
          id,
          name,
          location,
          latitude,
          longitude,
          price_per_hour,
          total_spaces,
          available_spaces,
          is_active,
          created_at,
          image
        `).eq('is_active', true);

        if (query.trim() !== "") {
          supabaseQuery = supabaseQuery.ilike("name", `%${query}%`);
        }

        if (locationQuery.trim() !== "") {
          supabaseQuery = supabaseQuery.ilike("location", `%${locationQuery}%`);
        }

        if (priceMin) {
          supabaseQuery = supabaseQuery.gte("price_per_hour", Number(priceMin));
        }

        if (priceMax) {
          supabaseQuery = supabaseQuery.lte("price_per_hour", Number(priceMax));
        }

        console.log("Executing Supabase query...");
        const supabaseResult = await supabaseQuery;
        dbData = supabaseResult.data;
        error = supabaseResult.error;
      }
      
      if (error) {
        console.error("Supabase error:", error);
        // Fallback to mock data
        console.log("Using mock data as fallback");
        const mockData = LocationService.searchParkingLots(query || locationQuery, userLocation);
        const filteredMockData = applyFilters(mockData, priceMin, priceMax);
        setParkingLots(filteredMockData);
        setNearbySpaces(filteredMockData);
      } else {
        console.log("Query successful, data received:", dbData);
        let resultData = dbData || [];
        
        // If no database results, supplement with mock data
        if (resultData.length === 0) {
          console.log("No database results, using mock data");
          const mockData = LocationService.searchParkingLots(query || locationQuery, userLocation);
          resultData = applyFilters(mockData, priceMin, priceMax);
        }
        
        // Add distance calculations if user location is available
        if (userLocation && resultData.length > 0) {
          resultData = resultData.map(lot => ({
            ...lot,
            distance_km: LocationService.calculateDistance(
              userLocation.latitude,
              userLocation.longitude,
              lot.latitude || -17.8216,
              lot.longitude || 31.0492
            )
          }));
        }
        
        // Sort results
        resultData = sortResults(resultData);
        
        setParkingLots(resultData);
        setNearbySpaces(resultData);
      }
    } catch (error) {
      console.error("Error fetching parking lots:", error.message);
      setError(error.message);
      
      // Final fallback to mock data
      const mockData = LocationService.searchParkingLots(query || locationQuery, userLocation);
      const filteredMockData = applyFilters(mockData, priceMin, priceMax);
      setParkingLots(filteredMockData);
      setNearbySpaces(filteredMockData);
    } finally {
      setLoading(false);
    }
  };

  // Apply price filters to data
  const applyFilters = (data, minPrice, maxPrice) => {
    return data.filter(lot => {
      const price = lot.price_per_hour || lot.price || 0;
      if (minPrice && price < Number(minPrice)) return false;
      if (maxPrice && price > Number(maxPrice)) return false;
      return true;
    });
  };

  // Sort results based on selected criteria
  const sortResults = (data) => {
    return [...data].sort((a, b) => {
      switch (sortBy) {
        case 'distance':
          if (!a.distance_km || !b.distance_km) return 0;
          return a.distance_km - b.distance_km;
        case 'price':
          const priceA = a.price_per_hour || a.price || 0;
          const priceB = b.price_per_hour || b.price || 0;
          return priceA - priceB;
        case 'rating':
          const ratingA = a.rating || 0;
          const ratingB = b.rating || 0;
          return ratingB - ratingA;
        case 'availability':
          const availA = a.available_spaces || 0;
          const availB = b.available_spaces || 0;
          return availB - availA;
        default:
          return 0;
      }
    });
  };

  // Get user location and load initial data
  useEffect(() => {
    const initializeSearch = async () => {
      console.log("Component mounted, initializing search...");
      
      // Try to get user location
      try {
        const location = await LocationService.getCurrentLocation();
        setUserLocation(location);
        setLocationError(null);
        console.log("User location detected:", location);
        
        // Get nearby parking spaces
        const nearby = await LocationService.getNearbyParkingLots(
          location.latitude, 
          location.longitude, 
          searchRadius
        );
        setNearbySpaces(nearby);
        setParkingLots(nearby);
      } catch (error) {
        console.error("Location error:", error);
        setLocationError(error.message);
        
        // Load all available parking spaces if location fails
        fetchParkingLots();
      }
    };

    initializeSearch();
  }, []);

  // Update results when sort criteria changes
  useEffect(() => {
    if (parkingLots.length > 0) {
      const sorted = sortResults(parkingLots);
      setParkingLots(sorted);
    }
  }, [sortBy]);

  // Handle location found from map
  const handleLocationFound = async (location) => {
    setUserLocation(location);
    setLocationError(null);
    
    try {
      const nearby = await LocationService.getNearbyParkingLots(
        location.latitude, 
        location.longitude, 
        searchRadius
      );
      setNearbySpaces(nearby);
      
      // If no current search, show nearby results
      if (!searchQuery && !location) {
        setParkingLots(nearby);
      }
    } catch (error) {
      console.error("Error fetching nearby spaces:", error);
    }
  };

  // Handle parking space click
  const handleParkingSpaceClick = (space) => {
    console.log("Parking space selected:", space);
    
    if (userLocation) {
      const distance = space.distance_km || LocationService.calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        space.latitude,
        space.longitude
      );
      
      const message = `${space.name}\n📍 ${space.location}\n💰 $${space.price_per_hour || space.price}/hr\n🚗 ${space.available_spaces}/${space.total_spaces} available\n📏 ${distance.toFixed(2)} km away\n\nGet directions?`;
      
      if (confirm(message)) {
        const googleMapsUrl = `https://www.google.com/maps/dir/${userLocation.latitude},${userLocation.longitude}/${space.latitude},${space.longitude}`;
        window.open(googleMapsUrl, '_blank');
      }
    } else {
      alert(`${space.name}\n📍 ${space.location}\n💰 $${space.price_per_hour || space.price}/hr\n🚗 ${space.available_spaces}/${space.total_spaces} available`);
    }
  };

  // Enhanced handlers
  const handleSearch = (e) => {
    e.preventDefault();
    console.log("Search button clicked!");
    console.log("Search parameters:", { searchQuery, location, priceMin, priceMax });
    fetchParkingLots(searchQuery, location, priceMin, priceMax);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setLocation("");
    setPriceMin("");
    setPriceMax("");
    setSortBy('distance');
    
    // Show nearby spaces if user location is available, otherwise show all
    if (userLocation) {
      LocationService.getNearbyParkingLots(
        userLocation.latitude, 
        userLocation.longitude, 
        searchRadius
      ).then(nearby => {
        setParkingLots(nearby);
        setNearbySpaces(nearby);
      });
    } else {
      fetchParkingLots();
    }
  };

  const handleQuickLocationSearch = (locationName, coordinates) => {
    setLocation(locationName);
    setUserLocation({
      latitude: coordinates[0],
      longitude: coordinates[1]
    });
    
    // Search for parking in that area
    LocationService.getNearbyParkingLots(
      coordinates[0], 
      coordinates[1], 
      searchRadius
    ).then(nearby => {
      setParkingLots(nearby);
      setNearbySpaces(nearby);
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container-responsive py-6 sm:py-8 lg:py-12">
        <div className="card-responsive">
          <div className="content-spacing">
            <h1 className="text-responsive-lg font-bold mb-2 sm:mb-4">🔍 Find Parking Spaces</h1>
            <p className="text-gray-600 text-sm sm:text-base">Discover available parking spaces near you in Zimbabwe</p>
          </div>

          {/* Location Status */}
          {locationError && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-3 py-2 sm:px-4 sm:py-3 rounded mb-4 sm:mb-6">
              <p className="font-semibold text-sm sm:text-base">📍 Location Access:</p>
              <p className="text-sm sm:text-base">{locationError}</p>
              <p className="text-xs sm:text-sm mt-1">You can still search for parking, but location-based features will be limited.</p>
            </div>
          )}

          {userLocation && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-3 py-2 sm:px-4 sm:py-3 rounded mb-4 sm:mb-6">
              <p className="font-semibold text-sm sm:text-base">📍 Your Location Detected</p>
              <p className="text-xs sm:text-sm">
                Latitude: {userLocation.latitude.toFixed(4)}, Longitude: {userLocation.longitude.toFixed(4)}
                {nearbySpaces.length > 0 && ` • Found ${nearbySpaces.length} nearby parking spaces`}
              </p>
            </div>
          )}

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mb-4 sm:mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name..."
                  className="input-responsive pl-10"
                />
              </div>
              
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location (e.g., Mufakose)"
                  className="input-responsive pl-10"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-responsive"
              >
                <option value="distance">Sort by Distance</option>
                <option value="price">Sort by Price</option>
                <option value="rating">Sort by Rating</option>
                <option value="availability">Sort by Availability</option>
              </select>

              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="btn-responsive border border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
              >
                <Filter className="h-4 w-4" />
                <span className="hidden sm:inline">Filters</span>
                <span className="sm:hidden">Filter</span>
              </button>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-50 rounded-lg mb-4">
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Min Price ($/hr)</label>
                  <input
                    type="number"
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value)}
                    placeholder="0"
                    min="0"
                    step="0.5"
                    className="input-responsive"
                  />
                </div>
                
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Max Price ($/hr)</label>
                  <input
                    type="number"
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value)}
                    placeholder="10"
                    min="0"
                    step="0.5"
                    className="input-responsive"
                  />
                </div>

                {userLocation && (
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                      Search Radius: {searchRadius} km
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={searchRadius}
                      onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>1 km</span>
                      <span>50 km</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-responsive bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 order-1"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span className="hidden sm:inline">Searching...</span>
                    <span className="sm:hidden">...</span>
                  </>
                ) : (
                  <>
                    <SearchIcon className="h-4 w-4" />
                    <span>Search</span>
                  </>
                )}
              </button>
              
              <button
                type="button"
                onClick={handleClearFilters}
                className="btn-responsive bg-gray-500 text-white hover:bg-gray-600 order-3 sm:order-2"
              >
                <span className="hidden sm:inline">Clear All</span>
                <span className="sm:hidden">Clear</span>
              </button>
              
              <button
                type="button"
                onClick={() => setViewMap(!viewMap)}
                className={`btn-responsive transition-colors order-2 sm:order-3 ${
                  viewMap 
                    ? 'bg-green-600 text-white hover:bg-green-700' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {viewMap ? (
                  <>
                    <span className="hidden sm:inline">📋 List View</span>
                    <span className="sm:hidden">📋 List</span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">🗺️ Map View</span>
                    <span className="sm:hidden">🗺️ Map</span>
                  </>
                )}
              </button>
            </div>
          </form>

      {/* Quick Location Buttons */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">🏙️ Popular Areas</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {LocationService.getZimbabweLocationSuggestions().slice(0, 6).map((loc) => (
            <button
              key={loc.name}
              onClick={() => handleQuickLocationSearch(loc.name, loc.coordinates)}
              className="text-left p-3 text-sm bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 hover:border-blue-300 transition-colors"
            >
              📍 {loc.name}
            </button>
          ))}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
          <p className="font-semibold">❌ Error</p>
          <p>{error}</p>
        </div>
      )}

      {/* Results Summary */}
      {!loading && parkingLots.length > 0 && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-blue-800">
            Found <strong>{parkingLots.length}</strong> parking spaces
            {userLocation && nearbySpaces.length > 0 && ` within ${searchRadius} km of your location`}
          </p>
        </div>
      )}

      {/* Loading Display */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-3 text-blue-600">Searching for parking spaces...</span>
        </div>
      )}

      {/* Results Section */}
      {!loading && (
        <>
          {viewMap ? (
            <div className="mb-8">
              <ParkingMap
                userLocation={userLocation}
                parkingSpaces={parkingLots}
                onLocationFound={handleLocationFound}
                onParkingSpaceClick={handleParkingSpaceClick}
                height="600px"
                showUserLocation={!!userLocation}
              />
            </div>
          ) : (
            <>
              {parkingLots.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-6xl mb-4">🚗</div>
                  <h3 className="text-xl font-semibold mb-2">No parking spaces found</h3>
                  <p>Try adjusting your search criteria or expanding your search radius.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {parkingLots.map((lot) => (
                    <div
                      key={lot.id}
                      className="border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden"
                      onClick={() => handleParkingSpaceClick(lot)}
                    >
                      <div className="relative">
                        <img
                          src={getParkingLotImage(lot)}
                          alt={lot.name}
                          className="w-full h-48 object-cover"
                          onError={(e) => {
                            e.target.src = parkingLotImages.default;
                          }}
                        />
                        {lot.photos && lot.photos.length > 1 && (
                          <div className="absolute bottom-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded">
                            +{lot.photos.length - 1} more
                          </div>
                        )}
                        {lot.features && lot.features.includes('valet_parking') && (
                          <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                            Premium
                          </div>
                        )}
                      </div>
                      
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-lg text-gray-900">{lot.name}</h3>
                          {lot.rating && (
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 text-yellow-400 fill-current" />
                              <span className="text-sm text-gray-600">{lot.rating}</span>
                            </div>
                          )}
                        </div>
                        
                        <p className="text-gray-600 mb-3">{lot.location}</p>
                        
                        <div className="space-y-2 mb-4">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-500">Price:</span>
                            <span className="font-semibold text-green-600">
                              ${lot.price_per_hour || lot.price || 0}/hr
                            </span>
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-500">Available:</span>
                            <span className={`font-semibold ${
                              (lot.available_spaces || 0) > 10 ? 'text-green-600' : 
                              (lot.available_spaces || 0) > 0 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {lot.available_spaces || 0}/{lot.total_spaces || 'N/A'}
                            </span>
                          </div>
                          
                          {lot.distance_km && (
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-500">Distance:</span>
                              <span className="font-semibold text-blue-600">
                                {lot.distance_km.toFixed(1)} km
                              </span>
                            </div>
                          )}
                        </div>

                        {lot.features && (
                          <div className="flex flex-wrap gap-1 mb-3">
                            {lot.features.slice(0, 3).map((feature, index) => (
                              <span
                                key={index}
                                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                              >
                                {feature}
                              </span>
                            ))}
                          </div>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleParkingSpaceClick(lot);
                          }}
                          className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          {userLocation ? 'Get Directions' : 'View Details'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
        </div>
      </div>
    </div>
  );
};

export default SearchListingPage;
