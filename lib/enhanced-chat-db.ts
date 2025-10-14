import { sql } from "./db"

export interface EnhancedUserChat {
  id: string
  user_id: number
  title?: string
  total_messages: number
  last_message_at: string
  conversation_metadata: any
  created_at: string
  updated_at: string
}

export interface EnhancedChatMessage {
  id: number
  chat_id: string
  message_id?: string
  role: "user" | "assistant" | "system"
  content: string
  raw_content?: string
  files: any[]
  images: any[]
  metadata: any
  is_edited: boolean
  parent_message_id?: string
  version_number: number
  created_at: string
  updated_at: string
}

export interface ConversationContext {
  id: number
  chat_id: string
  message_id: string
  context_messages: any[]
  api_request_body: any
  request_timestamp: string
  user_id: number
}

export interface AIResponse {
  id: number
  chat_id: string
  message_id: string
  raw_response: string
  structured_response?: any
  response_metadata: any
  processing_time_ms?: number
  response_timestamp: string
  user_id: number
}

export interface MessageVersion {
  id: number
  message_id: string
  version_number: number
  content: string
  metadata: any
  created_at: string
}

// Generate chat ID
function generateChatId(): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substr(2, 9)
  return `chat_${timestamp}_${randomStr}`
}

// Generate message ID with better uniqueness
function generateMessageId(): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substr(2, 12) // Longer random string
  const processId = Math.floor(Math.random() * 1000) // Additional randomness
  return `msg_${timestamp}_${processId}_${randomStr}`
}

// Create enhanced user chat
export async function createEnhancedUserChat(userId: number, title?: string): Promise<EnhancedUserChat | null> {
  try {
    const chatId = generateChatId()
    const result = await sql`
      INSERT INTO user_chats (id, user_id, title)
      VALUES (${chatId}, ${userId}, ${title || "New Chat"})
      ON CONFLICT (id) DO UPDATE SET 
        title = EXCLUDED.title,
        updated_at = NOW()
      RETURNING *
    `
    return result[0] as EnhancedUserChat
  } catch (error) {
    console.error("Error creating enhanced user chat:", error)
    return null
  }
}

// Get user chats with full metadata
export async function getEnhancedUserChats(userId: number): Promise<EnhancedUserChat[]> {
  try {
    const result = await sql`
      SELECT * FROM user_chats
      WHERE user_id = ${userId}
      ORDER BY last_message_at DESC, created_at DESC
    `
    return result as EnhancedUserChat[]
  } catch (error) {
    console.error("Error getting enhanced user chats:", error)
    return []
  }
}

// Update the saveEnhancedChatMessage function to ensure better message tracking
export async function saveEnhancedChatMessage(
  chatId: string,
  role: "user" | "assistant" | "system",
  content: string,
  userId: number,
  messageId?: string,
  rawContent?: string,
  files: any[] = [],
  images: any[] = [],
  metadata: any = {},
  parentMessageId?: string,
): Promise<EnhancedChatMessage | null> {
  try {
    const finalMessageId = messageId || generateMessageId()

    console.log("Database: Saving message with ID:", finalMessageId, "to chat:", chatId, "role:", role)

    // Always try insert first, then update if conflict
    try {
      const result = await sql`
        INSERT INTO chat_messages (
          chat_id, message_id, role, content, raw_content, files, images, 
          metadata, parent_message_id
        )
        VALUES (
          ${chatId}, ${finalMessageId}, ${role}, ${content}, ${rawContent || content},
          ${JSON.stringify(files)}, ${JSON.stringify(images)}, 
          ${JSON.stringify(metadata)}, ${parentMessageId || null}
        )
        RETURNING *
      `

      const message = result[0] as EnhancedChatMessage
      console.log("Database: Message saved successfully with ID:", message.id)

      // Update chat metadata
      await updateChatMetadata(chatId)

      return message
    } catch (insertError: any) {
      if (insertError.code === "23505") {
        // Unique constraint violation
        console.log("Database: Message exists, updating instead")
        const result = await sql`
          UPDATE chat_messages 
          SET content = ${content},
              raw_content = ${rawContent || content},
              metadata = ${JSON.stringify(metadata)},
              updated_at = NOW()
          WHERE message_id = ${finalMessageId}
          RETURNING *
        `
        return (result[0] as EnhancedChatMessage) || null
      } else {
        throw insertError
      }
    }
  } catch (error) {
    console.error("Error saving enhanced chat message:", error)
    return null
  }
}

// Add helper function to update chat metadata
async function updateChatMetadata(chatId: string) {
  try {
    await sql`
      UPDATE user_chats 
      SET total_messages = (
        SELECT COUNT(*) FROM chat_messages WHERE chat_id = ${chatId}
      ),
      last_message_at = NOW(),
      updated_at = NOW()
      WHERE id = ${chatId}
    `
  } catch (error) {
    console.error("Error updating chat metadata:", error)
    // Don't fail the whole operation for this
  }
}

// Save conversation context with better duplicate handling
export async function saveConversationContext(
  chatId: string,
  messageId: string,
  contextMessages: any[],
  apiRequestBody: any,
  userId: number,
): Promise<ConversationContext | null> {
  try {
    // First try to check if it already exists
    const existingResult = await sql`
      SELECT * FROM conversation_context 
      WHERE chat_id = ${chatId} AND message_id = ${messageId}
      LIMIT 1
    `

    if (existingResult.length > 0) {
      // Update existing record
      const result = await sql`
        UPDATE conversation_context 
        SET context_messages = ${JSON.stringify(contextMessages)},
            api_request_body = ${JSON.stringify(apiRequestBody)},
            request_timestamp = NOW()
        WHERE chat_id = ${chatId} AND message_id = ${messageId}
        RETURNING *
      `
      return result[0] as ConversationContext
    } else {
      // Insert new record
      const result = await sql`
        INSERT INTO conversation_context (
          chat_id, message_id, context_messages, api_request_body, user_id
        )
        VALUES (
          ${chatId}, ${messageId}, ${JSON.stringify(contextMessages)}, 
          ${JSON.stringify(apiRequestBody)}, ${userId}
        )
        RETURNING *
      `
      return result[0] as ConversationContext
    }
  } catch (error) {
    console.error("Error saving conversation context:", error)
    return null
  }
}

// Save AI response with better duplicate handling
export async function saveAIResponse(
  chatId: string,
  messageId: string,
  rawResponse: string,
  userId: number,
  structuredResponse?: any,
  responseMetadata: any = {},
  processingTimeMs?: number,
): Promise<AIResponse | null> {
  try {
    // First try to check if it already exists
    const existingResult = await sql`
      SELECT * FROM ai_responses 
      WHERE chat_id = ${chatId} AND message_id = ${messageId}
      LIMIT 1
    `

    if (existingResult.length > 0) {
      // Update existing record
      const result = await sql`
        UPDATE ai_responses 
        SET raw_response = ${rawResponse},
            structured_response = ${JSON.stringify(structuredResponse)},
            response_metadata = ${JSON.stringify(responseMetadata)},
            processing_time_ms = ${processingTimeMs || null},
            response_timestamp = NOW()
        WHERE chat_id = ${chatId} AND message_id = ${messageId}
        RETURNING *
      `
      return result[0] as AIResponse
    } else {
      // Insert new record
      const result = await sql`
        INSERT INTO ai_responses (
          chat_id, message_id, raw_response, structured_response, 
          response_metadata, processing_time_ms, user_id
        )
        VALUES (
          ${chatId}, ${messageId}, ${rawResponse}, ${JSON.stringify(structuredResponse)},
          ${JSON.stringify(responseMetadata)}, ${processingTimeMs || null}, ${userId}
        )
        RETURNING *
      `
      return result[0] as AIResponse
    }
  } catch (error) {
    console.error("Error saving AI response:", error)
    return null
  }
}

// Save message version with better duplicate handling
export async function saveMessageVersion(
  messageId: string,
  versionNumber: number,
  content: string,
  metadata: any = {},
): Promise<MessageVersion | null> {
  try {
    // First try to check if it already exists
    const existingResult = await sql`
      SELECT * FROM message_versions 
      WHERE message_id = ${messageId} AND version_number = ${versionNumber}
      LIMIT 1
    `

    if (existingResult.length > 0) {
      // Update existing record
      const result = await sql`
        UPDATE message_versions 
        SET content = ${content},
            metadata = ${JSON.stringify(metadata)},
            created_at = NOW()
        WHERE message_id = ${messageId} AND version_number = ${versionNumber}
        RETURNING *
      `
      return result[0] as MessageVersion
    } else {
      // Insert new record
      const result = await sql`
        INSERT INTO message_versions (message_id, version_number, content, metadata)
        VALUES (${messageId}, ${versionNumber}, ${content}, ${JSON.stringify(metadata)})
        RETURNING *
      `
      return result[0] as MessageVersion
    }
  } catch (error) {
    console.error("Error saving message version:", error)
    return null
  }
}

// Get complete chat history with all data
export async function getCompleteChatHistory(
  chatId: string,
  userId: number,
): Promise<{
  chat: EnhancedUserChat | null
  messages: EnhancedChatMessage[]
  contexts: ConversationContext[]
  responses: AIResponse[]
  versions: MessageVersion[]
}> {
  try {
    // Get chat info
    const chatResult = await sql`
      SELECT * FROM user_chats 
      WHERE id = ${chatId} AND user_id = ${userId}
      LIMIT 1
    `
    const chat = (chatResult[0] as EnhancedUserChat) || null

    // Get all messages
    const messagesResult = await sql`
      SELECT * FROM chat_messages 
      WHERE chat_id = ${chatId}
      ORDER BY created_at ASC
    `
    const messages = messagesResult as EnhancedChatMessage[]

    // Get conversation contexts
    const contextsResult = await sql`
      SELECT * FROM conversation_context 
      WHERE chat_id = ${chatId}
      ORDER BY request_timestamp ASC
    `
    const contexts = contextsResult as ConversationContext[]

    // Get AI responses
    const responsesResult = await sql`
      SELECT * FROM ai_responses 
      WHERE chat_id = ${chatId}
      ORDER BY response_timestamp ASC
    `
    const responses = responsesResult as AIResponse[]

    // Get message versions
    const messageIds = messages.map((m) => m.message_id).filter(Boolean)
    let versions: MessageVersion[] = []
    if (messageIds.length > 0) {
      const versionsResult = await sql`
        SELECT * FROM message_versions 
        WHERE message_id = ANY(${messageIds})
        ORDER BY message_id, version_number
      `
      versions = versionsResult as MessageVersion[]
    }

    return { chat, messages, contexts, responses, versions }
  } catch (error) {
    console.error("Error getting complete chat history:", error)
    return { chat: null, messages: [], contexts: [], responses: [], versions: [] }
  }
}

// Update message with new version
export async function updateMessageWithVersion(
  messageId: string,
  newContent: string,
  metadata: any = {},
): Promise<{ message: EnhancedChatMessage | null; version: MessageVersion | null }> {
  try {
    // Get current message
    const currentResult = await sql`
      SELECT * FROM chat_messages 
      WHERE message_id = ${messageId}
      LIMIT 1
    `

    if (currentResult.length === 0) {
      return { message: null, version: null }
    }

    const currentMessage = currentResult[0] as EnhancedChatMessage

    // Get next version number
    const versionResult = await sql`
      SELECT COALESCE(MAX(version_number), 0) + 1 as next_version
      FROM message_versions 
      WHERE message_id = ${messageId}
    `
    const nextVersion = versionResult[0].next_version

    // Save current content as a version if it's the first edit
    if (!currentMessage.is_edited) {
      await saveMessageVersion(messageId, 1, currentMessage.content, { original: true })
    }

    // Save new version
    const version = await saveMessageVersion(messageId, nextVersion, newContent, metadata)

    // Update message
    const updatedResult = await sql`
      UPDATE chat_messages 
      SET content = ${newContent},
          is_edited = true,
          version_number = ${nextVersion},
          updated_at = NOW()
      WHERE message_id = ${messageId}
      RETURNING *
    `

    return {
      message: updatedResult[0] as EnhancedChatMessage,
      version,
    }
  } catch (error) {
    console.error("Error updating message with version:", error)
    return { message: null, version: null }
  }
}

// Get message versions
export async function getMessageVersions(messageId: string): Promise<MessageVersion[]> {
  try {
    const result = await sql`
      SELECT * FROM message_versions 
      WHERE message_id = ${messageId}
      ORDER BY version_number ASC
    `
    return result as MessageVersion[]
  } catch (error) {
    console.error("Error getting message versions:", error)
    return []
  }
}

// Check if message exists (utility function)
export async function checkMessageExists(messageId: string): Promise<EnhancedChatMessage | null> {
  try {
    const result = await sql`
      SELECT * FROM chat_messages 
      WHERE message_id = ${messageId}
      LIMIT 1
    `
    return (result[0] as EnhancedChatMessage) || null
  } catch (error) {
    console.error("Error checking message existence:", error)
    return null
  }
}

// Update the deleteMessage function to properly handle cascading deletes and return more info
export async function deleteMessage(messageId: string): Promise<{ success: boolean; deletedMessageIds: string[] }> {
  try {
    // First, get all messages that will be affected (for cascade deletion)
    const affectedMessages = await sql`
      WITH RECURSIVE message_cascade AS (
        -- Start with the message to delete
        SELECT message_id, parent_message_id, created_at
        FROM chat_messages 
        WHERE message_id = ${messageId}
        
        UNION ALL
        
        -- Find all messages that come after this message in the same chat
        SELECT cm.message_id, cm.parent_message_id, cm.created_at
        FROM chat_messages cm
        INNER JOIN message_cascade mc ON cm.chat_id = (
          SELECT chat_id FROM chat_messages WHERE message_id = ${messageId}
        )
        WHERE cm.created_at >= mc.created_at
        AND cm.message_id != mc.message_id
      )
      SELECT DISTINCT message_id FROM message_cascade
    `

    const messageIdsToDelete = affectedMessages.map((row) => row.message_id)

    // Delete in correct order to respect foreign key constraints
    for (const msgId of messageIdsToDelete) {
      await sql`DELETE FROM message_versions WHERE message_id = ${msgId}`
      await sql`DELETE FROM ai_responses WHERE message_id = ${msgId}`
      await sql`DELETE FROM conversation_context WHERE message_id = ${msgId}`
    }

    // Finally delete the messages themselves
    await sql`DELETE FROM chat_messages WHERE message_id = ANY(${messageIdsToDelete})`

    return { success: true, deletedMessageIds: messageIdsToDelete }
  } catch (error) {
    console.error("Error deleting message:", error)
    return { success: false, deletedMessageIds: [] }
  }
}

// Get messages that contain generated code
export async function getMessagesWithCode(chatId: string): Promise<EnhancedChatMessage[]> {
  try {
    const result = await sql`
      SELECT * FROM chat_messages 
      WHERE chat_id = ${chatId} 
      AND role = 'assistant'
      AND (content LIKE '%\`\`\`%' OR raw_content LIKE '%\`\`\`%')
      AND cm.created_at >= (
        SELECT created_at FROM chat_messages WHERE message_id = ${messageId}
      )
      ORDER BY created_at ASC
    `
    return result as EnhancedChatMessage[]
  } catch (error) {
    console.error("Error getting messages with code:", error)
    return []
  }
}

// Add a function to get messages that contain code after a certain timestamp
export async function getCodeMessagesAfterMessage(chatId: string, messageId: string): Promise<EnhancedChatMessage[]> {
  try {
    const result = await sql`
      SELECT cm.* FROM chat_messages cm
      WHERE cm.chat_id = ${chatId}
      AND cm.role = 'assistant'
      AND (cm.content LIKE '%\`\`\`%' OR cm.raw_content LIKE '%\`\`\`%')
      AND cm.created_at >= (
        SELECT created_at FROM chat_messages WHERE message_id = ${messageId}
      )
      ORDER BY cm.created_at ASC
    `
    return result as EnhancedChatMessage[]
  } catch (error) {
    console.error("Error getting code messages after message:", error)
    return []
  }
}
