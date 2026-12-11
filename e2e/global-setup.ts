import { seedE2EData } from "./seed";
import { assertSafeTestEnvironment } from "./utils/safetyGuard";

export default async function globalSetup() {
  assertSafeTestEnvironment();
  await seedE2EData();
}
