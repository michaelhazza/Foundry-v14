/**
 * Server Entry Point
 * Per Architecture ADR-001 (Monolithic Architecture on Replit)
 * [CRITICAL] Pattern 4: Port Configuration
 * [CRITICAL] Pattern 7: JWT Secret Validation - fail-fast if missing
 * [HIGH] Pattern 6: Graceful shutdown handlers
 */

import app from './app.js';
import { validateConfig, config } from './lib/config.js';
import { closePool } from './db/index.js';

// ============================================
// STARTUP VALIDATION
// ============================================

// [CRITICAL] Validate required configuration - crashes if missing
validateConfig();

// ============================================
// SERVER STARTUP
// ============================================

const PORT = config.port;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

async function shutdown(signal: string): Promise<void> {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Close HTTP server
  server.close(() => {
    console.log('HTTP server closed');
  });

  // Close database connections
  try {
    await closePool();
  } catch (error) {
    console.error('Error closing database pool:', error);
  }

  // Exit process
  process.exit(0);
}

// Handle termination signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit for unhandled rejections, just log
});

export default server;
