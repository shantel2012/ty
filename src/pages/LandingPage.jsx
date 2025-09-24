import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Shield, Clock, Star, ArrowRight } from 'lucide-react';

const LandingPage = () => {
  const [searchLocation, setSearchLocation] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [featuredSpaces, setFeaturedSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // For landing page, show sample data without requiring authentication
    const sampleSpaces = [
      {
        id: 1,
        name: 'Harare CBD Central Parking',
        location: 'First Street, Harare CBD',
        price_per_hour: 5.00,
        available_spaces: 120,
        total_spaces: 150,
        rating: 4.5
      },
      {
        id: 2,
        name: 'Eastgate Mall Parking',
        location: 'Eastgate Shopping Centre, Harare',
        price_per_hour: 2.50,
        available_spaces: 150,
        total_spaces: 200,
        rating: 4.8
      },
      {
        id: 3,
        name: 'Sam Levy Village',
        location: 'Borrowdale, Harare',
        price_per_hour: 3.00,
        available_spaces: 80,
        total_spaces: 150,
        rating: 4.7
      }
    ];
    
    // Simulate loading delay
    setTimeout(() => {
      setFeaturedSpaces(sampleSpaces);
      setLoading(false);
    }, 500);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(
      `/search?location=${encodeURIComponent(searchLocation)}&date=${encodeURIComponent(searchDate)}`
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white hero-spacing">
        <div className="container-responsive">
          <div className="text-center">
            <h1 className="text-responsive-xl font-extraextrabold tracking-tight tracking-tight content-spacing">
              Find Park <span className="text-blue-200">Anywhere</span>
            </h1>
            <p className="text-responsive-md mb-8 sm:mb-12 text-blue-100 max-w-3xl mx-auto">
              Rent parking spaces by the hour, day, or month from local hosts
            </p>

            {/* Search Form */}
            <form
              onSubmit={handleSearch}
              className="max-w-5xl mx-auto bg-white rounded-lg shadow-lg p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Where do you need parking?"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    className="input-responsive pl-10"
                    required
                  />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <input
                  type="date"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                  className="input-responsive text-gray-900"
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-responsive bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center space-x-2 whitespace-nowrap"
              >
                <Search className="h-5 w-5" />
                <span className="hidden sm:inline">Search</span>
                <span className="sm:hidden">Go</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-spacing bg-white">
        <div className="container-responsive">
          <div className="text-center content-spacing">
            <h2 className="text-responsive-lg font-bold text-gray-900 mb-4 sm:mb-6">
              Why Choose ParkEasy?
            </h2>
            <p className="text-responsive-md text-gray-600 max-w-2xl mx-auto">
              The smartest way to find and rent parking spaces
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 lg:gap-12">
            <div className="text-center p-4 sm:p-6">
              <div className="bg-blue-100 rounded-full p-3 sm:p-4 w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 sm:mb-6 flex items-center justify-center">
                <Search className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">Easy to Find</h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Search thousands of parking spaces in your area with real-time availability
              </p>
            </div>

            <div className="text-center p-4 sm:p-6">
              <div className="bg-green-100 rounded-full p-3 sm:p-4 w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 sm:mb-6 flex items-center justify-center">
                <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">Safe & Secure</h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                All spaces are verified and insured for your peace of mind
              </p>
            </div>

            <div className="text-center p-4 sm:p-6">
              <div className="bg-orange-100 rounded-full p-3 sm:p-4 w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 sm:mb-6 flex items-center justify-center">
                <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-orange-600" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">Flexible Booking</h3>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                Book for hours, days, or months - cancel anytime
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Spaces */}
      <section className="section-spacing bg-gray-50">
        <div className="container-responsive">
          <div className="text-center content-spacing">
            <h2 className="text-responsive-lg font-bold text-gray-900 mb-4 sm:mb-6">
              Featured Parking Spaces
            </h2>
            <p className="text-responsive-md text-gray-600 max-w-2xl mx-auto">Popular spaces in your area</p>
          </div>

          {loading && <p className="text-center text-gray-600 text-sm sm:text-base">Loading parking spaces...</p>}
          {error && <p className="text-center text-red-600 text-sm sm:text-base">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {!loading && !error && featuredSpaces.length === 0 && (
              <p className="text-center text-gray-600 col-span-full text-sm sm:text-base">No parking spaces available.</p>
            )}

            {featuredSpaces.map((space) => (
              <div
                key={space.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="aspect-w-16 aspect-h-9 bg-gray-200">
                  {space.image ? (
                    <img
                      src={space.image}
                      alt={space.name}
                      className="w-full h-48 sm:h-56 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 sm:h-56 bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                      <MapPin className="h-12 w-12 text-blue-400" />
                    </div>
                  )}
                </div>
                <div className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-2 sm:mb-3">
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900 line-clamp-2">{space.name}</h3>
                    <div className="flex items-center space-x-1 ml-2 flex-shrink-0">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-sm text-gray-600">
                        {space.rating ?? '4.5'}
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-600 mb-3 sm:mb-4 text-sm sm:text-base line-clamp-2">{space.location}</p>
                  
                  {/* Availability indicator */}
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${space.available_spaces > 50 ? 'bg-green-400' : space.available_spaces > 20 ? 'bg-yellow-400' : 'bg-red-400'}`}></div>
                      <span className="text-xs sm:text-sm text-gray-600">
                        {space.available_spaces}/{space.total_spaces} available
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xl sm:text-2xl font-bold text-blue-600">
                        ${space.price_per_hour}
                      </span>
                      <span className="text-xs sm:text-sm text-gray-500">per hour</span>
                    </div>
                    <Link
                      to={`/parking/${space.id}`}
                      className="btn-responsive bg-blue-600 text-white hover:bg-blue-700 flex items-center space-x-1 text-sm sm:text-base"
                    >
                      <span className="hidden sm:inline">View Details</span>
                      <span className="sm:hidden">View</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-spacing bg-blue-600 text-white">
        <div className="container-responsive text-center">
          <h2 className="text-responsive-lg font-bold content-spacing">
            Got a Parking Space?
          </h2>
          <p className="text-responsive-md mb-8 sm:mb-12 text-blue-100 max-w-2xl mx-auto">
            Earn money by renting out your unused parking space
          </p>
          <Link
            to="/signup"
            className="btn-responsive bg-white text-blue-600 hover:bg-gray-100 font-semibold inline-flex items-center space-x-2"
          >
            <span>List Your Space</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;

