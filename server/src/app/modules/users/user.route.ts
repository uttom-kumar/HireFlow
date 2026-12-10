import express from "express";
import { UserController } from "./user.controller";
import { profileImageUpload } from "../../config/multer.config";
import { validateRequest } from "../../middleware/validateRequest";
import { createUserZodSchema, updateUserZodSchema } from "./user.validation";
import { Role } from "./user.interface";
import { checkAuth } from "../../middleware/checkAuth";

const router = express.Router();

router.post(
  "/register",
  validateRequest(createUserZodSchema),
  UserController.createUser
);

router.get("/getme", checkAuth(...Object.values(Role)), UserController.getMe);
router.patch(
  "/update-profile",
  checkAuth(...Object.values(Role)),
  profileImageUpload.fields([
    {
      name: "avatar",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  validateRequest(updateUserZodSchema),
  UserController.updateProfile
);

router.delete(
  "/avatar",
  checkAuth(...Object.values(Role)),
  UserController.deleteAvatar
);

export const userRoutes = router;
