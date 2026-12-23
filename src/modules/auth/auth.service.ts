import { Types } from "mongoose";
import User from "./user.model";
import Lease from "../properties/lease.model";
import "../properties/property.model";
import { IUser } from "../../interfaces/user.interface";
import TokenService, { TokenPair } from "./token.service";
import { toLoginUserDto, toProfileDto } from "./auth.mapper";
import { NotFoundError, UnauthorizedError } from "../../utils/app-error";

const FIXED_OTP = "123456";

class AuthService {
  private async findOrCreateUser(phone: string) {
    return (
      (await User.findOne({ phoneNumber: phone })) ??
      (await User.create({ phoneNumber: phone, roles: [] }))
    );
  }

  private async findActiveLease(userDoc: { _id: Types.ObjectId; roles: string[] }) {
    const isOwnerOnly =
      userDoc.roles.includes("propertyOwner") && !userDoc.roles.includes("tenant");
    if (isOwnerOnly) return null;
    return Lease.findOne({ tenantId: userDoc._id, status: "active" }).populate(
      "propertyId",
      "streetAddress",
    );
  }

  async verifyOtp(phone: string, otp: string) {
    if (otp !== FIXED_OTP) return null;

    const userDoc = await this.findOrCreateUser(phone);
    const activeLease = await this.findActiveLease(userDoc);

    const grantTenantRole = Boolean(activeLease) && !userDoc.roles.includes("tenant");
    if (grantTenantRole) userDoc.roles.push("tenant");

    const { accessToken, refreshToken } = TokenService.issueTokens(userDoc);
    await User.findByIdAndUpdate(userDoc._id, {
      token: accessToken,
      refreshToken,
      ...(grantTenantRole ? { $addToSet: { roles: "tenant" } } : {}),
    });

    return {
      user: toLoginUserDto(userDoc, activeLease),
      token: accessToken,
      refreshToken,
    };
  }

  async completeOnboarding(userId: string) {
    return User.findOneAndUpdate(
      { _id: userId, roles: "tenant" },
      { $set: { isOnboarded: true } },
      { new: true },
    );
  }

  /** Rotate tokens using a refresh token */
  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    const decoded = TokenService.verifyRefreshToken(refreshToken);

    const userDoc = await User.findById(decoded.id);
    if (!userDoc || userDoc.refreshToken !== refreshToken) {
      throw new UnauthorizedError("Refresh token not recognized");
    }

    const tokens = TokenService.issueTokens(userDoc);
    await User.findByIdAndUpdate(userDoc._id, { refreshToken: tokens.refreshToken });
    return tokens;
  }

  /** Sessions are single-token per user, so this also covers "all devices" */
  async logout(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { refreshToken: null });
  }

  async updateProfile(userId: string, updateData: Partial<IUser>) {
    const userDoc = await User.findByIdAndUpdate(userId, updateData, { new: true });
    if (!userDoc) throw new NotFoundError("User not found");
    return toProfileDto(userDoc);
  }
}

export default new AuthService();
