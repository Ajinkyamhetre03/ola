// models/Admin.js
import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { 
    type: String, 
    enum: ['super_admin', 'admin', 'moderator'], 
    default: 'admin' 
  },
  permissions: [{
    type: String,
    enum: [
      'manage_users', 'manage_drivers', 'manage_trips', 
      'manage_payments', 'manage_vehicles', 'view_analytics',
      'manage_admins', 'system_settings'
    ]
  }],
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin' 
  }
}, { timestamps: true });

export const Admin = mongoose.model('Admin', adminSchema);