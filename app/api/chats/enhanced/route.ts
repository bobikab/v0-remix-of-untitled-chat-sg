import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { sql } from "@vercel/postgres"
import {
  createEnhancedUserChat,
  getEnhancedUserChats,
  getCompleteChatHistory,
  saveEnhancedChatMessage,
  saveConversationContext,
  saveAIResponse,
  updateMessageWithVersion,
  deleteMessage,
} from "@/lib/enhanced-chat-db"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action } = body

    switch (action) {
      case "create_chat": {
        const { title } = body
        const chat = await createEnhancedUserChat(user.id, title)
        if (!chat) {
          return NextResponse.json({ error: "Failed to create chat" }, { status: 500 })
        }
        return NextResponse.json({ chat })
      }

      case "get_user_chats": {
        const chats = await getEnhancedUserChats(user.id)
        return NextResponse.json({ chats })
      }

      case "get_chat_history": {
        const { chatId } = body
        if (!chatId) {
          return NextResponse.json({ error: "Chat ID required" }, { status: 400 })
        }
        const history = await getCompleteChatHistory(chatId, user.id)
        return NextResponse.json(history)
      }

      case "save_message": {
        const { chatId, messageId, role, content, rawContent, files, images, metadata } = body
        const message = await saveEnhancedChatMessage(
          chatId,
          role,
          content,
          user.id,
          messageId,
          rawContent,
          files,
          images,
          metadata,
        )
        if (!message) {
          return NextResponse.json({ error: "Failed to save message" }, { status: 500 })
        }
        return NextResponse.json({ message })
      }

      case "save_context": {
        const { chatId, messageId, contextMessages, apiRequestBody } = body
        const context = await saveConversationContext(chatId, messageId, contextMessages, apiRequestBody, user.id)
        return NextResponse.json({ context })
      }

      case "save_response": {
        const { chatId, messageId, rawResponse, structuredResponse, responseMetadata, processingTimeMs } = body
        const response = await saveAIResponse(
          chatId,
          messageId,
          rawResponse,
          user.id,
          structuredResponse,
          responseMetadata,
          processingTimeMs,
        )
        return NextResponse.json({ response })
      }

      case "edit_message": {
        const { messageId, newContent, versions } = body

        if (!messageId || !newContent) {
          return NextResponse.json({ error: "Message ID and new content required" }, { status: 400 })
        }

        const result = await updateMessageWithVersion(messageId, newContent, { edited: true })
        if (!result.message) {
          return NextResponse.json({ error: "Failed to edit message" }, { status: 500 })
        }

        return NextResponse.json({
          message: result.message,
          version: result.version,
          status: "edited",
        })
      }

      case "delete_messages": {
        const { messageIds, chatId } = body

        if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
          return NextResponse.json({ error: "Message IDs required" }, { status: 400 })
        }

        try {
          // Delete all messages and their related data
          let totalDeleted = 0
          const allDeletedIds: string[] = []

          for (const messageId of messageIds) {
            const result = await deleteMessage(messageId)
            if (result.success) {
              totalDeleted++
              allDeletedIds.push(...result.deletedMessageIds)
            }
          }

          // Update chat metadata after deletion
          if (chatId && totalDeleted > 0) {
            try {
              await sql`
                UPDATE user_chats 
                SET total_messages = (
                  SELECT COUNT(*) FROM chat_messages WHERE chat_id = ${chatId}
                ),
                last_message_at = COALESCE(
                  (SELECT MAX(created_at) FROM chat_messages WHERE chat_id = ${chatId}),
                  NOW()
                ),
                updated_at = NOW()
                WHERE id = ${chatId}
              `
            } catch (updateError) {
              console.error("Error updating chat metadata after deletion:", updateError)
            }
          }

          return NextResponse.json({
            success: true,
            deletedCount: totalDeleted,
            deletedMessageIds: [...new Set(allDeletedIds)], // Remove duplicates
            message: `Successfully deleted ${totalDeleted} message(s) and ${allDeletedIds.length} total affected messages`,
          })
        } catch (error) {
          console.error("Error deleting messages:", error)
          return NextResponse.json({ error: "Failed to delete messages" }, { status: 500 })
        }
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }
  } catch (error) {
    console.error("Error in enhanced chat API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const action = searchParams.get("action")
    const chatId = searchParams.get("chatId")

    if (action === "get_chat_history" && chatId) {
      const history = await getCompleteChatHistory(chatId, user.id)
      return NextResponse.json(history)
    }

    if (action === "get_user_chats") {
      const chats = await getEnhancedUserChats(user.id)
      return NextResponse.json({ chats })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error in enhanced chat GET API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
