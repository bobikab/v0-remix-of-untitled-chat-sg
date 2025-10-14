import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET() {
  const jar = cookies()
  const email = jar.get("user_email")?.value

  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    /* Join on e-mail – matches `user_subscriptions` schema */
    const [row] = await sql<
      {
        plan_name: string | null
        plan_category: string | null
        status: string | null
        current_period_end: Date | null
        cancel_at_period_end: boolean | null
        user_current_plan: string
      }[]
    >`
      SELECT
        us.plan_name,
        us.plan_category,
        us.status,
        us.current_period_end,
        us.cancel_at_period_end,
        u.current_plan AS user_current_plan
      FROM users u
      LEFT JOIN user_subscriptions us
        ON us.user_email = u.email
        AND us.status IN ('active','trialing','past_due')
      WHERE u.email = ${email}
      ORDER BY us.created_at DESC
      LIMIT 1
    `

    /* No Stripe sub → fall back to users.current_plan (defaults to Free). */
    if (!row?.plan_name) {
      const plan = row?.user_current_plan ?? "Free"
      return NextResponse.json({
        subscription: {
          plan_name: plan,
          plan_category: plan.toLowerCase(),
          status: "active",
          is_free: plan === "Free",
        },
      })
    }

    return NextResponse.json({
      subscription: {
        plan_name: row.plan_name,
        plan_category: row.plan_category,
        status: row.status,
        current_period_end: row.current_period_end,
        cancel_at_period_end: row.cancel_at_period_end,
        is_free: false,
      },
    })
  } catch (err) {
    console.error("subscription fetch failed:", err)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
