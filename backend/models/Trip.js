// models/Trip.js
import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema({
  tripId: { type: String, unique: true, required: true },
  
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Customer', 
    required: true 
  },
  driver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Driver',
    default: null 
  },
  vehicle: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Vehicle',
    default: null 
  },
  
  pickup: {
    address: { type: String, required: true },
    coordinates: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    }
  },
  
  destination: {
    address: { type: String, required: true },
    coordinates: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    }
  },
  
  requestedAt: { type: Date, default: Date.now },
  acceptedAt: Date,
  driverArrivedAt: Date,
  tripStartedAt: Date,
  tripEndedAt: Date,
  
  status: {
    type: String,
    enum: [
      'requested', 'searching', 'accepted', 'driver_arrived', 
      'in_progress', 'completed', 'cancelled', 'no_driver_found'
    ],
    default: 'requested'
  },
  
  vehicleType: { 
    type: String, 
    enum: ['bike', 'auto', 'mini', 'sedan', 'suv'],
    required: true 
  },
  
  estimatedDistance: Number,
  estimatedDuration: Number,
  actualDistance: Number,
  actualDuration: Number,
  
  fare: {
    baseFare: { type: Number, default: 0 },
    distanceFare: { type: Number, default: 0 },
    timeFare: { type: Number, default: 0 },
    totalFare: { type: Number, default: 0 },
    platformCommission: { type: Number, default: 0 },
    driverEarning: { type: Number, default: 0 }
  },
  
  paymentMethod: { 
    type: String, 
    enum: ['cash', 'card', 'wallet', 'upi'],
    default: 'cash'
  },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  
  customerRating: {
    rating: { type: Number, min: 1, max: 5 },
    feedback: String,
    ratedAt: Date
  },
  driverRating: {
    rating: { type: Number, min: 1, max: 5 },
    feedback: String,
    ratedAt: Date
  },
  
  cancellation: {
    cancelledBy: { type: String, enum: ['customer', 'driver', 'admin'] },
    reason: String,
    cancelledAt: Date,
    cancellationFee: { type: Number, default: 0 }
  }
}, { timestamps: true });

// Indexes for performance
tripSchema.index({ tripId: 1 });
tripSchema.index({ customer: 1 });
tripSchema.index({ driver: 1 });
tripSchema.index({ status: 1 });
tripSchema.index({ 'pickup.coordinates': '2dsphere' });

export const Trip = mongoose.model('Trip', tripSchema);
