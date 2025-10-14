import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { cookies } from "next/headers"

const sql = neon(process.env.DATABASE_URL!)

async function verifyAdmin() {
  const cookieStore = cookies()
  const adminToken = cookieStore.get("admin-token")?.value

  if (!adminToken) {
    throw new Error("No admin token")
  }

  const decoded = JSON.parse(Buffer.from(adminToken, "base64").toString())

  // Check if token is expired (24 hours)
  const now = Date.now()
  const tokenAge = now - decoded.timestamp
  const maxAge = 24 * 60 * 60 * 1000 // 24 hours

  if (tokenAge > maxAge) {
    throw new Error("Token expired")
  }

  if (!decoded.email || decoded.role !== "admin") {
    throw new Error("Invalid admin token")
  }

  return decoded
}

export async function PUT(request: Request, { params }: { params: { productId: string } }) {
  try {
    await verifyAdmin()

    const { productId } = params
    const { dailyPrompts, monthlyPrompts, maxChats } = await request.json()

    // Update subscription limits
    const result = await sql`
      UPDATE subscription_limits 
      SET 
        daily_prompts = ${dailyPrompts},
        monthly_prompts = ${monthlyPrompts},
        max_chats = ${maxChats},
        updated_at = CURRENT_TIMESTAMP
      WHERE product_id = ${productId}
      RETURNING *
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Subscription plan not found" }, { status: 404 })
    }

    return NextResponse.json(result[0])
  } catch (error) {
    console.error("Update subscription error:", error)

    if (error instanceof Error && (error.message.includes("token") || error.message.includes("admin"))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return NextResponse.json({ error: "Failed to update subscription limits" }, { status: 500 })
  }
}
