import 'dotenv/config';
import bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';

import { User, UserRole } from '../users/entities/user.entity.js';

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User],
});

async function seedAdmin() {
  await dataSource.initialize();

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD are required',
    );
  }

  const repository = dataSource.getRepository(User);

  const existingUser = await repository.findOne({
    where: { email },
  });

  if (existingUser) {
    console.log(`Admin already exists: ${email}`);
    await dataSource.destroy();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = repository.create({
    email,
    passwordHash,
    role: UserRole.SUPER_ADMIN,
    isActive: true,
  });

  await repository.save(admin);

  console.log(`Admin created: ${email}`);

  await dataSource.destroy();
}

seedAdmin().catch(async (error) => {
  console.error(error);
  process.exit(1);
});