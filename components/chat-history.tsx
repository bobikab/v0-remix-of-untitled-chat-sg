"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Trash2, Search, Library, Code, Hammer, HelpCircle, MoreHorizontal, Zap, Circle } from "lucide-react"
import { cn } from "@/lib/utils"

interface ChatSession {
  id: string
  title: string
  user_id: number
  message_count?: number
  first_message?: string
  created_at: string
  updated_at: string
}

interface ChatHistoryProps {
  currentChatId: string
  onSelectChat: (chatId: string) => void
  onNewChat: () => void
  onCloseSidebar: () => void
  user?: { id: number; email: string; name: string } | null
}

export function ChatHistory({ currentChatId, onSelectChat, onNewChat, onCloseSidebar, user }: ChatHistoryProps) {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])
  const [loading, setLoading] = useState(false)

  // Load chat sessions from database
  const loadChatSessions = useCallback(async () => {
    if (!user) {
      setChatSessions([])
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/chats", {
        method: "GET",
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setChatSessions(data.chats || [])
      } else {
        console.error("Failed to load chats:", response.statusText)
        setChatSessions([])
      }
    } catch (error) {
      console.error("Error loading chat sessions:", error)
      setChatSessions([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    loadChatSessions()
  }, [loadChatSessions])

  // Delete a chat session
  const deleteChat = useCallback(
    async (chatId: string, e: React.MouseEvent) => {
      e.stopPropagation()

      if (!user) return

      try {
        const response = await fetch(`/api/chats/${chatId}`, {
          method: "DELETE",
          credentials: "include",
        })

        if (response.ok) {
          setChatSessions((prev) => prev.filter((s) => s.id !== chatId))

          if (chatId === currentChatId) {
            onNewChat()
          }
        } else {
          console.error("Failed to delete chat:", response.statusText)
        }
      } catch (error) {
        console.error("Error deleting chat session:", error)
      }
    },
    [currentChatId, onNewChat, user],
  )

  // Group chats by time period
  const groupChatsByTime = (sessions: ChatSession[]) => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)

    const groups = {
      today: [] as ChatSession[],
      yesterday: [] as ChatSession[],
      week: [] as ChatSession[],
      month: [] as ChatSession[],
    }

    sessions.forEach((session) => {
      const sessionDate = new Date(session.updated_at)

      if (sessionDate >= today) {
        groups.today.push(session)
      } else if (sessionDate >= yesterday) {
        groups.yesterday.push(session)
      } else if (sessionDate >= weekAgo) {
        groups.week.push(session)
      } else if (sessionDate >= monthAgo) {
        groups.month.push(session)
      }
    })

    return groups
  }

  // Mock chat data - replace with actual API calls
  const mockChats = [{ id: "chat-with-be", title: "Chat with Be", updated_at: "2024-01-20" }, ...chatSessions]

  const renderChatGroup = (title: string, chats: ChatSession[]) => {
    if (chats.length === 0) return null

    return (
      <div className="mb-4">
        <h3 className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider">{title}</h3>
        <div className="space-y-1 px-2">
          {chats.map((session) => {
            if (session.id === "chat-with-be") {
              return (
                <div
                  key={session.id}
                  className={cn(
                    "group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-100 relative",
                    currentChatId === session.id
                      ? "bg-[#f9f9f9] shadow-[2px_0_8px_-2px_rgba(0,0,0,0.1)] border-r-2 border-gray-300"
                      : "",
                  )}
                  onClick={() => (window.location.href = "/chat-with-be")}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{session.title}</p>
                  </div>
                </div>
              )
            }

            // Generate display title from first message or use stored title
            const displayTitle =
              session.title ||
              (session.first_message
                ? session.first_message.slice(0, 50) + (session.first_message.length > 50 ? "..." : "")
                : "New Chat")

            return (
              <div
                key={session.id}
                className={cn(
                  "group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-100 relative",
                  currentChatId === session.id
                    ? "bg-[#f9f9f9] shadow-[2px_0_8px_-2px_rgba(0,0,0,0.1)] border-r-2 border-gray-300"
                    : "",
                )}
                onClick={() => onSelectChat(session.id)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 truncate">{displayTitle}</p>
                  {session.message_count && <p className="text-xs text-gray-500">{session.message_count} messages</p>}
                </div>

                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-gray-400 hover:text-red-500"
                    onClick={(e) => deleteChat(session.id, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Don't show sidebar if user is not logged in
  if (!user) {
    return null
  }

  const groupedChats = groupChatsByTime(mockChats)

  return (
    <div className="w-64 flex flex-col h-full" style={{ backgroundColor: "#f9f9f9" }}>
      {/* Header with three icons and conditional shadow */}
      <div
        className={cn(
          "flex items-center justify-between p-4 relative transition-all duration-200",
          currentChatId ? "bg-[#f9f9f9]" : "bg-white border-b border-gray-200",
        )}
      >
        <div className="flex items-center space-x-3">
          {/* Sidebar toggle icon */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-600 hover:bg-gray-200">
            <img
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sidebar-icon.svg"
              alt="Toggle sidebar"
              className="h-4 w-4"
            />
          </Button>

          {/* Edit/pencil icon */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-600 hover:bg-gray-200">
            <img
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/edit-icon.svg"
              alt="Edit"
              className="h-4 w-4"
            />
          </Button>
        </div>

        {/* Logo */}
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCloseSidebar}
            className="h-8 w-8 p-0 text-gray-600 hover:bg-gray-200 transition-all duration-200"
          >
            <img
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/cc9b49b06fcd40981e16e39a543dc3be.jpg-GD7CLcz8yqErfKOyln81lzF9GXvTcm.jpeg"
              alt="Logo"
              className="h-5 w-5 rounded"
            />
          </Button>
        </div>

        {/* Active chat indicator shadow extending to the right */}
        {currentChatId && (
          <div
            className="absolute top-0 right-0 bottom-0 w-8 pointer-events-none"
            style={{
              background:
                "linear-gradient(to left, rgba(59, 130, 246, 0.15) 0%, rgba(59, 130, 246, 0.05) 50%, transparent 100%)",
              boxShadow: "inset -4px 0 8px -2px rgba(59, 130, 246, 0.2)",
            }}
          />
        )}
      </div>

      {/* New Chat Button with custom SVG */}
      <div className="px-4 mb-4">
        <Button
          onClick={onNewChat}
          variant="ghost"
          className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
        >
          <img src="/new-chat.svg" alt="New chat" width={16} height={16} className="mr-3" />
          New chat
        </Button>
      </div>

      {/* Navigation Items */}
      <div className="px-2 mb-4">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Search className="h-4 w-4 mr-3" />
            Search chats
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Library className="h-4 w-4 mr-3" />
            Library
          </Button>
        </div>
      </div>

      {/* Tool Categories */}
      <div className="px-2 mb-4">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Code className="h-4 w-4 mr-3" />
            Code explainer
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Hammer className="h-4 w-4 mr-3" />
            env maker
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Circle className="h-4 w-4 mr-3 text-blue-500 fill-current" />
            Dropshipping Expert
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Circle className="h-4 w-4 mr-3 text-orange-500 fill-current" />
            Slide Creator
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <HelpCircle className="h-4 w-4 mr-3" />
            Software helper
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Circle className="h-4 w-4 mr-3 text-blue-600 fill-current" />
            Market Mastermind
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Circle className="h-4 w-4 mr-3 text-purple-500 fill-current" />
            Website Generator
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <MoreHorizontal className="h-4 w-4 mr-3" />1 more
          </Button>
        </div>
      </div>

      {/* GPTs Section */}
      <div className="px-2 mb-4">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Zap className="h-4 w-4 mr-3" />
            GPTs
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
          >
            <Circle className="h-4 w-4 mr-3 text-gray-400 fill-current" />
            Sora
          </Button>
        </div>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="px-2">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
              </div>
            ) : (
              <>
                {renderChatGroup("Today", groupedChats.today)}
                {renderChatGroup("Yesterday", groupedChats.yesterday)}
                {renderChatGroup("Previous 7 Days", groupedChats.week)}
                {renderChatGroup("Previous 30 Days", groupedChats.month)}
                {chatSessions.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    <p className="text-sm">No chats yet</p>
                    <p className="text-xs">Start a conversation to see your chat history</p>
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Bottom section */}
      <div className="p-3 border-t border-gray-200">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-gray-700 hover:bg-gray-100 h-10 px-3 font-normal"
        >
          <Circle className="h-4 w-4 mr-3 text-gray-400 fill-current" />
          Renew Plus
        </Button>
      </div>
    </div>
  )
}
