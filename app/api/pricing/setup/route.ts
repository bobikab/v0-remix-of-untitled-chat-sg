import { type NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

const PRODUCTS_CONFIG = [
  {
    name: "Free",
    description: "Explore how AI can help you with everyday tasks",
    price: 0,
    currency: "eur",
    interval: "month",
    category: "personal",
    order: 1,
    popular: false,
    features: [
      "Access to GPT-4o mini and reasoning",
      "Standard voice mode",
      "Real-time data from the web with search",
      "Limited access to GPT-4o and o4-mini",
      "Limited access to file uploads, advanced data analysis, and image generation",
      "Use custom GPTs",
    ],
  },
  {
    name: "Plus",
    description: "Level up productivity and creativity with expanded access",
    price: 2300, // €23.00 in cents
    currency: "eur",
    interval: "month",
    category: "personal",
    order: 2,
    popular: true,
    features: [
      "Everything in Free",
      "Extended limits on messaging, file uploads, advanced data analysis, and image generation",
      "Standard and advanced voice mode",
      "Access to deep research, multiple reasoning models (o4-mini, o4-mini-high, and o3), and a research preview of GPT-4.5",
      "Create and use tasks, projects, and custom GPTs",
      "Limited access to Sora video generation",
      "Opportunities to test new features",
    ],
  },
  {
    name: "Pro",
    description: "Get the best of OpenAI with the highest level of access",
    price: 22900, // €229.00 in cents
    currency: "eur",
    interval: "month",
    category: "personal",
    order: 3,
    popular: false,
    features: [
      "Everything in Plus",
      "Unlimited access to all reasoning models and GPT-4o",
      "Unlimited access to advanced voice",
      "Extended access to deep research, which conducts multi-step online research for complex tasks",
      "Access to research previews of GPT-4.5 and Operator",
      "Access to o1 pro mode, which uses more compute for the best answers to the hardest questions",
    ],
  },
  {
    name: "Team",
    description: "Collaborate with your team and get more done together",
    price: 2500, // €25.00 in cents
    currency: "eur",
    interval: "month",
    category: "business",
    order: 1,
    popular: true,
    features: [
      "Everything in Plus",
      "Higher usage limits",
      "Team workspace and collaboration tools",
      "Admin console for team management",
      "Early access to new features",
    ],
  },
  {
    name: "Enterprise",
    description: "For organizations that need advanced security, compliance, and control",
    price: null,
    currency: "eur",
    interval: null,
    category: "business",
    order: 2,
    popular: false,
    contact_sales: true,
    features: [
      "Everything in Team",
      "Unlimited usage",
      "Advanced security and compliance",
      "Custom integrations",
      "Dedicated support",
      "Custom contracts and pricing",
    ],
  },
]

export async function POST(request: NextRequest) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ success: false, error: "Stripe is not configured" }, { status: 500 })
    }

    // Create products and prices
    const createdProducts = []

    for (const productConfig of PRODUCTS_CONFIG) {
      try {
        // Create product
        const product = await stripe.products.create({
          name: productConfig.name,
          description: productConfig.description,
          metadata: {
            category: productConfig.category,
            order: productConfig.order.toString(),
            popular: productConfig.popular.toString(),
            contact_sales: productConfig.contact_sales?.toString() || "false",
            features: JSON.stringify(productConfig.features),
          },
        })

        let price = null
        if (productConfig.price && productConfig.price > 0) {
          // Create price for paid plans
          price = await stripe.prices.create({
            product: product.id,
            unit_amount: productConfig.price,
            currency: productConfig.currency,
            recurring: {
              interval: productConfig.interval as "month" | "year",
            },
          })
        }

        createdProducts.push({
          product,
          price,
        })
      } catch (error) {
        console.error(`Failed to create product ${productConfig.name}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Created ${createdProducts.length} products`,
      products: createdProducts,
    })
  } catch (error) {
    console.error("Setup error:", error)
    return NextResponse.json({ success: false, error: "Failed to setup products" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ success: false, error: "Stripe is not configured" }, { status: 500 })
    }

    // List all products
    const products = await stripe.products.list({ limit: 100 })

    // Archive all products
    for (const product of products.data) {
      await stripe.products.update(product.id, { active: false })
    }

    return NextResponse.json({
      success: true,
      message: `Archived ${products.data.length} products`,
    })
  } catch (error) {
    console.error("Reset error:", error)
    return NextResponse.json({ success: false, error: "Failed to reset products" }, { status: 500 })
  }
}
