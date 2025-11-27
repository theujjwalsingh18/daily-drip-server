import { v2 as cloudinary } from "cloudinary";
import stream from "stream";
import dotenv from "dotenv"
dotenv.config();

if (process.env.CLOUDINARY_URL) {
  const url = process.env.CLOUDINARY_URL;
  const [auth, cloudName] = url.split('@');
  const [apiKey, apiSecret] = auth.replace('cloudinary://', '').split(':');
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
}

export const uploadImage = async (fileBuffer, folderName) => {
  return new Promise((resolve, reject) => {

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folderName,
        resource_type: "image", 
        transformation: [{ width: 800, height: 1067, crop: "fill", quality: "auto", fetch_format: "auto" }]
      },
      (error, result) => {
        if (error) {
          console.error("❌ Cloudinary Upload Error:", error);
          return reject(error);
        }
        
        resolve(result);
      }
    );
    const bufferStream = new stream.PassThrough();
    bufferStream.end(fileBuffer);
    bufferStream.pipe(uploadStream);
  });
};


export const deleteImage = async (publicId) => {
  try {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Cloudinary Delete Error:", error);
  }
};