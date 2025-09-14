// routes/vehicleRoutes.js
import express from 'express';
import { Vehicle } from '../models/Vehicle.js';
import { Driver } from '../models/Driver.js';

const router = express.Router();

// Get all vehicles
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, vehicleType, status } = req.query;
    const query = {};
    
    if (vehicleType) query.vehicleType = vehicleType;
    if (status) query.status = status;
    
    const vehicles = await Vehicle.find(query)
      .populate('currentDriver', 'name phone')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Vehicle.countDocuments(query);
    
    res.json({
      success: true,
      vehicles,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add new vehicle
router.post('/', async (req, res) => {
  try {
    const vehicleData = req.body;
    
    // Check if vehicle already exists
    const existingVehicle = await Vehicle.findOne({ 
      registrationNumber: vehicleData.registrationNumber.toUpperCase() 
    });
    
    if (existingVehicle) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle with this registration number already exists'
      });
    }
    
    const vehicle = new Vehicle(vehicleData);
    await vehicle.save();
    
    res.status(201).json({
      success: true,
      message: 'Vehicle added successfully',
      vehicle
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Assign vehicle to driver
router.post('/assign', async (req, res) => {
  try {
    const { vehicleId, driverId } = req.body;
    
    const vehicle = await Vehicle.findById(vehicleId);
    const driver = await Driver.findById(driverId);
    
    if (!vehicle || !driver) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle or Driver not found'
      });
    }
    
    if (vehicle.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: 'Vehicle is not available for assignment'
      });
    }
    
    // Unassign previous vehicle from driver if exists
    if (driver.currentVehicle) {
      await Vehicle.findByIdAndUpdate(driver.currentVehicle, {
        status: 'available',
        currentDriver: null
      });
    }
    
    // Assign new vehicle
    vehicle.status = 'assigned';
    vehicle.currentDriver = driverId;
    await vehicle.save();
    
    driver.currentVehicle = vehicleId;
    await driver.save();
    
    res.json({
      success: true,
      message: 'Vehicle assigned successfully',
      vehicle,
      driver: { _id: driver._id, name: driver.name }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
