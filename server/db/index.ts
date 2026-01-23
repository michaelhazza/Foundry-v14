/**
 * Database Connection
 * [CRITICAL] Pattern 3: Use `pg` package (NOT @neondatabase/serverless)
 * Per Architecture ADR-002 (PostgreSQL with Raw pg Driver)
 */

import pg from 'pg';
import { config } from '../lib/config.js';

const { Pool } = pg;

// Create connection pool
export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Log connection status
pool.on('connect', () => {
  console.log('Database connection established');
});

pool.on('error', (err) => {
  console.error('Unexpected database error', err);
});

/**
 * Query helper with automatic client management
 * [HIGH] Pattern 11: N+1 Query Prevention - use joins, not loops
 */
export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  const start = Date.now();
  const result = await pool.query<T>(text, params);
  const duration = Date.now() - start;

  if (process.env.NODE_ENV === 'development') {
    console.log('Query executed:', { text: text.substring(0, 100), duration, rows: result.rowCount });
  }

  return result;
}

/**
 * Get a client from the pool for transactions
 * [HIGH] Pattern 18: Database Transactions for Check-Then-Act
 */
export async function getClient(): Promise<pg.PoolClient> {
  return pool.connect();
}

/**
 * Execute a transaction
 *
 * @param callback - Function to execute within transaction
 * @returns Result of callback
 */
export async function transaction<T>(
  callback: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Close all database connections (for graceful shutdown)
 */
export async function closePool(): Promise<void> {
  await pool.end();
  console.log('Database connections closed');
}

/**
 * Check database connection health
 */
export async function checkHealth(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
