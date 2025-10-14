"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Check, Loader2, AlertCircle, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useSearchParams } from "next/navigation"
import { handleCheckout } from "./actions"

interface Price {
  id: string
  unit_amount: number | null
  currency: string
  recurring: {
    interval: string
  } | null
}

interface Product {
  id: string
  name: string
  description: string
  metadata: {
    category: string
    order: string
    popular?: boolean
    contact_sales?: boolean
    features: string[]
  }
  prices: Price[]
}

interface PricingData {
  success: boolean
  products: Product[]
  error?: string
}

export default function PricingPage() {
  const [pricingData, setPricingData] = useState<PricingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [setupLoading, setSetupLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const searchParams = useSearchParams()

  const urlError = searchParams.get("error")
  const payment = searchParams.get("payment")
  const message = searchParams.get("message")

  useEffect(() => {
    fetchPricingData()
    checkAuth()
  }, [])

  useEffect(() => {
    // Handle URL parameters
    if (urlError) {
      if (urlError === "config") {
        setError("Payment system is not configured. Please contact support.")
      } else if (urlError === "stripe") {
        setError(message ? `Payment error: ${decodeURIComponent(message)}` : "Stripe error occurred")
      } else {
        setError("An error occurred during checkout. Please try again.")
      }
    } else if (payment === "cancelled") {
      setError("Payment was cancelled. You can try again anytime.")
    } else {
      setError(null)
    }
  }, [urlError, payment, message])

  const checkAuth = async () => {
    try {
      function getCookie(name: string) {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop()?.split(";").shift()
        return null
      }

      const userId = getCookie("user_id")
      const userEmail = getCookie("user_email")
      const userName = getCookie("user_name")

      if (userId && userEmail && userId.trim() !== "" && userEmail.trim() !== "") {
        setUser({
          id: userId,
          email: userEmail,
          name: userName || userEmail.split("@")[0],
        })
        setAuthLoading(false)
        return
      }

      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
          },
        })

        if (response.ok) {
          const userData = await response.json()
          setUser(userData)
        } else {
          setUser(null)
        }
      } catch (error) {
        console.error("Auth check error:", error)
        setUser(null)
      }
    } catch (error) {
      console.error("Client auth check error:", error)
      setUser(null)
    }

    setAuthLoading(false)
  }

  const fetchPricingData = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/pricing")
      const data = await response.json()
      setPricingData(data)
    } catch (error) {
      console.error("Failed to fetch pricing data:", error)
      setPricingData({
        success: false,
        products: [],
        error: "Failed to load pricing data",
      })
    } finally {
      setLoading(false)
    }
  }

  const setupProducts = async () => {
    try {
      setSetupLoading(true)
      const response = await fetch("/api/pricing/setup", {
        method: "POST",
      })
      const data = await response.json()

      if (data.success) {
        await fetchPricingData()
        setError(null)
      } else {
        setError(data.error || "Failed to setup products")
      }
    } catch (error) {
      console.error("Failed to setup products:", error)
      setError("Failed to setup products")
    } finally {
      setSetupLoading(false)
    }
  }

  const resetProducts = async () => {
    try {
      setResetLoading(true)
      const response = await fetch("/api/pricing/setup", {
        method: "DELETE",
      })
      const data = await response.json()

      if (data.success) {
        await fetchPricingData()
        setError(null)
      } else {
        setError(data.error || "Failed to reset products")
      }
    } catch (error) {
      console.error("Failed to reset products:", error)
      setError("Failed to reset products")
    } finally {
      setResetLoading(false)
    }
  }

  const handlePurchase = async (priceId: string) => {
    // Check if user is logged in before proceeding
    if (!user) {
      // Store the intended purchase in localStorage so we can complete it after login
      localStorage.setItem("intended_purchase", priceId)
      // Redirect to login page
      window.location.href = "/login?redirect=pricing&action=purchase"
      return
    }

    try {
      setCheckoutLoading(priceId)
      setError(null)

      const result = await handleCheckout(priceId)

      if (result.success && result.url) {
        // Redirect to Stripe checkout
        window.location.href = result.url
      } else {
        setError(result.error || "Failed to create checkout session")
      }
    } catch (error) {
      console.error("Checkout failed:", error)
      setError("Failed to start checkout process")
    } finally {
      setCheckoutLoading(null)
    }
  }

  // Check for intended purchase after login
  useEffect(() => {
    if (user && !authLoading) {
      const intendedPurchase = localStorage.getItem("intended_purchase")
      if (intendedPurchase) {
        localStorage.removeItem("intended_purchase")
        // Automatically proceed with the purchase
        handlePurchase(intendedPurchase)
      }
    }
  }, [user, authLoading])

  const formatPrice = (price: Price) => {
    if (!price.unit_amount) return "Free"

    const amount = price.unit_amount / 100
    const currency = price.currency.toUpperCase()
    const interval = price.recurring?.interval || "month"

    return `€${amount}/${interval}`
  }

  const getDisplayPrice = (product: Product) => {
    if (product.metadata.contact_sales) return "Contact Sales"
    if (product.prices.length === 0) return "Free"

    const price = product.prices[0]
    if (!price.unit_amount) return "Free"

    return `€${price.unit_amount / 100}`
  }

  const getDisplayInterval = (product: Product) => {
    if (product.metadata.contact_sales || product.prices.length === 0) return ""

    const price = product.prices[0]
    if (!price.unit_amount) return ""

    const interval = price.recurring?.interval || "month"
    return `/${interval}`
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  const personalProducts = pricingData?.products.filter((p) => p.metadata.category === "personal") || []
  const businessProducts = pricingData?.products.filter((p) => p.metadata.category === "business") || []

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Upgrade your plan</h1>

          {/* Error Messages */}
          {error && (
            <Alert className="mb-6 max-w-2xl mx-auto">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
              <Button variant="outline" size="sm" onClick={() => setError(null)} className="ml-auto">
                Dismiss
              </Button>
            </Alert>
          )}

          {/* Success Messages */}
          {payment === "success" && (
            <Alert className="mb-6 max-w-2xl mx-auto border-green-200 bg-green-50">
              <Check className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Payment successful! Your subscription has been activated.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Setup Controls */}
        {(!pricingData?.success || pricingData.products.length === 0) && (
          <div className="text-center mb-12">
            <div className="bg-white rounded-lg shadow p-8 max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold mb-4">Setup Required</h2>
              <p className="text-gray-600 mb-6">
                {pricingData?.error || "No pricing plans found. Set up your Stripe products to get started."}
              </p>
              <div className="flex gap-4 justify-center">
                <Button onClick={setupProducts} disabled={setupLoading} size="lg">
                  {setupLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Setup Stripe Products
                </Button>
                <Button onClick={fetchPricingData} variant="outline" size="lg">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Pricing Plans */}
        {pricingData?.success && pricingData.products.length > 0 && (
          <>
            <Tabs defaultValue="personal" className="w-full">
              <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-12">
                <TabsTrigger value="personal">Personal</TabsTrigger>
                <TabsTrigger value="business">Business</TabsTrigger>
              </TabsList>

              <TabsContent value="personal">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                  {personalProducts.map((product) => (
                    <Card
                      key={product.id}
                      className={`relative ${product.metadata.popular ? "ring-2 ring-green-500" : ""}`}
                    >
                      {product.metadata.popular && (
                        <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500">
                          POPULAR
                        </Badge>
                      )}
                      <CardHeader>
                        <CardTitle className="text-xl">{product.name}</CardTitle>
                        <div className="text-3xl font-bold">
                          {getDisplayPrice(product)}
                          <span className="text-lg font-normal text-gray-600">{getDisplayInterval(product)}</span>
                        </div>
                        <CardDescription>{product.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {product.metadata.features.map((feature, index) => (
                            <li key={index} className="flex items-start">
                              <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                              <span className="text-sm">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                      <CardFooter>
                        {product.metadata.contact_sales ? (
                          <Button
                            className="w-full"
                            onClick={() => (window.location.href = "mailto:sales@example.com")}
                          >
                            Contact Sales
                          </Button>
                        ) : product.prices.length > 0 && product.prices[0].unit_amount ? (
                          <Button
                            className="w-full"
                            onClick={() => handlePurchase(product.prices[0].id)}
                            disabled={checkoutLoading === product.prices[0].id}
                          >
                            {checkoutLoading === product.prices[0].id && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {!user ? "Sign in to Get " : "Get "}
                            {product.name}
                          </Button>
                        ) : (
                          <Button className="w-full bg-transparent" variant="outline" disabled>
                            Your current plan
                          </Button>
                        )}
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="business">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                  {businessProducts.map((product) => (
                    <Card
                      key={product.id}
                      className={`relative ${product.metadata.popular ? "ring-2 ring-green-500" : ""}`}
                    >
                      {product.metadata.popular && (
                        <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500">
                          POPULAR
                        </Badge>
                      )}
                      <CardHeader>
                        <CardTitle className="text-xl">{product.name}</CardTitle>
                        <div className="text-3xl font-bold">
                          {getDisplayPrice(product)}
                          <span className="text-lg font-normal text-gray-600">
                            {getDisplayInterval(product)}
                            {product.prices.length > 0 && product.prices[0].unit_amount && " per user"}
                          </span>
                        </div>
                        <CardDescription>{product.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {product.metadata.features.map((feature, index) => (
                            <li key={index} className="flex items-start">
                              <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                              <span className="text-sm">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                      <CardFooter>
                        {product.metadata.contact_sales ? (
                          <Button
                            className="w-full"
                            onClick={() => (window.location.href = "mailto:sales@example.com")}
                          >
                            Contact Sales
                          </Button>
                        ) : product.prices.length > 0 && product.prices[0].unit_amount ? (
                          <Button
                            className="w-full"
                            onClick={() => handlePurchase(product.prices[0].id)}
                            disabled={checkoutLoading === product.prices[0].id}
                          >
                            {checkoutLoading === product.prices[0].id && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {!user ? "Sign in to Get " : "Get "}
                            {product.name}
                          </Button>
                        ) : (
                          <Button className="w-full bg-transparent" variant="outline" disabled>
                            Your current plan
                          </Button>
                        )}
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            {/* Admin Controls */}
            <div className="text-center mt-12">
              <div className="flex gap-4 justify-center">
                <Button onClick={resetProducts} variant="outline" disabled={resetLoading}>
                  {resetLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Reset Products
                </Button>
                <Button onClick={fetchPricingData} variant="outline">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
