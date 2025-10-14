# Stripe Setup Guide

To enable payments on your pricing page, you need to set up the following environment variables:

## Required Environment Variables

Add these to your `.env.local` file or your deployment platform:

\`\`\`bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_... # Your Stripe secret key
NEXT_PUBLIC_STRIPE_PLUS_PRICE_ID=price_... # Your Plus plan Price ID from Stripe
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_... # Your Pro plan Price ID from Stripe
\`\`\`

## How to get these values:

1. **STRIPE_SECRET_KEY**: 
   - Go to your Stripe Dashboard
   - Navigate to Developers > API keys
   - Copy the "Secret key" (starts with `sk_test_` for test mode)

2. **Price IDs**:
   - Go to your Stripe Dashboard
   - Navigate to Products
   - Create products for your Plus and Pro plans
   - Copy the Price IDs (start with `price_`)

## Testing

For testing, use Stripe's test mode and test card numbers:
- Card: 4242 4242 4242 4242
- Any future expiry date
- Any 3-digit CVC

## Important Notes

- Never commit your secret keys to version control
- Use test keys during development
- Switch to live keys only in production
- The app will show an error message if price IDs are not configured
