import { Router } from "express";
import { userRoutes } from "../modules/users/user.route";
import { authRouter } from "../modules/auth/auth.route";

export const router = Router();

const moduleRoutes = [
  {
    path: "/auth",
    route: authRouter,
  },
  {
    path: "/user",
    route: userRoutes,
  },  
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});