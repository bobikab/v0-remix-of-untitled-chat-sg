"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

interface VoiceModeModalProps {
  isOpen: boolean
  onClose: () => void
  onLoginClick: () => void
}

export function VoiceModeModal({ isOpen, onClose, onLoginClick }: VoiceModeModalProps) {
  const [selectedVoice, setSelectedVoice] = useState("Juniper")

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }

    return () => {
      document.body.style.overflow = "unset"
    }
  }, [isOpen])

  if (!isOpen) return null

  const voices = [
    {
      name: "Arbor",
      description: "Deep and full",
    },
    {
      name: "Juniper",
      description: "Open and upbeat",
    },
    {
      name: "Maple",
      description: "Warm and friendly",
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-8 text-center">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M18 6L6 18M6 6l12 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Title */}
        <h2 className="text-2xl font-semibold text-gray-900 mb-8">Try voice mode for free</h2>

        {/* Animated Voice Orb */}
        <div className="flex justify-center mb-12">
          <div className="relative">
            {/* Main orb */}
            <div className="w-24 h-24 rounded-full bg-gradient-to-b from-blue-200 via-blue-400 to-blue-600 animate-pulse shadow-lg">
              {/* Inner glow effect */}
              <div className="absolute inset-2 rounded-full bg-gradient-to-b from-blue-100 via-blue-300 to-blue-500 opacity-80"></div>
              {/* Center highlight */}
              <div className="absolute inset-4 rounded-full bg-gradient-to-b from-white via-blue-200 to-blue-400 opacity-60"></div>
            </div>

            {/* Outer glow rings */}
            <div className="absolute inset-0 rounded-full bg-blue-400 opacity-20 animate-ping"></div>
            <div
              className="absolute -inset-2 rounded-full bg-blue-300 opacity-10 animate-ping"
              style={{ animationDelay: "0.5s" }}
            ></div>
          </div>
        </div>

        {/* Voice Options */}
        <div className="flex justify-center space-x-8 mb-8">
          {voices.map((voice) => (
            <button
              key={voice.name}
              onClick={() => setSelectedVoice(voice.name)}
              className={`text-center transition-all duration-200 ${
                selectedVoice === voice.name ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <div className={`font-medium mb-1 ${selectedVoice === voice.name ? "text-gray-900" : "text-gray-500"}`}>
                {voice.name}
              </div>
              <div className="text-xs text-gray-400">{voice.description}</div>
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={onLoginClick}
            className="w-full bg-black hover:bg-gray-800 text-white py-3 rounded-full font-medium"
          >
            Log in
          </Button>

          <button
            onClick={onClose}
            className="w-full text-gray-600 hover:text-gray-800 py-2 text-sm font-medium transition-colors"
          >
            Back to chat
          </button>
        </div>
      </div>
    </div>
  )
}
