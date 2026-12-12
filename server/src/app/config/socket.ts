import { Server as HttpServer } from "http";
import { JwtPayload } from "jsonwebtoken";
import { Server, Socket } from "socket.io";
import { AccountStatus } from "../modules/users/user.interface";
import { User } from "../modules/users/user.model";
import { verifyToken } from "../utility/jwt";
import { getAllowedOrigins, normalizeOrigin } from "./cors";
import { envVars } from "./env";

let ioInstance: Server | null = null;

export const getUserRoom = (userId: string): string => `user:${userId}`;

function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawValue = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
}

async function authenticateSocket(socket: Socket): Promise<{
  userId: string;
  role: string;
}> {
  const cookies = parseCookieHeader(socket.handshake.headers.cookie);
  const authToken =
    typeof socket.handshake.auth?.token === "string"
      ? socket.handshake.auth.token
      : undefined;
  const headerAuth =
    typeof socket.handshake.headers.authorization === "string"
      ? socket.handshake.headers.authorization.replace(/^Bearer\s+/i, "")
      : undefined;

  const accessToken = cookies.accessToken || authToken || headerAuth;

  if (!accessToken) {
    throw new Error("Unauthorized");
  }

  let verifiedToken: JwtPayload;
  try {
    verifiedToken = verifyToken(
      accessToken,
      envVars.JWT_ACCESS_SECRET
    ) as JwtPayload;
  } catch {
    throw new Error("Unauthorized");
  }

  const user = await User.findOne({ email: verifiedToken.email })
    .select("_id role accountStatus isDeleted isBanned")
    .lean();

  if (
    !user ||
    user.isDeleted ||
    user.isBanned ||
    user.accountStatus === AccountStatus.INACTIVE ||
    user.accountStatus === AccountStatus.BLOCKED
  ) {
    throw new Error("Unauthorized");
  }

  return {
    userId: user._id.toString(),
    role: user.role,
  };
}

export const initSocket = (httpServer: HttpServer): Server => {
  if (ioInstance) {
    return ioInstance;
  }

  const allowedOriginsSet = new Set(getAllowedOrigins());

  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOriginsSet.has(normalizeOrigin(origin))) {
          return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS."));
      },
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const auth = await authenticateSocket(socket);
      socket.data.userId = auth.userId;
      socket.data.role = auth.role;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  ioInstance.on("connection", (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      socket.join(getUserRoom(userId));
    }
  });

  return ioInstance;
};

export const getIO = (): Server | null => ioInstance;

export const emitToUser = (
  userId: string,
  event: string,
  payload: unknown
): void => {
  if (!ioInstance || !userId) return;
  ioInstance.to(getUserRoom(userId)).emit(event, payload);
};

export const closeSocket = async (): Promise<void> => {
  if (!ioInstance) return;
  const target = ioInstance;
  ioInstance = null;
  await new Promise<void>((resolve) => {
    target.close(() => resolve());
  });
};
