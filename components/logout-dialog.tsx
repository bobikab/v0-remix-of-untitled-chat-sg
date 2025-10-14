"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { LogOut, Loader2 } from "lucide-react"
import { logoutAction } from "@/app/logout/actions"

interface LogoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userEmail?: string
}

export function LogoutDialog({ open, onOpenChange, userEmail }: LogoutDialogProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true)
      await logoutAction()
      // The action should redirect, but just in case:
      window.location.href = "/"
    } catch (error) {
      console.error("Logout error:", error)
      // Even if there's an error, redirect to home
      window.location.href = "/"
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogOverlay className="bg-black/50 backdrop-blur-sm" />
      <DialogContent className="max-w-[400px] p-0 rounded-2xl border-0 shadow-2xl overflow-hidden bg-white">
        <div className="flex flex-col items-center text-center p-8">
          {/* Icon */}
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
            <LogOut className="h-8 w-8 text-red-600" />
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-gray-900 mb-2 leading-tight">Are you sure you want to log out?</h2>

          {/* Subtitle */}
          <p className="text-sm text-gray-600 mb-8 leading-relaxed">
            Log out of v0 Chat as <span className="font-medium text-gray-900">{userEmail || "your account"}</span>?
          </p>

          {/* Buttons */}
          <div className="flex flex-col w-full space-y-3">
            <Button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingOut ? (
                <div className="flex items-center justify-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Logging out...</span>
                </div>
              ) : (
                "Log out"
              )}
            </Button>

            <Button
              onClick={() => onOpenChange(false)}
              disabled={isLoggingOut}
              variant="outline"
              className="w-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium py-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
