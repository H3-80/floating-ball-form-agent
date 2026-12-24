// Lazy Prisma Client — avoids crashing at module load time if DB is not ready
let _db: any = null;

export async function getDB() {
  if (!_db) {
    try {
      const { PrismaClient } = await import('@prisma/client');
      _db = new PrismaClient();
    } catch (e) {
      console.error('Prisma Client init failed:', e);
      return null;
  }
  }
  return _db;
}

// Backward-compatible static export (may be null if DB not ready)
export const db = null as any;
