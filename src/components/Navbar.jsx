import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/SimpleAuthContext';
import { Menu, X, MapPin, User, LogOut } from 'lucide-react';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const getDashboardLink = () => {
    if (!user?.user_metadata?.role) return '/dashboard/user';
    
    switch (user.user_metadata.role) {
      case 'admin':
        return '/dashboard/admin';
      case 'owner':
        return '/dashboard/owner';
      default:
        return '/dashboard/user';
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="container-responsive">
        <div className="flex justify-between items-center h-14 sm:h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <MapPin className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
            <span className="text-lg sm:text-xl font-bold text-gray-900">ParkEasy</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6 xl:space-x-8">
            <Link 
              to="/search" 
              className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
            >
              Find Parking
            </Link>
            <Link 
              to="/how-it-works" 
              className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
            >
              How It Works
            </Link>
            <Link 
              to="/list-space" 
              className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
            >
              List Your Space
            </Link>
            <Link 
              to="/map-demo" 
              className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
            >
              🗺️ Map Demo
            </Link>

            {/* User Menu */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-3 xl:space-x-4">
                <Link
                  to={getDashboardLink()}
                  className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden xl:inline">Dashboard</span>
                </Link>
                <Link
                  to="/profile"
                  className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base hidden xl:inline"
                >
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden xl:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3 xl:space-x-4">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-blue-600 transition-colors font-medium text-sm xl:text-base"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="bg-blue-600 text-white px-3 py-1.5 xl:px-4 xl:py-2 rounded-md hover:bg-blue-700 transition-colors font-medium text-sm xl:text-base"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-700 hover:text-blue-600 transition-colors p-2"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? (
                <X className="h-5 w-5 sm:h-6 sm:w-6" />
              ) : (
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-gray-200 bg-white">
            <div className="flex flex-col space-y-3">
              <Link 
                to="/search" 
                className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Find Parking
              </Link>
              <Link 
                to="/how-it-works" 
                className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                How It Works
              </Link>
              <Link 
                to="/list-space" 
                className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                List Your Space
              </Link>
              <Link 
                to="/map-demo" 
                className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                🗺️ Map Demo
              </Link>

              {isAuthenticated ? (
                <div className="flex flex-col space-y-3 pt-4 border-t border-gray-200">
                  <Link
                    to={getDashboardLink()}
                    className="flex items-center space-x-2 text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/profile"
                    className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Profile
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center space-x-2 text-left text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col space-y-3 pt-4 border-t border-gray-200">
                  <Link
                    to="/login"
                    className="text-gray-700 hover:text-blue-600 transition-colors py-2 px-1 text-base font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="bg-blue-600 text-white px-4 py-3 rounded-md hover:bg-blue-700 transition-colors text-center font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;

