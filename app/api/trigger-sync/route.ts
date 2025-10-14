import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { autoSyncUserSubscription } from "@/lib/auto-sync-subscription"

export async function POST() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log(`Manual sync triggered for: ${user.email}`)

    await autoSyncUserSubscription(user.email)

    return NextResponse.json({
      success: true,
      message: "Subscription synced successfully",
    })
  } catch (error) {
    console.error("Error triggering sync:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to sync subscription",
      },
      { status: 500 },
    )
  }
}
