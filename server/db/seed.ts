/**
 * Database Seed Script
 * Creates initial test data for development
 */

import { pool, closePool } from './index.js';
import { hashPassword } from '../lib/password.js';

async function seed(): Promise<void> {
  console.log('Starting database seeding...');

  try {
    // Create test organization
    const orgResult = await pool.query<{ id: number }>(
      `INSERT INTO organizations (name, slug)
       VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Test Organization', 'test-org']
    );

    const orgId = orgResult.rows[0].id;
    console.log(`Created organization: ${orgId}`);

    // Create test user (owner)
    const passwordHash = await hashPassword('Password123');
    const userResult = await pool.query<{ id: number }>(
      `INSERT INTO users (organization_id, email, password_hash, name, role, email_verified)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         email_verified = EXCLUDED.email_verified
       RETURNING id`,
      [orgId, 'test@example.com', passwordHash, 'Test User', 'owner', true]
    );

    const userId = userResult.rows[0].id;
    console.log(`Created user: ${userId} (test@example.com / Password123)`);

    // Create test project
    const projectResult = await pool.query<{ id: number }>(
      `INSERT INTO projects (organization_id, name, description, created_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (organization_id, name, deleted_at) DO NOTHING
       RETURNING id`,
      [orgId, 'Sample Project', 'A sample project for testing', userId]
    );

    if (projectResult.rows.length > 0) {
      console.log(`Created project: ${projectResult.rows[0].id}`);
    }

    console.log('Database seeding completed successfully');
    console.log('\nTest credentials:');
    console.log('  Email: test@example.com');
    console.log('  Password: Password123');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await closePool();
  }
}

// Run seed
seed();
