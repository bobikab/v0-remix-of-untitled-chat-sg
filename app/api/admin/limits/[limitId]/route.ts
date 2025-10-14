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

export async function DELETE(request: NextRequest, { params }: { params: { limitId: string } }) {
  try {
    const admin = await verifyAdminToken()
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { limitId } = params

    // Delete limit from database
    await sql`DELETE FROM user_limits WHERE id = ${limitId}`

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting limit:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: { limitId: string } }) {
  try {
    const admin = await verifyAdminToken()
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { limitId } = params
    const { limitValue } = await request.json()

    if (limitValue === undefined) {
      return NextResponse.json({ error: "Missing limit value" }, { status: 400 })
    }

    // Update limit in database
    const result = await sql`
      UPDATE user_limits 
      SET limit_value = ${limitValue}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${limitId}
      RETURNING *
    `

    return NextResponse.json({ success: true, limit: result[0] })
  } catch (error) {
    console.error("Error updating limit:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
