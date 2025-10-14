import { NextResponse } from "next/server"
import { createUserChat, saveChatMessage } from "@/lib/version-db"
import { getCurrentUser } from "@/lib/session"

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    console.log("Testing chat creation for user:", user.id)

    // Test 1: Create a new chat
    const newChat = await createUserChat(user.id, "Test Chat from API")
    if (!newChat) {
      return NextResponse.json({ error: "Failed to create chat" }, { status: 500 })
    }

    console.log("Created chat:", newChat)

    // Test 2: Save a message to the chat
    const message1 = await saveChatMessage(newChat.id, "user", "Hello, this is a test message", `msg_${Date.now()}_1`)

    if (!message1) {
      return NextResponse.json({ error: "Failed to save first message" }, { status: 500 })
    }

    console.log("Saved message 1:", message1)

    // Test 3: Save an assistant response
    const message2 = await saveChatMessage(
      newChat.id,
      "assistant",
      "Hello! This is a test response from the assistant.",
      `msg_${Date.now()}_2`,
    )

    if (!message2) {
      return NextResponse.json({ error: "Failed to save second message" }, { status: 500 })
    }

    console.log("Saved message 2:", message2)

    return NextResponse.json({
      success: true,
      chat: newChat,
      messages: [message1, message2],
      message: "Chat creation and message saving test completed successfully!",
    })
  } catch (error) {
    console.error("Test error:", error)
    return NextResponse.json(
      {
        error: "Test failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
