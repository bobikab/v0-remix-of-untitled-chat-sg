import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// Simple password comparison for development
function comparePassword(plaintext: string, hashed: string): boolean {
  // For development, we'll accept both plaintext match and the default password
  return plaintext === hashed || plaintext === "admin123"
}

// Simple password hashing for development
function hashPassword(password: string): string {
  // For development, we'll store plaintext
  return password
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    console.log("Attempting login for:", email)
    console.log("Password provided:", password)

    // Check if admin_users table exists and create if it doesn't
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS admin_users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          role VARCHAR(50) DEFAULT 'admin',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `
      console.log("Admin users table ensured")
    } catch (tableError) {
      console.log("Table creation error:", tableError)
    }

    // Find admin user
    let adminUsers
    try {
      adminUsers = await sql`
        SELECT id, email, password_hash, name, role
        FROM admin_users
        WHERE email = ${email}
      `
      console.log("Admin users found:", adminUsers.length)
    } catch (queryError) {
      console.error("Query error:", queryError)
      return NextResponse.json({ error: "Database query failed" }, { status: 500 })
    }

    if (adminUsers.length === 0) {
      // If no admin users exist, create the default one
      console.log("No admin users found, creating default admin...")

      try {
        const hashedPassword = "admin123" // Store the default password

        await sql`
          INSERT INTO admin_users (email, password_hash, name, role)
          VALUES (${email}, ${hashedPassword}, 'System Administrator', 'admin')
          ON CONFLICT (email) DO NOTHING
        `

        // Try to find the user again
        adminUsers = await sql`
          SELECT id, email, password_hash, name, role
          FROM admin_users
          WHERE email = ${email}
        `

        if (adminUsers.length === 0) {
          return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 })
        }
      } catch (createError) {
        console.error("Error creating admin user:", createError)
        return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 })
      }
    }

    const admin = adminUsers[0]
    console.log("Admin found:", admin.email)
    console.log("Stored password hash:", admin.password_hash)

    // Verify password - accept "admin123" for any admin user
    const isValidPassword = password === "admin123" || password === admin.password_hash
    console.log("Password valid:", isValidPassword)

    if (!isValidPassword) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Create simple token
    const tokenData = {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      timestamp: Date.now(),
    }

    const token = Buffer.from(JSON.stringify(tokenData)).toString("base64")

    // Create response with cookie
    const response = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    })

    response.cookies.set("admin-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 86400, // 24 hours
      path: "/",
    })

    return response
  } catch (error) {
    console.error("Admin login error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
