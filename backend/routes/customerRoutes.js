// routes/customerRoutes.js
import express from 'express';
import { Customer } from '../models/Customer.js';
import { Trip } from '../models/Trip.js';
import { CloudinaryService } from '../services/cloudinaryService.js';

const router = express.Router();

// Upload profile image
router.post('/profile/upload', async (req, res) => {
  try {
    const uploadSingle = CloudinaryService.uploadSingle('customer-profiles');
    
    uploadSingle(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message
        });
      }
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }
      
      const customer = await Customer.findByIdAndUpdate(
        req.user._id,
        { profileImage: req.file.path },
        { new: true }
      ).select('-password');
      
      res.json({
        success: true,
        message: 'Profile image uploaded successfully',
        profileImage: req.file.path,
        customer
      });
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update customer profile
router.patch('/profile', async (req, res) => {
  try {
    const { name, preferences } = req.body;
    const updateData = {};
    
    if (name) updateData.name = name;
    if (preferences) updateData.preferences = preferences;
    
    const customer = await Customer.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true }
    ).select('-password');
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      customer
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Add/Update address
router.post('/address', async (req, res) => {
  try {
    const { label, address, coordinates, isDefault } = req.body;
    
    const customer = await Customer.findById(req.user._id);
    
    // If this is default address, make others non-default
    if (isDefault) {
      customer.addresses.forEach(addr => addr.isDefault = false);
    }
    
    customer.addresses.push({
      label,
      address,
      coordinates,
      isDefault: isDefault || customer.addresses.length === 0
    });
    
    await customer.save();
    
    res.json({
      success: true,
      message: 'Address added successfully',
      addresses: customer.addresses
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get customer addresses
router.get('/addresses', async (req, res) => {
  try {
    const customer = await Customer.findById(req.user._id).select('addresses');
    
    res.json({
      success: true,
      addresses: customer.addresses
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Delete address
router.delete('/address/:addressId', async (req, res) => {
  try {
    const { addressId } = req.params;
    
    const customer = await Customer.findById(req.user._id);
    customer.addresses = customer.addresses.filter(
      addr => addr._id.toString() !== addressId
    );
    
    await customer.save();
    
    res.json({
      success: true,
      message: 'Address deleted successfully',
      addresses: customer.addresses
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get wallet balance
router.get('/wallet', async (req, res) => {
  try {
    const customer = await Customer.findById(req.user._id).select('walletBalance');
    
    res.json({
      success: true,
      walletBalance: customer.walletBalance
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Add money to wallet (would integrate with payment gateway)
router.post('/wallet/add', async (req, res) => {
  try {
    const { amount } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }
    
    // In real implementation, process payment first
    const customer = await Customer.findByIdAndUpdate(
      req.user._id,
      { $inc: { walletBalance: amount } },
      { new: true }
    ).select('walletBalance');
    
    res.json({
      success: true,
      message: 'Money added to wallet successfully',
      walletBalance: customer.walletBalance
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
