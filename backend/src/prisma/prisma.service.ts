import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { Logger } from '../common/logger/logger.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      Logger.info('Database connected');
    } catch (error) {
      Logger.error(error, 'Database connection failed');
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    Logger.info('Database disconnected');
  }
}
