import type { NextRequest } from "next/server"

export interface AdminUser {
  id: string
  email: string
  role: string
}

export function verifyAdminToken(request: NextRequest): AdminUser | null {
  try {
    const token = request.cookies.get("admin-token")?.value

    if (!token) {
      return null
    }

    // Decode the base64 token
    const tokenData = JSON.parse(Buffer.from(token, "base64").toString())

    // Check if token is expired (24 hours)
    const now = Date.now()
    const tokenAge = now - tokenData.timestamp
    const maxAge = 24 * 60 * 60 * 1000 // 24 hours in milliseconds

    if (tokenAge > maxAge) {
      return null
    }

    return {
      id: tokenData.id,
      email: tokenData.email,
      role: tokenData.role,
    }
  } catch (error) {
    console.error("Token verification error:", error)
    return null
  }
}

export function requireAdmin(request: NextRequest): AdminUser {
  const admin = verifyAdminToken(request)

  if (!admin) {
    throw new Error("Unauthorized")
  }

  return admin
}
