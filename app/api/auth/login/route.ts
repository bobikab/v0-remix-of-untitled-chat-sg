import { type NextRequest, NextResponse } from "next/server"
import { getUserByEmail, verifyPassword } from "@/lib/auth"
import { cookies } from "next/headers"

export async function POST(request: NextRequest) {
  try {
    const { email, password, remember } = await request.json()

    console.log("API Login attempt for:", email)

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 })
    }

    const user = await getUserByEmail(email)

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const isValidPassword = await verifyPassword(password, user.password_hash)

    if (!isValidPassword) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    // Set authentication cookies with proper settings for production
    const cookieStore = await cookies()
    const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 // 30 days if remember, else 1 day
    const isProduction = process.env.NODE_ENV === "production"

    // Cookie options that work in both development and production
    const cookieOptions = {
      httpOnly: false, // Allow client-side access for the chat interface
      secure: isProduction, // Only use secure in production
      sameSite: "lax" as const,
      maxAge,
      path: "/",
      domain: isProduction ? undefined : undefined, // Let browser handle domain
    }

    console.log("Setting cookies with options:", cookieOptions)

    cookieStore.set("user_id", user.id, cookieOptions)
    cookieStore.set("user_email", user.email, cookieOptions)
    cookieStore.set("user_name", user.name, cookieOptions)

    // Also set a session token for additional verification
    const sessionToken = `${user.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    cookieStore.set("session_token", sessionToken, cookieOptions)

    console.log("Login successful for:", email, "Cookies set")

    // Return success with user data for immediate UI update
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    })
  } catch (error) {
    console.error("Login API error:", error)
    return NextResponse.json({ error: "An error occurred during login" }, { status: 500 })
  }
}
