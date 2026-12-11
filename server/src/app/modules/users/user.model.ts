import { model, Schema } from "mongoose";
import { AccountStatus, IUser, Role } from "./user.interface";
import bcrypt from "bcryptjs";
import { NextFunction } from "express";

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String },

    avatar: { type: String, default: "" },
    avatarPublicId: { type: String, default: "", select: false },
    coverImage: { type: String, default: "" },
    coverImagePublicId: { type: String, default: "", select: false },

    bio: { type: String, default: "" },

    role: {
      type: String,
      enum: Object.values(Role),
      default: Role.CANDIDATE,
    },

    isEmailVerified: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },

    isDeleted: { type: Boolean, default: false },
    accountStatus: {
      type: String,
      enum: Object.values(AccountStatus),
      default: AccountStatus.ACTIVE,
    },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password;
        delete ret.avatarPublicId;
        delete ret.coverImagePublicId;
        return ret;
      },
    },
  }
);

// Hash password before save
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
});

// Check password
userSchema.methods.isPasswordCorrect = async function (
  password: string
): Promise<boolean> {
  return await bcrypt.compare(password, this.password);
};

userSchema.pre("save", function () {
  if (this.isModified("name") || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }
});

userSchema.index({ isDeleted: 1, role: 1 });

export const User = model<IUser>("User", userSchema);
