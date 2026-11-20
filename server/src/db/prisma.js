import { PrismaClient } from '@prisma/client';
import env from '../config/env.js';

const prismaClientOptions = env.NODE_ENV === 'development'
  ? { log: ['warn', 'error'] }
  : { log: ['error'] };

export const prisma = new PrismaClient(prismaClientOptions);

export default prisma;
