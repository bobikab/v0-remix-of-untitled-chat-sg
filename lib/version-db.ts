import { sql } from "./db"

export interface ProjectVersion {
  id: string
  user_id: number
  project_name: string
  version_number: number
  message_id?: string
  files: any[]
  changed_files: string[]
  created_at: string
  updated_at: string
}

export interface UserChat {
  id: string
  user_id: number
  title?: string
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  chat_id: string
  message_id?: string
  role: "user" | "assistant" | "system"
  content: string
  files: any[]
  images: any[]
  metadata: any
  versions: any[]
  current_version: number
  is_edited: boolean
  created_at: string
  updated_at: string
}

// Generate a custom chat ID
function generateChatId(): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substr(2, 9)
  return `chat_${timestamp}_${randomStr}`
}

// Chat management functions - simplified to avoid UUID issues
export async function createUserChat(userId: number, title?: string): Promise<UserChat | null> {
  try {
    const chatId = generateChatId()
    const result = await sql`
      INSERT INTO user_chats (id, user_id, title)
      VALUES (${chatId}, ${userId}, ${title || null})
      RETURNING *
    `
    return result[0] as UserChat
  } catch (error) {
    console.error("Error creating user chat:", error)
    return null
  }
}

export async function getUserChats(userId: number): Promise<UserChat[]> {
  try {
    const result = await sql`
      SELECT uc.*, 
             (SELECT COUNT(*) FROM chat_messages cm WHERE cm.chat_id = uc.id) as message_count,
             (SELECT cm.content FROM chat_messages cm WHERE cm.chat_id = uc.id AND cm.role = 'user' ORDER BY cm.created_at ASC LIMIT 1) as first_message
      FROM user_chats uc
      WHERE uc.user_id = ${userId}
      ORDER BY uc.updated_at DESC
    `
    return result as UserChat[]
  } catch (error) {
    console.error("Error getting user chats:", error)
    return []
  }
}

export async function saveChatMessage(
  chatId: string,
  role: "user" | "assistant" | "system",
  content: string,
  messageId?: string,
  files: any[] = [],
  images: any[] = [],
  metadata: any = {},
  versions: any[] = [],
  currentVersion = 0,
  isEdited = false,
): Promise<ChatMessage | null> {
  try {
    // Direct insertion without complex checks
    const result = await sql`
      INSERT INTO chat_messages (
        chat_id, role, content, message_id, files, images, metadata, 
        versions, current_version, is_edited
      )
      VALUES (
        ${chatId}, ${role}, ${content}, ${messageId || null}, 
        ${JSON.stringify(files)}, ${JSON.stringify(images)}, ${JSON.stringify(metadata)},
        ${JSON.stringify(versions)}, ${currentVersion}, ${isEdited}
      )
      RETURNING *
    `

    // Update chat timestamp
    await sql`
      UPDATE user_chats 
      SET updated_at = NOW() 
      WHERE id = ${chatId}
    `

    return result[0] as ChatMessage
  } catch (error) {
    console.error("Error saving chat message:", error)
    return null
  }
}

export async function getChatMessages(chatId: string): Promise<ChatMessage[]> {
  try {
    const result = await sql`
      SELECT * FROM chat_messages 
      WHERE chat_id = ${chatId}
      ORDER BY created_at ASC
    `
    return result as ChatMessage[]
  } catch (error) {
    console.error("Error getting chat messages:", error)
    return []
  }
}

// Other functions remain the same but simplified...
export async function getChatById(chatId: string, userId: number): Promise<UserChat | null> {
  try {
    const result = await sql`
      SELECT * FROM user_chats 
      WHERE id = ${chatId} AND user_id = ${userId}
      LIMIT 1
    `
    return (result[0] as UserChat) || null
  } catch (error) {
    console.error("Error getting chat by id:", error)
    return null
  }
}

// Project version management functions
export async function saveProjectVersion(
  userId: number,
  projectName: string,
  versionNumber: number,
  files: any[],
  changedFiles: string[],
  messageId?: string,
): Promise<ProjectVersion | null> {
  try {
    const versionId = `version_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const result = await sql`
      INSERT INTO project_versions (
        id, user_id, project_name, version_number, message_id, 
        files, changed_files
      )
      VALUES (
        ${versionId}, ${userId}, ${projectName}, ${versionNumber}, 
        ${messageId || null}, ${JSON.stringify(files)}, ${JSON.stringify(changedFiles)}
      )
      RETURNING *
    `
    return result[0] as ProjectVersion
  } catch (error) {
    console.error("Error saving project version:", error)
    return null
  }
}

export async function getProjectVersions(userId: number, projectName?: string): Promise<ProjectVersion[]> {
  try {
    let query
    if (projectName) {
      query = sql`
        SELECT * FROM project_versions 
        WHERE user_id = ${userId} AND project_name = ${projectName}
        ORDER BY version_number DESC
      `
    } else {
      query = sql`
        SELECT * FROM project_versions 
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
      `
    }
    const result = await query
    return result as ProjectVersion[]
  } catch (error) {
    console.error("Error getting project versions:", error)
    return []
  }
}

export async function deleteUserChat(chatId: string, userId: number): Promise<boolean> {
  try {
    // First delete all messages in the chat
    await sql`
      DELETE FROM chat_messages 
      WHERE chat_id = ${chatId}
    `

    // Then delete the chat itself
    const result = await sql`
      DELETE FROM user_chats 
      WHERE id = ${chatId} AND user_id = ${userId}
    `

    return result.count > 0
  } catch (error) {
    console.error("Error deleting user chat:", error)
    return false
  }
}

export async function updateChatTitle(chatId: string, userId: number, title: string): Promise<boolean> {
  try {
    const result = await sql`
      UPDATE user_chats 
      SET title = ${title}, updated_at = NOW()
      WHERE id = ${chatId} AND user_id = ${userId}
    `
    return result.count > 0
  } catch (error) {
    console.error("Error updating chat title:", error)
    return false
  }
}
