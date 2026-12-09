import { AccountStatus, Role } from "../modules/users/user.interface";
import { User } from "../modules/users/user.model";

export const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: Role.SUPER_ADMIN });

    if (adminExists) {
      console.log("✅ Super Admin already exists");
      return;
    }

    const admin = await User.create({
      name: "Super Admin",
      username: "superadmin",
      email: "admin@gmail.com",
      password: "Admin@123",
      role: Role.SUPER_ADMIN,
      phone: "01700000000",
      accountStatus: AccountStatus.ACTIVE,
    });

    console.log("🔥 Default admin created:", admin.email);
  } catch (error) {
    console.error("❌ Failed to seed admin:", error);
  }
};