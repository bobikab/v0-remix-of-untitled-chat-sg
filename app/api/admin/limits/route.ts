import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { cookies } from "next/headers"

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

    // Create user_limits table if it doesn't exist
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

    // Get all limits with user info
    const limits = await sql`
      SELECT 
        ul.id,
        ul.user_id,
        ul.limit_type,
        ul.limit_value,
        ul.created_at,
        u.email as user_email,
        u.name as user_name
      FROM user_limits ul
      LEFT JOIN users u ON ul.user_id = u.id
      ORDER BY ul.created_at DESC
    `

    return NextResponse.json({ success: true, limits })
  } catch (error) {
    console.error("Error fetching limits:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken()
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { userId, limitType, limitValue } = await request.json()

    if (!userId || !limitType || limitValue === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create user_limits table if it doesn't exist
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

    // Insert new limit
    const result = await sql`
      INSERT INTO user_limits (user_id, limit_type, limit_value)
      VALUES (${userId}, ${limitType}, ${limitValue})
      RETURNING *
    `

    return NextResponse.json({ success: true, limit: result[0] })
  } catch (error) {
    console.error("Error creating limit:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
