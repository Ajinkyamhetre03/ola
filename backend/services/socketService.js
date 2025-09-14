//services/socketService.js
import { Driver } from '../models/Driver.js';
import { Trip } from '../models/Trip.js';

export class SocketService {
  static io = null;
  static connectedUsers = new Map();
  
  static initialize(io) {
    this.io = io;
    
    io.on('connection', (socket) => {
      console.log('User connected:', socket.id);
      
      socket.on('join', (userId) => {
        socket.join(userId);
        this.connectedUsers.set(userId, socket.id);
        console.log(`User ${userId} joined room`);
      });
      
      socket.on('location_update', async (data) => {
        const { driverId, latitude, longitude } = data;
        
        try {
          await Driver.findByIdAndUpdate(driverId, {
            'currentLocation.latitude': latitude,
            'currentLocation.longitude': longitude,
            'currentLocation.lastUpdated': new Date()
          });
          
          const activeTrips = await Trip.find({
            driver: driverId,
            status: { $in: ['accepted', 'driver_arrived', 'in_progress'] }
          });
          
          activeTrips.forEach(trip => {
            this.emitToUser(trip.customer, 'driver_location_update', {
              tripId: trip.tripId,
              location: { latitude, longitude }
            });
          });
          
        } catch (error) {
          console.error('Error updating driver location:', error);
        }
      });
      
      socket.on('disconnect', () => {
        for (let [userId, socketId] of this.connectedUsers.entries()) {
          if (socketId === socket.id) {
            this.connectedUsers.delete(userId);
            break;
          }
        }
        console.log('User disconnected:', socket.id);
      });
    });
  }
  
  static emitToUser(userId, event, data) {
    if (this.io) {
      this.io.to(userId.toString()).emit(event, data);
    }
  }
  
  static emitToAll(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }
}