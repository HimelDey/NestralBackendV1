import { toAbsoluteUrl } from '../../utils/file-storage';

interface UserLike {
  _id: { toString: () => string };
  phoneNumber: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
  roles: string[];
  approved?: boolean;
  isOnboarded?: boolean;
}

interface LeaseLike {
  _id: { toString: () => string };
  monthlyRent: number;
  startDate: Date;
  endDate: Date;
  propertyId?: unknown;
}

const monthsBetween = (start: Date, end: Date): number => {
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    (end.getDate() >= start.getDate() ? 0 : -1);
  return Math.max(months, 1);
};

const leaseTermLabel = (months: number): string =>
  months >= 12 && months % 12 === 0 ? `${months / 12}-Year Lease` : `${months}-Month Lease`;

export const toBaseUserDto = (user: UserLike) => ({
  id: user._id.toString(),
  phoneNumber: user.phoneNumber,
  email: user.email ?? null,
  firstName: user.firstName ?? null,
  lastName: user.lastName ?? null,
  profileImageUrl: user.profileImageUrl ? toAbsoluteUrl(user.profileImageUrl) : null,
  approved: user.approved,
  verified: Boolean(user.firstName && user.lastName),
});

export const toProfileDto = (user: UserLike) => ({ ...toBaseUserDto(user), roles: user.roles });

export const toPropertyDto = (lease: LeaseLike | null) => {
  const property = lease?.propertyId as
    | { _id: { toString: () => string }; streetAddress: string }
    | null
    | undefined;
  return property ? { id: property._id.toString(), streetAddress: property.streetAddress } : null;
};

export const toLeaseDto = (lease: LeaseLike | null) => {
  if (!lease) return null;
  const durationMonths = monthsBetween(lease.startDate, lease.endDate);
  return {
    id: lease._id.toString(),
    monthlyRent: lease.monthlyRent,
    startDate: lease.startDate,
    endDate: lease.endDate,
    durationMonths,
    term: leaseTermLabel(durationMonths),
  };
};

export const toLoginUserDto = (user: UserLike, lease: LeaseLike | null) => {
  const property = toPropertyDto(lease);
  const leaseDto = toLeaseDto(lease);
  return {
    ...toBaseUserDto(user),
    ...(user.roles.includes('tenant') ? { isOnboarded: user.isOnboarded ?? false } : {}),
    ...(property ? { property } : {}),
    ...(leaseDto ? { lease: leaseDto } : {}),
  };
};
