import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import ParkingMap from "../components/ParkingMap";
import LocationService from "../services/LocationService";
import api from "../services/api";

export default function ListSpace() {
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    price: "",
    photos: [],
  });

  const [submitted, setSubmitted] = useState(false);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [nearbySpaces, setNearbySpaces] = useState([]);
  const [mapView, setMapView] = useState('list'); // 'list' or 'map'
  const [searchRadius, setSearchRadius] = useState(5);
  const [locationError, setLocationError] = useState(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoPreview, setPhotoPreview] = useState([]);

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

  // Fetch all parking spaces
  useEffect(() => {
    const fetchSpaces = async () => {
      setLoading(true);
      try {
        // First try to get from parking_lots table (main table)
        const { data: parkingLots, error: parkingLotsError } = await supabase
          .from("parking_lots")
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
          .order("created_at", { ascending: false });

        if (parkingLotsError) {
          console.error("Parking lots fetch error:", parkingLotsError.message);
          
          // Fallback to parking_spaces table
          const { data: parkingSpaces, error: spacesError } = await supabase
            .from("parking_spaces")
            .select("*")
            .order("created_at", { ascending: false });

          if (spacesError) {
            console.error("Parking spaces fetch error:", spacesError.message);
            setSpaces([]);
          } else {
            setSpaces(parkingSpaces || []);
          }
        } else {
          setSpaces(parkingLots || []);
        }
      } catch (error) {
        console.error("Fetch error:", error);
        setSpaces([]);
      }
      setLoading(false);
    };

    fetchSpaces();
  }, [submitted]);

  // Get user location and nearby spaces
  useEffect(() => {
    const getUserLocationAndNearbySpaces = async () => {
      try {
        const location = await LocationService.getCurrentLocation();
        setUserLocation(location);
        setLocationError(null);
        
        // Get nearby parking spaces
        const nearby = await LocationService.getNearbyParkingLots(
          location.latitude, 
          location.longitude, 
          searchRadius
        );
        setNearbySpaces(nearby);
      } catch (error) {
        console.error("Location error:", error);
        setLocationError(error.message);
        
        // Try to get all parking lots if location fails
        try {
          const allSpaces = await LocationService.getAllParkingLots();
          setNearbySpaces(allSpaces);
        } catch (mapError) {
          console.error("Map data error:", mapError);
        }
      }
    };

    getUserLocationAndNearbySpaces();
  }, [searchRadius]);

  // Update nearby spaces when user location changes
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
    } catch (error) {
      console.error("Error fetching nearby spaces:", error);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Handle photo upload
  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingPhotos(true);
    const uploadedPhotos = [];
    const previews = [];

    try {
      for (const file of files) {
        // Create preview
        const previewUrl = URL.createObjectURL(file);
        previews.push(previewUrl);

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `parking-photos/${fileName}`;

        const { data, error } = await supabase.storage
          .from('parking-images')
          .upload(filePath, file);

        if (error) {
          console.error('Upload error:', error);
          // Fallback to placeholder image
          uploadedPhotos.push(placeholderImages[Math.floor(Math.random() * placeholderImages.length)]);
        } else {
          // Get public URL
          const { data: { publicUrl } } = supabase.storage
            .from('parking-images')
            .getPublicUrl(filePath);
          
          uploadedPhotos.push(publicUrl);
        }
      }

      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, ...uploadedPhotos]
      }));
      setPhotoPreview(prev => [...prev, ...previews]);

    } catch (error) {
      console.error('Photo upload error:', error);
      alert('Some photos failed to upload. Using placeholder images instead.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  // Remove photo
  const removePhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
    setPhotoPreview(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Use uploaded photos or fallback to placeholder
    const imageToUse = formData.photos.length > 0 
      ? formData.photos[0] 
      : placeholderImages[Math.floor(Math.random() * placeholderImages.length)];

    try {
      // Try backend first
      try {
        await api.createParkingLot({
          name: formData.name,
          location: formData.location,
          price_per_hour: parseFloat(formData.price) || 3,
          total_spaces: 10, // Default value
          image: imageToUse,
          photos: formData.photos, // Send all photos
        });
        
        console.log("Space created via backend API");
        alert("Your parking space has been listed successfully!");
      } catch (apiError) {
        console.log("Backend not available, falling back to Supabase...");
        
        // Fallback to Supabase - use parking_lots table instead of parking_spaces
        const { error } = await supabase.from("parking_lots").insert([
          {
            name: formData.name,
            location: formData.location,
            price_per_hour: parseFloat(formData.price) || 3,
            total_spaces: 10,
            available_spaces: 10,
            image: imageToUse,
            photos: formData.photos,
            is_active: true
          },
        ]);

        if (error) {
          console.error("Insert error:", error.message);
          alert("Failed to list your space. Please try again.");
          return;
        }
        
        alert("Your parking space has been listed successfully!");
      }
      
      setFormData({ name: "", location: "", price: "", photos: [] });
      setPhotoPreview([]);
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 500);
    } catch (error) {
      console.error("Unexpected error:", error);
      alert("An unexpected error occurred. Please try again.");
    }
  };

  // Handle parking space click from map
  const handleParkingSpaceClick = (space) => {
    console.log("Parking space clicked:", space);
    alert(`Selected: ${space.name || space.parking_lot_name}\nLocation: ${space.location}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container-responsive py-6 sm:py-8 lg:py-12">
        <div className="card-responsive">
          <h1 className="text-responsive-lg font-bold mb-6 sm:mb-8">List Your Parking Space</h1>

          {submitted && (
            <div className="text-green-600 font-semibold mb-4 sm:mb-6 p-3 sm:p-4 bg-green-50 border border-green-200 rounded-lg">
              ✅ Your parking space has been listed!
            </div>
          )}

          {/* Location Status */}
          {locationError && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-3 py-2 sm:px-4 sm:py-3 rounded-lg mb-4 sm:mb-6">
              <p className="font-semibold text-sm sm:text-base">📍 Location Access:</p>
              <p className="text-sm sm:text-base">{locationError}</p>
              <p className="text-xs sm:text-sm mt-1">You can still view all parking spaces, but location-based features will be limited.</p>
            </div>
          )}

          {userLocation && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-3 py-2 sm:px-4 sm:py-3 rounded-lg mb-4 sm:mb-6">
              <p className="font-semibold text-sm sm:text-base">📍 Your Location Detected</p>
              <p className="text-xs sm:text-sm">
                Latitude: {userLocation.latitude.toFixed(4)}, Longitude: {userLocation.longitude.toFixed(4)}
                {nearbySpaces.length > 0 && ` • Found ${nearbySpaces.length} nearby parking spaces`}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label className="block mb-1 sm:mb-2 font-medium text-sm sm:text-base">Space Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="input-responsive"
                  placeholder="e.g. Main Street Lot"
                />
              </div>

              <div>
                <label className="block mb-1 sm:mb-2 font-medium text-sm sm:text-base">Location</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  className="input-responsive"
                  placeholder="e.g. Mufakose, Harare or 123 High Street"
                />
              </div>
            </div>

            {/* Photo Upload Section */}
            <div>
              <label className="block mb-1 sm:mb-2 font-medium text-sm sm:text-base">
                Photos (Optional)
              </label>
              <div className="space-y-4">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhotos}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                
                {uploadingPhotos && (
                  <div className="text-blue-600 text-sm">Uploading photos...</div>
                )}
                
                {/* Photo Preview */}
                {photoPreview.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {photoPreview.map((preview, index) => (
                      <div key={index} className="relative">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-20 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <p className="text-xs text-gray-500">
                  Upload up to 5 photos to showcase your parking space. Supported formats: JPG, PNG, GIF
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label className="block mb-1 sm:mb-2 font-medium text-sm sm:text-base">Price per hour ($)</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  min="1"
                  max="10"
                  step="0.5"
                  className="input-responsive"
                  placeholder="e.g. 2.50"
                />
              </div>
              
              <div className="flex items-end">
                <button
                  type="submit"
                  className="btn-responsive bg-blue-600 text-white hover:bg-blue-700 w-full sm:w-auto"
                >
                  Submit Listing
                </button>
              </div>
            </div>
          </form>

          {/* View Toggle */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
            <h2 className="text-responsive-md font-semibold">Available Parking Spaces</h2>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                onClick={() => setMapView('list')}
                className={`btn-responsive flex-1 sm:flex-none transition ${
                  mapView === 'list' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <span className="hidden sm:inline">📋 List View</span>
                <span className="sm:hidden">📋 List</span>
              </button>
              <button
                onClick={() => setMapView('map')}
                className={`btn-responsive flex-1 sm:flex-none transition ${
                  mapView === 'map' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <span className="hidden sm:inline">🗺️ Map View</span>
                <span className="sm:hidden">🗺️ Map</span>
              </button>
            </div>
          </div>

          {/* Search Radius Control */}
          {userLocation && mapView === 'map' && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gray-50 rounded-lg">
              <label className="block mb-2 font-medium text-sm sm:text-base">Search Radius: {searchRadius} km</label>
              <input
                type="range"
                min="1"
                max="20"
                value={searchRadius}
                onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs sm:text-sm text-gray-600 mt-1">
                <span>1 km</span>
                <span>20 km</span>
              </div>
            </div>
          )}

      {loading ? (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-2">Loading parking spaces...</span>
        </div>
      ) : (
        <>
          {mapView === 'map' ? (
            <div className="mb-8">
              <ParkingMap
                userLocation={userLocation}
                parkingSpaces={nearbySpaces.length > 0 ? nearbySpaces : spaces}
                onLocationFound={handleLocationFound}
                onParkingSpaceClick={handleParkingSpaceClick}
                height="500px"
                showUserLocation={!!userLocation}
              />
              
              {nearbySpaces.length > 0 && (
                <div className="mt-4 text-center text-gray-600">
                  Showing {nearbySpaces.length} parking spaces within {searchRadius} km of your location
                </div>
              )}
            </div>
          ) : (
            <>
              {spaces.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <p className="text-lg">No parking spaces listed yet.</p>
                  <p>Be the first to list your parking space!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {spaces.map((space) => (
                    <div
                      key={space.id}
                      className="border rounded shadow-sm hover:shadow-md transition cursor-pointer"
                      onClick={() => handleParkingSpaceClick(space)}
                    >
                      <img
                        src={getParkingLotImage(space)}
                        alt={space.name}
                        className="w-full h-40 object-cover"
                        onError={(e) => {
                          e.target.src = parkingLotImages.default;
                        }}
                      />
                      <div className="p-4">
                        <h3 className="text-lg font-bold">{space.name}</h3>
                        <p className="text-gray-600">{space.location}</p>
                        
                        {space.available_spaces !== undefined && (
                          <p className="text-sm text-gray-500 mt-1">
                            Available: {space.available_spaces}/{space.total_spaces || 'N/A'}
                          </p>
                        )}
                        
                        <p className="mt-2 text-green-600 font-semibold">
                          ${space.price_per_hour || space.price || 0} / hr
                        </p>
                        
                        {userLocation && space.latitude && space.longitude && (
                          <p className="text-sm text-blue-600 mt-1">
                            📍 {LocationService.formatDistance(
                              LocationService.calculateDistance(
                                userLocation.latitude,
                                userLocation.longitude,
                                space.latitude,
                                space.longitude
                              )
                            )} away
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Quick Location Suggestions */}
      {mapView === 'list' && (
        <div className="mt-8 p-4 bg-gray-50 rounded">
          <h3 className="font-semibold mb-3">Popular Areas in Zimbabwe</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {LocationService.getZimbabweLocationSuggestions().slice(0, 8).map((location) => (
              <button
                key={location.name}
                onClick={() => {
                  setUserLocation({
                    latitude: location.coordinates[0],
                    longitude: location.coordinates[1]
                  });
                  setMapView('map');
                }}
                className="text-left p-2 text-sm bg-white border rounded hover:bg-blue-50 hover:border-blue-300 transition"
              >
                📍 {location.name}
              </button>
            ))}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}



