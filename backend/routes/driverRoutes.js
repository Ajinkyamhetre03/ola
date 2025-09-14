// routes/driverRoutes.js
import express from 'express';
import { Driver } from '../models/Driver.js';
import { Trip } from '../models/Trip.js';
import { TripService } from '../services/tripService.js';
import { CloudinaryService } from '../services/cloudinaryService.js';

const router = express.Router();

// Upload driver documents
router.post('/documents/upload', async (req, res) => {
  try {
    const uploadMultiple = CloudinaryService.uploadMultiple('driver-documents', 5);
    
    uploadMultiple(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message
        });
      }
      
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
      }
      
      const { documentType } = req.body;
      const driver = await Driver.findById(req.user._id);
      
      if (!driver) {
        return res.status(404).json({
          success: false,
          message: 'Driver not found'
        });
      }
      
      // Update driver documents based on type
      const uploadedFiles = req.files.map(file => ({
        url: file.path,
        publicId: file.filename,
        originalName: file.originalname
      }));
      
      switch (documentType) {
        case 'profilePhoto':
          driver.documents.profilePhoto = uploadedFiles[0].url;
          break;
        case 'licensePhoto':
          driver.documents.licensePhoto = uploadedFiles[0].url;
          break;
        case 'aadharPhoto':
          driver.documents.aadharPhoto = uploadedFiles[0].url;
          break;
        case 'vehicleRC':
          driver.documents.vehicleRC = uploadedFiles[0].url;
          break;
        case 'insurance':
          driver.documents.insurance = uploadedFiles[0].url;
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid document type'
          });
      }
      
      await driver.save();
      
      res.json({
        success: true,
        message: 'Documents uploaded successfully',
        files: uploadedFiles,
        documents: driver.documents
      });
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get driver documents
router.get('/documents', async (req, res) => {
  try {
    const driver = await Driver.findById(req.user._id).select('documents');
    
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }
    
    res.json({
      success: true,
      documents: driver.documents
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update bank details
router.patch('/bank-details', async (req, res) => {
  try {
    const { accountNumber, ifscCode, accountHolderName } = req.body;
    
    if (!accountNumber || !ifscCode || !accountHolderName) {
      return res.status(400).json({
        success: false,
        message: 'All bank details are required'
      });
    }
    
    const driver = await Driver.findByIdAndUpdate(
      req.user._id,
      {
        bankDetails: {
          accountNumber,
          ifscCode,
          accountHolderName
        }
      },
      { new: true }
    ).select('bankDetails');
    
    res.json({
      success: true,
      message: 'Bank details updated successfully',
      bankDetails: driver.bankDetails
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update driver status (online/offline)
router.patch('/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['online', 'offline'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid status. Use online or offline' 
      });
    }
    
    const driver = await Driver.findByIdAndUpdate(
      req.user._id, 
      { status }, 
      { new: true }
    );
    
    res.json({
      success: true,
      message: `Driver status updated to ${status}`,
      status: driver.status
    });
    
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Update driver location
router.patch('/location', async (req, res) => {
  try {
    const { latitude, longitude, address } = req.body;

    const driver = await Driver.findByIdAndUpdate(
      req.user._id,
      {
        currentLocation: {
          type: 'Point',
          coordinates: [longitude, latitude], // IMPORTANT: [lng, lat]
          address,
          lastUpdated: new Date()
        }
      },
      { new: true }
    );

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    res.json({
      success: true,
      message: 'Location updated successfully',
      location: driver.currentLocation
    });
    
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});


// Get active trip for driver
router.get('/active-trip', async (req, res) => {
  try {
    const activeTrip = await Trip.findOne({
      driver: req.user._id,
      status: { $in: ['accepted', 'driver_arrived', 'in_progress'] }
    })
    .populate('customer', 'name phone rating')
    .populate('vehicle', 'registrationNumber vehicleType brand model color');
    
    if (!activeTrip) {
      return res.json({
        success: true,
        message: 'No active trip',
        trip: null
      });
    }
    
    res.json({
      success: true,
      trip: activeTrip
    });
    
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get driver earnings summary
router.get('/earnings', async (req, res) => {
  try {
    const { period = 'today' } = req.query;
    let startDate, endDate = new Date();
    
    switch (period) {
      case 'today':
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      default:
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
    }
    
    const trips = await Trip.find({
      driver: req.user._id,
      status: 'completed',
      tripEndedAt: { $gte: startDate, $lte: endDate }
    });
    
    const totalEarnings = trips.reduce((sum, trip) => sum + trip.fare.driverEarning, 0);
    const totalTrips = trips.length;
    const totalDistance = trips.reduce((sum, trip) => sum + (trip.actualDistance || 0), 0);
    
    res.json({
      success: true,
      earnings: {
        totalEarnings,
        totalTrips,
        totalDistance,
        averageEarningPerTrip: totalTrips > 0 ? totalEarnings / totalTrips : 0,
        period
      }
    });
    
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get driver trip history
router.get('/trips', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { driver: req.user._id };
    
    if (status) query.status = status;
    
    const trips = await Trip.find(query)
      .populate('customer', 'name rating')
      .populate('vehicle', 'registrationNumber vehicleType')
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
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

export default router;
