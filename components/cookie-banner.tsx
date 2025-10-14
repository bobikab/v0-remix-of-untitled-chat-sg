"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Check if user has already made a cookie choice
    const cookieChoice = localStorage.getItem("cookie-preference")
    if (!cookieChoice) {
      setIsVisible(true)
    }
  }, [])

  const handleAccept = () => {
    localStorage.setItem("cookie-preference", "accept-all")
    setIsVisible(false)
  }

  const handleReject = () => {
    localStorage.setItem("cookie-preference", "reject-non-essential")
    setIsVisible(false)
  }

  const handleManage = () => {
    // This would typically open a cookie preferences modal
    // For now, we'll just store that they clicked manage
    localStorage.setItem("cookie-preference", "manage")
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      {/* Terms and Privacy text above cookie banner */}
      <div className="bg-white py-2 px-6 text-center">
        <p className="text-xs" style={{ color: "#5d5d5d" }}>
          By messaging Be, you agree to our{" "}
          <Link href="/terms" className="underline">
            Terms
          </Link>{" "}
          and have read our{" "}
          <Link href="/privacy-policy" className="underline">
            Privacy Policy
          </Link>
          . See{" "}
          <button onClick={handleManage} className="underline">
            Cookie Preferences
          </button>
          .
        </p>
      </div>

      {/* Cookie banner */}
      <div className="py-6 px-6" style={{ backgroundColor: "#ececec" }}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
          <div className="flex-1">
            <p className="text-sm font-medium mb-2" style={{ color: "#000000" }}>
              We use cookies
            </p>
            <p className="text-sm" style={{ color: "#5d5d5d" }}>
              Some cookies are essential for this site to function and cannot be turned off. Others are set to help us
              understand how our service performs and is used, and to support our marketing efforts. Learn more in our{" "}
              <Link href="/cookie-policy" className="underline">
                Cookie Policy
              </Link>
              . For more info or to customize your preferences, tap{" "}
              <button onClick={handleManage} className="underline text-sm font-normal">
                Manage Cookies
              </button>
              .
            </p>
          </div>
          <div className="flex items-center gap-3 whitespace-nowrap">
            <Button
              variant="outline"
              size="default"
              className="text-sm h-9 px-4 bg-white hover:bg-gray-50"
              onClick={handleManage}
            >
              Manage Cookies
            </Button>
            <Button
              variant="outline"
              size="default"
              className="text-sm h-9 px-4 bg-white hover:bg-gray-50"
              onClick={handleReject}
            >
              Reject non-essential
            </Button>
            <Button
              variant="outline"
              size="default"
              className="text-sm h-9 px-4 bg-white text-black hover:bg-gray-50"
              onClick={handleAccept}
            >
              Accept all
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
