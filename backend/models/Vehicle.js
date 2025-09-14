// models/Vehicle.js
import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema({
  registrationNumber: { type: String, required: true, unique: true, uppercase: true },
  vehicleType: { 
    type: String, 
    required: true,
    enum: ['bike', 'auto', 'mini', 'sedan', 'suv'] 
  },
  brand: { type: String, required: true },
  model: { type: String, required: true },
  year: { type: Number, required: true },
  color: { type: String, required: true },
  seatingCapacity: { type: Number, required: true },
  
  status: { 
    type: String, 
    enum: ['available', 'assigned', 'maintenance', 'inactive'], 
    default: 'available' 
  },
  
  currentDriver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Driver',
    default: null 
  },
  
  baseFare: { type: Number, required: true },
  perKmRate: { type: Number, required: true },
  perMinuteRate: { type: Number, required: true },
  
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);
