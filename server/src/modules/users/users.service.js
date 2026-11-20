import bcrypt from 'bcryptjs';
import prisma from '../../db/prisma.js';
import { NotFoundError, UnauthenticatedError } from '../../utils/errors.js';

export class UsersService {
  async updateMe(userId, data) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updatePayload = {};

    if (data.fullName !== undefined) {
      updatePayload.fullName = data.fullName;
    }
    if (data.phone !== undefined) {
      updatePayload.phone = data.phone;
    }

    if (data.newPassword) {
      const isMatch = await bcrypt.compare(data.currentPassword, user.passwordHash);
      if (!isMatch) {
        throw new UnauthenticatedError('Current password is incorrect');
      }
      const saltRounds = process.env.NODE_ENV === 'test' ? 4 : 12;
      updatePayload.passwordHash = await bcrypt.hash(data.newPassword, saltRounds);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updatePayload,
    });

    const { passwordHash, ...safeUser } = updatedUser;
    return safeUser;
  }
}

export const usersService = new UsersService();
export default usersService;
