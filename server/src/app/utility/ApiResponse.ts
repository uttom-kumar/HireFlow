import { Response } from "express";

interface TMeta {
  page?: number;
  limit?: number;
  total: number;
  totalPages?: number;
}

interface TResponse<T> {
  statusCode: number;
  message: string;
  success: boolean;
  data: T;
  meta?: TMeta;
  stats?: {
    total: number;
    PENDING: number;
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
  };
}

export function sendResponse<T>(
    res: Response,
    data: TResponse<T>
) {
    res.status(data.statusCode).json({
        statusCode: data.statusCode,
        success: data.success,
        message: data.message,
        data: data.data,
        meta: data.meta,
        stats: data.stats,
    });
}