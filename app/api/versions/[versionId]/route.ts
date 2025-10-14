import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { versionId: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { versionId } = params

    // Get version details from database
    const versionData = await sql`
      SELECT cm.*, cc.context_messages, ar.structured_response
      FROM chat_messages cm
      LEFT JOIN conversation_context cc ON cm.message_id = cc.message_id
      LEFT JOIN ai_responses ar ON cm.message_id = ar.message_id
      WHERE cm.id = ${versionId}
      AND EXISTS (
        SELECT 1 FROM user_chats uc 
        WHERE uc.id = cm.chat_id AND uc.user_id = ${user.id}
      )
    `

    if (versionData.length === 0) {
      return NextResponse.json({ error: "Version not found" }, { status: 404 })
    }

    const version = versionData[0]

    // Extract files from content
    const files = extractCodeBlocksFromContent(version.content)

    return NextResponse.json({
      version: {
        id: version.id,
        messageId: version.message_id,
        content: version.content,
        files,
        timestamp: version.created_at,
        metadata: version.metadata,
      },
    })
  } catch (error) {
    console.error("Error fetching version:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function extractCodeBlocksFromContent(content: string) {
  const files: any[] = []
  const codeBlockRegex = /```(\w+)?\s*(?:file="([^"]+)")?\s*\n([\s\S]*?)```/g
  let match

  while ((match = codeBlockRegex.exec(content)) !== null) {
    const language = match[1] || "text"
    let filename = match[2]

    if (!filename) {
      const extension =
        language === "typescriptreact"
          ? "tsx"
          : language === "typescript"
            ? "ts"
            : language === "javascript"
              ? "js"
              : language
      filename = `file.${extension}`
    }

    const code = match[3].trim()

    files.push({
      name: filename.split("/").pop() || filename,
      content: code,
      language: language,
      path: filename,
    })
  }

  return files
}
