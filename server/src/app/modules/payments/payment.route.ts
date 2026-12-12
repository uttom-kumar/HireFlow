import express from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { Role } from "../users/user.interface";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.get(
  "/subscription",
  checkAuth(Role.EMPLOYER),
  PaymentController.getMySubscription
);

router.post(
  "/checkout",
  checkAuth(Role.EMPLOYER),
  PaymentController.createCheckoutSession
);

router.post(
  "/cancel",
  checkAuth(Role.EMPLOYER),
  PaymentController.cancelMySubscription
);

// SSLCommerz callback endpoints (server redirects & IPN)
router.post("/sslcommerz/success", PaymentController.handleSslCommerzSuccess);
router.get("/sslcommerz/success", PaymentController.handleSslCommerzSuccess);

router.post("/sslcommerz/fail", PaymentController.handleSslCommerzFail);
router.get("/sslcommerz/fail", PaymentController.handleSslCommerzFail);

router.post("/sslcommerz/cancel", PaymentController.handleSslCommerzCancel);
router.get("/sslcommerz/cancel", PaymentController.handleSslCommerzCancel);

router.post("/sslcommerz/ipn", PaymentController.handleSslCommerzIpn);

export const paymentRoutes = router;
