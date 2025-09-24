const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { requireAdmin } = require('../middleware/roleMiddleware');

// Validation middleware for booking creation
const validateBookingData = (req, res, next) => {
  const { parking_lot_id, start_time, end_time } = req.body;
  
  if (!parking_lot_id || !start_time || !end_time) {
    return res.status(400).json({ 
      error: 'Missing required fields: parking_lot_id, start_time, end_time' 
    });
  }

  // Validate date formats
  const startDate = new Date(start_time);
  const endDate = new Date(end_time);
  
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return res.status(400).json({ 
      error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)' 
    });
  }

  // Validate parking_lot_id is a number
  if (isNaN(parseInt(parking_lot_id))) {
    return res.status(400).json({ 
      error: 'parking_lot_id must be a valid number' 
    });
  }

  next();
};

// Validation middleware for booking updates
const validateBookingUpdate = (req, res, next) => {
  const { start_time, end_time } = req.body;
  
  // At least one field must be provided
  if (!start_time && !end_time) {
    return res.status(400).json({ 
      error: 'At least one field (start_time or end_time) must be provided for update' 
    });
  }

  // Validate date formats if provided
  if (start_time) {
    const startDate = new Date(start_time);
    if (isNaN(startDate.getTime())) {
      return res.status(400).json({ 
        error: 'Invalid start_time format. Use ISO 8601 format' 
      });
    }
  }

  if (end_time) {
    const endDate = new Date(end_time);
    if (isNaN(endDate.getTime())) {
      return res.status(400).json({ 
        error: 'Invalid end_time format. Use ISO 8601 format' 
      });
    }
  }

  next();
};

// Validate booking ID parameter
const validateBookingId = (req, res, next) => {
  const { id } = req.params;
  
  if (isNaN(parseInt(id))) {
    return res.status(400).json({ 
      error: 'Invalid booking ID. Must be a number' 
    });
  }

  next();
};

// Create a new booking
router.post('/', validateBookingData, bookingController.createBooking);

// Get user's bookings with optional filtering
router.get('/user', bookingController.getUserBookings);

// Get booking statistics for user
router.get('/user/stats', bookingController.getUserBookingStats);

// Search bookings by date range
router.get('/search', bookingController.searchBookings);

// Get a specific booking
router.get('/:id', validateBookingId, bookingController.getBooking);

// Update a booking
router.put('/:id', validateBookingId, validateBookingUpdate, bookingController.updateBooking);

// Cancel a booking
router.delete('/:id', validateBookingId, bookingController.cancelBooking);

// Get all bookings for a parking lot (admin function)
router.get('/parking-lot/:parking_lot_id', requireAdmin, bookingController.getParkingLotBookings);

// Admin routes for booking management
router.get('/admin/all', requireAdmin, bookingController.getAllBookings);
router.patch('/admin/:id/status', requireAdmin, validateBookingId, bookingController.updateBookingStatus);

module.exports = router;
