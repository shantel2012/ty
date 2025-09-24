// src/pages/Profile.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/SimpleAuthContext';
import { supabase } from '../supabaseClient';
import {
  User, Heart, Car, Clock, MapPin, Bell, Shield, Settings,
  Calendar, Star, Phone, Mail, DollarSign, TrendingUp
} from 'lucide-react';
import api from '../services/api';
import BackendStatus from '../components/BackendStatus';

const Profile = () => {
  const { user, isAuthenticated } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [profileData, setProfileData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalSpent: 0,
    favoriteLocation: '',
    avgDuration: 0
  });

  useEffect(() => {
    if (user) {
      setName(user.profile?.name || user.name || '');
      setAvatar(user.avatar || '');
      fetchUserProfile();
      fetchUserBookingsAndStats();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    try {
      const data = await api.getUserProfile();
      setProfileData(data.profile);
      if (data.profile.profile_picture_url) setAvatar(data.profile.profile_picture_url);
      if (data.profile.phone) setPhone(data.profile.phone);
      if (data.profile.address) setAddress(data.profile.address);
    } catch {
      console.log('Backend not available for profile, using auth context data');
    }
  };

  const fetchUserBookingsAndStats = async () => {
    try {
      const data = await api.getUserBookings();
      const userBookings = data.bookings || [];
      setBookings(userBookings);

      const totalSpent = userBookings.reduce((sum, booking) => sum + (booking.total_amount || 0), 0);
      const avgDuration = userBookings.length > 0
        ? userBookings.reduce((sum, booking) => sum + (booking.duration || 0), 0) / userBookings.length
        : 0;

      const locationCounts = {};
      userBookings.forEach(booking => {
        const location = booking.parking_lot_name || 'Unknown';
        locationCounts[location] = (locationCounts[location] || 0) + 1;
      });

      const favoriteLocation = Object.keys(locationCounts).reduce((a, b) =>
        locationCounts[a] > locationCounts[b] ? a : b, 'None'
      );

      setStats({
        totalBookings: userBookings.length,
        totalSpent,
        favoriteLocation,
        avgDuration: Math.round(avgDuration * 10) / 10
      });
    } catch (err) {
      console.log('Could not fetch bookings or calculate stats', err);
    }
  };

  const handleUpdate = async () => {
    if (!user) return;
    setLoading(true);
    setMessage('');
    setError('');

    try {
      await api.updateUserProfile({ name, profile_picture_url: avatar, phone, address });
      setMessage('Profile updated successfully!');
      fetchUserProfile();
    } catch {
      console.log('Backend not available, falling back to Supabase...');
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ name, avatar })
          .eq('id', user.id);

        if (error) {
          setError('Failed to update profile.');
        } else {
          setMessage('Profile updated successfully!');
        }
      } catch {
        setError('Failed to update profile. Please try again.');
      }
    }

    setLoading(false);
  };

  if (!isAuthenticated) {
    return <div className="p-8 text-center">Please log in to view your profile.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <BackendStatus />
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-6">
        <h1 className="text-2xl font-bold mb-4">Profile</h1>

        <div className="flex items-center gap-4 mb-6">
          {avatar ? (
            <img
              src={avatar}
              alt="Profile"
              className="w-24 h-24 rounded-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 bg-gray-300 rounded-full flex items-center justify-center">
              <User className="w-12 h-12 text-gray-600" />
            </div>
          )}
          <div>
            <p className="font-semibold">{name}</p>
            <p className="text-gray-500">{phone || 'No phone added'}</p>
            <p className="text-gray-500">{address || 'No address added'}</p>
          </div>
        </div>

        <button
          onClick={handleUpdate}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Updating...' : 'Update Profile'}
        </button>

        {message && <p className="mt-2 text-green-600">{message}</p>}
        {error && <p className="mt-2 text-red-600">{error}</p>}

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="p-4 bg-gray-100 rounded">
            <p className="text-sm text-gray-600">Total Bookings</p>
            <p className="text-xl font-bold">{stats.totalBookings}</p>
          </div>
          <div className="p-4 bg-gray-100 rounded">
            <p className="text-sm text-gray-600">Total Spent</p>
            <p className="text-xl font-bold">${stats.totalSpent}</p>
          </div>
          <div className="p-4 bg-gray-100 rounded">
            <p className="text-sm text-gray-600">Favorite Location</p>
            <p className="text-xl font-bold">{stats.favoriteLocation}</p>
          </div>
          <div className="p-4 bg-gray-100 rounded">
            <p className="text-sm text-gray-600">Avg Duration</p>
            <p className="text-xl font-bold">{stats.avgDuration} hrs</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
