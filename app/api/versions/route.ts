import { type NextRequest, NextResponse } from "next/server"
import { saveProjectVersion, getProjectVersions } from "@/lib/version-db"
import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const projectName = searchParams.get("project") || "default"

    const versions = await getProjectVersions(user.id, projectName)
    return NextResponse.json({ versions })
  } catch (error) {
    console.error("Error fetching versions:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { projectName, versionNumber, files, messageId, changedFiles } = await request.json()

    const version = await saveProjectVersion(
      user.id,
      projectName || "default",
      versionNumber,
      files || [],
      messageId,
      changedFiles || [],
    )

    return NextResponse.json({ version })
  } catch (error) {
    console.error("Error saving version:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
