// models/Customer.js
import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true, minlength: 6 },
  profileImage: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  
  addresses: [{
    label: String,
    address: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    isDefault: { type: Boolean, default: false }
  }],
  
  preferences: {
    preferredVehicleType: { type: String, enum: ['bike', 'auto', 'mini', 'sedan', 'suv'] },
    preferredPaymentMethod: { type: String, enum: ['cash', 'card', 'wallet', 'upi'] }
  },
  
  totalTrips: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  rating: { type: Number, default: 5.0, min: 1, max: 5 },
  walletBalance: { type: Number, default: 0 }
}, { timestamps: true });

export const Customer = mongoose.model('Customer', customerSchema);
