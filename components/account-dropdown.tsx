"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { User, Settings, LogOut, Crown, Paintbrush, HelpCircle, ChevronRight } from "lucide-react"
import { LogoutDialog } from "./logout-dialog"
import { SettingsModal } from "./settings-modal"

interface UserSubscription {
  plan_name: string
  plan_category: string
  status: string
  current_period_end: string | null
  cancel_at_period_end: boolean
  is_free: boolean
  stripe_customer_id: string | null
}

interface AccountDropdownProps {
  user: {
    email: string
    name?: string
    current_plan?: string
  }
}

export function AccountDropdown({ user }: AccountDropdownProps) {
  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [subscription, setSubscription] = useState<UserSubscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Fetch subscription data when component mounts
    fetchSubscription()

    // Set up periodic refresh
    const interval = setInterval(() => {
      fetchSubscription()
    }, 30000) // Every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const fetchSubscription = async () => {
    try {
      setError(null)

      // Try to sync subscription first (but don't fail if it errors)
      try {
        await fetch("/api/sync-user-subscription", {
          method: "POST",
          cache: "no-cache",
        })
      } catch (syncError) {
        console.log("Sync failed, continuing with fetch:", syncError)
      }

      // Fetch subscription data
      const response = await fetch(`/api/user/subscription?t=${Date.now()}`, {
        cache: "no-cache",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      })

      if (response.ok) {
        const data = await response.json()
        setSubscription(data.subscription)
      } else {
        console.error("Failed to fetch subscription:", response.status)
        setError("Failed to load subscription")
        // Set default subscription for free users
        setSubscription({
          plan_name: "Free",
          plan_category: "free",
          status: "active",
          current_period_end: null,
          cancel_at_period_end: false,
          is_free: true,
          stripe_customer_id: null,
        })
      }
    } catch (error) {
      console.error("Error fetching subscription:", error)
      setError("Error loading subscription")
      // Set default subscription on error
      setSubscription({
        plan_name: "Free",
        plan_category: "free",
        status: "active",
        current_period_end: null,
        cancel_at_period_end: false,
        is_free: true,
        stripe_customer_id: null,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleManageSubscription = async () => {
    if (!subscription?.stripe_customer_id) {
      window.location.href = "/pricing"
      return
    }

    try {
      const response = await fetch("/api/create-portal-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_id: subscription.stripe_customer_id,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        window.location.href = data.url
      } else {
        // Fallback to pricing page
        window.location.href = "/pricing"
      }
    } catch (error) {
      console.error("Error creating portal session:", error)
      window.location.href = "/pricing"
    }
  }

  const getSubscriptionText = () => {
    if (loading) return "Loading..."
    if (error) return "Upgrade plan"

    // Check if we have a paid subscription
    if (subscription && !subscription.is_free && subscription.plan_name !== "Free") {
      return `${subscription.plan_name} plan`
    }

    return "Upgrade plan"
  }

  const getSubscriptionIcon = () => {
    if (subscription && !subscription.is_free && subscription.plan_name !== "Free") {
      return <Crown className="mr-3 h-4 w-4 text-yellow-500" />
    }

    return <Crown className="mr-3 h-4 w-4 text-gray-500" />
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-[#3b82f6] text-white text-sm">
                {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-64 rounded-2xl border-0 shadow-lg bg-white p-0 overflow-hidden"
          align="end"
          forceMount
        >
          <DropdownMenuLabel className="font-normal px-4 py-3 border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <User className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <span className="text-sm text-gray-700 truncate">{user.email}</span>
            </div>
          </DropdownMenuLabel>

          <div className="py-1">
            <DropdownMenuItem
              className="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors duration-150 mx-1 my-0.5 rounded-xl"
              onClick={handleManageSubscription}
            >
              {getSubscriptionIcon()}
              <span className="text-sm text-gray-700">{getSubscriptionText()}</span>
            </DropdownMenuItem>

            <DropdownMenuItem className="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors duration-150 mx-1 my-0.5 rounded-xl">
              <Paintbrush className="mr-3 h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-700">Customize ChatGPT</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors duration-150 mx-1 my-0.5 rounded-xl"
              onClick={() => setShowSettingsModal(true)}
            >
              <Settings className="mr-3 h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-700">Settings</span>
            </DropdownMenuItem>

            <DropdownMenuItem className="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors duration-150 mx-1 my-0.5 rounded-xl group">
              <HelpCircle className="mr-3 h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-700 flex-1">Help</span>
              <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600" />
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-2 mx-2" />

            <DropdownMenuItem
              className="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors duration-150 mx-1 my-0.5 rounded-xl"
              onClick={() => setShowLogoutDialog(true)}
            >
              <LogOut className="mr-3 h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-700">Log out</span>
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <LogoutDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog} />
      <SettingsModal open={showSettingsModal} onOpenChange={setShowSettingsModal} />
    </>
  )
}
