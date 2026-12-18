import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

function containsUnsafeOperator(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some(containsUnsafeOperator);
  }
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.')) {
      return true;
    }
    if (containsUnsafeOperator(nested)) {
      return true;
    }
  }
  return false;
}

export function sanitizeNoSqlInput(req: Request, res: Response, next: NextFunction): void {
  if (containsUnsafeOperator(req.body) || containsUnsafeOperator(req.query)) {
    res.status(400).json({
      success: false,
      error: 'Invalid request payload keys.',
    });
    return;
  }
  next();
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
