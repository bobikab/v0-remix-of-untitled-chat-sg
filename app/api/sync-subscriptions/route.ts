import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-12-18.acacia",
})

const sql = neon(process.env.DATABASE_URL!)

export async function POST() {
  try {
    console.log("Starting dynamic subscription sync...")

    // Get all customers from Stripe
    const customers = await stripe.customers.list({ limit: 100 })

    console.log(`Found ${customers.data.length} Stripe customers`)

    for (const customer of customers.data) {
      if (!customer.email) {
        console.log(`Skipping customer ${customer.id} - no email`)
        continue
      }

      console.log(`Processing customer: ${customer.email}`)

      // Check if this customer exists in our users table
      const userResult = await sql`
        SELECT id FROM users WHERE email = ${customer.email} LIMIT 1
      `

      if (userResult.length === 0) {
        console.log(`User ${customer.email} not found in database, skipping`)
        continue
      }

      const userId = userResult[0].id

      // Get active subscriptions for this customer
      const subscriptions = await stripe.subscriptions.list({
        customer: customer.id,
        status: "all",
        limit: 10,
      })

      console.log(`Found ${subscriptions.data.length} subscriptions for ${customer.email}`)

      for (const subscription of subscriptions.data) {
        if (subscription.status === "canceled" || subscription.status === "incomplete_expired") {
          continue
        }

        // Get price details
        const price = subscription.items.data[0]?.price
        if (!price) {
          console.log(`No price found for subscription ${subscription.id}`)
          continue
        }

        console.log(`Processing subscription ${subscription.id} with price ${price.id}`)

        // Dynamically determine plan based on price amount or metadata
        let planInfo = { name: "Pro", category: "pro" }

        if (price.metadata?.plan_name) {
          planInfo.name = price.metadata.plan_name
          planInfo.category = price.metadata.plan_category || price.metadata.plan_name.toLowerCase()
        } else if (price.nickname) {
          planInfo.name = price.nickname
          planInfo.category = price.nickname.toLowerCase()
        } else {
          // Determine plan based on price amount
          const amount = price.unit_amount || 0
          if (amount <= 100) {
            // $1 or less (like your €0.01 test)
            planInfo = { name: "Pro", category: "pro" }
          } else if (amount <= 2000) {
            // $20 or less
            planInfo = { name: "Plus", category: "plus" }
          } else if (amount <= 5000) {
            // $50 or less
            planInfo = { name: "Pro", category: "pro" }
          } else {
            planInfo = { name: "Team", category: "team" }
          }
        }

        console.log(`Determined plan: ${planInfo.name} for price ${price.id} (${price.unit_amount})`)

        // Insert or update subscription
        await sql`
          INSERT INTO user_subscriptions (
            user_id,
            stripe_customer_id,
            stripe_subscription_id,
            plan_name,
            plan_category,
            status,
            current_period_start,
            current_period_end,
            cancel_at_period_end,
            created_at,
            updated_at
          ) VALUES (
            ${userId},
            ${customer.id},
            ${subscription.id},
            ${planInfo.name},
            ${planInfo.category},
            ${subscription.status},
            ${new Date(subscription.current_period_start * 1000).toISOString()},
            ${new Date(subscription.current_period_end * 1000).toISOString()},
            ${subscription.cancel_at_period_end},
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (user_id, stripe_subscription_id) 
          DO UPDATE SET
            plan_name = ${planInfo.name},
            plan_category = ${planInfo.category},
            status = ${subscription.status},
            current_period_start = ${new Date(subscription.current_period_start * 1000).toISOString()},
            current_period_end = ${new Date(subscription.current_period_end * 1000).toISOString()},
            cancel_at_period_end = ${subscription.cancel_at_period_end},
            updated_at = CURRENT_TIMESTAMP
        `

        // Update user's current plan
        await sql`
          UPDATE users 
          SET current_plan = ${planInfo.name}
          WHERE id = ${userId}
        `

        console.log(`Updated subscription for ${customer.email}: ${planInfo.name}`)
      }
    }

    console.log("Subscription sync completed successfully")
    return NextResponse.json({
      success: true,
      message: "Subscriptions synced successfully",
      processed_customers: customers.data.length,
    })
  } catch (error) {
    console.error("Error syncing subscriptions:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to sync subscriptions",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Use POST to sync subscriptions",
    endpoint: "/api/sync-subscriptions",
  })
}
