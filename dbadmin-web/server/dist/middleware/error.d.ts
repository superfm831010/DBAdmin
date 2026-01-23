import { Request, Response, NextFunction } from 'express';
import type { ApiResponse } from '../types/index.js';
export declare class AppError extends Error {
    statusCode: number;
    code: string;
    constructor(message: string, statusCode?: number, code?: string);
}
export declare function errorHandler(err: Error, _req: Request, res: Response<ApiResponse>, _next: NextFunction): Response<ApiResponse<unknown>, Record<string, any>> | undefined;
//# sourceMappingURL=error.d.ts.map