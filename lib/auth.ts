import { sql } from "./db"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { SignJWT, jwtVerify } from "jose"
import { autoSyncUserSubscription } from "./auto-sync-subscription"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "your-secret-key")

export interface User {
  id: string
  email: string
  password_hash: string
  name: string
  first_name: string | null
  last_name: string | null
  country: string | null
  birth_date: string | null
  created_at: string
  updated_at: string
  announcements: string | null
  apps_and_media: string | null
  reset_token: string | null
  reset_token_expires: string | null
  password_changes_count: string
  last_password_change: string | null
  current_plan?: string
}

export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const result = await sql`
      SELECT id, email, password_hash, name, first_name, last_name, country, birth_date, 
             created_at, updated_at, announcements, apps_and_media, reset_token, 
             reset_token_expires, password_changes_count, last_password_change, current_plan
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `
    return result.length > 0 ? (result[0] as User) : null
  } catch (error) {
    console.error("Error getting user by email:", error)
    return null
  }
}

export async function getUserWithSubscription(email: string) {
  try {
    // Auto-sync subscription when fetching user data
    await autoSyncUserSubscription(email)

    const result = await sql`
      SELECT 
        u.id, u.email, u.name, u.first_name, u.last_name, u.current_plan,
        us.plan_name, us.plan_category, us.status as subscription_status,
        us.current_period_end, us.cancel_at_period_end
      FROM users u
      LEFT JOIN user_subscriptions us ON u.id = us.user_id AND us.status IN ('active', 'past_due', 'trialing')
      WHERE u.email = ${email}
      ORDER BY us.created_at DESC
      LIMIT 1
    `

    if (result.length === 0) return null

    const user = result[0]
    return {
      ...user,
      subscription: {
        plan_name: user.plan_name || user.current_plan || "Free",
        plan_category: user.plan_category || "personal",
        status: user.subscription_status || "active",
        current_period_end: user.current_period_end,
        cancel_at_period_end: user.cancel_at_period_end || false,
        is_free: !user.plan_name || user.plan_name === "Free",
      },
    }
  } catch (error) {
    console.error("Error getting user with subscription:", error)
    return null
  }
}

export async function verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword)
  } catch (error) {
    console.error("Error verifying password:", error)
    return false
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function createUser(email: string, password: string): Promise<User> {
  const hashedPassword = await hashPassword(password)

  const result = await sql`
    INSERT INTO users (email, password_hash, current_plan)
    VALUES (${email}, ${hashedPassword}, 'Free')
    RETURNING id, email, current_plan
  `

  return result[0] as User
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  const result = await sql`
    SELECT id, email, password_hash, current_plan
    FROM users 
    WHERE email = ${email}
  `

  if (result.length === 0) {
    return null
  }

  const user = result[0]
  const isValid = await verifyPassword(password, user.password_hash)

  if (!isValid) {
    return null
  }

  // Auto-sync subscription on login
  await autoSyncUserSubscription(email)

  return {
    id: user.id,
    email: user.email,
    current_plan: user.current_plan,
  } as User
}

export async function createSession(user: User): Promise<string> {
  const token = await new SignJWT({
    userId: user.id,
    email: user.email,
    current_plan: user.current_plan,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(JWT_SECRET)

  const cookieStore = cookies()
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })

  return token
}

export async function getSession(): Promise<{ userId: string; email: string; current_plan?: string } | null> {
  const cookieStore = cookies()
  const token = cookieStore.get("session")?.value

  if (!token) {
    return null
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      current_plan: payload.current_plan as string,
    }
  } catch (error) {
    return null
  }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("user_id")?.value
    const userEmail = cookieStore.get("user_email")?.value
    const userName = cookieStore.get("user_name")?.value

    if (!userId || !userEmail) {
      return null
    }

    // Verify user exists in database
    const users = await sql`
      SELECT id, email, name, current_plan, created_at 
      FROM users 
      WHERE id = ${userId} AND email = ${userEmail}
    `

    if (users.length === 0) {
      return null
    }

    const user = users[0]
    return {
      id: user.id,
      email: user.email,
      name: user.name || userName || user.email.split("@")[0],
      currentPlan: user.current_plan || "Free",
      createdAt: user.created_at,
    }
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

export async function isAuthenticated() {
  const user = await getCurrentUser()
  return user !== null
}

export async function destroySession(): Promise<void> {
  const cookieStore = cookies()
  cookieStore.delete("session")
}
