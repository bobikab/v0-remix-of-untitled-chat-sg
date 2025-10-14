import { neon } from "@neondatabase/serverless"

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set")
}

// Use the existing environment variables
export const sql = neon(process.env.DATABASE_URL)

// Create a pooled connection for better performance
export const pooledSql = neon(process.env.POSTGRES_URL || process.env.DATABASE_URL!)

// Create a non-pooled connection for transactions
export const nonPooledSql = neon(
  process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NO_SSL!,
)

// Helper function to check if the database is connected
export async function checkDatabaseConnection() {
  try {
    const result = await sql`SELECT 1 as connected`
    return result[0].connected === 1
  } catch (error) {
    console.error("Database connection error:", error)
    return false
  }
}
