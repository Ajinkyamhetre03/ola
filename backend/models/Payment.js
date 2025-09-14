// models/Payment.js
import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  paymentId: { type: String, unique: true, required: true },
  trip: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Trip', 
    required: true 
  },
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Customer', 
    required: true 
  },
  driver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Driver' 
  },
  
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  
  paymentMethod: { 
    type: String, 
    enum: ['cash', 'paypal', 'wallet'], 
    required: true 
  },
  
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  // PayPal specific fields
  paypalOrderId: String,
  paypalPaymentId: String,
  paypalPayerId: String,
  
  // Transaction details
  transactionFee: { type: Number, default: 0 },
  netAmount: Number,
  
  // Refund information
  refund: {
    refundId: String,
    amount: Number,
    reason: String,
    refundedAt: Date
  },
  
  // Timestamps
  initiatedAt: { type: Date, default: Date.now },
  completedAt: Date,
  failedAt: Date,
  
  metadata: {
    ipAddress: String,
    userAgent: String,
    deviceInfo: String
  }
}, { timestamps: true });

// Indexes
paymentSchema.index({ paymentId: 1 });
paymentSchema.index({ trip: 1 });
paymentSchema.index({ customer: 1 });
paymentSchema.index({ status: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);