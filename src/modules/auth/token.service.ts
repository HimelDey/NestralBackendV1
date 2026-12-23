import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { UnauthorizedError } from '../../utils/app-error';

interface TokenSubject {
  _id: { toString: () => string };
  phoneNumber: string;
  email?: string | null;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

class TokenService {
  private buildPayload(user: TokenSubject) {
    const payload: { id: string; phoneNumber: string; email?: string } = {
      id: user._id.toString(),
      phoneNumber: user.phoneNumber,
    };
    if (user.email) payload.email = user.email;
    return payload;
  }

  issueTokens(user: TokenSubject): TokenPair {
    const payload = this.buildPayload(user);
    return {
      accessToken: jwt.sign(payload, config.jwtAccessSecret, {
        expiresIn: config.jwtAccessExpiresIn || '15m',
      }),
      refreshToken: jwt.sign(payload, config.jwtRefreshSecret, {
        expiresIn: config.jwtRefreshExpiresIn || '7d',
      }),
    };
  }

  verifyRefreshToken(token: string): { id: string } {
    if (!token) throw new UnauthorizedError('Refresh token missing');
    try {
      return jwt.verify(token, config.jwtRefreshSecret) as { id: string };
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }
}

export default new TokenService();
