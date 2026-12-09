import express from "express";
import { UserController } from "./user.controller";
import { multerUpload } from "../../config/multer.config";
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
  multerUpload.fields([
    {
      name: "avatar",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  checkAuth(...Object.values(Role)),
  validateRequest(updateUserZodSchema),
  UserController.updateProfile
);

export const userRoutes = router;
