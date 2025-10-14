import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

async function verifyAdminToken() {
  try {
    const cookieStore = await cookies()
    const adminToken = cookieStore.get("admin_token")?.value

    if (!adminToken) {
      return null
    }

    const decoded = JSON.parse(Buffer.from(adminToken, "base64").toString())
    const now = Date.now()

    if (now > decoded.expires) {
      return null
    }

    return decoded
  } catch (error) {
    return null
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { userId: string } }) {
  try {
    const admin = await verifyAdminToken()
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { userId } = params

    // Delete user from database
    await sql`DELETE FROM users WHERE id = ${userId}`

    // Also delete any related data
    await sql`DELETE FROM user_subscriptions WHERE user_email IN (SELECT email FROM users WHERE id = ${userId})`
    await sql`DELETE FROM user_limits WHERE user_id = ${userId}`

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
