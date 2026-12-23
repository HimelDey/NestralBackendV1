import { Request } from 'express';
import { BadRequestError, UnauthorizedError } from '../../utils/app-error';

const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;
const OTP_REGEX = /^\d{6}$/;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export const parsePhone = (value: unknown): string => {
  if (typeof value !== 'string' || !PHONE_REGEX.test(value)) {
    throw new BadRequestError('A valid phone number with country code is required');
  }
  return value;
};

export const parseOtp = (value: unknown): string => {
  if (typeof value !== 'string' || !OTP_REGEX.test(value)) {
    throw new BadRequestError('OTP must be a 6-digit code');
  }
  return value;
};

export const parseUserId = (value: unknown): string => {
  if (typeof value !== 'string' || !OBJECT_ID_REGEX.test(value)) {
    throw new BadRequestError('A valid user_id is required');
  }
  return value;
};

export const requireUserId = (req: Request): string => {
  const id = (req as Request & { user?: { id?: string } }).user?.id;
  if (!id) throw new UnauthorizedError('User not authenticated');
  return id;
};

export const parseProfileUpdate = (req: Request): Record<string, unknown> => {
  const { firstName, lastName, email } = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (firstName !== undefined) data.firstName = firstName;
  if (lastName !== undefined) data.lastName = lastName;
  if (email !== undefined) data.email = email;
  if (req.file) data.profileImageUrl = `/uploads/profiles/${req.file.filename}`;
  return data;
};
