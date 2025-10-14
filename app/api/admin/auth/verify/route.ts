import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const adminToken = cookieStore.get("admin_token")?.value

    if (!adminToken) {
      return NextResponse.json({ error: "No admin token found" }, { status: 401 })
    }

    try {
      // Decode the base64 token
      const decoded = JSON.parse(Buffer.from(adminToken, "base64").toString())

      // Check if token is expired (24 hours)
      const now = Date.now()
      if (now > decoded.expires) {
        return NextResponse.json({ error: "Token expired" }, { status: 401 })
      }

      return NextResponse.json({
        success: true,
        admin: {
          id: decoded.id,
          email: decoded.email,
          name: decoded.name,
          role: decoded.role,
        },
      })
    } catch (error) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }
  } catch (error) {
    console.error("Admin verify error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
