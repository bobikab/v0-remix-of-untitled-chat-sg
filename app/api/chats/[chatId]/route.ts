import { type NextRequest, NextResponse } from "next/server"
import { deleteUserChat, getChatById, getChatMessages, updateChatTitle } from "@/lib/version-db"
import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest, { params }: { params: { chatId: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const chat = await getChatById(params.chatId, user.id)
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    const messages = await getChatMessages(params.chatId)
    return NextResponse.json({ chat, messages })
  } catch (error) {
    console.error("Error fetching chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { chatId: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const success = await deleteUserChat(params.chatId, user.id)
    if (!success) {
      return NextResponse.json({ error: "Failed to delete chat" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { chatId: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { title } = await request.json()

    const success = await updateChatTitle(params.chatId, user.id, title)
    if (!success) {
      return NextResponse.json({ error: "Failed to update chat title" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating chat title:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
