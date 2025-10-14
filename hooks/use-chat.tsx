"use client"

import type React from "react"
import { useState, useCallback, useEffect, useRef } from "react"
import { nanoid } from "nanoid"
import type { Message } from "ai"
import { processAIResponse } from "@/lib/command-extractor"

interface ImageAttachment {
  url: string
  file?: File
}

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

interface ExtendedMessage extends Message {
  versions?: Array<{ content: string; timestamp: string }>
  currentVersion?: number
  images?: Array<{ url: string; file?: File }>
  isEdited?: boolean
}

interface UseChatOptions {
  apiKey: string
  initialInput?: string
  initialMessages?: Message[]
  chatId?: string
  onCodeGenerated?: (files: any[], projectName: string, isLive?: boolean, currentFile?: string) => void
  onMessageReceived?: (message: string) => void
}

// Generate a custom chat ID that matches our database format
function generateChatId(): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substr(2, 9)
  return `chat_${timestamp}_${randomStr}`
}

export function useChat({
  apiKey,
  initialInput = "",
  initialMessages = [],
  chatId,
  onCodeGenerated,
  onMessageReceived,
}: UseChatOptions) {
  const [input, setInput] = useState<string>(initialInput)
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [abortController, setAbortController] = useState<AbortController | null>(null)
  const [attachedImages, setAttachedImages] = useState<ImageAttachment[]>([])
  const currentChatIdRef = useRef<string>(chatId || "")
  const saveTimeoutRef = useRef<NodeJS.Timeout>()
  const abortControllerRef = useRef<AbortController | null>(null)
  const isExecutingCommandsRef = useRef(false)

  // Function to set a specific message by ID
  const setMessage = useCallback((messageId: string, updatedMessage: ExtendedMessage) => {
    setMessages((prevMessages) => prevMessages.map((msg) => (msg.id === messageId ? updatedMessage : msg)))
  }, [])

  // Add reload function to regenerate responses from a specific point
  const reload = useCallback(
    async (messagesToKeep: Message[], currentFiles: any[] = []): Promise<void> => {
      if (messagesToKeep.length === 0 || !apiKey) return

      setMessages(messagesToKeep) // Keep only the messages up to the edited point

      const lastMessage = messagesToKeep[messagesToKeep.length - 1]

      // Only trigger reload if the last message is from the user
      if (lastMessage.role !== "user") return

      setIsLoading(true)

      try {
        // Add a temporary loading message
        const loadingMessageId = nanoid()
        setMessages((prev) => [
          ...prev,
          {
            id: loadingMessageId,
            role: "assistant",
            content: "Thinking...",
          },
        ])

        // Create a new AbortController
        const controller = new AbortController()
        abortControllerRef.current = controller
        setAbortController(controller)

        // Get the current code context from the most recent generated files
        let codeContext = ""
        if (currentFiles && currentFiles.length > 0) {
          codeContext = `\n\nCurrent project files:\n${currentFiles.map((f) => `${f.path}:\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join("\n\n")}`
        } else {
          // Fallback: Get code context from the last assistant message that generated code
          for (let i = messagesToKeep.length - 1; i >= 0; i--) {
            const msg = messagesToKeep[i]
            if (msg.role === "assistant" && typeof msg.content === "string" && msg.content.includes("```")) {
              const { files } = parseCodeBlocks(msg.content)
              if (files.length > 0) {
                codeContext = `\n\nCurrent project files:\n${files.map((f) => `${f.path}:\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join("\n\n")}`
                break
              }
            }
          }
        }

        // Prepare messages for API with code context
        const apiMessages = messagesToKeep.map((msg, index) => {
          // Add code context to the last user message
          if (index === messagesToKeep.length - 1 && msg.role === "user" && codeContext) {
            return {
              role: msg.role,
              content: typeof msg.content === "string" ? msg.content + codeContext : msg.content,
            }
          }
          return {
            role: msg.role,
            content: msg.content,
          }
        })

        // Call v0 API
        const response = await fetch("https://api.v0.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "User-Agent": "v0-chat-clone/1.0",
          },
          body: JSON.stringify({
            model: "v0-1.0-md",
            messages: apiMessages,
            stream: true,
          }),
          signal: controller.signal,
        })

        if (!response.ok) {
          const errorText = await response.text()
          console.error("API Error Response:", errorText)
          throw new Error(`API error: ${response.status} - ${errorText}`)
        }

        if (!response.body) {
          throw new Error("Response body is null")
        }

        // Process the stream
        const reader = response.body.getReader()
        const decoder = new TextDecoder()

        let done = false
        let buffer = ""
        let fullContent = ""

        // Update the loading message with the streaming content
        setMessages((prev) => {
          const newMessages = [...prev]
          const loadingMessageIndex = newMessages.findIndex((m) => m.id === loadingMessageId)

          if (loadingMessageIndex !== -1) {
            newMessages[loadingMessageIndex] = {
              ...newMessages[loadingMessageIndex],
              content: "",
            }
          }
          return newMessages
        })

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

              if (data === "[DONE]") {
                break
              }

              try {
                const json = JSON.parse(data)
                const content = json.choices?.[0]?.delta?.content || ""
                fullContent += content

                if (content) {
                  setMessages((prev) => {
                    const newMessages = [...prev]
                    const loadingMessageIndex = newMessages.findIndex((m) => m.id === loadingMessageId)

                    if (loadingMessageIndex !== -1) {
                      newMessages[loadingMessageIndex] = {
                        ...newMessages[loadingMessageIndex],
                        content: (newMessages[loadingMessageIndex].content || "") + content,
                      }

                      // Extract code blocks in real-time
                      if (onCodeGenerated && typeof newMessages[loadingMessageIndex].content === "string") {
                        const { files, projectName, currentFile } = parseCodeBlocksLive(
                          newMessages[loadingMessageIndex].content,
                        )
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

        // Check if the response contains code blocks
        if (fullContent.includes("```") && onCodeGenerated) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          if (files.length > 0) {
            onCodeGenerated(files, projectName)
          }
        }

        // Notify about the message received for command detection
        if (onMessageReceived) {
          onMessageReceived(fullContent)
        }

        // Replace the loading message with the final message
        setMessages((prev) => {
          const newMessages = [...prev]
          const loadingMessageIndex = newMessages.findIndex((m) => m.id === loadingMessageId)
          if (loadingMessageIndex !== -1) {
            newMessages[loadingMessageIndex] = {
              id: loadingMessageId,
              role: "assistant",
              content: fullContent,
            }
          }
          return newMessages
        })
      } catch (error) {
        // Handle errors appropriately
        console.error("Error during reload:", error)

        // Show error message if not an abort
        if (error instanceof Error && error.name !== "AbortError") {
          setMessages((prev) => {
            const withoutLoading = prev.filter((m) => m.role !== "assistant" || m.content !== "Thinking...")
            return [
              ...withoutLoading,
              {
                id: nanoid(),
                role: "assistant",
                content: "Sorry, there was an error generating a response. Please try again.",
              },
            ]
          })
        }
      } finally {
        setIsLoading(false)
        abortControllerRef.current = null
        setAbortController(null)
      }
    },
    [apiKey, onCodeGenerated, onMessageReceived],
  )

  // Load chat history when chatId changes
  useEffect(() => {
    if (chatId && chatId !== currentChatIdRef.current) {
      currentChatIdRef.current = chatId
      loadChatHistory(chatId)
    } else if (!chatId && !currentChatIdRef.current) {
      // Create new chat if no chatId provided
      const newChatId = generateChatId()
      currentChatIdRef.current = newChatId
      setMessages([])
    }
  }, [chatId])

  // Load chat history from localStorage
  const loadChatHistory = useCallback((id: string) => {
    try {
      const chatSessions = JSON.parse(localStorage.getItem("chatSessions") || "[]") as ChatSession[]
      const session = chatSessions.find((s) => s.id === id)
      if (session) {
        setMessages(session.messages)
      } else {
        setMessages([])
      }
    } catch (error) {
      console.error("Error loading chat history:", error)
      setMessages([])
    }
  }, [])

  // Save chat session to localStorage
  const saveChatSession = useCallback((sessionMessages: ExtendedMessage[]) => {
    if (!currentChatIdRef.current || sessionMessages.length === 0) return

    // Clear any existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    // Debounce the save operation
    saveTimeoutRef.current = setTimeout(() => {
      try {
        const chatSessions = JSON.parse(localStorage.getItem("chatSessions") || "[]") as ChatSession[]
        const existingIndex = chatSessions.findIndex((s) => s.id === currentChatIdRef.current)

        // Generate title from first user message
        const firstUserMessage = sessionMessages.find((m) => m.role === "user")
        const title = firstUserMessage
          ? typeof firstUserMessage.content === "string"
            ? firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? "..." : "")
            : "New Chat"
          : "New Chat"

        const session: ChatSession = {
          id: currentChatIdRef.current,
          title,
          messages: sessionMessages.map((msg) => ({
            ...msg,
            versions: msg.versions,
            currentVersion: msg.currentVersion,
            isEdited: msg.isEdited,
          })),
          createdAt: existingIndex === -1 ? new Date().toISOString() : chatSessions[existingIndex].createdAt,
          updatedAt: new Date().toISOString(),
        }

        if (existingIndex === -1) {
          chatSessions.unshift(session)
        } else {
          chatSessions[existingIndex] = session
        }

        // Keep only last 50 chat sessions
        if (chatSessions.length > 50) {
          chatSessions.splice(50)
        }

        localStorage.setItem("chatSessions", JSON.stringify(chatSessions))

        // Dispatch custom event to notify other components
        window.dispatchEvent(new CustomEvent("chatSessionsUpdated"))
      } catch (error) {
        console.error("Error saving chat session:", error)
      }
    }, 500) // Debounce for 500ms
  }, [])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }, [])

  const attachImage = useCallback((image: ImageAttachment) => {
    setAttachedImages((prev) => [...prev, image])
  }, [])

  const removeImage = useCallback((index: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const append = useCallback(
    (message: Message) => {
      setMessages((prev) => {
        const newMessages = [...prev, message]
        // Save to localStorage after updating messages
        saveChatSession(newMessages)
        return newMessages
      })
    },
    [saveChatSession],
  )

  // Enhanced code block parsing with live file detection
  const parseCodeBlocksLive = useCallback((content: string) => {
    const files: any[] = []
    const projectNameRegex = /<CodeProject\s+id="([^"]+)">/

    let projectName = "v0-project"
    const projectMatch = content.match(projectNameRegex)
    if (projectMatch && projectMatch[1]) {
      projectName = projectMatch[1]
    }

    // Find all code blocks, including incomplete ones
    const codeBlockRegex = /```(\w+)\s+file="([^"]+)"([\s\S]*?)(?:```|$)/g
    let match
    let currentFile = null

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1]
      const filePath = match[2]
      const code = match[3]

      // Check if this is the currently active file (incomplete code block)
      const isIncomplete = !match[0].endsWith("```")
      if (isIncomplete) {
        currentFile = filePath
      }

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

  // Parse code blocks from markdown content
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

  // Function to stop ongoing generation
  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      setIsLoading(false)
    }
  }, [])

  // Add a method to set command execution status
  const setCommandExecutionStatus = useCallback((status: boolean) => {
    isExecutingCommandsRef.current = status
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!input.trim() && attachedImages.length === 0) return
      if (!apiKey) {
        alert("Please enter your v0 API key first")
        return
      }

      setIsLoading(true)

      // Create user message content
      let userContent: any

      if (attachedImages.length > 0) {
        userContent = [
          { type: "text", text: input },
          ...attachedImages.map((img) => ({
            type: "image",
            image: { url: img.url },
          })),
        ]
      } else {
        userContent = input
      }

      // Add user message to chat
      const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: userContent,
      }

      append(userMessage)
      setInput("")
      setAttachedImages([])

      // Ensure we have a chat ID before proceeding
      if (!currentChatIdRef.current) {
        const newChatId = generateChatId()
        currentChatIdRef.current = newChatId
      }

      try {
        // Prepare messages for API - include full conversation history
        const apiMessages = [...messages, userMessage].map((msg) => {
          return {
            role: msg.role,
            content: msg.content,
          }
        })

        // Create a new AbortController
        abortControllerRef.current = new AbortController()
        const signal = abortControllerRef.current.signal

        // Call v0 API with correct endpoint
        const response = await fetch("https://api.v0.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "User-Agent": "v0-chat-clone/1.0",
          },
          body: JSON.stringify({
            model: "v0-1.0-md",
            messages: apiMessages,
            stream: true,
          }),
          signal, // Add the signal to make the request abortable
        })

        if (!response.ok) {
          const errorText = await response.text()
          console.error("API Error Response:", errorText)
          throw new Error(`API error: ${response.status} - ${errorText}`)
        }

        if (!response.body) {
          throw new Error("Response body is null")
        }

        // Create a new assistant message
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "",
        }

        append(assistantMessage)

        // Process the stream
        const reader = response.body.getReader()
        const decoder = new TextDecoder()

        let done = false
        let buffer = ""
        let fullContent = ""
        let generatedFiles: any[] = []

        while (!done) {
          const { value, done: doneReading } = await reader.read()
          done = doneReading

          // Don't finish if commands are still executing
          if (done && isExecutingCommandsRef.current) {
            // Wait for commands to complete
            await new Promise((resolve) => {
              const checkInterval = setInterval(() => {
                if (!isExecutingCommandsRef.current) {
                  clearInterval(checkInterval)
                  resolve(void 0)
                }
              }, 100)
            })
          }

          if (done) break

          buffer += decoder.decode(value, { stream: true })

          const lines = buffer.split("\n")
          buffer = lines.pop() || ""

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6)

              if (data === "[DONE]") {
                break
              }

              try {
                const json = JSON.parse(data)
                const content = json.choices?.[0]?.delta?.content || ""
                fullContent += content

                if (content) {
                  setMessages((prev) => {
                    const newMessages = [...prev]
                    const lastMessage = newMessages[newMessages.length - 1]

                    if (lastMessage && lastMessage.role === "assistant") {
                      lastMessage.content =
                        typeof lastMessage.content === "string" ? lastMessage.content + content : content

                      // Extract code blocks in real-time and trigger live coding with current file detection
                      if (onCodeGenerated && typeof lastMessage.content === "string") {
                        const { files, projectName, currentFile } = parseCodeBlocksLive(lastMessage.content)
                        generatedFiles = files
                        if (files.length > 0) {
                          onCodeGenerated(files, projectName, true, currentFile) // Add currentFile parameter
                        }
                      }
                    }

                    // Save updated messages
                    saveChatSession(newMessages)
                    return newMessages
                  })
                }
              } catch (e) {
                console.error("Error parsing SSE data:", e)
              }
            }
          }
        }

        // After fullContent is updated in the streaming section, add:
        if (fullContent) {
          processAIResponse(fullContent, generatedFiles)
        }

        // Check if the response contains code blocks
        if (fullContent.includes("```") && onCodeGenerated) {
          const { files, projectName } = parseCodeBlocks(fullContent)
          if (files.length > 0) {
            onCodeGenerated(files, projectName)
          }
        }

        // Notify about the message received for command detection
        if (onMessageReceived) {
          onMessageReceived(fullContent)
        }

        // Automatically detect and execute commands with current file context
        processAIResponse(fullContent, generatedFiles)
      } catch (error) {
        // Don't show error message if the request was intentionally aborted
        if (error instanceof Error && error.name === "AbortError") {
          console.log("Generation stopped by user")
          return
        }

        console.error("Error calling v0 API:", error)

        // More detailed error message
        let errorMessage = "Sorry, there was an error processing your request."

        if (error instanceof Error) {
          if (error.message.includes("403")) {
            errorMessage =
              "Authentication failed. Please check your API key and try again. Make sure you have access to the v0 API."
          } else if (error.message.includes("429")) {
            errorMessage = "Rate limit exceeded. Please wait a moment and try again."
          } else if (error.message.includes("500")) {
            errorMessage = "Server error. Please try again in a moment."
          }
        }

        append({
          id: (Date.now() + 2).toString(),
          role: "assistant",
          content: errorMessage,
        })
      } finally {
        setIsLoading(false)
        abortControllerRef.current = null
      }
    },
    [
      input,
      messages,
      apiKey,
      attachedImages,
      append,
      onCodeGenerated,
      onMessageReceived,
      saveChatSession,
      stopGeneration,
      setCommandExecutionStatus,
    ],
  )

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [])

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
    setMessage, // Include the new setMessage function
    reload, // Include the new reload function
    parseCodeBlocks,
    parseCodeBlocksLive,
    processAIResponse,
    abortControllerRef,
    setMessages, // Include setMessages for completeness
  }
}
