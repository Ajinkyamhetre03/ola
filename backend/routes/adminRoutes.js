// routes/adminRoutes.js
import express from 'express';
import { Admin } from '../models/Admin.js';
import { Driver } from '../models/Driver.js';
import { Customer } from '../models/Customer.js';
import { Trip } from '../models/Trip.js';
import { Vehicle } from '../models/Vehicle.js';
import { Payment } from '../models/Payment.js';

const router = express.Router();

// Get dashboard analytics
router.get('/dashboard', async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const totalDrivers = await Driver.countDocuments();
    const totalTrips = await Trip.countDocuments();
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      success: true,
      analytics: {
        totalCustomers,
        totalDrivers,
        totalTrips,
        totalRevenue: totalRevenue[0]?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all drivers
router.get('/drivers', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = status ? { status } : {};
    
    const drivers = await Driver.find(query)
      .populate('currentVehicle')
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Driver.countDocuments(query);
    
    res.json({
      success: true,
      drivers,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


router.get('/drivers', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = status ? { status } : {};
    
    const drivers = await Driver.find(query)
      .populate('currentVehicle')
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Driver.countDocuments(query);
    
    res.json({
      success: true,
      drivers,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Approve/Reject driver
router.patch('/drivers/:driverId/verify', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { isVerified } = req.body;
    
    const driver = await Driver.findByIdAndUpdate(
      driverId,
      { isVerified },
      { new: true }
    ).select('-password');
    
    res.json({
      success: true,
      message: `Driver ${isVerified ? 'approved' : 'rejected'} successfully`,
      driver
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;