"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogOverlay } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { X, Settings, Bell, User, Smartphone, Shield, Database, UserCheck, Play } from "lucide-react"

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const [activeSection, setActiveSection] = useState("general")
  const [theme, setTheme] = useState("light")
  const [language, setLanguage] = useState("auto-detect")
  const [spokenLanguage, setSpokenLanguage] = useState("auto-detect")
  const [voice, setVoice] = useState("sol")
  const [followUpSuggestions, setFollowUpSuggestions] = useState(true)

  const sidebarItems = [
    { id: "general", label: "General", icon: Settings },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "personalization", label: "Personalization", icon: User },
    { id: "connected-apps", label: "Connected apps", icon: Smartphone },
    { id: "data-controls", label: "Data controls", icon: Database },
    { id: "security", label: "Security", icon: Shield },
    { id: "account", label: "Account", icon: UserCheck },
  ]

  const renderContent = () => {
    switch (activeSection) {
      case "general":
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">Theme</label>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger className="w-full rounded-lg border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">Language</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-full rounded-lg border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="auto-detect">Auto-detect</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="fr">French</SelectItem>
                  <SelectItem value="de">German</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">Spoken language</label>
              <Select value={spokenLanguage} onValueChange={setSpokenLanguage}>
                <SelectTrigger className="w-full rounded-lg border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="auto-detect">Auto-detect</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="fr">French</SelectItem>
                  <SelectItem value="de">German</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                For best results, select the language you mainly speak. If it's not listed, it may still be supported
                via auto-detection.
              </p>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-gray-900">Voice</label>
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 bg-transparent rounded-lg border-gray-200 hover:bg-gray-50"
                >
                  <Play className="h-3 w-3" />
                  <span>Play</span>
                </Button>
                <Select value={voice} onValueChange={setVoice}>
                  <SelectTrigger className="w-32 rounded-lg border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    <SelectItem value="sol">Sol</SelectItem>
                    <SelectItem value="nova">Nova</SelectItem>
                    <SelectItem value="sky">Sky</SelectItem>
                    <SelectItem value="breeze">Breeze</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-900">Show follow up suggestions in chats</label>
              </div>
              <Switch
                checked={followUpSuggestions}
                onCheckedChange={setFollowUpSuggestions}
                className="data-[state=checked]:bg-blue-500"
              />
            </div>
          </div>
        )
      case "notifications":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Notification Settings</h3>
            <p className="text-sm text-gray-600">Manage your notification preferences.</p>
          </div>
        )
      case "personalization":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Personalization</h3>
            <p className="text-sm text-gray-600">Customize your ChatGPT experience.</p>
          </div>
        )
      case "connected-apps":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Connected Apps</h3>
            <p className="text-sm text-gray-600">Manage your connected applications.</p>
          </div>
        )
      case "data-controls":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Data Controls</h3>
            <p className="text-sm text-gray-600">Control how your data is used.</p>
          </div>
        )
      case "security":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Security</h3>
            <p className="text-sm text-gray-600">Manage your security settings.</p>
          </div>
        )
      case "account":
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900">Account</h3>
            <p className="text-sm text-gray-600">Manage your account settings.</p>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogOverlay className="bg-white/80 backdrop-blur-sm" />
      <DialogContent className="max-w-4xl h-[600px] p-0 rounded-3xl border-0 shadow-2xl overflow-hidden">
        <div className="flex h-full">
          {/* Sidebar */}
          <div className="w-64 bg-gray-50 border-r border-gray-100">
            <DialogHeader className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-lg font-semibold text-gray-900">Settings</DialogTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="h-8 w-8 p-0 rounded-full hover:bg-gray-200"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </DialogHeader>
            <nav className="p-2">
              {sidebarItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2.5 text-sm rounded-xl transition-all duration-200 ${
                      activeSection === item.id
                        ? "bg-white text-gray-900 shadow-sm font-medium"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto bg-white">{renderContent()}</div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
