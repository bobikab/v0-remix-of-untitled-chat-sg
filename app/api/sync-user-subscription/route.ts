import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { autoSyncUserSubscription } from "@/lib/auto-sync-subscription"

export async function POST() {
  const jar = cookies()
  const email = jar.get("user_email")?.value

  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    await autoSyncUserSubscription(email)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("manual sync failed:", err)
    return NextResponse.json({ error: "Sync failed" }, { status: 500 })
  }
}
