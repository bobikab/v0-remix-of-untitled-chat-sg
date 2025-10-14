"use client"

import type React from "react"
import { useState, useCallback, useEffect, useRef } from "react"
import { nanoid } from "nanoid"
import type { Message } from "ai"
import { processAIResponse } from "@/lib/command-extractor"
import type { EnhancedChatMessage } from "@/lib/enhanced-chat-db"

interface ImageAttachment {
  url: string
  file?: File
}

interface ExtendedMessage extends Message {
  versions?: Array<{ content: string; timestamp: string; version_number: number }>
  currentVersion?: number
  images?: Array<{ url: string; file?: File }>
  isEdited?: boolean
  messageId?: string
  rawContent?: string
}

interface UseEnhancedChatOptions {
  initialInput?: string
  chatId?: string
  user?: any
  onCodeGenerated?: (files: any[], projectName: string, isLive?: boolean, currentFile?: string) => void
  onMessageReceived?: (message: string) => void
  onError?: (error: string) => void
  onFilesCleared?: () => void
  onVersionsUpdated?: (versions: any[], currentVersionIndex: number) => void
}

// Generate message ID
function generateMessageId(): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substr(2, 9)
  return `msg_${timestamp}_${randomStr}`
}

export function useEnhancedChat({
  initialInput = "",
  chatId,
  user,
  onCodeGenerated,
  onMessageReceived,
  onError,
  onFilesCleared,
  onVersionsUpdated,
}: UseEnhancedChatOptions) {
  const [input, setInput] = useState<string>(initialInput)
  const [messages, setMessages] = useState<EnhancedChatMessage[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [attachedImages, setAttachedImages] = useState<ImageAttachment[]>([])
  const [apiKey, setApiKey] = useState<string>("")
  const currentChatIdRef = useRef<string | null>(chatId || null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const isExecutingCommandsRef = useRef(false)

  // Fetch system API key on mount
  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        const response = await fetch("/api/system/settings")
        if (response.ok) {
          const data = await response.json()
          setApiKey(data.apiKey)
        } else {
          console.error("Failed to fetch system API key")
          onError?.("Failed to load system configuration")
        }
      } catch (error) {
        console.error("Error fetching API key:", error)
        onError?.("Failed to load system configuration")
      }
    }

    fetchApiKey()
  }, [onError])

  // Track pending saves to prevent duplicates
  const pendingSaves = useRef(new Set<string>())
  const saveTimeouts = useRef(new Map<string, NodeJS.Timeout>())

  // Track if we've already loaded history for this chat
  const loadedChats = useRef(new Set<string>())

  // Track code versions
  const [codeVersions, setCodeVersions] = useState<any[]>([])
  const [currentVersionIndex, setCurrentVersionIndex] = useState<number>(0)

  // Parse code blocks functions
  const parseCodeBlocksLive = useCallback((content: string) => {
    const files: any[] = []
    const projectNameRegex = /<CodeProject\s+id="([^"]+)">/
    let projectName = "v0-project"
    const projectMatch = content.match(projectNameRegex)
    if (projectMatch && projectMatch[1]) {
      projectName = projectMatch[1]
    }

    const codeBlockRegex = /```(\w+)\s+file="([^"]+)"([\s\S]*?)(?:```|$)/g
    let match
    let currentFile = null

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1]
      const filePath = match[2]
      const code = match[3]
      const isIncomplete = !match[0].endsWith("```")
      if (isIncomplete) currentFile = filePath

      files.push({
        name: filePath.split("/").pop() || "",
        path: filePath,
        content: code,
        language,
        isActive: isIncomplete,
      })
    }

    return { files, projectName, currentFile }
  }, [])

  const parseCodeBlocks = useCallback((content: string) => {
    const files: any[] = []
    const codeBlockRegex = /```(\w+)\s+file="([^"]+)"([\s\S]*?)```/g
    const projectNameRegex = /<CodeProject\s+id="([^"]+)">/
    let projectName = "v0-project"
    const projectMatch = content.match(projectNameRegex)
    if (projectMatch && projectMatch[1]) {
      projectName = projectMatch[1]
    }

    let match
    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1]
      const filePath = match[2]
      const code = match[3].trim()

      files.push({
        name: filePath.split("/").pop() || "",
        path: filePath,
        content: code,
        language,
      })
    }

    return { files, projectName }
  }, [])

  // Add code to versions when new code is generated
  const addCodeVersion = useCallback(
    (files: any[], projectName: string, messageId: string, userPrompt: string) => {
      if (files.length > 0) {
        setCodeVersions((prev) => {
          // Calculate the correct version number based on current array length
          const versionNumber = prev.length + 1

          const newVersion = {
            id: messageId,
            files,
            projectName,
            prompt: userPrompt,
            timestamp: new Date().toISOString(),
            versionNumber, // This will be 1, 2, 3, etc.
          }

          const updated = [...prev, newVersion]
          const newCurrentIndex = updated.length - 1
          setCurrentVersionIndex(newCurrentIndex)

          console.log(`Added code version ${versionNumber}, total versions: ${updated.length}`)

          // Notify parent component about versions update
          if (onVersionsUpdated) {
            onVersionsUpdated(updated, newCurrentIndex)
          }

          return updated
        })
      }
    },
    [onVersionsUpdated],
  )

  // Remove code versions from a specific index onwards
  const removeCodeVersionsFromIndex = useCallback(
    (fromIndex: number, messageId: string) => {
      if (fromIndex >= 0) {
        setCodeVersions((prev) => {
          const updated = prev.slice(0, fromIndex)
          const newCurrentIndex = Math.max(0, updated.length - 1)
          setCurrentVersionIndex(newCurrentIndex)

          console.log(`Removed versions from index ${fromIndex}, remaining: ${updated.length}`)

          // Show the code from the new current version, or clear if no versions left
          if (updated.length > 0 && onCodeGenerated) {
            const currentVersion = updated[newCurrentIndex]
            console.log(`Reverting to version ${currentVersion.versionNumber}:`, currentVersion.projectName)
            onCodeGenerated(currentVersion.files, currentVersion.projectName, false)
          } else if (onFilesCleared) {
            console.log("No versions remaining, clearing all code")
            onFilesCleared()
          }

          // Notify parent component about versions update
          if (onVersionsUpdated) {
            onVersionsUpdated(updated, newCurrentIndex)
          }

          // Dispatch event for other components to listen to
          if (typeof window !== "undefined") {
            // Use setTimeout to avoid setState during render
            setTimeout(() => {
              window.dispatchEvent(
                new CustomEvent("versionReverted", {
                  detail: {
                    version: updated.length > 0 ? updated[newCurrentIndex] : null,
                    files: updated.length > 0 ? updated[newCurrentIndex].files : [],
                    versionIndex: newCurrentIndex,
                    totalVersions: updated.length,
                    action: "delete",
                    deletedMessageId: messageId,
                  },
                }),
              )
            }, 0)
          }

          return updated
        })
      }
    },
    [onCodeGenerated, onFilesCleared, onVersionsUpdated],
  )

  // Load chat history from database when chatId changes and user is authenticated
  useEffect(() => {
    // Only load if user is authenticated, chatId exists, and we haven't loaded this chat yet
    if (user && chatId && chatId !== currentChatIdRef.current && !loadedChats.current.has(chatId)) {
      currentChatIdRef.current = chatId
      loadedChats.current.add(chatId)
      loadChatHistoryFromDB(chatId)
    } else if (!user) {
      // Clear messages if user is not authenticated
      setMessages([])
      setCodeVersions([])
      setCurrentVersionIndex(0)
      currentChatIdRef.current = null
      loadedChats.current.clear()
    }
  }, [chatId, user])

  // Load complete chat history from database
  const loadChatHistoryFromDB = useCallback(
    async (id: string) => {
      // Double check user authentication before making API call
      if (!user) {
        console.log("User not authenticated, skipping chat history load")
        return
      }

      try {
        console.log("Loading chat history for:", id)
        const response = await fetch(`/api/chats/enhanced?action=get_chat_history&chatId=${id}`, {
          credentials: "include",
          headers: {
            "Cache-Control": "no-cache",
          },
        })

        if (response.ok) {
          const data = await response.json()

          // Convert database messages to UI format
          const uiMessages: EnhancedChatMessage[] = data.messages.map((msg: any) => {
            // Get versions for this message
            const messageVersions = data.versions.filter((v: any) => v.message_id === msg.message_id)

            return {
              id: msg.message_id || msg.id.toString(),
              role: msg.role,
              content: msg.content,
              messageId: msg.message_id,
              rawContent: msg.raw_content,
              images: msg.images || [],
              isEdited: msg.is_edited,
              versions: messageVersions.map((v: any) => ({
                content: v.content,
                timestamp: v.created_at,
                version_number: v.version_number,
              })),
              currentVersion: msg.version_number - 1,
            }
          })

          setMessages(uiMessages)

          // Rebuild code versions from loaded messages with proper sequential numbering
          const versions: any[] = []
          let userPrompt = ""

          for (const msg of uiMessages) {
            if (msg.role === "user") {
              userPrompt = typeof msg.content === "string" ? msg.content : ""
            } else if (msg.role === "assistant" && typeof msg.content === "string" && msg.content.includes("```")) {
              const { files, projectName } = parseCodeBlocks(msg.content)
              if (files.length > 0) {
                versions.push({
                  id: msg.messageId || msg.id,
                  files,
                  projectName,
                  prompt: userPrompt,
                  timestamp: new Date().toISOString(),
                  versionNumber: versions.length + 1, // Sequential numbering: 1, 2, 3, etc.
                })
              }
            }
          }

          setCodeVersions(versions)
          const newCurrentIndex = Math.max(0, versions.length - 1)
          setCurrentVersionIndex(newCurrentIndex)

          console.log(`Loaded ${versions.length} code versions from chat history`)

          // Show the latest code version
          if (versions.length > 0 && onCodeGenerated) {
            const latestVersion = versions[newCurrentIndex]
            onCodeGenerated(latestVersion.files, latestVersion.projectName, false)
          }

          // Notify parent component about versions
          if (onVersionsUpdated) {
            onVersionsUpdated(versions, newCurrentIndex)
          }

          console.log(
            "Loaded chat history from database:",
            uiMessages.length,
            "messages,",
            versions.length,
            "code versions",
          )
        } else if (response.status === 401) {
          console.log("Unauthorized - user not logged in")
          onError?.("Please log in to access chat history")
        } else {
          console.error("Failed to load chat history:", response.status, response.statusText)
          onError?.("Failed to load chat history")
        }
      } catch (error) {
        console.error("Error loading chat history from database:", error)
        onError?.("Failed to load chat history")
      }
    },
    [user, onError, parseCodeBlocks, onCodeGenerated, onVersionsUpdated],
  )

  // Load chat history
  const loadChatHistory = useCallback(
    async (targetChatId: string) => {
      if (!targetChatId || !user) {
        console.log("Cannot load chat history: missing chatId or user not authenticated")
        return
      }

      try {
        setIsLoading(true)
        await loadChatHistoryFromDB(targetChatId)
        currentChatIdRef.current = targetChatId
      } catch (error) {
        console.error("Error loading chat history:", error)
        onError?.("Failed to load chat history")
      } finally {
        setIsLoading(false)
      }
    },
    [user, loadChatHistoryFromDB, onError],
  )

  // Save message to database (only if user is authenticated)
  const saveMessageToDB = useCallback(
    async (chatId: string, message: ExtendedMessage, contextMessages?: any[], apiRequestBody?: any) => {
      if (!user) {
        console.log("User not authenticated, skipping message save")
        return
      }

      try {
        // Save the message
        const messageResponse = await fetch("/api/chats/enhanced", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "save_message",
            chatId,
            messageId: message.messageId || message.id,
            role: message.role,
            content: typeof message.content === "string" ? message.content : JSON.stringify(message.content),
            rawContent: message.rawContent,
            files: [],
            images: message.images || [],
            metadata: {
              isEdited: message.isEdited,
              versions: message.versions,
            },
          }),
        })

        if (!messageResponse.ok) {
          console.error("Failed to save message:", messageResponse.statusText)
          return
        }

        // Save conversation context if provided (for user messages)
        if (contextMessages && apiRequestBody && message.role === "user") {
          await fetch("/api/chats/enhanced", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              action: "save_context",
              chatId,
              messageId: message.messageId || message.id,
              contextMessages,
              apiRequestBody,
            }),
          })
        }
      } catch (error) {
        console.error("Error saving message to database:", error)
      }
    },
    [user],
  )

  // Save AI response to database (only if user is authenticated)
  const saveAIResponseToDB = useCallback(
    async (
      chatId: string,
      messageId: string,
      rawResponse: string,
      structuredResponse?: any,
      responseMetadata?: any,
      processingTimeMs?: number,
    ) => {
      if (!user) {
        console.log("User not authenticated, skipping AI response save")
        return
      }

      try {
        await fetch("/api/chats/enhanced", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "save_response",
            chatId,
            messageId,
            rawResponse,
            structuredResponse,
            responseMetadata,
            processingTimeMs,
          }),
        })
      } catch (error) {
        console.error("Error saving AI response to database:", error)
      }
    },
    [user],
  )

  // Save message with deduplication (only if user is authenticated)
  const saveMessage = useCallback(
    async (
      role: "user" | "assistant" | "system",
      content: string,
      options: {
        messageId?: string
        rawContent?: string
        files?: any[]
        images?: any[]
        metadata?: any
        conversationContext?: any[]
        apiRequestBody?: any
        aiResponse?: any
        responseMetadata?: any
        processingTimeMs?: number
        parentMessageId?: string
      } = {},
    ) => {
      if (!user) {
        console.log("User not authenticated, skipping message save")
        return null
      }

      const messageKey = `${currentChatIdRef.current || "new"}_${options.messageId || Date.now()}_${role}`

      // Check if we're already saving this message
      if (pendingSaves.current.has(messageKey)) {
        console.log("Duplicate save attempt prevented:", messageKey)
        return null
      }

      // Add to pending saves
      pendingSaves.current.add(messageKey)

      // Set timeout to remove from pending saves (cleanup)
      const timeout = setTimeout(() => {
        pendingSaves.current.delete(messageKey)
        saveTimeouts.current.delete(messageKey)
      }, 10000) // 10 second timeout

      saveTimeouts.current.set(messageKey, timeout)

      try {
        const response = await fetch("/api/chats/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            chatId: currentChatIdRef.current,
            role,
            content,
            ...options,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to save message")
        }

        const data = await response.json()

        // Update current chat ID if it was created
        if (data.chatId && data.chatId !== currentChatIdRef.current) {
          currentChatIdRef.current = data.chatId
        }

        // Add message to local state if it's new
        if (data.status === "saved" && data.message) {
          setMessages((prev) => {
            // Check if message already exists
            const exists = prev.some((m) => m.message_id === data.message.message_id)
            if (exists) {
              return prev
            }
            return [...prev, data.message]
          })
        }

        return data.message
      } catch (error) {
        console.error("Error saving message:", error)
        onError?.(error instanceof Error ? error.message : "Failed to save message")
        return null
      } finally {
        // Clean up
        pendingSaves.current.delete(messageKey)
        const timeout = saveTimeouts.current.get(messageKey)
        if (timeout) {
          clearTimeout(timeout)
          saveTimeouts.current.delete(messageKey)
        }
      }
    },
    [user, onError],
  )

  // Edit message with version support (only if user is authenticated)
  const editMessage = useCallback(
    async (messageId: string, newContent: string, newVersions?: Array<{ content: string; timestamp: string }>) => {
      if (!user) {
        console.log("User not authenticated, skipping message edit")
        return null
      }

      try {
        // Update local state first for immediate UI feedback
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id === messageId || msg.messageId === messageId) {
              const updatedVersions = newVersions || [
                ...(msg.versions || [{ content: msg.content, timestamp: new Date().toISOString() }]),
                { content: newContent, timestamp: new Date().toISOString() },
              ]

              return {
                ...msg,
                content: newContent,
                isEdited: true,
                versions: updatedVersions,
                currentVersion: updatedVersions.length - 1,
              }
            }
            return msg
          }),
        )

        // Save to database
        const response = await fetch("/api/chats/enhanced", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            action: "edit_message",
            messageId,
            newContent,
            versions: newVersions,
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to edit message")
        }

        const data = await response.json()
        return data.message
      } catch (error) {
        console.error("Error editing message:", error)
        onError?.(error instanceof Error ? error.message : "Failed to edit message")
        return null
      }
    },
    [user, onError],
  )

  // Helper function to check if a message contains generated code
  const messageContainsCode = useCallback((message: EnhancedChatMessage): boolean => {
    const content = typeof message.content === "string" ? message.content : ""
    const rawContent = message.raw_content || ""
    return content.includes("```") || rawContent.includes("```")
  }, [])

  // Delete message with version management
  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!user) {
        console.log("User not authenticated, skipping message delete")
        return false
      }

      try {
        console.log("Starting deletion process for message:", messageId)

        // Find the message to delete
        const messageIndex = messages.findIndex((msg) => msg.id === messageId || msg.messageId === messageId)
        if (messageIndex === -1) {
          console.error("Message not found for deletion")
          return false
        }

        const messageToDelete = messages[messageIndex]
        console.log("Deleting message at index:", messageIndex, "role:", messageToDelete.role)

        // Determine which messages will be deleted and which code versions will be affected
        let messagesToDelete = [messageToDelete]
        const affectedCodeVersions: string[] = []

        if (messageToDelete.role === "user") {
          // When deleting a user message, delete all subsequent messages
          const subsequentMessages = messages.slice(messageIndex + 1)
          messagesToDelete = [messageToDelete, ...subsequentMessages]

          // Find all subsequent AI messages that generated code
          subsequentMessages.forEach((msg) => {
            if (msg.role === "assistant" && messageContainsCode(msg)) {
              affectedCodeVersions.push(msg.messageId || msg.id)
            }
          })
        } else if (messageToDelete.role === "assistant" && messageContainsCode(messageToDelete)) {
          // When deleting an AI message with code
          affectedCodeVersions.push(messageToDelete.messageId || messageToDelete.id)
        }

        console.log("Messages to delete:", messagesToDelete.length)
        console.log("Affected code versions:", affectedCodeVersions)

        // Delete from database first
        const messageIdsToDelete = messagesToDelete.map((msg) => msg.messageId || msg.id).filter(Boolean)

        const response = await fetch("/api/chats/enhanced", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            action: "delete_messages",
            messageIds: messageIdsToDelete,
            chatId: currentChatIdRef.current,
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to delete messages from database")
        }

        // Update local messages state
        setMessages((prev) => {
          if (messageToDelete.role === "user") {
            // Remove all messages from the deleted user message onwards
            return prev.slice(0, messageIndex)
          } else {
            // Remove only the specific assistant message
            return prev.filter((msg) => msg.id !== messageId && msg.messageId !== messageId)
          }
        })

        // Update code versions - find the index to revert to
        if (affectedCodeVersions.length > 0) {
          setCodeVersions((prevVersions) => {
            // Find the earliest affected version
            let earliestAffectedIndex = -1
            for (let i = 0; i < prevVersions.length; i++) {
              if (affectedCodeVersions.includes(prevVersions[i].id)) {
                earliestAffectedIndex = i
                break
              }
            }

            if (earliestAffectedIndex === -1) {
              console.log("No matching code versions found to remove")
              return prevVersions
            }

            console.log(`Removing code versions from index ${earliestAffectedIndex} onwards`)

            // Keep only versions before the affected ones
            const updatedVersions = prevVersions.slice(0, earliestAffectedIndex)
            const newCurrentIndex = Math.max(0, updatedVersions.length - 1)

            console.log(`New code versions count: ${updatedVersions.length}, current index: ${newCurrentIndex}`)

            // Update the current version index
            setCurrentVersionIndex(newCurrentIndex)

            // Revert to the previous code version or clear code
            if (updatedVersions.length > 0) {
              const previousVersion = updatedVersions[newCurrentIndex]
              console.log(`Reverting to previous version:`, previousVersion.versionNumber, previousVersion.projectName)

              // Update the displayed code
              if (onCodeGenerated) {
                onCodeGenerated(previousVersion.files, previousVersion.projectName, false)
              }

              // Notify parent component
              if (onVersionsUpdated) {
                onVersionsUpdated(updatedVersions, newCurrentIndex)
              }
            } else {
              console.log("No previous versions available, clearing all code")

              // Clear all code
              if (onFilesCleared) {
                onFilesCleared()
              }

              // Notify parent component
              if (onVersionsUpdated) {
                onVersionsUpdated([], 0)
              }
            }

            // Dispatch event for UI components to react
            if (typeof window !== "undefined") {
              // Use setTimeout to avoid setState during render
              setTimeout(() => {
                window.dispatchEvent(
                  new CustomEvent("versionReverted", {
                    detail: {
                      version: updatedVersions.length > 0 ? updatedVersions[newCurrentIndex] : null,
                      files: updatedVersions.length > 0 ? updatedVersions[newCurrentIndex].files : [],
                      versionIndex: newCurrentIndex,
                      totalVersions: updatedVersions.length,
                      action: "delete",
                      deletedMessageId: messageId,
                    },
                  }),
                )
              }, 0)
            }

            return updatedVersions
          })
        } else {
          console.log("No code versions affected by deletion")
        }

        console.log("Message deletion completed successfully")
        return true
      } catch (error) {
        console.error("Error deleting messages:", error)
        onError?.(error instanceof Error ? error.message : "Failed to delete messages")

        // Revert on error by reloading chat history
        if (currentChatIdRef.current) {
          console.log("Reverting on error by reloading chat history")
          loadChatHistoryFromDB(currentChatIdRef.current)
        }
        return false
      }
    },
    [
      user,
      messages,
      onError,
      loadChatHistoryFromDB,
      messageContainsCode,
      onCodeGenerated,
      onFilesCleared,
      onVersionsUpdated,
    ],
  )

  // Change message version (only if user is authenticated)
  const changeMessageVersion = useCallback(
    (messageId: string, versionIndex: number) => {
      if (!user) {
        console.log("User not authenticated, skipping version change")
        return
      }

      setMessages((prev) =>
        prev.map((msg) => {
          if ((msg.id === messageId || msg.messageId === messageId) && msg.versions) {
            const version = msg.versions[versionIndex]
            if (version) {
              return {
                ...msg,
                content: version.content,
                currentVersion: versionIndex,
              }
            }
          }
          return msg
        }),
      )
    },
    [user],
  )

  // Enhanced message append with database saving
  const append = useCallback(
    (message: ExtendedMessage, contextMessages?: any[], apiRequestBody?: any) => {
      setMessages((prev) => {
        const newMessages = [...prev, message]

        // Save to database only if user is authenticated
        if (user && currentChatIdRef.current) {
          saveMessageToDB(currentChatIdRef.current, message, contextMessages, apiRequestBody)
        }

        return newMessages
      })
    },
    [user, saveMessageToDB],
  )

  // Enhanced submit with full context saving and version tracking
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!input.trim() && attachedImages.length === 0) return
      if (!apiKey) {
        onError?.("System configuration loading... Please try again in a moment.")
        return
      }
      if (!user) {
        onError?.("Please log in to send messages")
        return
      }

      setIsLoading(true)
      const startTime = Date.now()
      const userPromptText = input // Store the user prompt for version tracking

      // Create user message
      const userMessageId = generateMessageId()
      const userMessage: ExtendedMessage = {
        id: userMessageId,
        messageId: userMessageId,
        role: "user",
        content: input,
        rawContent: input,
        images: [...attachedImages],
      }

      // Prepare API messages (full conversation context)
      const apiMessages = [...messages, userMessage].map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

      // Prepare complete API request body
      const apiRequestBody = {
        model: "v0-1.0-md",
        messages: apiMessages,
        stream: true,
      }

      // Add user message with context
      append(userMessage, apiMessages, apiRequestBody)
      setInput("")
      setAttachedImages([])

      try {
        // Create abort controller
        abortControllerRef.current = new AbortController()
        const signal = abortControllerRef.current.signal

        // Call v0 API
        const response = await fetch("https://api.v0.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "User-Agent": "v0-chat-clone/1.0",
          },
          body: JSON.stringify(apiRequestBody),
          signal,
        })

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`)
        }

        // Create assistant message
        const assistantMessageId = generateMessageId()
        const assistantMessage: ExtendedMessage = {
          id: assistantMessageId,
          messageId: assistantMessageId,
          role: "assistant",
          content: "",
          rawContent: "",
        }

        append(assistantMessage)

        // Process stream
        const reader = response.body!.getReader()
        const decoder = new TextDecoder()
        let done = false
        let buffer = ""
        let fullContent = ""
        let rawResponse = ""

        while (!done) {
          const { value, done: doneReading } = await reader.read()
          done = doneReading

          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split("\n")
          buffer = lines.pop() || ""

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6)
              rawResponse += line + "\n"

              if (data === "[DONE]") break

              try {
                const json = JSON.parse(data)
                const content = json.choices?.[0]?.delta?.content || ""
                fullContent += content

                if (content) {
                  setMessages((prev) => {
                    const newMessages = [...prev]
                    const lastMessage = newMessages[newMessages.length - 1]

                    if (lastMessage && lastMessage.role === "assistant") {
                      lastMessage.content = (lastMessage.content as string) + content
                      lastMessage.rawContent = fullContent

                      // Real-time code extraction
                      if (onCodeGenerated && typeof lastMessage.content === "string") {
                        const { files, projectName, currentFile } = parseCodeBlocksLive(lastMessage.content)
                        if (files.length > 0) {
                          onCodeGenerated(files, projectName, true, currentFile)
                        }
                      }
                    }

                    return newMessages
                  })
                }
              } catch (e) {
                console.error("Error parsing SSE data:", e)
              }
            }
          }
        }

        const processingTime = Date.now() - startTime

        // Save complete AI response to database
        if (user && currentChatIdRef.current) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          await saveAIResponseToDB(
            currentChatIdRef.current,
            assistantMessageId,
            rawResponse,
            { files, projectName, fullContent },
            { model: "v0-1.0-md", apiKey: apiKey.substring(0, 10) + "..." },
            processingTime,
          )
        }

        // Final code extraction and version tracking
        if (fullContent.includes("```") && onCodeGenerated) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          if (files.length > 0) {
            onCodeGenerated(files, projectName)
            // Add to code versions
            addCodeVersion(files, projectName, assistantMessageId, userPromptText)
          }
        }

        if (onMessageReceived) {
          onMessageReceived(fullContent)
        }

        processAIResponse(fullContent, [])
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Error calling v0 API:", error)

          const errorMessage: ExtendedMessage = {
            id: nanoid(),
            messageId: generateMessageId(),
            role: "assistant",
            content: "Sorry, there was an error processing your request.",
            rawContent: error.message,
          }
          append(errorMessage)
        }
      } finally {
        setIsLoading(false)
        abortControllerRef.current = null
      }
    },
    [
      input,
      messages,
      apiKey, // Add apiKey to dependencies
      attachedImages,
      append,
      onCodeGenerated,
      onMessageReceived,
      saveAIResponseToDB,
      user,
      onError,
      addCodeVersion,
      parseCodeBlocks,
      parseCodeBlocksLive,
    ],
  )

  // Create new chat (only if user is authenticated)
  const createNewChat = useCallback(
    async (title?: string) => {
      if (!user) {
        onError?.("Please log in to create a new chat")
        return null
      }

      try {
        const response = await fetch("/api/chats/enhanced", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            action: "create_chat",
            title,
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to create chat")
        }

        const data = await response.json()
        currentChatIdRef.current = data.chat.id
        setMessages([])
        setCodeVersions([])
        setCurrentVersionIndex(0)
        loadedChats.current.clear() // Clear loaded chats cache
        return data.chat
      } catch (error) {
        console.error("Error creating chat:", error)
        onError?.(error instanceof Error ? error.message : "Failed to create chat")
        return null
      }
    },
    [user, onError],
  )

  // Other utility functions
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }, [])

  const attachImage = useCallback((image: ImageAttachment) => {
    setAttachedImages((prev) => [...prev, image])
  }, [])

  const removeImage = useCallback((index: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      setIsLoading(false)
    }
  }, [])

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      saveTimeouts.current.forEach((timeout) => clearTimeout(timeout))
      saveTimeouts.current.clear()
      pendingSaves.current.clear()
    }
  }, [])

  // Regenerate from edit function
  const regenerateFromEdit = useCallback(
    async (newUserContent: string, messageId: string) => {
      if (!apiKey || !user) {
        onError?.("Please log in and ensure system is properly configured")
        return
      }

      setIsLoading(true)
      const startTime = Date.now()

      try {
        // Find the edited message and remove all subsequent messages
        const messageIndex = messages.findIndex((m) => m.id === messageId || m.messageId === messageId)
        if (messageIndex === -1) return

        // Keep messages up to and including the edited message
        const contextMessages = messages.slice(0, messageIndex + 1).map((msg) => ({
          role: msg.role,
          content:
            msg.role === "user" && (msg.id === messageId || msg.messageId === messageId) ? newUserContent : msg.content,
        }))

        // Remove assistant messages after the edited user message
        setMessages((prev) => {
          const updatedMessages = prev.slice(0, messageIndex + 1)
          // Update the edited message content
          if (updatedMessages[messageIndex]) {
            updatedMessages[messageIndex] = {
              ...updatedMessages[messageIndex],
              content: newUserContent,
            }
          }
          return updatedMessages
        })

        // Also remove corresponding code versions
        const subsequentMessages = messages.slice(messageIndex + 1)
        for (const msg of subsequentMessages) {
          if (msg.role === "assistant" && messageContainsCode(msg)) {
            const versionIndex = codeVersions.findIndex((v) => v.id === (msg.messageId || msg.id))
            if (versionIndex !== -1) {
              removeCodeVersionsFromIndex(versionIndex, messageId)
              break
            }
          }
        }

        const apiRequestBody = {
          model: "v0-1.0-md",
          messages: contextMessages,
          stream: true,
        }

        // Create abort controller
        abortControllerRef.current = new AbortController()
        const signal = abortControllerRef.current.signal

        // Call v0 API
        const response = await fetch("https://api.v0.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "User-Agent": "v0-chat-clone/1.0",
          },
          body: JSON.stringify(apiRequestBody),
          signal,
        })

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`)
        }

        // Create assistant message
        const assistantMessageId = generateMessageId()
        const assistantMessage: ExtendedMessage = {
          id: assistantMessageId,
          messageId: assistantMessageId,
          role: "assistant",
          content: "",
          rawContent: "",
        }

        append(assistantMessage)

        // Process stream (same logic as handleSubmit)
        const reader = response.body!.getReader()
        const decoder = new TextDecoder()
        let done = false
        let buffer = ""
        let fullContent = ""
        let rawResponse = ""

        while (!done) {
          const { value, done: doneReading } = await reader.read()
          done = doneReading

          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split("\n")
          buffer = lines.pop() || ""

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6)
              rawResponse += line + "\n"

              if (data === "[DONE]") break

              try {
                const json = JSON.parse(data)
                const content = json.choices?.[0]?.delta?.content || ""
                fullContent += content

                if (content) {
                  setMessages((prev) => {
                    const newMessages = [...prev]
                    const lastMessage = newMessages[newMessages.length - 1]

                    if (lastMessage && lastMessage.role === "assistant") {
                      lastMessage.content = (lastMessage.content as string) + content
                      lastMessage.rawContent = fullContent

                      // Real-time code extraction
                      if (onCodeGenerated && typeof lastMessage.content === "string") {
                        const { files, projectName, currentFile } = parseCodeBlocksLive(lastMessage.content)
                        if (files.length > 0) {
                          onCodeGenerated(files, projectName, true, currentFile)
                        }
                      }
                    }

                    return newMessages
                  })
                }
              } catch (e) {
                console.error("Error parsing SSE data:", e)
              }
            }
          }
        }

        const processingTime = Date.now() - startTime

        // Save complete AI response to database
        if (user && currentChatIdRef.current) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          await saveAIResponseToDB(
            currentChatIdRef.current,
            assistantMessageId,
            rawResponse,
            { files, projectName, fullContent },
            { model: "v0-1.0-md", apiKey: apiKey.substring(0, 10) + "..." },
            processingTime,
          )
        }

        // Final code extraction and version tracking
        if (fullContent.includes("```") && onCodeGenerated) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          if (files.length > 0) {
            onCodeGenerated(files, projectName)
            // Add new version for the regenerated content
            addCodeVersion(files, projectName, assistantMessageId, newUserContent)
          }
        }

        if (onMessageReceived) {
          onMessageReceived(fullContent)
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Error regenerating from edit:", error)
          const errorMessage: ExtendedMessage = {
            id: nanoid(),
            messageId: generateMessageId(),
            role: "assistant",
            content: "Sorry, there was an error processing your request.",
            rawContent: error.message,
          }
          append(errorMessage)
        }
      } finally {
        setIsLoading(false)
        abortControllerRef.current = null
      }
    },
    [
      apiKey,
      user,
      messages,
      append,
      onCodeGenerated,
      onMessageReceived,
      saveAIResponseToDB,
      parseCodeBlocks,
      parseCodeBlocksLive,
      onError,
      messageContainsCode,
      codeVersions,
      removeCodeVersionsFromIndex,
      addCodeVersion,
    ],
  )

  // Handle version changes from version control
  const handleVersionChange = useCallback(
    (versionIndex: number) => {
      if (versionIndex >= 0 && versionIndex < codeVersions.length) {
        const selectedVersion = codeVersions[versionIndex]
        setCurrentVersionIndex(versionIndex)

        // Update the code editor with the selected version's files
        if (onCodeGenerated && selectedVersion.files) {
          onCodeGenerated(selectedVersion.files, selectedVersion.projectName, false)
        }

        // Notify parent component about version change
        if (onVersionsUpdated) {
          onVersionsUpdated(codeVersions, versionIndex)
        }

        // Trigger global event for other components
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("versionChanged", {
              detail: {
                version: selectedVersion,
                files: selectedVersion.files,
                versionIndex,
              },
            }),
          )
        }
      }
    },
    [codeVersions, onCodeGenerated, onVersionsUpdated],
  )

  return {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    setInput,
    attachedImages,
    attachImage,
    removeImage,
    stopGeneration,
    currentChatId: currentChatIdRef.current,
    append,
    setMessages,
    parseCodeBlocks,
    parseCodeBlocksLive,
    loadChatHistory,
    createNewChat,
    editMessage,
    changeMessageVersion,
    regenerateFromEdit,
    handleVersionChange,
    deleteMessage,
    codeVersions,
    currentVersionIndex,
  }
}
