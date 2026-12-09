/* eslint-disable @typescript-eslint/no-explicit-any */
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { envVars } from "./env";
import stream from "stream";
import AppError from "../errorHelpers/appError";

cloudinary.config({
  cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
  api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
  api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
});

// export const deleteImageFromCloudinary = async (url: string) => {
//   try {
//     const regex = /\/v\d+\/(.*?)\.(jpg|jpeg|png|gif|webp)$/i;

//     const match = url.match(regex);

//     if (match && match[1]) {
//       const public_id = match[1];

//       await cloudinary.uploader.destroy(public_id);

//       console.log(`File ${public_id} is deleted from cloudinary`);
//     }
//   } catch (error: any) {
//     throw new AppError(401, "Cloudinary image deletion failed", error.message);
//   }
// };

export const deleteImageFromCloudinary = async (url: string) => {
  try {
    const parts = url.split("/upload/");

    if (!parts[1]) return;

    // v123456/channel/avatar-123.jpg
    let publicIdWithExtension = parts[1];

    // Remove version
    publicIdWithExtension = publicIdWithExtension.replace(
      /^v\d+\//,
      ""
    );

    // Remove extension
    const publicId = publicIdWithExtension.replace(
      /\.(jpg|jpeg|png|gif|webp)$/i,
      ""
    );

    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });

    console.log(`Deleted from Cloudinary: ${publicId}`);
  } catch (error: any) {
    console.log("Cloudinary deletion error:", error);
  }
};

export const uploadBufferToCloudinary = async (
  buffer: Buffer,
  fileName: string,
  folder: string,
  resourceType: "image" | "video" | "raw" | "auto" = "auto"
): Promise<UploadApiResponse | undefined> => {
  try {
    return new Promise((resolve, reject) => {
      const public_id = `${folder}/${fileName}-${Date.now()}`;

      const bufferStream = new stream.PassThrough();
      bufferStream.end(buffer);

      cloudinary.uploader
        .upload_stream(
          {
            resource_type: resourceType,
            public_id: public_id,
            folder: "pdf",
          },
          (error, result) => {
            if (error) {
              return reject(error);
            }
            resolve(result);
          }
        )
        .end(buffer);
    });
  } catch (error: any) {
    console.log("Pdf uploading error ", error);
    throw new AppError(401, `Error uploading file ${error.message}`);
  }
};

export const cloudinaryUpload = cloudinary;
