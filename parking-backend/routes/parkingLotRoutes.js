const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const parkingLotController = require('../controllers/parkingLotController');
const { authenticateUser, authorizeRoles } = require('../middleware/auth');

// Input validation middleware
const validateCreateParkingLot = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('total_spaces').isInt({ min: 1 }).withMessage('Total spaces must be at least 1'),
  body('price_per_hour').isFloat({ min: 0 }).withMessage('Price per hour must be a non-negative number'),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
  body('features').optional().isArray(),
  body('is_24_hours').optional().isBoolean(),
  body('opening_time').optional().matches(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/),
  body('closing_time').optional().matches(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/)
];

const validatePagination = [
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be a non-negative integer'),
  query('min_price').optional().isFloat({ min: 0 }),
  query('max_price').optional().isFloat({ min: 0 })
];

const validateIdParam = [
  param('id').isUUID().withMessage('Invalid parking lot ID')
];

// Apply authentication middleware to all routes
router.use(authenticateUser);

/**
 * @swagger
 * tags:
 *   name: Parking Lots
 *   description: Parking lot management endpoints
 */

/**
 * @swagger
 * /api/parking-lots:
 *   post:
 *     summary: Create a new parking lot
 *     tags: [Parking Lots]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ParkingLot'
 *     responses:
 *       201:
 *         description: Parking lot created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Insufficient permissions
 */
router.post(
  '/',
  authorizeRoles(['owner', 'admin']),
  validateCreateParkingLot,
  parkingLotController.createParkingLot
);

/**
 * @swagger
 * /api/parking-lots:
 *   get:
 *     summary: Get all parking lots with optional filters
 *     tags: [Parking Lots]
 *     parameters:
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *         description: Filter by location (searches name and address)
 *       - in: query
 *         name: min_price
 *         schema:
 *           type: number
 *         description: Minimum price per hour
 *       - in: query
 *         name: max_price
 *         schema:
 *           type: number
 *         description: Maximum price per hour
 *       - in: query
 *         name: features
 *         schema:
 *           type: string
 *         description: Comma-separated list of features
 *       - in: query
 *         name: available_only
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Only show lots with available spaces
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of results per page
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Pagination offset
 *     responses:
 *       200:
 *         description: List of parking lots
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 parkingLots:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ParkingLot'
 *                 total:
 *                   type: integer
 *                 limit:
 *                   type: integer
 *                 offset:
 *                   type: integer
 */
router.get('/', validatePagination, parkingLotController.getAllParkingLots);

// Apply authentication to protected routes
router.use(authorizeRoles(['owner', 'admin']));

/**
 * @swagger
 * /api/parking-lots/my-lots:
 *   get:
 *     summary: Get parking lots owned by the current user
 *     tags: [Parking Lots]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's parking lots
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ParkingLot'
 *       401:
 *         description: Unauthorized
 */
router.get('/my-lots', parkingLotController.getMyParkingLots);

/**
 * @swagger
 * /api/parking-lots/{id}:
 *   get:
 *     summary: Get a parking lot by ID
 *     tags: [Parking Lots]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Parking lot ID
 *     responses:
 *       200:
 *         description: Parking lot details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ParkingLot'
 *       404:
 *         description: Parking lot not found
 */
router.get('/:id', validateIdParam, parkingLotController.getParkingLotById);

/**
 * @swagger
 * /api/parking-lots/{id}/stats:
 *   get:
 *     summary: Get statistics for a parking lot
 *     tags: [Parking Lots]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Parking lot ID
 *     responses:
 *       200:
 *         description: Parking lot statistics
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ParkingLotStats'
 *       403:
 *         description: Forbidden - Not the owner or admin
 *       404:
 *         description: Parking lot not found
 */
router.get('/:id/stats', validateIdParam, parkingLotController.getParkingLotStats);

/**
 * @swagger
 * /api/parking-lots/{id}:
 *   put:
 *     summary: Update a parking lot
 *     tags: [Parking Lots]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Parking lot ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateParkingLot'
 *     responses:
 *       200:
 *         description: Parking lot updated successfully
 *       400:
 *         description: Invalid input data
 *       403:
 *         description: Forbidden - Not the owner or admin
 *       404:
 *         description: Parking lot not found
 */
router.put(
  '/:id',
  validateIdParam,
  validateCreateParkingLot,
  parkingLotController.updateParkingLot
);

/**
 * @swagger
 * /api/parking-lots/{id}:
 *   delete:
 *     summary: Delete or deactivate a parking lot
 *     tags: [Parking Lots]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Parking lot ID
 *       - in: query
 *         name: permanent
 *         schema:
 *           type: boolean
 *           default: false
 *         description: If true, permanently deletes the parking lot (admin only)
 *     responses:
 *       200:
 *         description: Parking lot deleted/deactivated successfully
 *       400:
 *         description: Cannot delete parking lot with active bookings
 *       403:
 *         description: Forbidden - Not the owner or admin
 *       404:
 *         description: Parking lot not found
 */
router.delete('/:id', validateIdParam, parkingLotController.deleteParkingLot);

module.exports = router;