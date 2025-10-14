"use client"
import { Button } from "@/components/ui/button"

interface CompanyInfoDialogProps {
  isOpen: boolean
  onClose: () => void
  onLoginClick?: () => void
  onSignupClick?: () => void
}

export function CompanyInfoDialog({ isOpen, onClose, onLoginClick, onSignupClick }: CompanyInfoDialogProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Dropdown Card */}
      <div className="absolute top-full left-0 mt-2 z-50">
        <div className="relative">
          {/* Main card content with iOS glass morphism */}
          <div className="relative bg-white/10 backdrop-blur-3xl border border-white/20 rounded-2xl shadow-2xl w-[240px] overflow-hidden">
            {/* Subtle gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/5 pointer-events-none"></div>

            {/* Content */}
            <div className="relative p-3">
              {/* Title */}
              <h3 className="text-sm font-semibold text-gray-900 mb-1.5">Try advanced features for free</h3>

              {/* Description */}
              <p className="text-xs text-gray-700 mb-3 leading-relaxed">
                Get smarter responses, upload files, create images, and more by logging in.
              </p>

              {/* Action buttons */}
              <div className="space-y-1.5">
                <Button
                  onClick={() => {
                    onLoginClick?.()
                    onClose()
                  }}
                  className="w-full bg-black/80 hover:bg-black/90 backdrop-blur-sm text-white font-medium py-1.5 rounded-xl transition-all duration-200 shadow-lg border border-black/20 text-xs"
                >
                  Log in
                </Button>

                <Button
                  onClick={() => {
                    onSignupClick?.()
                    onClose()
                  }}
                  variant="outline"
                  className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 text-gray-800 font-medium py-1.5 rounded-xl transition-all duration-200 text-xs"
                >
                  Sign up for free
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
