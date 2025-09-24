/**
 * @swagger
 * components:
 *   schemas:
 *     ParkingLot:
 *       type: object
 *       required:
 *         - name
 *         - location
 *         - total_spaces
 *         - price_per_hour
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The auto-generated ID of the parking lot
 *         name:
 *           type: string
 *           description: The name of the parking lot
 *         location:
 *           type: string
 *           description: Physical address of the parking lot
 *         description:
 *           type: string
 *           description: Detailed description of the parking lot
 *         total_spaces:
 *           type: integer
 *           minimum: 1
 *           description: Total number of parking spaces available
 *         available_spaces:
 *           type: integer
 *           minimum: 0
 *           description: Number of currently available parking spaces
 *         price_per_hour:
 *           type: number
 *           minimum: 0
 *           description: Price per hour in local currency
 *         latitude:
 *           type: number
 *           format: float
 *           minimum: -90
 *           maximum: 90
 *           description: Latitude coordinate of the parking lot
 *         longitude:
 *           type: number
 *           format: float
 *           minimum: -180
 *           maximum: 180
 *           description: Longitude coordinate of the parking lot
 *         features:
 *           type: array
 *           items:
 *             type: string
 *             enum: ["covered", "security", "lighting", "cctv", "disabled_access", "ev_charging", "valet"]
 *           description: List of available features
 *         is_24_hours:
 *           type: boolean
 *           default: false
 *           description: Whether the parking lot operates 24/7
 *         opening_time:
 *           type: string
 *           format: time
 *           pattern: '^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$'
 *           description: Opening time (required if not 24 hours)
 *         closing_time:
 *           type: string
 *           format: time
 *           pattern: '^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$'
 *           description: Closing time (required if not 24 hours)
 *         is_active:
 *           type: boolean
 *           default: true
 *           description: Whether the parking lot is currently active
 *         owner_id:
 *           type: string
 *           format: uuid
 *           description: ID of the user who owns the parking lot
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Timestamp when the parking lot was created
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Timestamp when the parking lot was last updated
 * 
 *     UpdateParkingLot:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *           description: The name of the parking lot
 *         location:
 *           type: string
 *           description: Physical address of the parking lot
 *         description:
 *           type: string
 *           description: Detailed description of the parking lot
 *         total_spaces:
 *           type: integer
 *           minimum: 1
 *           description: Total number of parking spaces available
 *         price_per_hour:
 *           type: number
 *           minimum: 0
 *           description: Price per hour in local currency
 *         latitude:
 *           type: number
 *           format: float
 *           minimum: -90
 *           maximum: 90
 *           description: Latitude coordinate of the parking lot
 *         longitude:
 *           type: number
 *           format: float
 *           minimum: -180
 *           maximum: 180
 *           description: Longitude coordinate of the parking lot
 *         features:
 *           type: array
 *           items:
 *             type: string
 *           description: List of available features
 *         is_24_hours:
 *           type: boolean
 *           description: Whether the parking lot operates 24/7
 *         opening_time:
 *           type: string
 *           format: time
 *           pattern: '^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$'
 *           description: Opening time (required if not 24 hours)
 *         closing_time:
 *           type: string
 *           format: time
 *           pattern: '^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$'
 *           description: Closing time (required if not 24 hours)
 *         is_active:
 *           type: boolean
 *           description: Whether the parking lot is currently active
 * 
 *     ParkingLotStats:
 *       type: object
 *       properties:
 *         parkingLot:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             name:
 *               type: string
 *             totalSpaces:
 *               type: integer
 *             availableSpaces:
 *               type: integer
 *             occupancyRate:
 *               type: string
 *               description: Occupancy rate as a percentage (e.g., "75.50%")
 *         bookingStats:
 *           type: object
 *           properties:
 *             totalBookings:
 *               type: integer
 *               description: Total number of bookings
 *             activeBookings:
 *               type: integer
 *               description: Number of active bookings
 *             completedBookings:
 *               type: integer
 *               description: Number of completed bookings
 *             cancelledBookings:
 *               type: integer
 *               description: Number of cancelled bookings
 *             recentBookings:
 *               type: integer
 *               description: Number of bookings in the last 30 days
 *             totalRevenue:
 *               type: string
 *               description: Total revenue from completed bookings (formatted as string)
 * 
 *     Error:
 *       type: object
 *       properties:
 *         error:
 *           type: string
 *           description: Error message
 * 
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: JWT token obtained during authentication
 * 
 *   parameters:
 *     idParam:
 *       in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 *       description: Parking lot ID
 * 
 *   responses:
 *     UnauthorizedError:
 *       description: Access token is missing or invalid
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     ForbiddenError:
 *       description: Insufficient permissions to access the resource
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     NotFoundError:
 *       description: The requested resource was not found
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     ValidationError:
 *       description: Invalid input data
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
