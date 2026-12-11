import {
  deleteImageByPublicId,
  deleteImageFromCloudinary,
} from "../../config/cloudinary.config";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/appError";
import { IUser, Role } from "./user.interface";
import { User } from "./user.model";
import httpStatus from "http-status-codes";

const RESTRICTED_PROFILE_FIELDS = [
  "password",
  "role",
  "isBanned",
  "isDeleted",
  "accountStatus",
  "isEmailVerified",
  "email",
  "avatarPublicId",
  "coverImagePublicId",
] as const;

const cleanupCloudinaryImage = async (publicId?: string, url?: string) => {
  if (publicId) {
    await deleteImageByPublicId(publicId);
    return;
  }
  if (url) {
    await deleteImageFromCloudinary(url);
  }
};

const createUserService = async (payload: Partial<IUser>) => {
  const { name, username, email, password, phone, role } = payload;
  const selectedRole = role ?? Role.CANDIDATE;

  if (selectedRole !== Role.CANDIDATE && selectedRole !== Role.EMPLOYER) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only register as CANDIDATE or EMPLOYER"
    );
  }

  const normalizedEmail = (email as string).trim().toLowerCase();

  const isExitUser = await User.findOne({ email: normalizedEmail });
  if (isExitUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "User already exits");
  }

  const user = await User.create({
    name,
    username,
    email: normalizedEmail,
    password,
    phone,
    role: selectedRole,
    ...(envVars.NODE_ENV === "test" ? { isEmailVerified: true } : {}),
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, ...userWithoutPassword } = user.toObject();

  return userWithoutPassword;
};

const getMeService = async (userId: string) => {
  const isExistUser = await User.findById(userId).select("-password");

  if (!isExistUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User does not exist");
  }

  return isExistUser;
};

const updateProfile = async (
  payload: Partial<IUser>,
  userId: string,
  avatar?: Express.Multer.File,
  coverImage?: Express.Multer.File
) => {
  const user = await User.findById(userId).select(
    "+avatarPublicId +coverImagePublicId"
  );

  if (!user) {
    await Promise.all([
      avatar?.filename ? deleteImageByPublicId(avatar.filename) : undefined,
      coverImage?.filename
        ? deleteImageByPublicId(coverImage.filename)
        : undefined,
    ]);
    throw new AppError(httpStatus.NOT_FOUND, "User not Found!!!");
  }

  const payloadRecord = payload as Record<string, unknown>;
  const restrictedField = RESTRICTED_PROFILE_FIELDS.find(
    (field) => payloadRecord[field] !== undefined
  );

  if (restrictedField) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      `You can't change your ${restrictedField} here`
    );
  }

  const updateData: Partial<IUser> = {};
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.username !== undefined) updateData.username = payload.username;
  if (payload.phone !== undefined) updateData.phone = payload.phone;
  if (payload.bio !== undefined) updateData.bio = payload.bio;
  if (payload.avatar !== undefined) updateData.avatar = payload.avatar;
  if (payload.coverImage !== undefined) updateData.coverImage = payload.coverImage;

  // Cloudinary avatar URL + public_id
  if (avatar) {
    updateData.avatar = avatar.path;
    updateData.avatarPublicId = avatar.filename;
  }

  // Cloudinary cover image URL + public_id
  if (coverImage) {
    updateData.coverImage = coverImage.path;
    updateData.coverImagePublicId = coverImage.filename;
  }

  let updatedUser;
  try {
    updatedUser = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");
  } catch (error) {
    await Promise.all([
      avatar?.filename ? deleteImageByPublicId(avatar.filename) : undefined,
      coverImage?.filename
        ? deleteImageByPublicId(coverImage.filename)
        : undefined,
    ]);
    throw error;
  }

  if (avatar) {
    await cleanupCloudinaryImage(user.avatarPublicId, user.avatar);
  }

  if (coverImage) {
    await cleanupCloudinaryImage(user.coverImagePublicId, user.coverImage);
  }

  return updatedUser;
};

const deleteAvatar = async (userId: string) => {
  const user = await User.findById(userId).select("+avatarPublicId");

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not Found!!!");
  }

  await cleanupCloudinaryImage(user.avatarPublicId, user.avatar);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: "", avatarPublicId: "" } },
    { new: true }
  ).select("-password");

  return updatedUser;
};


export const UserServices = {
  createUserService,
  getMeService,
  updateProfile,
  deleteAvatar,
};
