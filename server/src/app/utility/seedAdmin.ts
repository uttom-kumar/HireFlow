import { envVars } from "../config/env";
import { AccountStatus, Role } from "../modules/users/user.interface";
import { User } from "../modules/users/user.model";

export const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: Role.SUPER_ADMIN });

    if (adminExists) {
      console.log("✅ Super Admin already exists");
      return;
    }

    if (!envVars.SUPER_ADMIN_EMAIL || !envVars.SUPER_ADMIN_PASSWORD) {
      console.warn(
        "⚠️ SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD is not set in .env; skipping admin seed"
      );
      return;
    }

    const admin = await User.create({
      name: "Super Admin",
      username: "superadmin",
      email: envVars.SUPER_ADMIN_EMAIL.toLowerCase(),
      password: envVars.SUPER_ADMIN_PASSWORD,
      role: Role.SUPER_ADMIN,
      phone: "01700000000",
      accountStatus: AccountStatus.ACTIVE,
    });

    console.log("🔥 Default admin created:", admin.email);
  } catch (error) {
    console.error("❌ Failed to seed admin:", error);
  }
};