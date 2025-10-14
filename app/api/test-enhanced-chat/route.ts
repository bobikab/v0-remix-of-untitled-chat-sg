import { NextResponse } from "next/server"
import {
  createEnhancedUserChat,
  saveEnhancedChatMessage,
  saveConversationContext,
  saveAIResponse,
  getCompleteChatHistory,
} from "@/lib/enhanced-chat-db"

export async function GET() {
  try {
    console.log("Testing enhanced chat system...")

    // Test user ID (you can change this)
    const testUserId = 1

    // 1. Create a test chat
    console.log("1. Creating test chat...")
    const chat = await createEnhancedUserChat(testUserId, "Test Enhanced Chat")
    if (!chat) {
      return NextResponse.json({ error: "Failed to create chat" }, { status: 500 })
    }
    console.log("✅ Chat created:", chat.id)

    // 2. Save a user message
    console.log("2. Saving user message...")
    const userMessage = await saveEnhancedChatMessage(
      chat.id,
      "user",
      "Hello, can you help me with React?",
      testUserId,
      undefined, // Let it generate message ID
      undefined, // No raw content
      [], // No files
      [], // No images
      { timestamp: new Date().toISOString() },
    )
    if (!userMessage) {
      return NextResponse.json({ error: "Failed to save user message" }, { status: 500 })
    }
    console.log("✅ User message saved:", userMessage.message_id)

    // 3. Save conversation context (what we send to AI)
    console.log("3. Saving conversation context...")
    const contextMessages = [
      { role: "system", content: "You are a helpful React developer assistant." },
      { role: "user", content: "Hello, can you help me with React?" },
    ]
    const apiRequest = {
      model: "gpt-4",
      messages: contextMessages,
      temperature: 0.7,
    }

    const context = await saveConversationContext(
      chat.id,
      userMessage.message_id!,
      contextMessages,
      apiRequest,
      testUserId,
    )
    console.log("✅ Context saved:", context?.id)

    // 4. Save AI response
    console.log("4. Saving AI response...")
    const aiMessage = await saveEnhancedChatMessage(
      chat.id,
      "assistant",
      "Of course! I'd be happy to help you with React. What specific aspect would you like to learn about?",
      testUserId,
      undefined,
      "Raw AI response with streaming data...",
      [],
      [],
      { model: "gpt-4", tokens: 150 },
    )

    if (aiMessage) {
      const aiResponse = await saveAIResponse(
        chat.id,
        aiMessage.message_id!,
        "Raw streaming response from AI API...",
        testUserId,
        {
          content:
            "Of course! I'd be happy to help you with React. What specific aspect would you like to learn about?",
          role: "assistant",
        },
        { model: "gpt-4", tokens_used: 150, processing_time: 1200 },
        1200,
      )
      console.log("✅ AI response saved:", aiResponse?.id)
    }

    // 5. Get complete chat history
    console.log("5. Getting complete chat history...")
    const history = await getCompleteChatHistory(chat.id, testUserId)
    console.log("✅ History retrieved:", {
      chat: !!history.chat,
      messages: history.messages.length,
      contexts: history.contexts.length,
      responses: history.responses.length,
    })

    // 6. Clean up test data
    console.log("6. Cleaning up test data...")
    const { sql } = await import("@/lib/db")
    await sql`DELETE FROM ai_responses WHERE chat_id = ${chat.id}`
    await sql`DELETE FROM conversation_context WHERE chat_id = ${chat.id}`
    await sql`DELETE FROM message_versions WHERE message_id IN (
      SELECT message_id FROM chat_messages WHERE chat_id = ${chat.id}
    )`
    await sql`DELETE FROM chat_messages WHERE chat_id = ${chat.id}`
    await sql`DELETE FROM user_chats WHERE id = ${chat.id}`
    console.log("✅ Test data cleaned up")

    return NextResponse.json({
      success: true,
      message: "Enhanced chat system test completed successfully!",
      results: {
        chat_created: !!chat,
        user_message_saved: !!userMessage,
        context_saved: !!context,
        ai_message_saved: !!aiMessage,
        history_retrieved: history.messages.length > 0,
      },
    })
  } catch (error) {
    console.error("Enhanced chat test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        details: error,
      },
      { status: 500 },
    )
  }
}
