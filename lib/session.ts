import { cookies } from "next/headers"

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("user_id")?.value
    const userEmail = cookieStore.get("user_email")?.value
    const userName = cookieStore.get("user_name")?.value

    console.log("Session check - cookies found:", {
      userId: !!userId,
      userEmail: !!userEmail,
      userName: !!userName,
      userIdValue: userId,
      userEmailValue: userEmail,
    })

    // Check if cookies are empty strings or just whitespace
    if (!userId || !userEmail || userId.trim() === "" || userEmail.trim() === "") {
      console.log("Session check - missing or empty required cookies")
      return null
    }

    const user = {
      id: Number.parseInt(userId), // Convert to integer to match database
      email: userEmail,
      name: userName || userEmail.split("@")[0],
    }

    console.log("Session check - returning user:", user)
    return user
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

export async function getUserFromSession() {
  return await getCurrentUser()
}

export async function isAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("user_id")?.value
    return !!userId && userId.trim() !== ""
  } catch (error) {
    return false
  }
}

export async function clearUserSession() {
  try {
    const cookieStore = await cookies()
    cookieStore.delete("user_id")
    cookieStore.delete("user_email")
    cookieStore.delete("user_name")
  } catch (error) {
    console.error("Error clearing session:", error)
  }
}
