import { NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET() {
  try {
    // Get the v0 API key from system settings
    const result = await sql`
      SELECT setting_value 
      FROM system_settings 
      WHERE setting_key = 'v0_api_key'
      LIMIT 1
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 })
    }

    return NextResponse.json({
      apiKey: result[0].setting_value,
    })
  } catch (error) {
    console.error("Error fetching system API key:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
