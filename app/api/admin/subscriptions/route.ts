import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { cookies } from "next/headers"
import Stripe from "stripe"

const sql = neon(process.env.DATABASE_URL!)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

async function verifyAdmin() {
  const cookieStore = cookies()
  const adminToken = cookieStore.get("admin-token")?.value

  if (!adminToken) {
    throw new Error("No admin token")
  }

  const decoded = JSON.parse(Buffer.from(adminToken, "base64").toString())

  // Check if token is expired (24 hours)
  const now = Date.now()
  const tokenAge = now - decoded.timestamp
  const maxAge = 24 * 60 * 60 * 1000 // 24 hours

  if (tokenAge > maxAge) {
    throw new Error("Token expired")
  }

  if (!decoded.email || decoded.role !== "admin") {
    throw new Error("Invalid admin token")
  }

  return decoded
}

export async function GET() {
  try {
    await verifyAdmin()

    // Create subscription_limits table if it doesn't exist
    await sql`
      CREATE TABLE IF NOT EXISTS subscription_limits (
        id SERIAL PRIMARY KEY,
        product_id VARCHAR(255) UNIQUE NOT NULL,
        product_name VARCHAR(255) NOT NULL,
        daily_prompts INTEGER DEFAULT 100,
        monthly_prompts INTEGER DEFAULT 1000,
        max_chats INTEGER DEFAULT 50,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    // Fetch products from Stripe (same logic as pricing page)
    const products = await stripe.products.list({
      active: true,
      expand: ["data.default_price"],
    })

    // Get existing limits from database
    const existingLimits = await sql`SELECT * FROM subscription_limits`
    const limitsMap = new Map()
    for (const limit of existingLimits) {
      limitsMap.set(limit.product_id, limit)
    }

    // Format subscription data
    const subscriptions = await Promise.all(
      products.data.map(async (product) => {
        let price = null
        if (product.default_price && typeof product.default_price === "object") {
          price = {
            amount: product.default_price.unit_amount || 0,
            currency: product.default_price.currency || "usd",
            interval: product.default_price.recurring?.interval || "month",
          }
        }

        // Get limits from database or use defaults based on product name
        const existingLimit = limitsMap.get(product.id)
        let defaultLimits = { daily_prompts: 100, monthly_prompts: 1000, max_chats: 50 }

        // Set defaults based on product name
        const productName = product.name.toLowerCase()
        if (productName.includes("free") || productName.includes("basic")) {
          defaultLimits = { daily_prompts: 10, monthly_prompts: 100, max_chats: 5 }
        } else if (productName.includes("pro") || productName.includes("premium")) {
          defaultLimits = { daily_prompts: 100, monthly_prompts: 1000, max_chats: 50 }
        } else if (productName.includes("enterprise") || productName.includes("unlimited")) {
          defaultLimits = { daily_prompts: 1000, monthly_prompts: 10000, max_chats: 500 }
        }

        const limits = existingLimit
          ? {
              daily_prompts: existingLimit.daily_prompts,
              monthly_prompts: existingLimit.monthly_prompts,
              max_chats: existingLimit.max_chats,
            }
          : defaultLimits

        // Insert default limits if they don't exist
        if (!existingLimit) {
          try {
            await sql`
              INSERT INTO subscription_limits (product_id, product_name, daily_prompts, monthly_prompts, max_chats)
              VALUES (${product.id}, ${product.name}, ${limits.daily_prompts}, ${limits.monthly_prompts}, ${limits.max_chats})
              ON CONFLICT (product_id) DO NOTHING
            `
          } catch (error) {
            console.log("Error inserting default limits:", error)
          }
        }

        return {
          id: product.id,
          name: product.name,
          description: product.description || "",
          price,
          limits,
          metadata: product.metadata || {},
        }
      }),
    )

    // Get all users with their subscription plans bought from database
    let subscribers = []
    try {
      subscribers = await sql`
        SELECT 
          u.id,
          u.email,
          u.name,
          u.created_at as user_created_at,
          s.subscription_plan,
          s.stripe_subscription_id,
          s.stripe_customer_id,
          s.status,
          s.current_period_start,
          s.current_period_end,
          s.created_at as subscription_created_at,
          s.updated_at as subscription_updated_at
        FROM users u
        JOIN subscriptions s ON u.id = s.user_id
        ORDER BY s.created_at DESC
      `
    } catch (error) {
      console.log("Subscriptions table not found, using empty array")
    }

    // Get subscription counts per plan
    let subscriptionCounts = []
    try {
      subscriptionCounts = await sql`
        SELECT 
          subscription_plan,
          COUNT(*) as count,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_count,
          COUNT(CASE WHEN status = 'canceled' THEN 1 END) as canceled_count,
          COUNT(CASE WHEN status = 'past_due' THEN 1 END) as past_due_count
        FROM subscriptions
        GROUP BY subscription_plan
        ORDER BY count DESC
      `
    } catch (error) {
      console.log("Subscriptions table not found for counts")
    }

    return NextResponse.json({
      subscriptions,
      users: subscribers,
      subscription_counts: subscriptionCounts,
    })
  } catch (error) {
    console.error("Get subscriptions error:", error)

    if (error instanceof Error && (error.message.includes("token") || error.message.includes("admin"))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
