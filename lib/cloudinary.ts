import { v2 as cloudinary } from 'cloudinary';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'avencix-demo';
const apiKey = process.env.CLOUDINARY_API_KEY || '123456789012345';
const apiSecret = process.env.CLOUDINARY_API_SECRET || 'mock_cloudinary_secret_for_dev';

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

export function generateUploadSignature(folder: string = 'surveys', resourceType: 'image' | 'raw' = 'image') {
  const timestamp = Math.round(new Date().getTime() / 1000);

  const paramsToSign: Record<string, any> = {
    timestamp,
    folder,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    apiKey,
    cloudName,
    folder,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
  };
}

export default cloudinary;
