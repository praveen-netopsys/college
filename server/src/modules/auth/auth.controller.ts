import { NextFunction, Request, Response } from 'express';
import * as authService from './auth.service';
import { env } from '../../config/env';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser(email, password);
    res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token = (req.body?.refreshToken as string | undefined) || (req.cookies?.refreshToken as string | undefined);
    if (!token) {
      res.status(401).json({ success: false, message: 'Refresh token missing' });
      return;
    }
    const result = await authService.refreshAccessToken(token);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const token = (req.body?.refreshToken as string | undefined) || (req.cookies?.refreshToken as string | undefined);
    await authService.logoutUser(token);
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body;
    const data = await authService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ success: true, data, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}
