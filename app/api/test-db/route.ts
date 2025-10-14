import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getUserFromSession } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    // Test database connection
    const result = await sql`SELECT NOW() as current_time`

    // Test user session
    const user = await getUserFromSession()

    // Test our tables
    const versionCount = await sql`SELECT COUNT(*) as count FROM project_versions`
    const chatCount = await sql`SELECT COUNT(*) as count FROM user_chats`
    const messageCount = await sql`SELECT COUNT(*) as count FROM chat_messages`

    return NextResponse.json({
      success: true,
      database_time: result[0].current_time,
      user: user,
      table_counts: {
        versions: versionCount[0].count,
        chats: chatCount[0].count,
        messages: messageCount[0].count,
      },
    })
  } catch (error) {
    console.error("Database test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
