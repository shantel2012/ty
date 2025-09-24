import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Heart, MapPin, Users, DollarSign, Star, Calendar } from "lucide-react";
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/SimpleAuthContext';

export default function ParkingDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [parking, setParking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingHistory, setBookingHistory] = useState([]);
  const [ownerInfo, setOwnerInfo] = useState(null);
  const [nearbyLots, setNearbyLots] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingData, setBookingData] = useState({
    start_time: '',
    end_time: '',
    date: ''
  });

  useEffect(() => {
    async function fetchParking() {
      setLoading(true);
      try {
        // Get parking lot
        const { data: lot, error: lotError } = await supabase
          .from('parking_lots')
          .select('*')
          .eq('id', id)
          .single();

        if (lotError || !lot) throw lotError || new Error('Parking lot not found');
        setParking(lot);

        // Favorites and bookings for authenticated users
        if (isAuthenticated && user?.id) {
          // Booking history for this lot
          const { data: bookingsData } = await supabase
            .from('bookings')
            .select('*')
            .eq('user_id', user.id)
            .eq('parking_lot_id', id)
            .order('start_time', { ascending: false });
          const normalized = (bookingsData || []).map(b => ({
            ...b,
            duration: Math.max(0, (new Date(b.end_time) - new Date(b.start_time)) / (1000 * 60 * 60)),
            total_amount: b.total_cost
          }));
          setBookingHistory(normalized);

          // Favorite status
          const { data: favRows } = await supabase
            .from('user_favorites')
            .select('id')
            .eq('user_id', user.id)
            .eq('parking_lot_id', id);
          setIsFavorite(!!(favRows && favRows.length > 0));
        }

        // Owner information
        if (lot.owner_id) {
          const { data: owner } = await supabase
            .from('parking_owners')
            .select('*')
            .eq('id', lot.owner_id)
            .single();
          setOwnerInfo(owner || null);
        }

        // Nearby lots by location text match
        const cityPart = lot.location?.toLowerCase().split(',')[0] || '';
        if (cityPart) {
          const { data: lots } = await supabase
            .from('parking_lots')
            .select('*')
            .ilike('location', `%${cityPart}%`);
          const nearby = (lots || []).filter(l => l.id !== id).slice(0, 3);
          setNearbyLots(nearby);
        } else {
          const { data: lots } = await supabase
            .from('parking_lots')
            .select('*')
            .neq('id', id)
            .limit(3);
          setNearbyLots(lots || []);
        }

        // Reviews placeholder (no reviews table yet)
        setReviews([]);
        setAverageRating(0);
      } catch (err) {
        console.error('Failed to fetch parking data:', err);
        setError('Failed to load parking details');
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchParking();
  }, [id, isAuthenticated, id, user?.id]);

  const handleFavoriteToggle = async () => {
    if (!isAuthenticated || !user?.id) {
      alert('Please log in to add favorites');
      return;
    }

    try {
      if (isFavorite) {
        const { error } = await supabase
          .from('user_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('parking_lot_id', id);
        if (error) throw error;
        setIsFavorite(false);
      } else {
        const { error } = await supabase
          .from('user_favorites')
          .insert({ user_id: user.id, parking_lot_id: id });
        if (error) throw error;
        setIsFavorite(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      alert('Failed to update favorites');
    }
  };

  const handleBooking = async () => {
    if (!isAuthenticated || !user?.id) {
      alert('Please log in to make a booking');
      return;
    }

    if (!bookingData.date || !bookingData.start_time || !bookingData.end_time) {
      alert('Please fill in all booking details');
      return;
    }

    // Build start/end timestamps in ISO using the chosen date and times
    const startIso = new Date(`${bookingData.date}T${bookingData.start_time}:00`).toISOString();
    const endIso = new Date(`${bookingData.date}T${bookingData.end_time}:00`).toISOString();

    if (new Date(endIso) <= new Date(startIso)) {
      alert('End time must be after start time');
      return;
    }

    try {
      // Preferred: check availability via Supabase RPC
      let isAvailable = null;
      const { data: rpcResult, error: rpcError } = await supabase.rpc('check_parking_availability', {
        lot_uuid: id,
        start_ts: startIso,
        end_ts: endIso,
      });

      if (rpcError) {
        console.warn('RPC availability check failed, will try fallback:', rpcError.message);
      } else {
        isAvailable = rpcResult; // boolean
      }

      if (isAvailable === false) {
        alert('Selected time is not available for this lot');
        return;
      }

      // Fallback: overlap query if RPC unavailable
      if (isAvailable === null) {
        const { data: overlaps, error: overlapErr } = await supabase
          .from('bookings')
          .select('id')
          .eq('parking_lot_id', id)
          .lt('start_time', endIso)
          .gt('end_time', startIso);
        if (overlapErr) {
          console.warn('Availability check skipped:', overlapErr.message);
        }
        if (overlaps && overlaps.length > 0) {
          alert('Selected time overlaps with an existing booking');
          return;
        }
      }

      // Calculate simple total cost based on hours diff * price_per_hour
      const hours = (new Date(endIso) - new Date(startIso)) / (1000 * 60 * 60);
      const totalCost = Math.max(0, hours) * (parking?.price_per_hour || 0);

      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          parking_lot_id: id,
          start_time: startIso,
          end_time: endIso,
          total_cost: Number(totalCost.toFixed(2)),
          status: 'active'
        });

      if (error) throw error;

      alert('Booking created successfully!');
      setShowBookingModal(false);
      setBookingData({ start_time: '', end_time: '', date: '' });

      // Refresh booking history
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .eq('parking_lot_id', id)
        .order('start_time', { ascending: false });
      setBookingHistory(bookingsData || []);
    } catch (error) {
      console.error('Error creating booking:', error);
      alert('Failed to create booking: ' + (error.message || 'Unknown error'));
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 mt-10">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded mb-4"></div>
          <div className="h-64 bg-gray-300 rounded mb-4"></div>
          <div className="h-4 bg-gray-300 rounded mb-2"></div>
          <div className="h-4 bg-gray-300 rounded mb-2"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6 mt-10">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600">{error}</p>
          <Link to="/" className="mt-4 inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!parking) {
    return (
      <div className="max-w-4xl mx-auto p-6 mt-10">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-600 mb-4">Parking lot not found</h2>
          <Link to="/" className="mt-4 inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 mt-10">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="relative">
          {parking.image && (
            <img
              src={parking.image}
              alt={parking.name}
              className="w-full h-64 object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          )}
          <div className="absolute inset-0 bg-black bg-opacity-40 flex items-end">
            <div className="p-6 text-white">
              <h1 className="text-3xl font-bold mb-2">{parking.name}</h1>
              <div className="flex items-center text-lg">
                <MapPin className="w-5 h-5 mr-2" />
                <span>{parking.location}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Main info section */}
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center space-x-6 text-sm text-gray-500">
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  <span>{parking.available_spaces}/{parking.total_spaces} spaces</span>
                </div>
                <div className="flex items-center">
                  <DollarSign className="w-4 h-4 mr-1" />
                  <span>${parking.price_per_hour}/hour</span>
                </div>
                {bookingHistory.length > 0 && (
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    <span>You've parked here {bookingHistory.length} times</span>
                  </div>
                )}
              </div>
            </div>
            
            {/* Rating display and actions */}
            <div className="text-right">
              <div className="flex items-center justify-end mb-2">
                <Star className="w-5 h-5 text-yellow-500 mr-1" />
                <span className="text-lg font-semibold">
                  {averageRating > 0 ? averageRating.toFixed(1) : 'N/A'}
                </span>
                <span className="text-gray-500 ml-1">({reviews.length} reviews)</span>
              </div>
              <div className="text-sm text-gray-500 mb-3">
                {averageRating > 4 ? 'Highly rated' : averageRating > 3 ? 'Good rating' : averageRating > 0 ? 'Fair rating' : 'No ratings yet'}
              </div>
              
              {/* Action buttons */}
              <div className="flex space-x-2 justify-end">
                {isAuthenticated && (
                  <button
                    onClick={handleFavoriteToggle}
                    className={`p-2 rounded-full transition-colors ${
                      isFavorite 
                        ? 'bg-red-100 text-red-600 hover:bg-red-200' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                    title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                )}
                
                {parking.available_spaces > 0 && (
                  <button
                    onClick={() => setShowBookingModal(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors text-sm font-medium"
                  >
                    Book Now
                  </button>
                )}
              </div>
            </div>
          </div>
          
          {parking.description && (
            <p className="text-gray-700 mb-4">{parking.description}</p>
          )}

          {/* Owner Information */}
          {ownerInfo && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">Parking Lot Owner</h3>
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium">{ownerInfo.name}</p>
                  {ownerInfo.company_name && (
                    <p className="text-sm text-gray-600">{ownerInfo.company_name}</p>
                  )}
                  <p className="text-sm text-gray-500">{ownerInfo.business_type || 'Parking Provider'}</p>
                </div>
              </div>
            </div>
          )}

          {/* User's Booking History */}
          {isAuthenticated && bookingHistory.length > 0 && (
            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Your Booking History Here ({bookingHistory.length} bookings)
              </h3>
              <div className="space-y-2">
                {bookingHistory.slice(0, 3).map((booking, index) => (
                  <div key={index} className="flex justify-between items-center text-sm bg-white p-3 rounded">
                    <div>
                      <span className="font-medium text-blue-700">
                        {new Date(booking.start_time).toLocaleDateString()}
                      </span>
                      <span className="text-gray-600 ml-2">
                        {booking.duration} hours • ${booking.total_amount}
                      </span>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      booking.status === 'completed' ? 'bg-green-100 text-green-700' :
                      booking.status === 'active' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                ))}
                {bookingHistory.length > 3 && (
                  <p className="text-xs text-blue-600 text-center pt-2">
                    +{bookingHistory.length - 3} more bookings
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Nearby Parking Lots */}
          {nearbyLots.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                <MapPin className="w-5 h-5 mr-2" />
                Nearby Parking Options
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {nearbyLots.map((lot) => (
                  <div key={lot.id} className="border rounded-lg p-3 hover:shadow-md transition-shadow">
                    <h4 className="font-medium text-sm mb-1">{lot.name}</h4>
                    <p className="text-xs text-gray-600 mb-2">{lot.location}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-green-600 font-semibold text-sm">${lot.price_per_hour}/hr</span>
                      <Link 
                        to={`/parking/${lot.id}`}
                        className="text-blue-600 hover:underline text-xs"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews Section */}
          {reviews.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">Reviews ({reviews.length})</h3>
              <div className="space-y-4">
                {reviews.slice(0, 5).map((review, index) => (
                  <div key={index} className="border-b border-gray-200 pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-600">
                            {review.user_name ? review.user_name.charAt(0).toUpperCase() : 'U'}
                          </span>
                        </div>
                        <div className="ml-3">
                          <p className="font-medium text-sm">{review.user_name || 'Anonymous'}</p>
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < review.rating ? 'text-yellow-500 fill-current' : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {review.comment && (
                      <p className="text-gray-700 text-sm ml-11">{review.comment}</p>
                    )}
                  </div>
                ))}
                {reviews.length > 5 && (
                  <p className="text-center text-blue-600 text-sm">
                    +{reviews.length - 5} more reviews
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Book Parking Spot</h3>
              <button
                onClick={() => setShowBookingModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={bookingData.date}
                  onChange={(e) => setBookingData({...bookingData, date: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={bookingData.start_time}
                  onChange={(e) => setBookingData({...bookingData, start_time: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={bookingData.end_time}
                  onChange={(e) => setBookingData({...bookingData, end_time: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div className="bg-gray-50 p-3 rounded-md">
                <div className="flex justify-between text-sm">
                  <span>Rate per hour:</span>
                  <span className="font-medium">${parking.price_per_hour}</span>
                </div>
                {bookingData.start_time && bookingData.end_time && (
                  <div className="flex justify-between text-sm mt-1">
                    <span>Estimated total:</span>
                    <span className="font-medium text-green-600">
                      ${(() => {
                        const start = new Date(`2000-01-01T${bookingData.start_time}`);
                        const end = new Date(`2000-01-01T${bookingData.end_time}`);
                        const hours = (end - start) / (1000 * 60 * 60);
                        return hours > 0 ? (hours * parking.price_per_hour).toFixed(2) : '0.00';
                      })()}
                    </span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBooking}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
              >
                Confirm Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}