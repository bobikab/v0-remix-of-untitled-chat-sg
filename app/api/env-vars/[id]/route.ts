import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Get user from cookies
    const userId = request.cookies.get("user_id")?.value

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = params

    // Verify the env var belongs to the user before deleting
    const result = await sql`
      DELETE FROM env_variables 
      WHERE id = ${id} AND user_id = ${Number.parseInt(userId)}
      RETURNING id
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Environment variable not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting env var:", error)
    return NextResponse.json({ error: "Failed to delete environment variable" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Get user from cookies
    const userId = request.cookies.get("user_id")?.value

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = params
    const { key, value, description, category, isSecret } = await request.json()

    if (!key || !value) {
      return NextResponse.json({ error: "Key and value are required" }, { status: 400 })
    }

    // Update the env var (only if it belongs to the user)
    const result = await sql`
      UPDATE env_variables 
      SET key = ${key}, value = ${value}, description = ${description || null}, 
          category = ${category}, is_secret = ${isSecret}, updated_at = NOW()
      WHERE id = ${id} AND user_id = ${Number.parseInt(userId)}
      RETURNING id, key, value, description, category, is_secret, project_id, created_at, updated_at
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Environment variable not found" }, { status: 404 })
    }

    const updatedEnvVar = result[0]

    return NextResponse.json({
      envVar: {
        id: updatedEnvVar.id,
        key: updatedEnvVar.key,
        value: updatedEnvVar.value,
        description: updatedEnvVar.description,
        category: updatedEnvVar.category,
        isSecret: updatedEnvVar.is_secret,
        projectId: updatedEnvVar.project_id,
        createdAt: updatedEnvVar.created_at,
        updatedAt: updatedEnvVar.updated_at,
      },
    })
  } catch (error) {
    console.error("Error updating env var:", error)
    return NextResponse.json({ error: "Failed to update environment variable" }, { status: 500 })
  }
}
