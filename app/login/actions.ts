"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export async function loginAction(prevState: any, formData: FormData) {
  const cookieStore = cookies()

  // Simulate user authentication (replace with your actual authentication logic)
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  // In a real application, you would validate the email and password
  // against a database or authentication service.

  // For this example, we'll just check if the email and password are not empty.
  if (!email || !password) {
    return { message: "Please enter your email and password." }
  }

  // Simulate a successful login
  const user = {
    id: "123", // Replace with the actual user ID from your database
    email: email,
    name: "Test User", // Replace with the actual user name from your database
  }

  // Set authentication cookies with improved security
  const isProduction = process.env.NODE_ENV === "production"
  const cookieOptions = {
    httpOnly: false, // Allow client-side access for better compatibility
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  }

  const serverCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  }

  // Set both client and server accessible cookies
  cookieStore.set("user_id", user.id, cookieOptions)
  cookieStore.set("user_email", user.email, cookieOptions)
  cookieStore.set("user_name", user.name || user.email.split("@")[0], cookieOptions)

  // Also set server-only versions for additional security
  cookieStore.set("user_id_secure", user.id, serverCookieOptions)
  cookieStore.set("user_email_secure", user.email, serverCookieOptions)
  cookieStore.set("user_name_secure", user.name || user.email.split("@")[0], serverCookieOptions)

  redirect("/dashboard")
}
