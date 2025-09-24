import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/SimpleAuthContext';

export default function RoleSelectionPage() {
  const [selectedRole, setSelectedRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleRoleSelection = async () => {
    if (!selectedRole) {
      setError('Please select a role');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Try to update role via backend first
      const token = localStorage.getItem('accessToken');
      const supabaseAuth = localStorage.getItem('supabaseAuth');

      if (token && !supabaseAuth) {
        // Backend is available
        const response = await fetch('http://localhost:4000/update-role', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ role: selectedRole })
        });

        if (!response.ok) {
          throw new Error('Failed to update role via backend');
        }

        const data = await response.json();
        
        // Update localStorage
        const updatedUser = { ...user, role: selectedRole };
        localStorage.setItem('user', JSON.stringify(updatedUser));

      } else {
        // Fallback to Supabase
        const { supabase } = await import('../supabaseClient');
        
        // Update user metadata
        const { error: updateError } = await supabase.auth.updateUser({
          data: { role: selectedRole }
        });

        if (updateError) {
          throw new Error(updateError.message);
        }

        // Try to update custom users table if possible
        try {
          await supabase
            .from('users')
            .update({ role: selectedRole })
            .eq('id', user.id);
        } catch (profileError) {
          console.warn('Could not update profile table:', profileError);
        }

        // Update localStorage
        const updatedUser = { ...user, role: selectedRole };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }

      // Navigate to appropriate dashboard
      if (selectedRole === 'admin') {
        navigate('/admin-dashboard');
      } else if (selectedRole === 'owner') {
        navigate('/owner-dashboard');
      } else {
        navigate('/user-dashboard');
      }

    } catch (err) {
      setError(err.message || 'Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Select Your Role
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Choose how you want to use the parking system
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center">
              <input
                id="user"
                name="role"
                type="radio"
                value="user"
                checked={selectedRole === 'user'}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
              />
              <label htmlFor="user" className="ml-3 block text-sm font-medium text-gray-700">
                <div>
                  <div className="font-semibold">Regular User</div>
                  <div className="text-gray-500">Find and book parking spaces</div>
                </div>
              </label>
            </div>

            <div className="flex items-center">
              <input
                id="owner"
                name="role"
                type="radio"
                value="owner"
                checked={selectedRole === 'owner'}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
              />
              <label htmlFor="owner" className="ml-3 block text-sm font-medium text-gray-700">
                <div>
                  <div className="font-semibold">Parking Owner</div>
                  <div className="text-gray-500">Manage your parking lots and bookings</div>
                </div>
              </label>
            </div>

            <div className="flex items-center">
              <input
                id="admin"
                name="role"
                type="radio"
                value="admin"
                checked={selectedRole === 'admin'}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
              />
              <label htmlFor="admin" className="ml-3 block text-sm font-medium text-gray-700">
                <div>
                  <div className="font-semibold">Administrator</div>
                  <div className="text-gray-500">Manage the entire system</div>
                </div>
              </label>
            </div>
          </div>

          <div>
            <button
              onClick={handleRoleSelection}
              disabled={loading || !selectedRole}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Updating...' : 'Continue'}
            </button>
          </div>

          <div className="text-center">
            <button
              onClick={() => navigate('/login')}
              className="text-indigo-600 hover:text-indigo-500 text-sm"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}