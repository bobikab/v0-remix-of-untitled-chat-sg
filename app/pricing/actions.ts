"use server"
import Stripe from "stripe"
import { getCurrentUser } from "@/lib/auth"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

export async function handleCheckout(priceId: string) {
  try {
    // Get the current user
    const user = await getCurrentUser()

    if (!user) {
      return {
        success: false,
        error: "Please log in to purchase a subscription",
      }
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      customer_email: user.email,
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing?payment=success`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing?payment=cancelled`,
      metadata: {
        user_id: user.id,
        user_email: user.email,
      },
    })

    return {
      success: true,
      url: session.url,
    }
  } catch (error) {
    console.error("Error creating checkout session:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create checkout session",
    }
  }
}

// Alias for compatibility
export const createCheckoutSession = handleCheckout
