import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

jest.mock("../src/app/config/cloudinary.config", () => ({
  cloudinaryUpload: {
    uploader: {
      destroy: jest.fn().mockResolvedValue({ result: "ok" }),
    },
  },
  deleteImageByPublicId: jest.fn().mockResolvedValue(undefined),
  deleteImageFromCloudinary: jest.fn().mockResolvedValue(undefined),
  uploadBufferToCloudinary: jest.fn().mockResolvedValue({
    public_id: "test/mock-file",
    secure_url: "https://res.cloudinary.com/test/mock-file",
  }),
  uploadPrivatePdfToCloudinary: jest.fn().mockImplementation(async (_buf, name) => ({
    public_id: `hireflow/resumes/${name}-mock.pdf`,
    secure_url: `https://res.cloudinary.com/test/raw/upload/${name}-mock.pdf`,
  })),
  deletePrivatePdfFromCloudinary: jest.fn().mockResolvedValue(undefined),
  getSignedPrivatePdfUrl: jest.fn().mockImplementation((publicId: string) => ({
    url: `https://res.cloudinary.com/test/signed/${encodeURIComponent(publicId)}`,
    expiresIn: 300,
    expiresAt: new Date(Date.now() + 300 * 1000).toISOString(),
  })),
}));

jest.mock("../src/app/utility/EmailSend", () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
}));

let mongoServer: MongoMemoryServer | null = null;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  if (uri.includes("mongodb+srv://")) {
    throw new Error("Safety guard: refusing to run tests against Atlas/production URI.");
  }

  process.env.DB_URI = uri;
  await mongoose.connect(uri, { dbName: "hireflow_test" });

  if (mongoose.connection.name === "HireFlow") {
    await mongoose.disconnect();
    throw new Error("Safety guard: refusing to run tests on production HireFlow database.");
  }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
