import type { NextFunction, Request, Response } from 'express';
import { authService, type AuthService } from '../services/auth.service';
import { validateSchema } from '../utils/validate';
import { loginSchema, registerSchema } from '../validations/auth.validation';

export class AuthController {
  constructor(private readonly service: AuthService = authService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = validateSchema(registerSchema, req.body);
      const result = await this.service.register(payload);

      res.status(201).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = validateSchema(loginSchema, req.body);
      const result = await this.service.login(payload);

      res.status(200).json({
        status: 'success',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
