import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import {
  saveEnhancedChatMessage,
  saveConversationContext,
  saveAIResponse,
  createEnhancedUserChat,
  checkMessageExists,
} from "@/lib/enhanced-chat-db"

// Add a simple in-memory cache to prevent duplicate processing
const processingMessages = new Set<string>()

export async function POST(request: NextRequest) {
  let processingKey: string | null = null

  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const {
      chatId,
      messageId,
      role,
      content,
      rawContent,
      files = [],
      images = [],
      metadata = {},
      conversationContext = [],
      apiRequestBody = {},
      aiResponse,
      responseMetadata = {},
      processingTimeMs,
      parentMessageId,
    } = await request.json()

    // Create a unique processing key to prevent duplicates
    processingKey = `${chatId || "new"}_${messageId || "auto"}_${Date.now()}`

    // Check if we're already processing this message
    if (processingMessages.has(processingKey)) {
      console.log("Duplicate processing detected, skipping:", processingKey)
      return NextResponse.json({ error: "Already processing" }, { status: 429 })
    }

    // Add to processing set
    processingMessages.add(processingKey)

    console.log("Processing enhanced message - Key:", processingKey, "Chat:", chatId, "User:", user.id)

    // If messageId is provided, check if message already exists
    if (messageId) {
      const existingMessage = await checkMessageExists(messageId)
      if (existingMessage) {
        console.log("Message already exists, returning existing:", messageId)
        processingMessages.delete(processingKey)
        return NextResponse.json({
          message: existingMessage,
          chatId: existingMessage.chat_id,
          status: "exists",
        })
      }
    }

    // Ensure chat exists - create if it doesn't
    let finalChatId = chatId
    if (!chatId) {
      const newChat = await createEnhancedUserChat(user.id, "New Chat")
      if (!newChat) {
        processingMessages.delete(processingKey)
        return NextResponse.json({ error: "Failed to create chat" }, { status: 500 })
      }
      finalChatId = newChat.id
    } else {
      // Verify chat exists, create if it doesn't (but don't loop)
      const { sql } = await import("@/lib/db")
      const chatExists = await sql`
        SELECT id FROM user_chats 
        WHERE id = ${chatId} AND user_id = ${user.id}
        LIMIT 1
      `

      if (chatExists.length === 0) {
        console.log("Creating missing chat:", chatId)
        await sql`
          INSERT INTO user_chats (id, user_id, title)
          VALUES (${chatId}, ${user.id}, ${"New Chat"})
          ON CONFLICT (id) DO NOTHING
        `
      }
    }

    // Save the message using enhanced function
    const message = await saveEnhancedChatMessage(
      finalChatId,
      role,
      content,
      user.id,
      messageId,
      rawContent,
      files,
      images,
      metadata,
      parentMessageId,
    )

    if (!message) {
      processingMessages.delete(processingKey)
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 })
    }

    console.log("Enhanced message saved successfully:", message.id)

    // Save conversation context if provided (for AI requests)
    let contextRecord = null
    if (conversationContext.length > 0 && message.message_id) {
      contextRecord = await saveConversationContext(
        finalChatId,
        message.message_id,
        conversationContext,
        apiRequestBody,
        user.id,
      )
    }

    // Save AI response if provided
    let responseRecord = null
    if (aiResponse && message.message_id) {
      responseRecord = await saveAIResponse(
        finalChatId,
        message.message_id,
        typeof aiResponse === "string" ? aiResponse : JSON.stringify(aiResponse),
        user.id,
        typeof aiResponse === "object" ? aiResponse : null,
        responseMetadata,
        processingTimeMs,
      )
    }

    // Remove from processing set
    processingMessages.delete(processingKey)

    return NextResponse.json({
      message,
      chatId: finalChatId,
      context: contextRecord,
      response: responseRecord,
      status: "saved",
    })
  } catch (error) {
    // Clean up processing set on error
    if (processingKey) {
      processingMessages.delete(processingKey)
    }

    console.error("Error in enhanced message API:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

// GET method to retrieve messages for a chat
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const chatId = searchParams.get("chatId")

    if (!chatId) {
      return NextResponse.json({ error: "Chat ID required" }, { status: 400 })
    }

    const { sql } = await import("@/lib/db")

    // Get messages for the chat
    const messages = await sql`
      SELECT * FROM chat_messages 
      WHERE chat_id = ${chatId}
      ORDER BY created_at ASC
    `

    // Get conversation contexts
    const contexts = await sql`
      SELECT * FROM conversation_context 
      WHERE chat_id = ${chatId}
      ORDER BY request_timestamp ASC
    `

    // Get AI responses
    const responses = await sql`
      SELECT * FROM ai_responses 
      WHERE chat_id = ${chatId}
      ORDER BY response_timestamp ASC
    `

    return NextResponse.json({
      messages,
      contexts,
      responses,
    })
  } catch (error) {
    console.error("Error getting messages:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Clean up old processing keys periodically (prevent memory leaks)
setInterval(() => {
  processingMessages.clear()
}, 60000) // Clear every minute
