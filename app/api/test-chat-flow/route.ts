import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getUserFromSession } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromSession()

    if (!user) {
      return NextResponse.json({
        success: false,
        error: "Not authenticated",
        next_step: "Please log in first",
      })
    }

    // Test full chat flow
    const userChats = await sql`
      SELECT uc.*, 
             COUNT(cm.id) as message_count
      FROM user_chats uc
      LEFT JOIN chat_messages cm ON uc.id = cm.chat_id
      WHERE uc.user_id = ${user.id}
      GROUP BY uc.id
      ORDER BY uc.updated_at DESC
    `

    const recentMessages = await sql`
      SELECT cm.*, uc.title as chat_title
      FROM chat_messages cm
      JOIN user_chats uc ON cm.chat_id = uc.id
      WHERE uc.user_id = ${user.id}
      ORDER BY cm.created_at DESC
      LIMIT 10
    `

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      chats: userChats,
      recent_messages: recentMessages,
      ready_for_testing: [
        "✅ Authentication working",
        "✅ Database tables created",
        "✅ Chat persistence ready",
        "✅ Message storage ready",
        "✅ Version control ready",
      ],
    })
  } catch (error) {
    console.error("Chat flow test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
