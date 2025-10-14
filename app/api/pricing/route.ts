import { type NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"

export async function GET(request: NextRequest) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({
        success: false,
        error: "Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.",
        products: [],
      })
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20",
    })

    // Fetch products with their prices
    const products = await stripe.products.list({
      active: true,
      expand: ["data.default_price"],
      limit: 100,
    })

    // Fetch prices for each product
    const productsWithPrices = await Promise.all(
      products.data.map(async (product) => {
        const prices = await stripe.prices.list({
          product: product.id,
          active: true,
        })

        // Parse features from metadata
        let features: string[] = []
        try {
          if (product.metadata.features) {
            features = JSON.parse(product.metadata.features)
          }
        } catch (error) {
          console.error("Failed to parse features for product", product.id, error)
          features = []
        }

        return {
          id: product.id,
          name: product.name,
          description: product.description || "",
          metadata: {
            category: product.metadata.category || "personal",
            order: product.metadata.order || "1",
            popular: product.metadata.popular === "true",
            contact_sales: product.metadata.contact_sales === "true",
            features: features,
          },
          prices: prices.data.map((price) => ({
            id: price.id,
            unit_amount: price.unit_amount,
            currency: price.currency,
            recurring: price.recurring,
          })),
        }
      }),
    )

    // Sort by category and order
    const sortedProducts = productsWithPrices.sort((a, b) => {
      if (a.metadata.category !== b.metadata.category) {
        return a.metadata.category === "personal" ? -1 : 1
      }
      return Number.parseInt(a.metadata.order) - Number.parseInt(b.metadata.order)
    })

    return NextResponse.json({
      success: true,
      products: sortedProducts,
    })
  } catch (error) {
    console.error("Pricing API error:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to fetch pricing data",
      products: [],
    })
  }
}
