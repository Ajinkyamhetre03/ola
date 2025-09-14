// models/Driver.js
import mongoose from 'mongoose';

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true,  },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true, minlength: 6 },
  profileImage: { type: String, default: '' },
  
  licenseNumber: { type: String, required: true, unique: true },
  licenseExpiry: { type: Date, required: true },
  aadharNumber: { type: String, required: true },
  
  status: { 
    type: String, 
    enum: ['offline', 'online', 'busy', 'inactive'], 
    default: 'offline' 
  },
  
currentLocation: {
  type: {
    type: String,
    enum: ['Point'],  // Must be "Point"
    default: 'Point'
  },
  coordinates: {
    type: [Number],   // [longitude, latitude]
    required: false,
    default: [0, 0]
  },
  address: { type: String },
  lastUpdated: { type: Date, default: Date.now }
},

  totalTrips: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  rating: { type: Number, default: 5.0, min: 1, max: 5 },
  completionRate: { type: Number, default: 100 },
  
  documents: {
    profilePhoto: String,
    licensePhoto: String,
    aadharPhoto: String,
    vehicleRC: String,
    insurance: String
  },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  currentVehicle: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Vehicle',
    default: null 
  },
  
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String
  },
  
  walletBalance: { type: Number, default: 0 }
}, { timestamps: true });

// Geospatial index for location-based queries
driverSchema.index({ currentLocation: '2dsphere' });

export const Driver = mongoose.model('Driver', driverSchema);
