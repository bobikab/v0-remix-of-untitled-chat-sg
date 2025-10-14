import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

async function verifyAdminToken() {
  try {
    const cookieStore = await cookies()
    const adminToken = cookieStore.get("admin_token")?.value

    if (!adminToken) {
      return null
    }

    const decoded = JSON.parse(Buffer.from(adminToken, "base64").toString())
    const now = Date.now()

    if (now > decoded.expires) {
      return null
    }

    return decoded
  } catch (error) {
    return null
  }
}

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken()
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Create tables if they don't exist
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255),
        current_plan VARCHAR(50) DEFAULT 'Free',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    await sql`
      CREATE TABLE IF NOT EXISTS chats (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID,
        title VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    await sql`
      CREATE TABLE IF NOT EXISTS user_limits (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        limit_type VARCHAR(50) NOT NULL,
        limit_value INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    // Get statistics
    const totalUsersResult = await sql`SELECT COUNT(*) as count FROM users`
    const totalUsers = Number.parseInt(totalUsersResult[0]?.count || "0")

    const todayUsersResult = await sql`
      SELECT COUNT(*) as count 
      FROM users 
      WHERE DATE(created_at) = CURRENT_DATE
    `
    const todayUsers = Number.parseInt(todayUsersResult[0]?.count || "0")

    const totalChatsResult = await sql`SELECT COUNT(*) as count FROM chats`
    const totalChats = Number.parseInt(totalChatsResult[0]?.count || "0")

    const todayChatsResult = await sql`
      SELECT COUNT(*) as count 
      FROM chats 
      WHERE DATE(created_at) = CURRENT_DATE
    `
    const todayChats = Number.parseInt(todayChatsResult[0]?.count || "0")

    const activeLimitsResult = await sql`SELECT COUNT(*) as count FROM user_limits`
    const activeLimits = Number.parseInt(activeLimitsResult[0]?.count || "0")

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        todayUsers,
        totalChats,
        todayChats,
        activeLimits,
      },
    })
  } catch (error) {
    console.error("Error fetching stats:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
