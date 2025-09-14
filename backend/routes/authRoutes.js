// routes/authRoutes.js
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Customer } from '../models/Customer.js';
import { Driver } from '../models/Driver.js';
import { Admin } from '../models/Admin.js';

const router = express.Router();

// Register Customer
router.post('/register/customer',  async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    
    // Check if user already exists
    const existingUser = await Customer.findOne({ 
      $or: [{ email }, { phone }] 
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User already exists with this email or phone' 
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create customer
    const customer = new Customer({
      name,
      email,
      phone,
      password: hashedPassword
    });
    
    await customer.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        _id: customer._id, 
        userType: 'customer' 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );
    
    res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      token,
      user: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        userType: 'customer'
      }
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed', 
      error: error.message 
    });
  }
});

// Register Driver
router.post('/register/driver',  async (req, res) => {
  try {
    const { 
      name, email, phone, password, 
      licenseNumber, licenseExpiry, aadharNumber 
    } = req.body;
    
    // Check if driver already exists
    const existingDriver = await Driver.findOne({ 
      $or: [{ email }, { phone }, { licenseNumber }] 
    });
    
    if (existingDriver) {
      return res.status(400).json({ 
        success: false, 
        message: 'Driver already exists with this email, phone, or license number' 
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create driver
    const driver = new Driver({
      name,
      email,
      phone,
      password: hashedPassword,
      licenseNumber,
      licenseExpiry: new Date(licenseExpiry),
      aadharNumber
    });
    
    await driver.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        _id: driver._id, 
        userType: 'driver' 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );
    
    res.status(201).json({
      success: true,
      message: 'Driver registered successfully',
      token,
      user: {
        _id: driver._id,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        userType: 'driver',
        isVerified: driver.isVerified
      }
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Driver registration failed', 
      error: error.message 
    });
  }
});

// Login
router.post('/login',  async (req, res) => {
  try {
    const { email, password, userType = 'customer' } = req.body;
    
    let user;
    let Model;
    
    // Determine which model to use
    switch (userType) {
      case 'customer':
        Model = Customer;
        break;
      case 'driver':
        Model = Driver;
        break;
      case 'admin':
        Model = Admin;
        break;
      default:
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid user type' 
        });
    }
    
    // Find user
    user = await Model.findOne({ email });
    
    if (!user) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }
    
    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }
    
    // Check if account is active
    if (!user.isActive) {
      return res.status(400).json({ 
        success: false, 
        message: 'Account is deactivated' 
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        _id: user._id, 
        userType 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );
    
    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;
    userResponse.userType = userType;
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Login failed', 
      error: error.message 
    });
  }
});

// Get current user profile
router.get('/profile', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    let user;
    
    switch (decoded.userType) {
      case 'customer':
        user = await Customer.findById(decoded._id).select('-password');
        break;
      case 'driver':
        user = await Driver.findById(decoded._id)
          .select('-password')
          .populate('currentVehicle');
        break;
      case 'admin':
        user = await Admin.findById(decoded._id).select('-password');
        break;
      default:
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid user type' 
        });
    }
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    const userResponse = user.toObject();
    userResponse.userType = decoded.userType;
    
    res.json({
      success: true,
      user: userResponse
    });
    
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Invalid token' 
    });
  }
});

export default router;
