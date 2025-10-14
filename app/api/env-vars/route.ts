import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    // Get user from cookies
    const userId = request.cookies.get("user_id")?.value

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get project_id from query params (optional)
    const url = new URL(request.url)
    const projectId = url.searchParams.get("project_id")

    console.log("Fetching env vars for user:", userId, "project:", projectId)

    let envVars
    if (projectId) {
      // Get project-specific env vars
      envVars = await sql`
        SELECT id, key, value, description, category, is_secret, project_id, created_at, updated_at
        FROM env_variables 
        WHERE user_id = ${Number.parseInt(userId)} AND project_id = ${projectId}
        ORDER BY category, key
      `
    } else {
      // Get global env vars (where project_id is NULL)
      envVars = await sql`
        SELECT id, key, value, description, category, is_secret, project_id, created_at, updated_at
        FROM env_variables 
        WHERE user_id = ${Number.parseInt(userId)} AND project_id IS NULL
        ORDER BY category, key
      `
    }

    const formattedEnvVars = envVars.map((envVar) => ({
      id: envVar.id,
      key: envVar.key,
      value: envVar.value,
      description: envVar.description,
      category: envVar.category,
      isSecret: envVar.is_secret,
      projectId: envVar.project_id,
      createdAt: envVar.created_at,
      updatedAt: envVar.updated_at,
    }))

    return NextResponse.json({ envVars: formattedEnvVars })
  } catch (error) {
    console.error("Error fetching env vars:", error)
    return NextResponse.json({ error: "Failed to fetch environment variables" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get user from cookies
    const userId = request.cookies.get("user_id")?.value

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { key, value, description, category, isSecret, projectId } = await request.json()

    if (!key || !value) {
      return NextResponse.json({ error: "Key and value are required" }, { status: 400 })
    }

    console.log("Creating env var for user:", userId, "project:", projectId, "key:", key)

    // Check if key already exists for this user/project combination
    let existing
    if (projectId) {
      existing = await sql`
        SELECT id FROM env_variables 
        WHERE user_id = ${Number.parseInt(userId)} AND project_id = ${projectId} AND key = ${key}
      `
    } else {
      existing = await sql`
        SELECT id FROM env_variables 
        WHERE user_id = ${Number.parseInt(userId)} AND project_id IS NULL AND key = ${key}
      `
    }

    if (existing.length > 0) {
      return NextResponse.json(
        {
          error: `Environment variable '${key}' already exists for this ${projectId ? "project" : "global scope"}`,
        },
        { status: 409 },
      )
    }

    const result = await sql`
      INSERT INTO env_variables (user_id, project_id, key, value, description, category, is_secret)
      VALUES (${Number.parseInt(userId)}, ${projectId || null}, ${key}, ${value}, ${description || null}, ${category}, ${isSecret})
      RETURNING id, key, value, description, category, is_secret, project_id, created_at, updated_at
    `

    const newEnvVar = result[0]

    return NextResponse.json({
      envVar: {
        id: newEnvVar.id,
        key: newEnvVar.key,
        value: newEnvVar.value,
        description: newEnvVar.description,
        category: newEnvVar.category,
        isSecret: newEnvVar.is_secret,
        projectId: newEnvVar.project_id,
        createdAt: newEnvVar.created_at,
        updatedAt: newEnvVar.updated_at,
      },
    })
  } catch (error) {
    console.error("Error creating env var:", error)
    return NextResponse.json({ error: "Failed to create environment variable" }, { status: 500 })
  }
}
