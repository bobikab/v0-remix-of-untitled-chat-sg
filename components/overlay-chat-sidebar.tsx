"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MessageSquare, Plus, Search, Book, Zap, Bot, Code, Settings, Sparkles } from "lucide-react"

interface OverlayChatSidebarProps {
  isOpen: boolean
  onClose: () => void
  currentChatId: string
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  user: any
}

export function OverlayChatSidebar({
  isOpen,
  onClose,
  currentChatId,
  onSelectChat,
  onNewChat,
  user,
}: OverlayChatSidebarProps) {
  const [chats, setChats] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(false)

  // Mock chat data - replace with actual API calls
  const mockChats = [
    { id: "1", title: "Chat visibility query", updatedAt: "2024-01-20" },
    { id: "2", title: "New chat", updatedAt: "2024-01-19" },
    { id: "3", title: "New chat", updatedAt: "2024-01-18" },
    { id: "4", title: "New chat", updatedAt: "2024-01-17" },
    { id: "5", title: "New chat", updatedAt: "2024-01-16" },
    { id: "6", title: "New chat", updatedAt: "2024-01-15" },
    { id: "7", title: "New chat", updatedAt: "2024-01-14" },
    { id: "8", title: "New chat", updatedAt: "2024-01-13" },
    { id: "9", title: "Building with OpenAI API", updatedAt: "2024-01-12" },
    { id: "10", title: "Create a Website", updatedAt: "2024-01-11" },
    { id: "11", title: "v0.dev Preview Technical Overview", updatedAt: "2024-01-10" },
    { id: "12", title: "New chat", updatedAt: "2024-01-09" },
    { id: "13", title: "Syntax Error Fix", updatedAt: "2024-01-08" },
    { id: "14", title: "Notepad encoding issue fix", updatedAt: "2024-01-07" },
    { id: "15", title: "Дизайн на попъл", updatedAt: "2024-01-06" },
    { id: "16", title: "Siniy suyat na SVG", updatedAt: "2024-01-05" },
    { id: "17", title: "Изтриване на стойности", updatedAt: "2024-01-04" },
  ]

  const tools = [
    { icon: Search, label: "Search chats", action: () => {} },
    { icon: Book, label: "Library", action: () => {} },
    { icon: Zap, label: "Sora", action: () => {} },
    { icon: Bot, label: "GPTs", action: () => {} },
    { icon: Code, label: "Code explainer", action: () => {} },
    { icon: Settings, label: "env maker", action: () => {} },
    { icon: Sparkles, label: "Dropshipping Expert", action: () => {} },
    { icon: MessageSquare, label: "Slide Creator", action: () => {} },
    { icon: Bot, label: "Software helper", action: () => {} },
    { icon: Sparkles, label: "Market Mastermind", action: () => {} },
    { icon: Code, label: "Website Generator", action: () => {} },
    { icon: Bot, label: "Canva", action: () => {} },
  ]

  React.useEffect(() => {
    if (isOpen && user) {
      setChats(mockChats)
    }
  }, [isOpen, user])

  if (!isOpen) return null

  return (
    <>
      {/* More white/opaque backdrop */}
      <div className="fixed inset-0 bg-white/60 z-40" onClick={onClose} />

      {/* Sidebar - Made shorter */}
      <div className="fixed left-0 top-0 h-full w-64 z-50 flex flex-col" style={{ backgroundColor: "#f9f9f9" }}>
        {/* Header - Compact */}
        <div className="flex items-center justify-between px-3 py-2">
          {/* Company Logo on the left - Using your actual logo */}
          <div className="flex items-center">
            <div className="h-6 w-6 flex items-center justify-center">
              <img src="/images/company-logo.svg" alt="Company Logo" className="h-5 w-5 object-contain" />
            </div>
          </div>
          {/* Sidebar icon on the right */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0 text-gray-600 hover:text-gray-800 hover:bg-gray-200"
          >
            <img src="/images/sidebar-icon.jpg" alt="Sidebar Toggle" className="h-4 w-4 object-contain" />
          </Button>
        </div>

        {/* Open sidebar text */}
        <div className="px-3 pb-2">
          <span className="text-xs text-gray-600">Open sidebar</span>
        </div>

        {/* New Chat Button - Compact */}
        <div className="px-3 pb-3">
          <Button
            onClick={onNewChat}
            variant="ghost"
            className="w-full justify-start text-left text-gray-700 hover:bg-gray-200 h-8 text-sm"
          >
            <Plus className="h-3 w-3 mr-2" />
            New chat
          </Button>
        </div>

        {/* Full height scroll area */}
        <ScrollArea className="flex-1">
          <div className="px-3">
            {/* Tools Section - Compact */}
            <div className="space-y-0.5 mb-4">
              {tools.map((tool, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  onClick={tool.action}
                  className="w-full justify-start text-left text-gray-700 hover:bg-gray-200 h-8 text-sm"
                >
                  <tool.icon className="h-3 w-3 mr-2" />
                  {tool.label}
                </Button>
              ))}
            </div>

            {/* Chats Section */}
            <div className="space-y-0.5">
              <h3 className="text-xs font-medium text-gray-500 mb-2 px-1">Chats</h3>
              {loading ? (
                <div className="space-y-1">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-8 bg-gray-200 rounded animate-pulse" />
                  ))}
                </div>
              ) : chats.length === 0 ? (
                <div className="text-xs text-gray-500 text-center py-4">No chats yet</div>
              ) : (
                chats.map((chat) => (
                  <Button
                    key={chat.id}
                    variant="ghost"
                    onClick={() => {
                      onSelectChat(chat.id)
                      onClose()
                    }}
                    className={`w-full justify-start text-left h-8 truncate text-sm ${
                      currentChatId === chat.id ? "bg-gray-200 text-gray-900" : "text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    <span className="truncate">{chat.title}</span>
                  </Button>
                ))
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer - Compact */}
        <div className="px-3 py-2">
          <Button
            variant="ghost"
            className="w-full justify-start text-left text-gray-700 hover:bg-gray-200 h-8 text-sm"
          >
            <Settings className="h-3 w-3 mr-2" />
            Renew Plus
          </Button>
        </div>
      </div>
    </>
  )
}
