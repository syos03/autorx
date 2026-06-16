// Script tạo tài khoản Admin mặc định
// Chạy: node prisma/seed-admin.js

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@autorx.com';
  
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('✅ Admin account already exists:', email);
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 12);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin A&K',
      email,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin account created successfully!');
  console.log('   Email:', admin.email);
  console.log('   Password: admin123');
  console.log('   Role:', admin.role);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
