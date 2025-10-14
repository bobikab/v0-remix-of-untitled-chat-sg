import { type NextRequest, NextResponse } from "next/server"
import { headers } from "next/headers"
import Stripe from "stripe"
import { neon } from "@neondatabase/serverless"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

const sql = neon(process.env.DATABASE_URL!)

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!

// Updated plan mapping with actual Stripe price IDs
const planMapping: Record<string, { name: string; category: string }> = {
  // Replace these with your actual Stripe price IDs from the pricing setup
  price_1QVqGhP8m2aBcdefghijklmn: { name: "Plus", category: "personal" },
  price_1QVqHIP8m2aBcdefghijklmo: { name: "Pro", category: "professional" },
  price_1QVqHjP8m2aBcdefghijklmp: { name: "Plus", category: "personal" },
  price_1QVqIAP8m2aBcdefghijklmq: { name: "Pro", category: "professional" },
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const headersList = await headers()
  const sig = headersList.get("stripe-signature")

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig!, endpointSecret)
  } catch (err: any) {
    console.error(`Webhook signature verification failed:`, err.message)
    return NextResponse.json({ error: "Webhook signature verification failed" }, { status: 400 })
  }

  console.log(`Received Stripe webhook: ${event.type}`)

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session
        console.log("Checkout session completed:", session.id)

        if (session.mode === "subscription" && session.customer_email) {
          // Get the subscription details
          const subscription = await stripe.subscriptions.retrieve(session.subscription as string)
          const priceId = subscription.items.data[0]?.price.id

          if (priceId && planMapping[priceId]) {
            const plan = planMapping[priceId]

            // Update user's current_plan
            await sql`
              UPDATE users 
              SET current_plan = ${plan.name}
              WHERE email = ${session.customer_email}
            `

            // Insert or update subscription record using email
            await sql`
              INSERT INTO user_subscriptions (
                user_email, stripe_customer_id, stripe_subscription_id, 
                plan_name, plan_category, status, current_period_start, 
                current_period_end, cancel_at_period_end
              ) VALUES (
                ${session.customer_email}, ${session.customer}, ${subscription.id},
                ${plan.name}, ${plan.category}, ${subscription.status},
                to_timestamp(${subscription.current_period_start}),
                to_timestamp(${subscription.current_period_end}),
                ${subscription.cancel_at_period_end}
              )
              ON CONFLICT (stripe_subscription_id) 
              DO UPDATE SET
                status = ${subscription.status},
                current_period_start = to_timestamp(${subscription.current_period_start}),
                current_period_end = to_timestamp(${subscription.current_period_end}),
                cancel_at_period_end = ${subscription.cancel_at_period_end},
                updated_at = CURRENT_TIMESTAMP
            `

            console.log(`Updated subscription for ${session.customer_email} to ${plan.name}`)
          }
        }
        break
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription
        const customer = await stripe.customers.retrieve(subscription.customer as string)

        if ("email" in customer && customer.email) {
          const priceId = subscription.items.data[0]?.price.id

          if (priceId && planMapping[priceId]) {
            const plan = planMapping[priceId]

            // Update user's current_plan
            await sql`
              UPDATE users 
              SET current_plan = ${plan.name}
              WHERE email = ${customer.email}
            `

            // Update subscription record using email
            await sql`
              INSERT INTO user_subscriptions (
                user_email, stripe_customer_id, stripe_subscription_id, 
                plan_name, plan_category, status, current_period_start, 
                current_period_end, cancel_at_period_end
              ) VALUES (
                ${customer.email}, ${subscription.customer}, ${subscription.id},
                ${plan.name}, ${plan.category}, ${subscription.status},
                to_timestamp(${subscription.current_period_start}),
                to_timestamp(${subscription.current_period_end}),
                ${subscription.cancel_at_period_end}
              )
              ON CONFLICT (stripe_subscription_id) 
              DO UPDATE SET
                status = ${subscription.status},
                current_period_start = to_timestamp(${subscription.current_period_start}),
                current_period_end = to_timestamp(${subscription.current_period_end}),
                cancel_at_period_end = ${subscription.cancel_at_period_end},
                updated_at = CURRENT_TIMESTAMP
            `

            console.log(`Updated subscription for ${customer.email} to ${plan.name}`)
          }
        }
        break
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription
        const customer = await stripe.customers.retrieve(subscription.customer as string)

        if ("email" in customer && customer.email) {
          // Update user's current_plan to Free
          await sql`
            UPDATE users 
            SET current_plan = 'Free'
            WHERE email = ${customer.email}
          `

          // Update subscription status
          await sql`
            UPDATE user_subscriptions 
            SET status = 'canceled', canceled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE stripe_subscription_id = ${subscription.id}
          `

          console.log(`Canceled subscription for ${customer.email}`)
        }
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("Error processing webhook:", error)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}
