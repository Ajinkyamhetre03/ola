// services/tripService.js
import { Trip } from '../models/Trip.js';
import { Driver } from '../models/Driver.js';
import { Vehicle } from '../models/Vehicle.js';
import { Customer } from '../models/Customer.js';
import { SocketService } from './socketService.js';
import { EmailService } from './emailService.js';
import { generateTripId, calculateDistance, calculateFare } from '../utils/helpers.js';

export class TripService {
  
  // Book a new trip
  static async bookTrip(customerId, tripData) {
    try {
      const { pickup, destination, vehicleType, paymentMethod } = tripData;
      
      // Get customer details
      const customer = await Customer.findById(customerId);
      if (!customer) throw new Error('Customer not found');
      
      // Generate unique trip ID
      const tripId = generateTripId();
      
      // Calculate estimated distance and fare
      const estimatedDistance = calculateDistance(
        pickup.coordinates, 
        destination.coordinates
      );
      
      const estimatedFare = await calculateFare(vehicleType, estimatedDistance, 0);
      
      // Create trip
      const trip = new Trip({
        tripId,
        customer: customerId,
        pickup,
        destination,
        vehicleType,
        paymentMethod,
        estimatedDistance,
        fare: estimatedFare,
        status: 'requested'
      });
      
      await trip.save();
      
      // Send trip confirmation email
      await EmailService.sendTripConfirmation(
        customer.email,
        customer.name,
        {
          tripId,
          pickup: pickup.address,
          destination: destination.address,
          vehicleType,
          estimatedFare: estimatedFare.totalFare
        }
      );
      
      // Start searching for drivers
      this.searchForDrivers(trip._id);
      
      return {
        success: true,
        tripId: trip.tripId,
        estimatedFare: estimatedFare.totalFare,
        message: 'Trip booked successfully. Searching for drivers...'
      };
      
    } catch (error) {
      throw new Error(`Failed to book trip: ${error.message}`);
    }
  }
  
  // Search for available drivers
  static async searchForDrivers(tripId) {
    try {
      const trip = await Trip.findById(tripId).populate('customer');
      if (!trip) throw new Error('Trip not found');
      
      // Update status to searching
      trip.status = 'searching';
      await trip.save();
      
      // Find nearby drivers
      const nearbyDrivers = await Driver.find({
        status: 'online',
        isVerified: true,
        currentLocation: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [
                trip.pickup.coordinates.longitude,
                trip.pickup.coordinates.latitude
              ]
            },
            $maxDistance: 5000 // 5km radius
          }
        }
      })
      .populate('currentVehicle')
      .limit(10);
      
      // Filter drivers by vehicle type
      const availableDrivers = nearbyDrivers.filter(driver => 
        driver.currentVehicle && 
        driver.currentVehicle.vehicleType === trip.vehicleType &&
        driver.currentVehicle.status === 'assigned'
      );
      
      if (availableDrivers.length === 0) {
        // No drivers found
        trip.status = 'no_driver_found';
        await trip.save();
        
        SocketService.emitToUser(trip.customer._id, 'trip_update', {
          tripId: trip.tripId,
          status: 'no_driver_found',
          message: 'No drivers available at the moment'
        });
        
        return;
      }
      
      // Send trip requests to drivers
      for (let driver of availableDrivers) {
        SocketService.emitToUser(driver._id, 'trip_request', {
          tripId: trip.tripId,
          pickup: trip.pickup,
          destination: trip.destination,
          estimatedDistance: trip.estimatedDistance,
          fare: trip.fare.totalFare,
          customerName: trip.customer.name,
          customerRating: trip.customer.rating
        });
      }
      
      // Set timeout for driver response (2 minutes)
      setTimeout(async () => {
        const updatedTrip = await Trip.findById(tripId);
        if (updatedTrip && updatedTrip.status === 'searching') {
          updatedTrip.status = 'no_driver_found';
          await updatedTrip.save();
          
          SocketService.emitToUser(trip.customer._id, 'trip_update', {
            tripId: trip.tripId,
            status: 'no_driver_found',
            message: 'No drivers accepted your request'
          });
        }
      }, 120000); // 2 minutes
      
    } catch (error) {
      console.error('Error searching for drivers:', error);
    }
  }
  
  // Driver accepts trip
  static async acceptTrip(driverId, tripId) {
    try {
      const trip = await Trip.findOne({ tripId }).populate('customer');
      if (!trip) throw new Error('Trip not found');
      
      if (trip.status !== 'searching') {
        throw new Error('Trip is no longer available');
      }
      
      const driver = await Driver.findById(driverId).populate('currentVehicle');
      if (!driver) throw new Error('Driver not found');
      
      if (driver.status !== 'online') {
        throw new Error('Driver is not available');
      }
      
      // Update trip
      trip.driver = driverId;
      trip.vehicle = driver.currentVehicle._id;
      trip.status = 'accepted';
      trip.acceptedAt = new Date();
      await trip.save();
      
      // Update driver status
      driver.status = 'busy';
      await driver.save();
      
      // Notify customer
      SocketService.emitToUser(trip.customer._id, 'trip_update', {
        tripId: trip.tripId,
        status: 'accepted',
        driver: {
          name: driver.name,
          phone: driver.phone,
          rating: driver.rating,
          currentLocation: driver.currentLocation
        },
        vehicle: {
          registrationNumber: driver.currentVehicle.registrationNumber,
          vehicleType: driver.currentVehicle.vehicleType,
          brand: driver.currentVehicle.brand,
          model: driver.currentVehicle.model,
          color: driver.currentVehicle.color
        },
        estimatedArrival: 5 // minutes
      });
      
      return {
        success: true,
        message: 'Trip accepted successfully'
      };
      
    } catch (error) {
      throw new Error(`Failed to accept trip: ${error.message}`);
    }
  }
  
  // Driver arrives at pickup location
  static async driverArrived(driverId, tripId) {
    try {
      const trip = await Trip.findOne({ tripId, driver: driverId });
      if (!trip) throw new Error('Trip not found');
      
      if (trip.status !== 'accepted') {
        throw new Error('Invalid trip status');
      }
      
      trip.status = 'driver_arrived';
      trip.driverArrivedAt = new Date();
      await trip.save();
      
      // Notify customer
      SocketService.emitToUser(trip.customer, 'trip_update', {
        tripId: trip.tripId,
        status: 'driver_arrived',
        message: 'Driver has arrived at pickup location'
      });
      
      return { success: true, message: 'Driver arrived status updated' };
      
    } catch (error) {
      throw new Error(`Failed to update driver arrival: ${error.message}`);
    }
  }
  
  // Start trip
  static async startTrip(driverId, tripId, startLocation) {
    try {
      const trip = await Trip.findOne({ tripId, driver: driverId });
      if (!trip) throw new Error('Trip not found');
      
      if (trip.status !== 'driver_arrived') {
        throw new Error('Cannot start trip. Driver must arrive first');
      }
      
      trip.status = 'in_progress';
      trip.tripStartedAt = new Date();
      await trip.save();
      
      // Update driver location
      await Driver.findByIdAndUpdate(driverId, {
        'currentLocation.latitude': startLocation.latitude,
        'currentLocation.longitude': startLocation.longitude,
        'currentLocation.lastUpdated': new Date()
      });
      
      // Notify customer
      SocketService.emitToUser(trip.customer, 'trip_update', {
        tripId: trip.tripId,
        status: 'in_progress',
        message: 'Trip has started'
      });
      
      return { success: true, message: 'Trip started successfully' };
      
    } catch (error) {
      throw new Error(`Failed to start trip: ${error.message}`);
    }
  }
  
  // Complete trip
  static async completeTrip(driverId, tripId, endLocation, actualDistance) {
    try {
      const trip = await Trip.findOne({ tripId, driver: driverId })
        .populate('customer')
        .populate('driver')
        .populate('vehicle');
        
      if (!trip) throw new Error('Trip not found');
      
      if (trip.status !== 'in_progress') {
        throw new Error('Trip is not in progress');
      }
      
      // Calculate actual duration
      const startTime = trip.tripStartedAt;
      const endTime = new Date();
      const actualDuration = Math.ceil((endTime - startTime) / (1000 * 60)); // in minutes
      
      // Calculate final fare
      const finalFare = await calculateFare(
        trip.vehicleType, 
        actualDistance || trip.estimatedDistance, 
        actualDuration
      );
      
      // Update trip
      trip.status = 'completed';
      trip.tripEndedAt = endTime;
      trip.actualDistance = actualDistance || trip.estimatedDistance;
      trip.actualDuration = actualDuration;
      trip.fare = finalFare;
      trip.paymentStatus = trip.paymentMethod === 'cash' ? 'completed' : 'pending';
      await trip.save();
      
      // Update driver status and stats
      await Driver.findByIdAndUpdate(driverId, {
        status: 'online',
        $inc: { 
          totalTrips: 1, 
          totalEarnings: finalFare.driverEarning 
        },
        'currentLocation.latitude': endLocation.latitude,
        'currentLocation.longitude': endLocation.longitude,
        'currentLocation.lastUpdated': new Date()
      });
      
      // Update customer stats
      await Customer.findByIdAndUpdate(trip.customer._id, {
        $inc: { 
          totalTrips: 1, 
          totalSpent: finalFare.totalFare 
        }
      });
      
      // Notify customer
      SocketService.emitToUser(trip.customer._id, 'trip_update', {
        tripId: trip.tripId,
        status: 'completed',
        finalFare: finalFare.totalFare,
        distance: trip.actualDistance,
        duration: trip.actualDuration,
        message: 'Trip completed successfully'
      });
      
      return {
        success: true,
        message: 'Trip completed successfully',
        finalFare: finalFare.totalFare,
        earnings: finalFare.driverEarning
      };
      
    } catch (error) {
      throw new Error(`Failed to complete trip: ${error.message}`);
    }
  }
  
  // Cancel trip
  static async cancelTrip(userId, tripId, cancelledBy, reason) {
    try {
      const trip = await Trip.findOne({ tripId }).populate('customer driver');
      if (!trip) throw new Error('Trip not found');
      
      if (['completed', 'cancelled'].includes(trip.status)) {
        throw new Error('Trip cannot be cancelled');
      }
      
      // Calculate cancellation fee
      let cancellationFee = 0;
      if (cancelledBy === 'customer' && ['accepted', 'driver_arrived'].includes(trip.status)) {
        cancellationFee = 20; // Fixed cancellation fee
      }
      
      // Update trip
      trip.status = 'cancelled';
      trip.cancellation = {
        cancelledBy,
        reason,
        cancelledAt: new Date(),
        cancellationFee
      };
      await trip.save();
      
      // Update driver status if assigned
      if (trip.driver) {
        await Driver.findByIdAndUpdate(trip.driver._id, {
          status: 'online'
        });
        
        // Notify driver
        SocketService.emitToUser(trip.driver._id, 'trip_update', {
          tripId: trip.tripId,
          status: 'cancelled',
          message: `Trip cancelled by ${cancelledBy}`
        });
      }
      
      // Notify customer
      SocketService.emitToUser(trip.customer._id, 'trip_update', {
        tripId: trip.tripId,
        status: 'cancelled',
        cancellationFee,
        message: `Trip cancelled by ${cancelledBy}`
      });
      
      return {
        success: true,
        message: 'Trip cancelled successfully',
        cancellationFee
      };
      
    } catch (error) {
      throw new Error(`Failed to cancel trip: ${error.message}`);
    }
  }
  
  // Get trip details
  static async getTripDetails(tripId, userId) {
    try {
      const trip = await Trip.findOne({ tripId })
        .populate('customer', 'name phone rating')
        .populate('driver', 'name phone rating currentLocation')
        .populate('vehicle', 'registrationNumber vehicleType brand model color');
        
      if (!trip) throw new Error('Trip not found');
      
      return {
        success: true,
        trip
      };
      
    } catch (error) {
      throw new Error(`Failed to get trip details: ${error.message}`);
    }
  }
}


