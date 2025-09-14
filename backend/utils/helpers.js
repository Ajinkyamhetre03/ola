// utils/helpers.js
import crypto from 'crypto';

// Generate unique trip ID
export const generateTripId = () => {
  const timestamp = Date.now().toString(36);
  const randomString = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TRP${timestamp}${randomString}`;
};

// Calculate distance between two coordinates (Haversine formula)
export const calculateDistance = (coord1, coord2) => {
  const R = 6371; // Earth's radius in kilometers
  
  const lat1Rad = (coord1.latitude * Math.PI) / 180;
  const lat2Rad = (coord2.latitude * Math.PI) / 180;
  const deltaLatRad = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const deltaLngRad = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;
  
  const a = Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) *
    Math.sin(deltaLngRad / 2) * Math.sin(deltaLngRad / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
};

// Calculate fare based on vehicle type, distance, and time
export const calculateFare = async (vehicleType, distance, timeInMinutes = 0) => {
  // Base rates per vehicle type
  const rates = {
    bike: { baseFare: 20, perKm: 8, perMinute: 1 },
    auto: { baseFare: 30, perKm: 10, perMinute: 1.5 },
    mini: { baseFare: 50, perKm: 12, perMinute: 2 },
    sedan: { baseFare: 80, perKm: 15, perMinute: 2.5 },
    suv: { baseFare: 120, perKm: 18, perMinute: 3 }
  };
  
  const rate = rates[vehicleType] || rates.mini;
  
  const baseFare = rate.baseFare;
  const distanceFare = distance * rate.perKm;
  const timeFare = timeInMinutes * rate.perMinute;
  
  const subtotal = baseFare + distanceFare + timeFare;
  const tax = subtotal * 0.05; // 5% tax
  const totalFare = Math.round(subtotal + tax);
  
  const platformCommission = Math.round(totalFare * 0.20); // 20% commission
  const driverEarning = totalFare - platformCommission;
  
  return {
    baseFare,
    distanceFare: Math.round(distanceFare),
    timeFare: Math.round(timeFare),
    tax: Math.round(tax),
    totalFare,
    platformCommission,
    driverEarning
  };
};
