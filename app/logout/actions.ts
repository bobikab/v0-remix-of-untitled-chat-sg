"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export async function logoutAction() {
  try {
    console.log("Logout action called")

    const cookieStore = await cookies()

    // Clear all authentication cookies with proper options
    const cookieOptions = {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 0, // Expire immediately
    }

    // Delete cookies by setting them to empty values with past expiration
    cookieStore.set("user_id", "", cookieOptions)
    cookieStore.set("user_email", "", cookieOptions)
    cookieStore.set("user_name", "", cookieOptions)
    cookieStore.set("session_token", "", cookieOptions)

    // Also try the delete method
    cookieStore.delete("user_id")
    cookieStore.delete("user_email")
    cookieStore.delete("user_name")
    cookieStore.delete("session_token")

    console.log("Cookies cleared, redirecting to home")
  } catch (error) {
    console.error("Logout error:", error)
  }

  redirect("/")
}
