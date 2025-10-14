import { NextResponse } from "next/server"

export async function GET() {
  try {
    const { sql } = await import("@/lib/db")

    // Test 1: Check table structure
    console.log("Testing table structure...")
    const tableInfo = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'user_chats' 
      ORDER BY ordinal_position
    `

    // Test 2: Create a test chat
    console.log("Creating test chat...")
    const testChatId = `test_chat_${Date.now()}`
    await sql`
      INSERT INTO user_chats (id, user_id, title)
      VALUES (${testChatId}, 1, 'Test Chat')
    `

    // Test 3: Add a test message
    console.log("Adding test message...")
    await sql`
      INSERT INTO chat_messages (chat_id, role, content, message_id)
      VALUES (${testChatId}, 'user', 'Test message content', 'test_msg_123')
    `

    // Test 4: Query the data back
    console.log("Querying data back...")
    const chats = await sql`SELECT * FROM user_chats WHERE id = ${testChatId}`
    const messages = await sql`SELECT * FROM chat_messages WHERE chat_id = ${testChatId}`

    // Test 5: Clean up
    console.log("Cleaning up...")
    await sql`DELETE FROM chat_messages WHERE chat_id = ${testChatId}`
    await sql`DELETE FROM user_chats WHERE id = ${testChatId}`

    return NextResponse.json({
      success: true,
      tableStructure: tableInfo,
      testResults: {
        chatCreated: chats.length > 0,
        messageCreated: messages.length > 0,
        chatData: chats[0],
        messageData: messages[0],
      },
    })
  } catch (error) {
    console.error("Test failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
