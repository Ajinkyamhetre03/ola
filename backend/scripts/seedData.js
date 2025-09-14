// scripts/seedData.js - Seed data for testing
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Customer } from '../models/Customer.js';
import { Driver } from '../models/Driver.js';
import { Vehicle } from '../models/Vehicle.js';
import { Admin } from '../models/Admin.js';

dotenv.config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ride-sharing');
    console.log('Connected to MongoDB');

    // Clear existing data
    await Customer.deleteMany({});
    await Driver.deleteMany({});
    await Vehicle.deleteMany({});
    await Admin.deleteMany({});

    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create test customers
    const customers = await Customer.create([
      {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '1234567890',
        password: hashedPassword,
        isActive: true,
        isVerified: true,
        walletBalance: 500,
        addresses: [{
          label: 'Home',
          address: '123 Main St, New York, NY',
          coordinates: { latitude: 40.7128, longitude: -74.0060 },
          isDefault: true
        }],
        preferences: {
          preferredVehicleType: 'sedan',
          preferredPaymentMethod: 'wallet'
        }
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '0987654321',
        password: hashedPassword,
        isActive: true,
        isVerified: true,
        walletBalance: 300
      }
    ]);

    // Create test vehicles
    const vehicles = await Vehicle.create([
      {
        registrationNumber: 'ABC123',
        vehicleType: 'sedan',
        brand: 'Toyota',
        model: 'Camry',
        year: 2020,
        color: 'White',
        seatingCapacity: 4,
        baseFare: 50,
        perKmRate: 12,
        perMinuteRate: 2
      },
      {
        registrationNumber: 'XYZ789',
        vehicleType: 'mini',
        brand: 'Honda',
        model: 'City',
        year: 2021,
        color: 'Blue',
        seatingCapacity: 4,
        baseFare: 30,
        perKmRate: 10,
        perMinuteRate: 1.5
      },
      {
        registrationNumber: 'MNO456',
        vehicleType: 'bike',
        brand: 'Honda',
        model: 'Activa',
        year: 2022,
        color: 'Red',
        seatingCapacity: 2,
        baseFare: 20,
        perKmRate: 8,
        perMinuteRate: 1
      }
    ]);

    // Create test drivers
    const drivers = await Driver.create([
      {
        name: 'Mike Wilson',
        email: 'mike@example.com',
        phone: '5551234567',
        password: hashedPassword,
        licenseNumber: 'DL123456789',
        licenseExpiry: new Date('2025-12-31'),
        aadharNumber: '123456789012',
        status: 'online',
        isVerified: true,
        currentVehicle: vehicles[0]._id,
        currentLocation: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: 'Manhattan, NY',
          lastUpdated: new Date()
        },
        totalTrips: 150,
        totalEarnings: 25000,
        rating: 4.8,
        walletBalance: 1500,
        bankDetails: {
          accountNumber: '1234567890',
          ifscCode: 'HDFC0001234',
          accountHolderName: 'Mike Wilson'
        }
      },
      {
        name: 'Sarah Johnson',
        email: 'sarah@example.com',
        phone: '5559876543',
        password: hashedPassword,
        licenseNumber: 'DL987654321',
        licenseExpiry: new Date('2026-06-30'),
        aadharNumber: '987654321098',
        status: 'online',
        isVerified: true,
        currentVehicle: vehicles[1]._id,
        currentLocation: {
          latitude: 40.7589,
          longitude: -73.9851,
          address: 'Times Square, NY',
          lastUpdated: new Date()
        },
        totalTrips: 200,
        totalEarnings: 30000,
        rating: 4.9,
        walletBalance: 2000
      }
    ]);

    // Update vehicles with drivers
    await Vehicle.findByIdAndUpdate(vehicles[0]._id, {
      status: 'assigned',
      currentDriver: drivers[0]._id
    });

    await Vehicle.findByIdAndUpdate(vehicles[1]._id, {
      status: 'assigned',
      currentDriver: drivers[1]._id
    });

    // Create admin
    await Admin.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'super_admin',
      permissions: [
        'manage_users', 'manage_drivers', 'manage_trips',
        'manage_payments', 'manage_vehicles', 'view_analytics',
        'manage_admins', 'system_settings'
      ],
      isActive: true
    });

    console.log('✅ Seed data created successfully');
    console.log('\n🔑 Test Credentials:');
    console.log('Customer: john@example.com / password123');
    console.log('Driver: mike@example.com / password123');
    console.log('Admin: admin@example.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed data creation failed:', error);
    process.exit(1);
  }
};

seedData();