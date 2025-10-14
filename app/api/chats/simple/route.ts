import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getUserFromSession } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromSession()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user chats with message count
    const chats = await sql`
      SELECT 
        uc.*,
        COALESCE(msg_count.count, 0) as message_count,
        COALESCE(first_msg.content, '') as first_message
      FROM user_chats uc
      LEFT JOIN (
        SELECT chat_id, COUNT(*) as count 
        FROM chat_messages 
        GROUP BY chat_id
      ) msg_count ON uc.id = msg_count.chat_id
      LEFT JOIN (
        SELECT DISTINCT ON (chat_id) chat_id, content
        FROM chat_messages 
        WHERE role = 'user'
        ORDER BY chat_id, created_at ASC
      ) first_msg ON uc.id = first_msg.chat_id
      WHERE uc.user_id = ${user.id}
      ORDER BY uc.updated_at DESC
    `

    return NextResponse.json({ chats })
  } catch (error) {
    console.error("Error fetching chats:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromSession()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { title } = await request.json()

    const result = await sql`
      INSERT INTO user_chats (user_id, title)
      VALUES (${user.id}, ${title || "New Chat"})
      RETURNING *
    `

    return NextResponse.json({ chat: result[0] })
  } catch (error) {
    console.error("Error creating chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
