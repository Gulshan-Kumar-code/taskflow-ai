import { Logger } from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod: MongoMemoryServer | null = null;

export async function ensureMongoRunning() {
  const logger = new Logger('MemoryDB');
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/taskflow';

  if (mongoUri.includes('localhost') || mongoUri.includes('127.0.0.1')) {
    try {
      mongod = await MongoMemoryServer.create({
        instance: {
          port: 27017,
          dbName: 'taskflow',
        },
      });
      logger.log(`🍃 In-Memory MongoDB started at ${mongod.getUri()}`);
    } catch (err: any) {
      logger.warn(`MongoMemoryServer notice: ${err?.message || err}`);
    }
  }
}
