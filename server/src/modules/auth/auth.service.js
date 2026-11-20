import bcrypt from 'bcryptjs';
import prisma from '../../db/prisma.js';
import { generateTokens, verifyRefreshToken } from '../../utils/token.js';
import { ConflictError, UnauthenticatedError, NotFoundError } from '../../utils/errors.js';

export class AuthService {
  async register(data) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictError('A user with this email address already exists');
    }

    const saltRounds = process.env.NODE_ENV === 'test' ? 4 : 12;
    const passwordHash = await bcrypt.hash(data.password, saltRounds);

    // Create Organisation, Profile, and User inside a transaction
    const result = await prisma.$transaction(async (tx) => {
      const org = await tx.organisation.create({
        data: {
          name: data.organisation.name,
          type: data.organisation.type,
          description: data.organisation.description || null,
          addressLine: data.organisation.addressLine,
          area: data.organisation.area,
          city: data.organisation.city || 'Jaipur',
          latitude: data.organisation.latitude,
          longitude: data.organisation.longitude,
          contactPhone: data.organisation.contactPhone,
          registrationNumber: data.organisation.registrationNumber || null,
          fssaiNumber: data.organisation.fssaiNumber || null,
          verificationStatus: 'PENDING',
        },
      });

      if (data.role === 'DONOR') {
        await tx.donorProfile.create({
          data: {
            organisationId: org.id,
            pickupHours: '10:00 - 22:00',
          },
        });
      } else if (data.role === 'RECIPIENT') {
        await tx.recipientProfile.create({
          data: {
            organisationId: org.id,
            serviceRadiusKm: 10.0,
            isAcceptingFood: true,
          },
        });
      }

      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          fullName: data.fullName,
          phone: data.phone || null,
          role: data.role,
          organisationId: org.id,
          isActive: true,
        },
      });

      // Log verification submission record
      await tx.verificationRecord.create({
        data: {
          orgId: org.id,
          submitted: {
            registrationNumber: data.organisation.registrationNumber || null,
            fssaiNumber: data.organisation.fssaiNumber || null,
            submittedAt: new Date().toISOString(),
          },
          status: 'PENDING',
        },
      });

      return { user, org };
    });

    const tokens = generateTokens(result.user, result.org);

    return {
      user: this.sanitizeUser(result.user),
      organisation: result.org,
      ...tokens,
    };
  }

  async login({ email, password }) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        organisation: {
          include: {
            donorProfile: true,
            recipientProfile: {
              include: {
                capacities: true,
                categories: {
                  include: { category: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthenticatedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthenticatedError('Your account has been deactivated. Please contact support.');
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthenticatedError('Invalid email or password');
    }

    const tokens = generateTokens(user, user.organisation);

    return {
      user: this.sanitizeUser(user),
      organisation: user.organisation,
      ...tokens,
    };
  }

  async refresh(refreshToken) {
    if (!refreshToken) {
      throw new UnauthenticatedError('Refresh token required');
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch (err) {
      throw new UnauthenticatedError('Invalid or expired refresh token');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { organisation: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthenticatedError('User not found or inactive');
    }

    const tokens = generateTokens(user, user.organisation);

    return {
      user: this.sanitizeUser(user),
      organisation: user.organisation,
      ...tokens,
    };
  }

  async getMe(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organisation: {
          include: {
            donorProfile: true,
            recipientProfile: {
              include: {
                capacities: true,
                categories: {
                  include: { category: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      user: this.sanitizeUser(user),
      organisation: user.organisation,
    };
  }

  sanitizeUser(user) {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }
}

export const authService = new AuthService();
export default authService;
