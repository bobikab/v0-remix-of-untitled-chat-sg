import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const cookieStore = cookies()
    const allCookies = cookieStore.getAll()

    const cookieData = allCookies.map((cookie) => ({
      name: cookie.name,
      value: cookie.value ? cookie.value.substring(0, 5) + "..." : null,
      exists: !!cookie.value,
    }))

    return NextResponse.json({
      cookies: cookieData,
      authCookiesExist: {
        userId: !!cookieStore.get("user_id")?.value,
        userEmail: !!cookieStore.get("user_email")?.value,
        userName: !!cookieStore.get("user_name")?.value,
      },
    })
  } catch (error) {
    console.error("Debug cookies error:", error)
    return NextResponse.json({ error: "Error retrieving cookies" }, { status: 500 })
  }
}
