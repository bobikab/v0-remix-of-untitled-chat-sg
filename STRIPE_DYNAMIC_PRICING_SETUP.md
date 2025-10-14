# Dynamic Stripe Pricing Setup Guide

This pricing page now fetches pricing data directly from your Stripe account, making it completely dynamic.

## How it works

1. **API Route**: `/api/pricing` fetches products and prices from Stripe
2. **Dynamic Display**: The pricing page displays whatever you configure in Stripe
3. **Automatic Updates**: Changes in Stripe are reflected immediately

## Setting up products in Stripe

### 1. Create Products in Stripe Dashboard

Go to your Stripe Dashboard > Products and create products with these metadata fields:

#### Required Metadata:
- `category`: "personal" or "business" (determines which tab)
- `order`: "1", "2", "3" (determines display order)
- `features`: JSON array of features, e.g., `["Feature 1", "Feature 2", "Feature 3"]`

#### Optional Metadata:
- `popular`: "true" (adds the "Popular" badge)

### 2. Example Product Setup

**Product: "Plus Plan"**
- Name: `Plus`
- Description: `Level up productivity and creativity with expanded access`
- Metadata:
  - `category`: `personal`
  - `order`: `2`
  - `popular`: `true`
  - `features`: `["Everything in Free", "Extended limits on messaging", "Advanced voice mode", "Access to deep research"]`

**Product: "Pro Plan"**
- Name: `Pro`
- Description: `Get the best of OpenAI with the highest level of access`
- Metadata:
  - `category`: `personal`
  - `order`: `3`
  - `features`: `["Everything in Plus", "Unlimited access to all reasoning models", "Unlimited access to advanced voice", "Extended access to deep research"]`

### 3. Create Prices

For each product, create a recurring price:
- Billing period: Monthly or Yearly
- Currency: EUR, USD, etc.
- Amount: Your desired price

### 4. Environment Variables

Make sure you have:
\`\`\`env
STRIPE_SECRET_KEY=sk_test_... # or sk_live_...
NEXT_PUBLIC_APP_URL=https://yourdomain.com
\`\`\`

## Features

- ✅ **Completely Dynamic**: All pricing comes from Stripe
- ✅ **Real-time Updates**: Changes in Stripe appear immediately
- ✅ **Multi-currency Support**: Supports any currency you configure
- ✅ **Flexible Features**: Features are stored as JSON in product metadata
- ✅ **Category Support**: Separate personal and business plans
- ✅ **Popular Badges**: Mark plans as popular via metadata
- ✅ **Custom Ordering**: Control display order via metadata

## Benefits

1. **No Code Changes**: Update pricing without deploying code
2. **Stripe Integration**: Everything stays in sync with your Stripe account
3. **Flexible**: Add/remove plans and features easily
4. **Professional**: Pricing always matches your Stripe configuration
