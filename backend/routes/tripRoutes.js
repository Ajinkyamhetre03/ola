// routes/tripRoutes.js
import express from 'express';
import { Trip } from '../models/Trip.js';
import { TripService } from '../services/tripService.js';

const router = express.Router();

// Book a new trip
router.post('/book',  async (req, res) => {
  try {
    const result = await TripService.bookTrip(req.user._id, req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Accept trip (driver)
router.post('/accept', async (req, res) => {
  try {
    const { tripId } = req.body;
    const result = await TripService.acceptTrip(req.user._id, tripId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Driver arrived
router.post('/arrived', async (req, res) => {
  try {
    const { tripId } = req.body;
    const result = await TripService.driverArrived(req.user._id, tripId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Start trip
router.post('/start', async (req, res) => {
  try {
    const { tripId, startLocation } = req.body;
    const result = await TripService.startTrip(req.user._id, tripId, startLocation);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Complete trip
router.post('/complete', async (req, res) => {
  try {
    const { tripId, endLocation, actualDistance } = req.body;
    const result = await TripService.completeTrip(req.user._id, tripId, endLocation, actualDistance);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Cancel trip
router.post('/cancel', async (req, res) => {
  try {
    const { tripId, reason } = req.body;
    const cancelledBy = req.user.userType || 'customer';
    const result = await TripService.cancelTrip(req.user._id, tripId, cancelledBy, reason);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get trip details
router.get('/:tripId', async (req, res) => {
  try {
    const { tripId } = req.params;
    const result = await TripService.getTripDetails(tripId, req.user._id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get user's trip history
router.get('/history/all', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { customer: req.user._id };
    
    if (status) query.status = status;
    
    const trips = await Trip.find(query)
      .populate('driver', 'name rating')
      .populate('vehicle', 'registrationNumber vehicleType brand model')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Trip.countDocuments(query);
    
    res.json({
      success: true,
      trips,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;