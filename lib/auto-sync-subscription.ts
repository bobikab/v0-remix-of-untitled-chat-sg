import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function autoSyncUserSubscription(email: string) {
  console.log(`Starting auto-sync for user: ${email}`)

  try {
    // First, get the user's ID
    const [user] = await sql`
      SELECT id FROM users WHERE email = ${email}
    `

    if (!user) {
      console.log(`User not found: ${email}`)
      return
    }

    // For now, we'll just ensure the user has a current_plan set
    // In a real implementation, you would sync with Stripe here
    const [updated] = await sql`
      UPDATE users 
      SET current_plan = COALESCE(current_plan, 'Free')
      WHERE email = ${email}
      RETURNING current_plan
    `

    console.log(`Auto-sync completed for ${email}, current_plan: ${updated?.current_plan}`)
  } catch (error) {
    console.error(`Error in autoSyncUserSubscription for ${email}:`, error)
    throw error
  }
}
