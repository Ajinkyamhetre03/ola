// middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import { Customer } from '../models/Customer.js';
import { Driver } from '../models/Driver.js';
import { Admin } from '../models/Admin.js';

export const authMiddleware = async (req, res, next) => {
try {
const token = req.header('Authorization')?.replace('Bearer ', '');

if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access denied. No token provided.' 
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    let user;
    switch (decoded.userType) {
      case 'customer':
        user = await Customer.findById(decoded._id);
        break;
      case 'driver':
        user = await Driver.findById(decoded._id);
        break;
      case 'admin':
        user = await Admin.findById(decoded._id);
        break;
    }
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token' 
      });
    }
    
    req.user = user;
    req.user.userType = decoded.userType;
    next();
    
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Invalid token' 
    });
  }
};

// middleware/validation.js
import Joi from 'joi';

export const validateRegistration = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
    password: Joi.string().min(6).required(),
    licenseNumber: Joi.string().when('$userType', {
      is: 'driver',
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    licenseExpiry: Joi.date().when('$userType', {
      is: 'driver',
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    aadharNumber: Joi.string().when('$userType', {
      is: 'driver',
      then: Joi.required(),
      otherwise: Joi.optional()
    })
  });
  
  const { error } = schema.validate(req.body, { 
    context: { userType: req.path.includes('driver') ? 'driver' : 'customer' }
  });
  
  if (error) {
    return res.status(400).json({ 
      success: false, 
      message: error.details[0].message 
    });
  }
  
  next();
};

export const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
    userType: Joi.string().valid('customer', 'driver', 'admin').optional()
  });
  
  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ 
      success: false, 
      message: error.details[0].message 
    });
  }
  
  next();
};

export const validateTrip = (req, res, next) => {
  const schema = Joi.object({
    pickup: Joi.object({
      address: Joi.string().required(),
      coordinates: Joi.object({
        latitude: Joi.number().required(),
        longitude: Joi.number().required()
      }).required()
    }).required(),
    destination: Joi.object({
      address: Joi.string().required(),
      coordinates: Joi.object({
        latitude: Joi.number().required(),
        longitude: Joi.number().required()
      }).required()
    }).required(),
    vehicleType: Joi.string().valid('bike', 'auto', 'mini', 'sedan', 'suv').required(),
    paymentMethod: Joi.string().valid('cash', 'card', 'wallet', 'upi').required()
  });
  
  const { error } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({ 
      success: false, 
      message: error.details[0].message 
    });
  }
  
  next();
};

// middleware/errorHandler.js
export const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(error => error.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors
    });
  }
  
  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate field value entered'
    });
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
  
  res.status(500).json({
    success: false,
    message: 'Server Error'
  });
};
