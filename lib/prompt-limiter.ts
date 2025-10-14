import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function checkPromptLimit(userEmail: string, subscriptionPlan: string = 'free'): Promise<{ canUse: boolean; dailyUsed: number; monthlyUsed: number; dailyLimit: number; monthlyLimit: number }> {
  try {
    // Get subscription limits
    const limits = await sql`
      SELECT daily_limit, monthly_limit
      FROM subscription_limits
      WHERE plan_name = ${subscriptionPlan}
      LIMIT 1
    `

    const dailyLimit = limits[0]?.daily_limit || 10
    const monthlyLimit = limits[0]?.monthly_limit || 300

    // Get current usage
    const usage = await sql`
      SELECT daily_count, monthly_count
      FROM user_prompt_usage
      WHERE user_email = ${userEmail} AND date = CURRENT_DATE
      LIMIT 1
    `

    const dailyUsed = usage[0]?.daily_count || 0
    const monthlyUsed = usage[0]?.monthly_count || 0

    const canUse = dailyUsed < dailyLimit && monthlyUsed < monthlyLimit

    return {
      canUse,
      dailyUsed,
      monthlyUsed,
      dailyLimit,
      monthlyLimit,
    }
  } catch (error) {
    console.error("Error checking prompt limit:", error)
    return {
      canUse: false,
      dailyUsed: 0,
      monthlyUsed: 0,
      dailyLimit: 10,
      monthlyLimit: 300,
    }
  }
}

export async function incrementPromptUsage(userEmail: string): Promise<void> {
  try {
    await sql`
      INSERT INTO user_prompt_usage (user_email, date, daily_count, monthly_count)
      VALUES (${userEmail}, CURRENT_DATE, 1, 1)
      ON CONFLICT (user_email, date)
      DO UPDATE SET
        daily_count = user_prompt_usage.daily_count + 1,
        monthly_count = user_prompt_usage.monthly_count + 1,
        updated_at = NOW()
    `
  } catch (error) {
    console.error("Error incrementing prompt usage:", error)
  }
}
