import { getCurrentUser } from "@/lib/session"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    console.log("API /auth/me called")
    const user = await getCurrentUser()

    console.log("Auth check - user found:", user)

    if (!user) {
      console.log("No user found, returning 401")
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    console.log("Returning user data:", user)
    return NextResponse.json(user)
  } catch (error) {
    console.error("Auth check error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
