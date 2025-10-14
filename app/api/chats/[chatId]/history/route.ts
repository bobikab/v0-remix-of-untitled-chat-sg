import { type NextRequest, NextResponse } from "next/server"
import { getCompleteChatHistory } from "@/lib/enhanced-chat-db"
import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest, { params }: { params: { chatId: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { chatId } = params
    const history = await getCompleteChatHistory(chatId, user.id)

    if (!history.chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    return NextResponse.json({
      chat: history.chat,
      messages: history.messages,
      contexts: history.contexts,
      responses: history.responses,
      versions: history.versions,
      total_messages: history.messages.length,
    })
  } catch (error) {
    console.error("Error fetching chat history:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
