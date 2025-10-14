import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getCurrentUser } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user info
    const userInfo = await sql`
      SELECT id, email, current_plan, created_at FROM users WHERE email = ${user.email}
    `

    // Get all subscriptions for this user
    const subscriptions = await sql`
      SELECT 
        us.*
      FROM user_subscriptions us
      JOIN users u ON us.user_id = u.id
      WHERE u.email = ${user.email}
      ORDER BY us.created_at DESC
    `

    // Get table structure
    const tableStructure = await sql`
      SELECT 
          column_name, 
          data_type, 
          is_nullable, 
          column_default
      FROM information_schema.columns 
      WHERE table_name = 'user_subscriptions' 
      ORDER BY ordinal_position
    `

    return NextResponse.json({
      user: userInfo[0],
      subscriptions: subscriptions,
      tableStructure: tableStructure,
      debug: {
        timestamp: new Date().toISOString(),
        userEmail: user.email,
        userId: user.id,
      },
    })
  } catch (error) {
    console.error("Debug subscription error:", error)
    return NextResponse.json({ error: "Debug error", details: error.message }, { status: 500 })
  }
}
