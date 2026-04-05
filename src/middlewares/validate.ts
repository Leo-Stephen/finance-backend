import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export const validate = (schema: ZodSchema<unknown>) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      const parsedData = parsed as {
        body?: Request['body'];
        query?: Request['query'];
        params?: Request['params'];
      };

      if (parsedData.body !== undefined) req.body = parsedData.body;
      if (parsedData.query !== undefined) req.query = parsedData.query;
      if (parsedData.params !== undefined) req.params = parsedData.params;

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: error.issues.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
          })),
        });
      }
      next(error);
    }
  };
};
