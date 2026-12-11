import { NextFunction, Request, Response } from 'express';
import * as usersService from './users.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.listUsers(req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.createUser(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.toggleUserStatus(String(req.params.id), Boolean(req.body.isActive));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateRole(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.updateUserRole(String(req.params.id), req.body.role);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.updateUser(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await usersService.deleteUser(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
