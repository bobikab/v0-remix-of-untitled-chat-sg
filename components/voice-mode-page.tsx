"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

interface VoiceModePageProps {
  onBack: () => void
  onLoginClick: () => void
}

export function VoiceModePage({ onBack, onLoginClick }: VoiceModePageProps) {
  const [selectedVoice, setSelectedVoice] = useState("Juniper")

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
    <div className="h-screen w-screen flex flex-col bg-white">
      {/* Header */}
      <div className="h-14 flex items-center justify-between px-4 flex-shrink-0 bg-white border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 p-1"
            title="Back to chat"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path
                d="M19 12H5M12 19l-7-7 7-7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Button>

          <div className="flex items-center space-x-2">
            <img
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Untitled%20design%20%281%29-ssriRkGzKiMXT0XdKlkEcR7txfnVn5.svg"
              alt="Logo"
              className="h-8 w-auto"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="default"
            size="sm"
            className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-full font-medium text-sm h-9"
            onClick={onLoginClick}
          >
            Log in
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-full font-medium text-sm h-9"
            onClick={() => (window.location.href = "/signup")}
          >
            Sign up
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center bg-white">
        <div className="w-full max-w-md mx-4 text-center">
          {/* Title */}
          <h1 className="text-2xl font-semibold text-gray-900 mb-12">Try voice mode for free</h1>

          {/* Animated Voice Orb */}
          <div className="flex justify-center mb-16">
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
          <div className="flex justify-center space-x-12 mb-12">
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
          <div className="space-y-4">
            <Button
              onClick={onLoginClick}
              className="w-full bg-black hover:bg-gray-800 text-white py-3 rounded-full font-medium text-base h-12"
            >
              Log in
            </Button>

            <button
              onClick={onBack}
              className="w-full text-gray-600 hover:text-gray-800 py-2 text-sm font-medium transition-colors"
            >
              Back to chat
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-4 text-center">
        <div className="text-xs text-gray-400">Activate Windows</div>
        <div className="text-xs text-gray-400 mt-1">Go to Settings to activate Windows.</div>
      </div>
    </div>
  )
}
