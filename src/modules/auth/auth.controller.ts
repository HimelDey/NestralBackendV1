import { Request, Response } from 'express';
import AuthService from './auth.service';
import { config } from '../../config';
import {
  parseOtp,
  parsePhone,
  parseProfileUpdate,
  parseUserId,
  requireUserId,
} from './auth.validation';
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
  asyncHandler,
} from '../../utils/app-error';

const assertOtpEnabled = (message: string) => {
  if (config.env === 'production') throw new ServiceUnavailableError(message);
};

class AuthController {
  sendOtp = asyncHandler(async (req: Request, res: Response) => {
    parsePhone(req.body?.phone);
    assertOtpEnabled('OTP delivery is not configured');
    res.status(200).json({ success: true, message: 'OTP sent successfully' });
  });

  verifyOtp = asyncHandler(async (req: Request, res: Response) => {
    const phone = parsePhone(req.body?.phone);
    const otp = parseOtp(req.body?.otp);
    assertOtpEnabled('OTP verification is not configured');

    const result = await AuthService.verifyOtp(phone, otp);
    if (!result) throw new UnauthorizedError('Invalid OTP');
    res.status(200).json({ success: true, data: result });
  });

  onboardClearance = asyncHandler(async (req: Request, res: Response) => {
    const userId = parseUserId(req.body?.user_id);
    if (requireUserId(req) !== userId) {
      throw new ForbiddenError('Not allowed to onboard another user');
    }
    const user = await AuthService.completeOnboarding(userId);
    if (!user) throw new NotFoundError('Tenant not found');
    res.status(200).json({ success: true, data: { id: userId, isOnboarded: true } });
  });

  refresh = asyncHandler(async (req: Request, res: Response) => {
    const tokens = await AuthService.refreshTokens(req.body?.refreshToken);
    res.status(200).json({ success: true, data: tokens });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    await AuthService.logout(requireUserId(req));
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  });

  logoutAll = asyncHandler(async (req: Request, res: Response) => {
    await AuthService.logout(requireUserId(req));
    res.status(200).json({ success: true, message: 'Logged out from all devices' });
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const updatedUser = await AuthService.updateProfile(
      requireUserId(req),
      parseProfileUpdate(req),
    );
    res.status(200).json({ success: true, data: updatedUser });
  });
}

export default new AuthController();
