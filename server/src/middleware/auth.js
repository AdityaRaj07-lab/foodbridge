import { verifyAccessToken } from '../utils/token.js';
import prisma from '../db/prisma.js';
import { UnauthenticatedError } from '../utils/errors.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthenticatedError('Missing or malformed Authorization header');
    }

    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      throw new UnauthenticatedError('Invalid or expired access token');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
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

    if (!user || !user.isActive) {
      throw new UnauthenticatedError('User account is inactive or no longer exists');
    }

    req.user = user;
    req.org = user.organisation || null;
    next();
  } catch (err) {
    next(err);
  }
};

export const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        organisation: true,
      },
    });

    if (user && user.isActive) {
      req.user = user;
      req.org = user.organisation || null;
    }
    next();
  } catch (err) {
    next();
  }
};

export default authenticate;
