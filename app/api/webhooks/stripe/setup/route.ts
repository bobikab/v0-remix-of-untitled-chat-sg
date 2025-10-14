import { type NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

export async function POST(request: NextRequest) {
  try {
    // Get the base URL for the webhook endpoint
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const webhookUrl = `${baseUrl}/api/webhooks/stripe`

    // Create the webhook endpoint
    const webhookEndpoint = await stripe.webhookEndpoints.create({
      url: webhookUrl,
      enabled_events: [
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted",
        "invoice.payment_succeeded",
        "invoice.payment_failed",
        "customer.created",
        "customer.updated",
      ],
    })

    return NextResponse.json({
      success: true,
      webhook_id: webhookEndpoint.id,
      webhook_secret: webhookEndpoint.secret,
      webhook_url: webhookEndpoint.url,
      message:
        "Webhook endpoint created successfully. Please add the webhook_secret to your environment variables as STRIPE_WEBHOOK_SECRET.",
    })
  } catch (error: any) {
    console.error("Error creating webhook endpoint:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  try {
    // List existing webhook endpoints
    const webhookEndpoints = await stripe.webhookEndpoints.list()

    return NextResponse.json({
      success: true,
      webhooks: webhookEndpoints.data.map((webhook) => ({
        id: webhook.id,
        url: webhook.url,
        status: webhook.status,
        enabled_events: webhook.enabled_events,
      })),
    })
  } catch (error: any) {
    console.error("Error listing webhook endpoints:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}
