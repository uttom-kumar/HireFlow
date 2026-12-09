import AppError from "../../errorHelpers/appError";
import { IUser } from "./user.interface";
import { User } from "./user.model";
import httpStatus from "http-status-codes";

const createUserService = async (payload: Record<string, string>) => {
  const { email, ...rest } = payload;

  const isExitUser = await User.findOne({ email });
  if (isExitUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "User already exits");
  }

  const user = await User.create({
    email,
    ...rest,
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
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not Found!!!");
  }

  if (payload.password) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can't change your password here"
    );
  }

  const updateData: Partial<IUser> = {
    ...payload,
  };

  // Cloudinary avatar URL
  if (avatar) {
    updateData.avatar = avatar.path;
  }

  // Cloudinary cover image URL
  if (coverImage) {
    updateData.coverImage = coverImage.path;
  }

  const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
    new: true,
    runValidators: true,
  }).select("-password");

  return updatedUser;
};


export const UserServices = {
  createUserService,
  getMeService,
  updateProfile,
};
