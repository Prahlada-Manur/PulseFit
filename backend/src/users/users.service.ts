import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import { publicUserSelect } from './user.select.js';
import type { PublicUser } from './user.select.js';
import { Logger } from '../common/logger/logger.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateMe(
    userId: string,
    dto: UpdateUserDto,
  ): Promise<PublicUser> {
    const data: Prisma.UserUpdateInput = {};

    if (dto.name !== undefined) {
      data.name = dto.name;
    }

    if (dto.email !== undefined) {
      data.email = dto.email;
    }

    if (dto.timezone !== undefined) {
      data.timezone = dto.timezone;
    }

    if (Object.keys(data).length === 0) {
      return this.getMe(userId);
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data,
        select: publicUserSelect,
      });

      Logger.info('User profile updated', {
        userId,
        fields: Object.keys(data),
      });

      return user;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          Logger.warn('Profile update failed: email already registered', {
            userId,
          });
          throw new ConflictException('Email is already registered');
        }

        if (error.code === 'P2025') {
          Logger.warn('Profile update failed: user not found', {
            userId,
          });
          throw new NotFoundException('User not found');
        }
      }

      Logger.error(error, 'User profile update failed', { userId });
      throw error;
    }
  }

  async deleteMe(userId: string): Promise<void> {
    try {
      await this.prisma.user.delete({
        where: { id: userId },
      });
      Logger.info('User account deleted', { userId });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        Logger.warn('Account deletion failed: user not found', {
          userId,
        });
        throw new NotFoundException('User not found');
      }

      Logger.error(error, 'User account deletion failed', { userId });
      throw error;
    }
  }
}
