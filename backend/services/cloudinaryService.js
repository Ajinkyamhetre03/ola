//services/cloudinaryService.js
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';

export class CloudinaryService {
  static initialize() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
  }
  
  static getStorage(folder = 'ride-sharing') {
    return new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: folder,
        allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
        transformation: [
          { width: 1000, height: 1000, crop: 'limit', quality: 'auto' }
        ]
      }
    });
  }
  
  static uploadSingle(folder = 'ride-sharing') {
    const storage = this.getStorage(folder);
    return multer({ 
      storage: storage,
      limits: { fileSize: 5 * 1024 * 1024 }
    }).single('file');
  }
  
  static uploadMultiple(folder = 'ride-sharing', maxCount = 5) {
    const storage = this.getStorage(folder);
    return multer({ 
      storage: storage,
      limits: { fileSize: 5 * 1024 * 1024 }
    }).array('files', maxCount);
  }
  
  static async deleteFile(publicId) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      return { success: true, result };
    } catch (error) {
      console.error('Cloudinary delete error:', error);
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }
  
  static getOptimizedUrl(publicId, options = {}) {
    const defaultOptions = {
      quality: 'auto',
      fetch_format: 'auto'
    };
    
    return cloudinary.url(publicId, { ...defaultOptions, ...options });
  }
}
