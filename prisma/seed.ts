import { PrismaClient, RoleName, CategoryType } from '@prisma/client';
import bcrypt from 'bcryptjs';

// ──────────────────────────────────────────────────
// Database Seed Script
// ──────────────────────────────────────────────────

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...\n');

  // ─── 1. Create Roles ──────────────────────────

  console.log('📋 Creating roles...');

  const roles = await Promise.all(
    [
      { name: RoleName.ADMIN, description: 'Full access — manage users, records, and system' },
      { name: RoleName.ANALYST, description: 'Read records and access analytics/dashboard' },
      { name: RoleName.VIEWER, description: 'View-only access to records and recent activity' },
    ].map((role) =>
      prisma.role.upsert({
        where: { name: role.name },
        update: { description: role.description },
        create: role,
      }),
    ),
  );

  console.log(`   ✅ ${roles.length} roles created/updated`);

  // ─── 2. Create Permissions ─────────────────────

  console.log('🔐 Creating permissions...');

  const permissionData = [
    // User permissions
    { resource: 'user', action: 'create', description: 'Create users' },
    { resource: 'user', action: 'read', description: 'Read user data' },
    { resource: 'user', action: 'update', description: 'Update users' },
    { resource: 'user', action: 'delete', description: 'Delete users' },
    { resource: 'user', action: 'manage', description: 'Full user management' },

    // Financial record permissions
    { resource: 'record', action: 'create', description: 'Create financial records' },
    { resource: 'record', action: 'read', description: 'Read financial records' },
    { resource: 'record', action: 'update', description: 'Update financial records' },
    { resource: 'record', action: 'delete', description: 'Delete financial records' },
    { resource: 'record', action: 'manage', description: 'Full record management' },

    // Dashboard permissions
    { resource: 'dashboard', action: 'read', description: 'View dashboard analytics' },
    { resource: 'dashboard', action: 'read_summary', description: 'View financial summary' },
    { resource: 'dashboard', action: 'read_trends', description: 'View monthly trends' },

    // Category permissions
    { resource: 'category', action: 'create', description: 'Create categories' },
    { resource: 'category', action: 'read', description: 'Read categories' },
  ];

  const permissions = await Promise.all(
    permissionData.map((p) =>
      prisma.permission.upsert({
        where: { resource_action: { resource: p.resource, action: p.action } },
        update: { description: p.description },
        create: p,
      }),
    ),
  );

  console.log(`   ✅ ${permissions.length} permissions created/updated`);

  // ─── 3. Assign Permissions to Roles ────────────

  console.log('🔗 Assigning permissions to roles...');

  const adminRole = roles.find((r) => r.name === 'ADMIN')!;
  const analystRole = roles.find((r) => r.name === 'ANALYST')!;
  const viewerRole = roles.find((r) => r.name === 'VIEWER')!;

  // Helper to assign permission to role
  const assignPermission = async (roleId: string, resource: string, action: string) => {
    const perm = permissions.find((p) => p.resource === resource && p.action === action);
    if (!perm) return;

    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId: perm.id } },
      update: {},
      create: { roleId, permissionId: perm.id },
    });
  };

  // Admin — all permissions
  for (const p of permissions) {
    await assignPermission(adminRole.id, p.resource, p.action);
  }

  // Analyst — read records, read dashboard, read categories
  for (const action of ['read']) {
    await assignPermission(analystRole.id, 'record', action);
  }
  await assignPermission(analystRole.id, 'dashboard', 'read');
  await assignPermission(analystRole.id, 'dashboard', 'read_summary');
  await assignPermission(analystRole.id, 'dashboard', 'read_trends');
  await assignPermission(analystRole.id, 'category', 'read');

  // Viewer — read records, read categories
  await assignPermission(viewerRole.id, 'record', 'read');
  await assignPermission(viewerRole.id, 'category', 'read');

  console.log('   ✅ Permissions assigned to roles');

  // ─── 4. Create Categories ─────────────────────

  console.log('📂 Creating categories...');

  const categoryData = [
    // Income categories
    { name: 'Salary', type: CategoryType.INCOME, description: 'Monthly salary and wages' },
    { name: 'Freelance', type: CategoryType.INCOME, description: 'Freelance and contract income' },
    { name: 'Investment Returns', type: CategoryType.INCOME, description: 'Returns from investments' },
    { name: 'Bonus', type: CategoryType.INCOME, description: 'Performance bonuses' },
    { name: 'Other Income', type: CategoryType.INCOME, description: 'Miscellaneous income' },

    // Expense categories
    { name: 'Rent', type: CategoryType.EXPENSE, description: 'Monthly rent and housing' },
    { name: 'Utilities', type: CategoryType.EXPENSE, description: 'Electricity, water, internet' },
    { name: 'Food & Groceries', type: CategoryType.EXPENSE, description: 'Food and grocery expenses' },
    { name: 'Transportation', type: CategoryType.EXPENSE, description: 'Travel and commute' },
    { name: 'Healthcare', type: CategoryType.EXPENSE, description: 'Medical and health expenses' },
    { name: 'Insurance', type: CategoryType.EXPENSE, description: 'Insurance premiums' },
    { name: 'Entertainment', type: CategoryType.EXPENSE, description: 'Leisure and entertainment' },
    { name: 'Shopping', type: CategoryType.EXPENSE, description: 'General shopping' },
    { name: 'Education', type: CategoryType.EXPENSE, description: 'Courses, books, learning' },
    { name: 'Subscriptions', type: CategoryType.EXPENSE, description: 'SaaS and recurring subscriptions' },
    { name: 'Office Supplies', type: CategoryType.EXPENSE, description: 'Office and work supplies' },
    { name: 'Taxes', type: CategoryType.EXPENSE, description: 'Tax payments' },
    { name: 'Other Expense', type: CategoryType.EXPENSE, description: 'Miscellaneous expenses' },

    // Both
    { name: 'Transfer', type: CategoryType.BOTH, description: 'Inter-account transfers' },
    { name: 'Adjustment', type: CategoryType.BOTH, description: 'Balance adjustments' },
  ];

  const categories = await Promise.all(
    categoryData.map((c) =>
      prisma.category.upsert({
        where: { name: c.name },
        update: { description: c.description },
        create: c,
      }),
    ),
  );

  console.log(`   ✅ ${categories.length} categories created/updated`);

  // ─── 5. Create Admin User ─────────────────────

  console.log('👤 Creating admin user...');

  const adminPassword = await bcrypt.hash('Admin@123', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@zorvyn.com' },
    update: {},
    create: {
      email: 'admin@zorvyn.com',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Admin',
      status: 'ACTIVE',
      roles: {
        create: { roleId: adminRole.id },
      },
    },
  });

  console.log(`   ✅ Admin user created: admin@zorvyn.com / Admin@123`);

  // ─── 6. Create Sample Users ────────────────────

  console.log('👥 Creating sample users...');

  const analystPassword = await bcrypt.hash('Analyst@123', 12);
  const viewerPassword = await bcrypt.hash('Viewer@123', 12);

  const analystUser = await prisma.user.upsert({
    where: { email: 'analyst@zorvyn.com' },
    update: {},
    create: {
      email: 'analyst@zorvyn.com',
      password: analystPassword,
      firstName: 'Jane',
      lastName: 'Analyst',
      status: 'ACTIVE',
      roles: {
        create: { roleId: analystRole.id },
      },
    },
  });

  const viewerUser = await prisma.user.upsert({
    where: { email: 'viewer@zorvyn.com' },
    update: {},
    create: {
      email: 'viewer@zorvyn.com',
      password: viewerPassword,
      firstName: 'Bob',
      lastName: 'Viewer',
      status: 'ACTIVE',
      roles: {
        create: { roleId: viewerRole.id },
      },
    },
  });

  console.log('   ✅ Sample users created');

  // ─── 7. Create Sample Financial Records ────────

  console.log('💰 Creating sample financial records...');

  const getCategoryId = (name: string) => categories.find((c) => c.name === name)!.id;

  const sampleRecords = [
    // January 2026
    { amount: 75000, type: 'INCOME' as const, categoryId: getCategoryId('Salary'), date: '2026-01-01', notes: 'January salary' },
    { amount: 15000, type: 'EXPENSE' as const, categoryId: getCategoryId('Rent'), date: '2026-01-05', notes: 'Monthly rent' },
    { amount: 3000, type: 'EXPENSE' as const, categoryId: getCategoryId('Utilities'), date: '2026-01-07', notes: 'Electricity & internet' },
    { amount: 5000, type: 'EXPENSE' as const, categoryId: getCategoryId('Food & Groceries'), date: '2026-01-10', notes: 'Monthly groceries' },
    { amount: 10000, type: 'INCOME' as const, categoryId: getCategoryId('Freelance'), date: '2026-01-15', notes: 'Website project' },

    // February 2026
    { amount: 75000, type: 'INCOME' as const, categoryId: getCategoryId('Salary'), date: '2026-02-01', notes: 'February salary' },
    { amount: 15000, type: 'EXPENSE' as const, categoryId: getCategoryId('Rent'), date: '2026-02-05', notes: 'Monthly rent' },
    { amount: 2500, type: 'EXPENSE' as const, categoryId: getCategoryId('Transportation'), date: '2026-02-10', notes: 'Metro pass' },
    { amount: 8000, type: 'EXPENSE' as const, categoryId: getCategoryId('Shopping'), date: '2026-02-14', notes: 'New headphones' },
    { amount: 5000, type: 'INCOME' as const, categoryId: getCategoryId('Bonus'), date: '2026-02-28', notes: 'Q4 performance bonus' },

    // March 2026
    { amount: 75000, type: 'INCOME' as const, categoryId: getCategoryId('Salary'), date: '2026-03-01', notes: 'March salary' },
    { amount: 15000, type: 'EXPENSE' as const, categoryId: getCategoryId('Rent'), date: '2026-03-05', notes: 'Monthly rent' },
    { amount: 4500, type: 'EXPENSE' as const, categoryId: getCategoryId('Healthcare'), date: '2026-03-12', notes: 'Doctor visit & medications' },
    { amount: 2000, type: 'EXPENSE' as const, categoryId: getCategoryId('Subscriptions'), date: '2026-03-15', notes: 'Cloud services' },
    { amount: 20000, type: 'INCOME' as const, categoryId: getCategoryId('Investment Returns'), date: '2026-03-20', notes: 'Mutual fund returns' },
    { amount: 3500, type: 'EXPENSE' as const, categoryId: getCategoryId('Entertainment'), date: '2026-03-25', notes: 'Concert tickets' },

    // April 2026
    { amount: 75000, type: 'INCOME' as const, categoryId: getCategoryId('Salary'), date: '2026-04-01', notes: 'April salary' },
    { amount: 15000, type: 'EXPENSE' as const, categoryId: getCategoryId('Rent'), date: '2026-04-03', notes: 'Monthly rent' },
    { amount: 6000, type: 'EXPENSE' as const, categoryId: getCategoryId('Education'), date: '2026-04-03', notes: 'Online course subscription' },
    { amount: 12000, type: 'EXPENSE' as const, categoryId: getCategoryId('Insurance'), date: '2026-04-03', notes: 'Health insurance premium' },
  ];

  for (const record of sampleRecords) {
    await prisma.financialRecord.create({
      data: {
        userId: adminUser.id,
        amount: record.amount,
        type: record.type,
        categoryId: record.categoryId,
        date: new Date(record.date),
        notes: record.notes,
      },
    });
  }

  console.log(`   ✅ ${sampleRecords.length} sample records created`);

  // ─── Done ──────────────────────────────────────

  console.log('\n✅ Database seeded successfully!\n');
  console.log('📧 Login credentials:');
  console.log('   Admin:   admin@zorvyn.com   / Admin@123');
  console.log('   Analyst: analyst@zorvyn.com / Analyst@123');
  console.log('   Viewer:  viewer@zorvyn.com  / Viewer@123');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
