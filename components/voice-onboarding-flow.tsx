"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useVoiceChat } from "@/hooks/use-voice-chat"
import { CheckCircle2 } from "lucide-react"

interface VoiceOnboardingFlowProps {
  onComplete: () => void
  onClose: () => void
}

export function VoiceOnboardingFlow({ onComplete, onClose }: VoiceOnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedPurpose, setSelectedPurpose] = useState("Personal tasks")

  // In a real app, this should be managed securely and not hardcoded.
  // This key is provided for demonstration purposes.
  const [openaiApiKey] = useState(
    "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",
  )

  const { isVadActive, isListening, isSpeaking, isThinking, toggleVAD } = useVoiceChat({
    openaiApiKey: openaiApiKey,
  })

  const purposes = [
    { id: "school", label: "School", icon: "🎓" },
    { id: "work", label: "Work", icon: "💼" },
    { id: "personal", label: "Personal tasks", icon: "📝" },
    { id: "entertainment", label: "Fun and entertainment", icon: "🎮" },
    { id: "other", label: "Other", icon: "📋" },
  ]

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1)
    } else {
      onComplete()
    }
  }

  const handleSkip = () => {
    onComplete()
  }

  const getStatusText = () => {
    if (isSpeaking || isThinking) {
      return ""
    }
    if (isListening) return "Listening..."
    if (isVadActive) return "Voice AI is active. Start speaking."
    return "Voice AI is off. Click to activate."
  }

  const renderStep1 = () => (
    <div className="flex-1 flex items-center justify-center bg-white">
      <div className="w-full max-w-lg mx-auto px-6 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">What will you use ChatGPT for?</h1>
        <p className="text-gray-500 mb-12 text-lg">This helps us suggest ideas you might find useful.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12 text-left">
          {purposes.map((purpose) => (
            <button
              key={purpose.id}
              onClick={() => setSelectedPurpose(purpose.label)}
              className={`flex items-center p-4 border rounded-2xl transition-all duration-200 ${
                selectedPurpose === purpose.label
                  ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <span className="text-2xl mr-4">{purpose.icon}</span>
              <span className="text-gray-800 font-semibold flex-1">{purpose.label}</span>
              <div className="w-6 h-6 flex items-center justify-center">
                {selectedPurpose === purpose.label ? (
                  <CheckCircle2 className="w-6 h-6 text-blue-500" />
                ) : (
                  <div className="w-5 h-5 border-2 border-gray-300 rounded-full"></div>
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <Button
            onClick={handleNext}
            className="w-full bg-black hover:bg-gray-800 text-white py-4 rounded-full font-medium text-base h-auto"
          >
            Next
          </Button>
          <button
            onClick={handleSkip}
            className="w-full text-gray-600 hover:text-gray-800 py-3 text-base font-medium transition-colors"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  )

  const renderStep2 = () => (
    <div className="flex-1 flex flex-col items-center justify-center relative bg-gray-50 p-6">
      <button
        onClick={() => setCurrentStep(1)}
        className="absolute top-6 left-6 p-2 hover:bg-gray-200 rounded-full transition-colors z-10"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-gray-600">
          <path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="w-full max-w-lg mx-auto text-center">
        <div className="mb-10">
          <div className="inline-block bg-white rounded-2xl shadow-xl p-4 border border-gray-100 transform -rotate-3">
            <div className="w-64 h-40 bg-gradient-to-br from-amber-100 via-orange-200 to-red-200 rounded-xl flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-300 to-orange-400 opacity-80"></div>
              <div className="relative z-10 flex items-center justify-center space-x-2">
                <div className="w-12 h-16 bg-amber-600 rounded-full opacity-70 blur-sm"></div>
                <div className="w-10 h-14 bg-orange-700 rounded-full opacity-60 blur-sm"></div>
              </div>
            </div>
            <p className="text-sm text-gray-800 text-center font-medium leading-tight mt-3">
              "Make this into a 3D cartoon"
            </p>
          </div>
        </div>

        <h1 className="text-4xl font-bold text-gray-900 mb-4">Picture this</h1>
        <p className="text-gray-500 mb-12 text-lg max-w-md mx-auto">
          Describe an idea and watch it come to life, or edit any photo with just a phrase.
        </p>

        <div className="space-y-4">
          <Button
            onClick={handleNext}
            className="w-full bg-black hover:bg-gray-800 text-white py-4 rounded-full font-medium text-base h-auto"
          >
            Next
          </Button>
          <button
            onClick={handleSkip}
            className="w-full text-gray-600 hover:text-gray-800 py-3 text-base font-medium transition-colors"
          >
            Skip Tour
          </button>
        </div>
      </div>
    </div>
  )

  const renderStep3 = () => {
    const logoAnimationClass = isSpeaking ? "speaking-animation" : isListening || isThinking ? "animate-pulse" : ""

    return (
      <div className="flex-1 flex flex-col items-center justify-center relative bg-white text-gray-900 p-6">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors z-10"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-gray-600">
            <path
              d="M18 6L6 18M6 6l12 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="flex flex-col items-center">
          <button
            className="w-32 h-32 rounded-full transition-all duration-300 flex items-center justify-center transform hover:scale-105"
            onClick={toggleVAD}
          >
            <img
              src="/logo.svg"
              alt="Activate Voice"
              className={`w-24 h-24 transition-all duration-300 ${logoAnimationClass}`}
            />
          </button>
          <p className="mt-6 text-base text-gray-600 h-6">{getStatusText()}</p>
        </div>

        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <button
            className="p-4 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors border border-gray-200"
            onClick={onClose}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-gray-600">
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="sr-only">End voice chat</span>
          </button>
        </div>
      </div>
    )
  }

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1()
      case 2:
        return renderStep2()
      case 3:
        return renderStep3()
      default:
        return renderStep1()
    }
  }

  return <div className="fixed inset-0 bg-white z-50 flex flex-col">{renderCurrentStep()}</div>
}
