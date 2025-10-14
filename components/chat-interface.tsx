"use client"

import type React from "react"
import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ArrowUp } from "lucide-react"
import ChatMessage from "@/components/chat-message"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChatHistory } from "@/components/chat-history"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import UploadProjectModal from "@/components/upload-project-modal"
import { Preview } from "@/components/preview"
import { CodeViewer } from "@/components/code-viewer"
import { Terminal } from "@/components/terminal"
import { useTerminal } from "@/hooks/use-terminal"
import { AccountDropdown } from "@/components/account-dropdown"
import { AuthDialog } from "@/components/auth-dialog"
import { CompanyInfoDialog } from "@/components/company-info-dialog"
import { DeployButton } from "@/components/deploy-button"
import type { Message } from "ai"
import { useEnhancedChat } from "@/hooks/use-enhanced-chat"
import { EnhancedVersionControl } from "@/components/enhanced-version-control"
import { EnvManager } from "@/components/env-manager"
import { VoiceModePage } from "@/components/voice-mode-page"
import { VoiceOnboardingFlow } from "@/components/voice-onboarding-flow"
import { OverlayChatSidebar } from "@/components/overlay-chat-sidebar"

// Update the message interface to include versions
interface ExtendedMessage extends Message {
  versions?: Array<{ content: string; timestamp: string }>
  currentVersion?: number
  images?: Array<{ url: string; file?: File }>
  isEdited?: boolean
}

export default function ChatInterface() {
  // Keep all existing state variables and hooks...
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<string>("preview")
  const [generatedFiles, setGeneratedFiles] = useState<any[]>([])
  const [projectName, setProjectName] = useState<string>("v0-project")
  const [currentChatId, setCurrentChatId] = useState<string>("")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [currentVersion, setCurrentVersion] = useState<number>(1)
  const [versions, setVersions] = useState<Array<{ id: number; name: string; files: any[] }>>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [showToolsDropdown, setShowToolsDropdown] = useState(false)
  const [showVersionDropdown, setShowVersionDropdown] = useState(false)
  const [previewRef, setPreviewRef] = useState<HTMLDivElement | null>(null)
  // const [showConsole, setShowConsole] = useState(false) // Managed by Preview component now
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false)
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(75)
  const [versionHistory, setVersionHistory] = useState<
    Array<{
      id: number
      timestamp: string
      files: any[]
      changedFiles: string[]
      messageId: string
    }>
  >([])
  const [selectedFileFromVersion, setSelectedFileFromVersion] = useState<{
    name: string
    content: string
    language: string
    path: string
  } | null>(null)
  const [currentLiveFile, setCurrentLiveFile] = useState<string | null>(null)
  const [showTerminal, setShowTerminal] = useState(false)
  const [consoleOutput, setConsoleOutput] = useState<string[]>([])
  const [isExecutingCommands, setIsExecutingCommands] = useState(false)
  const [commandsQueue, setCommandsQueue] = useState<string[]>([])
  const [user, setUser] = useState<any>(null)
  const [userSubscription, setUserSubscription] = useState<any>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [showAuthDialog, setShowAuthDialog] = useState(false)
  const [showCompanyInfoDialog, setShowCompanyInfoDialog] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [headerVersionIndex, setHeaderVersionIndex] = useState(0)
  const [headerVersions, setHeaderVersions] = useState<any[]>([])
  const [codeVersions, setCodeVersions] = useState<any[]>([])
  const [currentVersionIndex, setCurrentVersionIndex] = useState<number>(0)
  const [showVoiceModePage, setShowVoiceModePage] = useState(false)
  const [showVoiceOnboarding, setShowVoiceOnboarding] = useState(false)
  const [hasCompletedVoiceOnboarding, setHasCompletedVoiceOnboarding] = useState(false)
  const [showOverlaySidebar, setShowOverlaySidebar] = useState(false)

  const { detectAndExecuteCommands: detectAndExecuteCommandsHook } = useTerminal()

  const detectAndExecuteCommands = useCallback((text: string, files: any[] = []) => {
    if (typeof window !== "undefined" && (window as any).terminalDetectCommands) {
      return (window as any).terminalDetectCommands(text, files)
    }
    return false
  }, [])

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    setInput,
    attachedImages,
    attachImage,
    removeImage,
    currentChatId: chatId,
    append,
    stopGeneration,
    setMessages,
    parseCodeBlocks,
    parseCodeBlocksLive,
    loadChatHistory,
    createNewChat,
    editMessage,
    changeMessageVersion,
    regenerateFromEdit,
    deleteMessage,
  } = useEnhancedChat({
    chatId: currentChatId,
    user,
    onCodeGenerated: useCallback(
      (files: any[], name: string, isLive = false, currentFile?: string) => {
        setGeneratedFiles((prevFiles) => {
          const updatedFiles = [...prevFiles]

          files.forEach((newFile) => {
            const existingIndex = updatedFiles.findIndex((f) => f.path === newFile.path)
            if (existingIndex >= 0) {
              updatedFiles[existingIndex] = newFile
            } else {
              updatedFiles.push(newFile)
            }
          })

          return updatedFiles
        })

        if (name) setProjectName(name)

        if (!isLive) {
          const newVersion = {
            id: currentVersion + 1,
            name: `Version ${currentVersion + 1}`,
            files,
          }
          setVersions((prev) => [...prev, newVersion])
          setCurrentVersion(newVersion.id)
        }

        if (isLive && currentFile) {
          setCurrentLiveFile(currentFile)
        } else if (!isLive) {
          setCurrentLiveFile(null)
        }

        setActiveTab("code")
      },
      [currentVersion],
    ),
    onMessageReceived: useCallback(
      (message: string) => {
        const hasCommands = detectAndExecuteCommands(message, generatedFiles)
        if (hasCommands) {
          setIsExecutingCommands(true)
        }
      },
      [detectAndExecuteCommands, generatedFiles],
    ),
    onError: useCallback((error: string) => {
      console.error("Enhanced chat error:", error)
    }, []),
    onFilesCleared: useCallback(() => {
      console.log("UI: Files cleared, resetting all version state")
      setGeneratedFiles([])
      setVersions([])
      setCurrentVersion(1)
      setVersionHistory([])
      setHeaderVersions([])
      setHeaderVersionIndex(0)
    }, []),
    onVersionsUpdated: useCallback((versions: any[], currentIndex: number) => {
      console.log("UI: Versions updated from hook:", versions.length, "current index:", currentIndex)
      // Update header versions to match the hook's version state
      const updatedHeaderVersions = versions.map((version, index) => ({
        id: version.id,
        timestamp: version.timestamp,
        files: version.files,
        changedFiles: version.files?.map((f: any) => f.path) || [],
        messageId: version.id,
        content: `Generated ${version.files?.length || 0} files`,
        isOriginal: index === 0,
        versionNumber: index + 1,
      }))

      setHeaderVersions(updatedHeaderVersions)
      setHeaderVersionIndex(currentIndex)
    }, []),
  })

  const fetchUserSubscription = useCallback(async () => {
    if (!user) return

    try {
      const response = await fetch("/api/user/subscription")
      if (response.ok) {
        const data = await response.json()
        setUserSubscription(data.subscription)
      }
    } catch (error) {
      console.error("Error fetching subscription:", error)
    }
  }, [user])

  // Check if user has completed voice onboarding
  useEffect(() => {
    if (user) {
      const completed = localStorage.getItem(`voice_onboarding_completed_${user.id}`)
      setHasCompletedVoiceOnboarding(completed === "true")
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchUserSubscription()
    }
  }, [user, fetchUserSubscription])

  // All existing useEffect and handler functions remain the same...
  // [Previous code for useEffect, handlers, etc. remains unchanged]

  // Scroll to bottom when messages change
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  useEffect(() => {
    // Generate initial chat ID if none exists
    if (!currentChatId) {
      const newChatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      setCurrentChatId(newChatId)
    }
  }, [currentChatId])

  useEffect(() => {
    const handleStopGeneration = () => {
      if (isLoading) {
        stopGeneration()
      }
    }

    window.addEventListener("stopGeneration", handleStopGeneration)
    return () => {
      window.removeEventListener("stopGeneration", handleStopGeneration)
    }
  }, [isLoading, stopGeneration])

  const handleImageClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (event) => {
          if (event.target?.result) {
            attachImage({
              url: event.target.result as string,
              file,
            })
          }
        }
        reader.readAsDataURL(file)
      }
    },
    [attachImage],
  )

  const sendLatestCodeToAI = useCallback(() => {
    if (generatedFiles.length > 0) {
      const fileContext = generatedFiles.map((file) => ({
        path: file.path,
        content: file.content.substring(0, 1000),
        language: file.language || getLanguageFromPath(file.path),
      }))
      localStorage.setItem("codeContext", JSON.stringify(fileContext))
    }
  }, [generatedFiles])

  const handleFormSubmit = useCallback(
    (e?: React.FormEvent) => {
      // Make event optional
      if (e) e.preventDefault()

      if (!user && input.trim()) {
        setShowAuthDialog(true)
        return
      }

      const contextualInput = input
      if (generatedFiles.length > 0 && input.trim()) {
        const codeContext = `\n\nCurrent project files:\n${generatedFiles.map((f) => `${f.path}:\n\`\`\`${f.language}\n${f.content.substring(0, 500)}${f.content.length > 500 ? "..." : ""}\n\`\`\``).join("\n\n")}`

        // Use a temporary variable for handleSubmit to avoid stale closure with input
        const currentInputForSubmit = input
        setInput(contextualInput) // This updates the input state

        setTimeout(() => {
          // Pass the event if it exists, otherwise call handleSubmit without it
          // Also, ensure handleSubmit uses the most up-to-date input
          const submitEvent =
            e || (new Event("submit", { bubbles: true, cancelable: true }) as unknown as React.FormEvent)
          handleSubmit(submitEvent, {
            options: {
              body: {
                // Ensure the most recent input is sent
                messages: [...messages, { role: "user", content: currentInputForSubmit, id: Date.now().toString() }],
              },
            },
          })
          // setInput(originalInput) // Resetting input might be desired or not, depending on UX
        }, 0)
      } else {
        sendLatestCodeToAI()
        const submitEvent =
          e || (new Event("submit", { bubbles: true, cancelable: true }) as unknown as React.FormEvent)
        handleSubmit(submitEvent)
      }
    },
    [handleSubmit, sendLatestCodeToAI, user, input, generatedFiles, setInput, messages], // Added setInput and messages
  )

  const handleSelectChat = useCallback(
    async (chatId: string) => {
      if (!user) {
        console.log("User not authenticated, cannot select chat")
        return
      }

      console.log("Selecting chat:", chatId, "for user:", user.id)
      setCurrentChatId(chatId)

      try {
        await loadChatHistory(chatId)
        setSidebarOpen(true)
      } catch (error) {
        console.error("Failed to select chat:", error)
        setSidebarOpen(true)
      }
    },
    [user, loadChatHistory],
  )

  const handleNewChat = useCallback(async () => {
    if (!user) {
      setShowAuthDialog(true)
      return
    }

    const newChat = await createNewChat("New Chat")
    if (newChat) {
      setCurrentChatId(newChat.id)
      setGeneratedFiles([])
      setVersions([])
      setCurrentVersion(1)
      setSidebarOpen(false)
    }
  }, [user, createNewChat])

  const handleVersionSelect = useCallback(
    (versionId: number) => {
      const version = versions.find((v) => v.id === versionId)
      if (version) {
        setGeneratedFiles(version.files)
        setCurrentVersion(versionId)
      }
      setShowVersionDropdown(false)
    },
    [versions],
  )

  const handleDownload = useCallback(() => {
    if (!generatedFiles.length) return

    import("jszip").then((JSZip) => {
      const { default: JSZipModule } = JSZip

      const zip = new JSZipModule()

      generatedFiles.forEach((file) => {
        const filePath = file.path
        zip.file(filePath, file.content)
      })

      zip.generateAsync({ type: "blob" }).then((content) => {
        const url = URL.createObjectURL(content)
        const a = document.createElement("a")
        a.href = url
        a.download = `${projectName || "v0-project"}.zip`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      })
    })
  }, [generatedFiles, projectName])

  const handleCodeExtracted = useCallback(
    (
      files: Array<{ name: string; content: string; language: string; path: string }>,
      messageId: string,
      isLive = false,
    ) => {
      setGeneratedFiles((prevFiles) => {
        const updatedFiles = [...prevFiles]

        files.forEach((newFile) => {
          const existingIndex = updatedFiles.findIndex((f) => f.path === newFile.path)
          if (existingIndex >= 0) {
            updatedFiles[existingIndex] = newFile
          } else {
            updatedFiles.push(newFile)
          }
        })

        return updatedFiles
      })

      if (!isLive) {
        const newHeaderVersion = {
          id: messageId,
          timestamp: new Date().toISOString(),
          files: [...files],
          changedFiles: files.map((f) => f.path),
          messageId,
          content: `Generated ${files.length} files`,
          isOriginal: headerVersions.length === 0,
          versionNumber: headerVersions.length + 1,
        }

        setHeaderVersions((prev) => [...prev, newHeaderVersion])
        setHeaderVersionIndex(headerVersions.length) // Set to the new version index

        setVersionHistory((prev) => {
          const newVersion = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            files: [...files],
            changedFiles: files.map((f) => f.path),
            messageId,
            versionNumber: prev.length + 1,
          }
          return [...prev, newVersion]
        })

        setCurrentVersion((prev) => prev + 1)

        console.log(`Created new code version ${headerVersions.length + 1} for message:`, messageId)
      }

      setActiveTab("code")
    },
    [headerVersions.length],
  )

  const handleTextareaInput = useCallback((e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement
    target.style.height = "auto"
    target.style.height = `${Math.min(target.scrollHeight, 200)}px`
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showToolsDropdown) {
        setShowToolsDropdown(false)
      }
      if (showVersionDropdown) {
        setShowVersionDropdown(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showToolsDropdown, showVersionDropdown])

  const handleRestoreVersion = useCallback(
    (versionId: number) => {
      const version = versionHistory.find((v) => v.id === versionId)
      if (version) {
        setGeneratedFiles(version.files)
        setCurrentVersion(versionId)
        setActiveTab("code")
      }
    },
    [versionHistory],
  )

  const handleViewVersion = useCallback(
    (versionId: number) => {
      const version = versionHistory.find((v) => v.id === versionId)
      if (version) {
        setGeneratedFiles(version.files)
        setCurrentVersion(versionId)
        setActiveTab("code")
      }
    },
    [versionHistory],
  )

  const handleFileSelectFromVersion = useCallback(
    (file: { name: string; content: string; language: string; path: string }) => {
      setSelectedFileFromVersion(file)
      setActiveTab("code")
    },
    [],
  )

  const handleEditMessage = useCallback(
    (messageId: string, newContent: string, newVersions?: Array<{ content: string; timestamp: string }>) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }
      editMessage(messageId, newContent, newVersions)
    },
    [user, editMessage],
  )

  const handleVersionChange = useCallback(
    (messageId: string, versionIndex: number) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }
      changeMessageVersion(messageId, versionIndex)
    },
    [user, changeMessageVersion],
  )

  const handleQuickAction = useCallback(
    (prompt: string) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }
      setInput(prompt)
      setTimeout(() => {
        // const event = new Event("submit", { bubbles: true, cancelable: true }) as unknown as React.FormEvent
        // handleFormSubmit(event)
        handleFormSubmit() // Call directly
      }, 100)
    },
    [user, setInput, handleFormSubmit],
  )

  const handleUploadProjectOption = useCallback(
    (option: "existing" | "new") => {
      if (option === "existing") {
        handleQuickAction("I want to upload my existing project files so you can help me modify and improve them")
      } else {
        handleQuickAction("I want to start a new project from scratch. Help me build it step by step")
      }
    },
    [handleQuickAction],
  )

  const handleStartChatWithProject = useCallback(
    async (selectedFiles: any[], projectName: string) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }

      try {
        console.log("Starting chat with project:", projectName, "files:", selectedFiles.length)

        setGeneratedFiles(selectedFiles)
        setProjectName(projectName.replace(/\.(zip|rar|7z|tar|gz)$/i, ""))

        const userMessage = {
          id: Date.now().toString(),
          role: "user" as const,
          content: `I've uploaded my project "${projectName.replace(/\.(zip|rar|7z|tar|gz)$/i, "")}" with ${selectedFiles.length} files. Please help me work with this codebase.`,
        }

        const assistantMessage = {
          id: (Date.now() + 1).toString(),
          role: "assistant" as const,
          content: `I've successfully imported your project **${projectName.replace(/\.(zip|rar|7z|tar|gz)$/i, "")}** with ${selectedFiles.length} files. Here's what I found:

\`\`\`typescript file="project-structure.md"
# Project Structure

${selectedFiles.map((file) => `- ${file.path} (${file.language || getLanguageFromPath(file.path)})`).join("\n")}

Total files: ${selectedFiles.length}
\`\`\`

Your project is now ready! You can:
- Ask me questions about your code
- Request modifications or improvements  
- Add new features
- Debug issues
- Refactor existing code

What would you like to work on first?`,
        }

        append(userMessage)

        setTimeout(() => {
          append(assistantMessage)

          setTimeout(() => {
            handleCodeExtracted(selectedFiles, assistantMessage.id)
          }, 100)
        }, 100)

        setActiveTab("code")
        setIsUploadModalOpen(false)
      } catch (error) {
        console.error("Error processing uploaded project:", error)
        alert("Error processing the uploaded project. Please try again.")
      }
    },
    [user, append, setGeneratedFiles, setProjectName, setActiveTab, handleCodeExtracted],
  )

  const getLanguageFromPath = (path: string): string => {
    const ext = path.split(".").pop()?.toLowerCase()
    switch (ext) {
      case "tsx":
      case "jsx":
        return "typescriptreact"
      case "ts":
        return "typescript"
      case "js":
        return "javascript"
      case "css":
        return "css"
      case "html":
        return "html"
      case "json":
        return "json"
      case "md":
        return "markdown"
      case "yml":
      case "yaml":
        return "yaml"
      default:
        return "text"
    }
  }

  // Enhanced authentication check with better cookie handling
  useEffect(() => {
    const checkAuth = async () => {
      try {
        function getCookie(name: string) {
          const value = `; ${document.cookie}`
          const parts = value.split(`; ${name}=`)
          if (parts.length === 2) return parts.pop()?.split(";").shift()
          return null
        }

        const userId = getCookie("user_id")
        const userEmail = getCookie("user_email")
        const userName = getCookie("user_name")

        console.log("Auth check - cookies:", { userId, userEmail, userName })

        if (userId && userEmail && userId.trim() !== "" && userEmail.trim() !== "") {
          setUser({
            id: userId,
            email: userEmail,
            name: userName || userEmail.split("@")[0],
          })
          setAuthLoading(false)
          return
        }

        try {
          const response = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "include",
            headers: {
              "Cache-Control": "no-cache",
            },
          })

          if (response.ok) {
            const userData = await response.json()
            console.log("Server auth check successful:", userData)
            setUser(userData)
          } else {
            console.log("Server auth check failed")
            setUser(null)
          }
        } catch (error) {
          console.error("Auth check error:", error)
          setUser(null)
        }
      } catch (error) {
        console.error("Client auth check error:", error)
        setUser(null)
      }

      setAuthLoading(false)
    }

    checkAuth()

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "user_logged_in") {
        checkAuth()
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [showAuthDialog])

  useEffect(() => {
    if (!user) {
      setSidebarOpen(false)
    }
  }, [user])

  const currentChatIdRef = useRef(currentChatId)

  useEffect(() => {
    currentChatIdRef.current = currentChatId
  }, [currentChatId])

  const handleTerminalFileSystemUpdate = useCallback((newFiles: any[]) => {
    setGeneratedFiles((prevFiles) => {
      const updatedFiles = [...prevFiles]

      newFiles.forEach((newFile) => {
        const existingIndex = updatedFiles.findIndex((f) => f.path === newFile.path)
        if (existingIndex >= 0) {
          updatedFiles[existingIndex] = newFile
        } else {
          updatedFiles.push(newFile)
        }
      })

      return updatedFiles
    })

    setActiveTab("code")
  }, [])

  const handleTerminalOutput = useCallback((output: string) => {
    setConsoleOutput((prev) => [...prev.slice(-99), output])
  }, [])

  const handleCommandExecutionComplete = useCallback(() => {
    setIsExecutingCommands(false)
    setCommandsQueue([])
  }, [])

  const handleRegenerateFromEdit = useCallback(
    (newContent: string, messageId: string) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }
      setIsRegenerating(true)
      regenerateFromEdit(newContent, messageId).finally(() => {
        setIsRegenerating(false)
      })
    },
    [user, regenerateFromEdit],
  )

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      if (!user) {
        setShowAuthDialog(true)
        return
      }

      console.log("UI: Handling delete for message:", messageId)
      console.log("UI: Current generated files count:", generatedFiles.length)
      console.log("UI: Current header versions count:", headerVersions.length)

      deleteMessage(messageId).then((success) => {
        if (success) {
          console.log("UI: Message deleted successfully from database")
        } else {
          console.error("UI: Failed to delete message")
        }
      })
    },
    [user, deleteMessage],
  )

  // Enhanced version revert effect to properly handle version number decreases
  useEffect(() => {
    const handleVersionRevert = (event: CustomEvent) => {
      const { version, files, action, deletedMessageId, versionIndex, totalVersions } = event.detail
      console.log("UI: Version reverted event received:", {
        action,
        deletedMessageId,
        versionAvailable: !!version,
        filesCount: files?.length || 0,
        versionIndex,
        totalVersions,
      })

      // Use setTimeout to avoid setState during render
      setTimeout(() => {
        if (files && files.length > 0) {
          console.log("UI: Setting generated files to:", files.length, "files")
          setGeneratedFiles(files)

          // Update header versions to reflect the new state after deletion
          setHeaderVersions((prev) => {
            if (action === "delete" && deletedMessageId) {
              // Remove versions that were generated by or after the deleted message
              const filteredVersions = prev.filter((v) => v.messageId !== deletedMessageId)
              console.log("UI: Updated header versions count:", filteredVersions.length)

              // Renumber the versions to be sequential
              const renumberedVersions = filteredVersions.map((v, index) => ({
                ...v,
                versionNumber: index + 1,
              }))

              // Update the header version index to the last available version
              const newIndex = Math.max(0, renumberedVersions.length - 1)
              setHeaderVersionIndex(newIndex)

              return renumberedVersions
            }
            return prev
          })

          // Ensure we're on the code tab to show the reverted code
          if (activeTab !== "code") {
            console.log("UI: Switching to code tab to show reverted code")
            setActiveTab("code")
          }
        } else {
          console.log("UI: No files available, clearing generated files and switching to preview")
          setGeneratedFiles([])
          setHeaderVersions([])
          setHeaderVersionIndex(0)

          // Switch to preview tab when no code is available
          if (activeTab === "code") {
            console.log("UI: Switching to preview tab as no code is available")
            setActiveTab("preview")
          }
        }
      }, 0)
    }

    window.addEventListener("versionReverted", handleVersionRevert as EventListener)

    return () => {
      window.removeEventListener("versionReverted", handleVersionRevert as EventListener)
    }
  }, [activeTab])

  const handleRequestFix = useCallback(
    (fixMessage: string) => {
      console.log("handleRequestFix called with:", fixMessage)
      setInput(fixMessage)

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus()
          textareaRef.current.setSelectionRange(fixMessage.length, fixMessage.length)
          textareaRef.current.style.height = "auto"
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
          textareaRef.current.scrollIntoView({ behavior: "smooth", block: "center" })
          console.log("Fix message set in textarea:", textareaRef.current.value)

          // Automatically submit the form
          handleFormSubmit()
          console.log("Form submitted automatically for AI fix.")
        } else {
          console.error("textareaRef.current is null")
        }
      }, 100)
    },
    [setInput, handleFormSubmit], // Added handleFormSubmit
  )

  const handleVoiceControlClick = useCallback(() => {
    if (!user) {
      setShowVoiceModePage(true)
    } else {
      // Check if user has completed onboarding
      if (!hasCompletedVoiceOnboarding) {
        setShowVoiceOnboarding(true)
      } else {
        // Show voice interface directly
        console.log("Voice control activated for logged-in user")
      }
    }
  }, [user, hasCompletedVoiceOnboarding])

  const handleVoiceOnboardingComplete = useCallback(() => {
    if (user) {
      localStorage.setItem(`voice_onboarding_completed_${user.id}`, "true")
      setHasCompletedVoiceOnboarding(true)
    }
    setShowVoiceOnboarding(false)
    // Here you could show the actual voice interface
    console.log("Voice onboarding completed, showing voice interface")
  }, [user])

  const handleRequestDeploymentAiFix = useCallback(
    (prompt: string) => {
      setInput(prompt)
      // Ensure textarea has focus and value is updated before submitting
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus()
          // Adjust height in case prompt is long
          const target = textareaRef.current
          target.style.height = "auto"
          target.style.height = `${Math.min(target.scrollHeight, 200)}px`
        }
        handleFormSubmit() // Submit the form with the new prompt
      }, 100) // Small delay to allow state update and UI changes
    },
    [setInput, handleFormSubmit],
  )

  // If showing voice mode page, render it instead of the main interface
  if (showVoiceModePage) {
    return (
      <VoiceModePage
        onBack={() => setShowVoiceModePage(false)}
        onLoginClick={() => {
          setShowVoiceModePage(false)
          window.location.href = "/login"
        }}
      />
    )
  }

  // If showing voice onboarding, render it instead of the main interface
  if (showVoiceOnboarding) {
    return (
      <VoiceOnboardingFlow onComplete={handleVoiceOnboardingComplete} onClose={() => setShowVoiceOnboarding(false)} />
    )
  }

  // Rest of the component JSX remains the same, but update the EnhancedVersionControl props
  return (
    <div className="h-screen w-screen flex flex-col bg-white">
      {/* All existing JSX content remains the same until the EnhancedVersionControl component */}

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat History Sidebar */}
        <div
          className={`transition-all duration-300 ease-in-out overflow-hidden ${sidebarOpen ? "w-64" : "w-0"}`}
          style={{
            transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
          }}
        >
          {sidebarOpen && (
            <ChatHistory
              currentChatId={currentChatId}
              onSelectChat={handleSelectChat}
              onNewChat={handleNewChat}
              onCloseSidebar={() => setSidebarOpen(false)}
              user={user}
            />
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {messages.length === 0 ? (
            /* Homepage content - keeping existing JSX */
            <>
              <div className="h-14 flex items-center px-4 flex-shrink-0 bg-white">
                {/* Left Side - Logo Area */}
                <div className="flex items-center space-x-3 flex-1">
                  {!sidebarOpen && user && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSidebarOpen(true)}
                      className="text-gray-600 hover:text-gray-900 p-1"
                    >
                      <img
                        src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/cc9b49b06fcd40981e16e39a543dc3be.jpg-VMrpFkhKcY2h5MnzXpaSW1sfa2Q6BQ.jpeg"
                        alt="Toggle sidebar"
                        className="h-5 w-5"
                      />
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleNewChat}
                    className="text-gray-600 hover:text-gray-900 p-1"
                    title="New chat"
                  >
                    <img
                      src="https://blobs.vusercontent.net/blob/pencil-chat-WmDXFnyZGJ4jwhJDbgAOYkl5r3QvlJ.svg"
                      alt="New chat"
                      className="h-5 w-5"
                    />
                  </Button>

                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCompanyInfoDialog(!showCompanyInfoDialog)}
                      className="flex items-center space-x-2 hover:bg-gray-50 rounded-lg p-2"
                    >
                      <img
                        src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Untitled%20design%20%281%29-ssriRkGzKiMXT0XdKlkEcR7txfnVn5.svg"
                        alt="Logo"
                        className="h-8 w-auto"
                      />
                    </Button>

                    <CompanyInfoDialog
                      isOpen={showCompanyInfoDialog}
                      onClose={() => setShowCompanyInfoDialog(false)}
                      onLoginClick={() => {
                        window.location.href = "/login"
                      }}
                      onSignupClick={() => {
                        window.location.href = "/signup"
                      }}
                    />
                  </div>
                </div>

                {/* Center - Get Plus Button - Only show for free users */}
                {(!userSubscription || userSubscription.is_free) && (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-white text-purple-600 border border-purple-200 hover:bg-purple-50 hover:border-purple-300 px-4 py-2 rounded-full font-medium text-sm h-9 flex items-center space-x-2 shadow-sm transition-all duration-200"
                      onClick={() => (window.location.href = "/pricing")}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                        <path
                          d="M12 2L15.09 8.26L22 9L17 14L18.18 21L12 17.77L5.82 21L7 14L2 9L8.91 8.26L12 2Z"
                          fill="currentColor"
                        />
                      </svg>
                      <span>Get Plus</span>
                    </Button>
                  </div>
                )}

                {/* Right Side - Controls */}
                <div className="flex items-center space-x-3 flex-1 justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-600 hover:text-gray-900 p-2"
                    title="Turn on temporary chat"
                  >
                    <img
                      src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-TQrzEmUaDxIkhW1Iuczu5QDfuy4eaV.png"
                      alt="Temporary chat"
                      className="h-5 w-5"
                    />
                  </Button>

                  {authLoading ? (
                    <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                  ) : user ? (
                    <AccountDropdown user={user} />
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="default"
                        size="sm"
                        className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-full font-medium text-sm h-9"
                        onClick={() => (window.location.href = "/login")}
                      >
                        Log in
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-full font-medium text-sm h-9 bg-transparent"
                        onClick={() => (window.location.href = "/signup")}
                      >
                        Sign up
                      </Button>
                    </div>
                  )}

                  <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900 p-2" title="Help">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none" />
                      <path
                        d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                      <path
                        d="M12 17h.01"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    </svg>
                  </Button>
                </div>
              </div>

              {/* ChatGPT-style Home Page when no messages */}
              <div
                className="w-full flex flex-col px-4 overflow-auto bg-white"
                style={{ minHeight: "85vh", backgroundColor: "#ffffff" }}
              >
                <div className="w-full max-w-4xl mx-auto flex flex-col h-full">
                  {/* Main Heading */}
                  <div className="flex-[0.3] flex items-end justify-center">
                    <div className="text-center">
                      <h2
                        className="text-3xl font-normal text-gray-900 font-sans -mt-1"
                        style={{
                          fontFamily:
                            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        }}
                      >
                        What can I help with?
                      </h2>
                    </div>
                  </div>

                  {/* Input Area */}
                  <div className="flex-[0.7] flex items-start justify-center pt-4">
                    <div className="w-full max-w-3xl">
                      {attachedImages.length > 0 && (
                        <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
                          {attachedImages.map((img, index) => (
                            <div key={index} className="relative flex-shrink-0">
                              <img
                                src={img.url || "/placeholder.svg"}
                                alt="Attached"
                                className="h-20 w-20 object-cover rounded-lg border"
                              />
                              <button
                                onClick={() => removeImage(index)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={isExecutingCommands ? (e) => e.preventDefault() : handleFormSubmit}
                        className="relative"
                      >
                        <div className="chat-input-corners" onFocus={(e) => e.preventDefault()}>
                          <div
                            className="relative bg-white rounded-[2rem] border border-[#d1d5db] shadow-sm p-4"
                            style={{ backgroundColor: "#ffffff" }}
                          >
                            <div className="-mb-4">
                              <Textarea
                                ref={textareaRef}
                                value={input}
                                onChange={handleInputChange}
                                onInput={handleTextareaInput}
                                placeholder="Ask anything"
                                className="w-full min-h-[50px] max-h-[100px] resize-none border-0 bg-transparent text-2xl text-gray-900 placeholder:text-gray-500 focus:text-gray-900 focus:bg-transparent focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:shadow-none p-0"
                                style={{ boxShadow: "none !important" }}
                                rows={2}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault()
                                    handleFormSubmit(e)
                                  }
                                }}
                              />
                            </div>

                            {/* Input controls for different user states */}
                            {!user ? (
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={handleImageClick}
                                    className="h-8 px-3 text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                      <path
                                        d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                    <span className="text-sm font-normal">Attach</span>
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 px-3 text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                      <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
                                      <path
                                        d="m21 21-4.35-4.35"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                    <span className="text-sm font-normal">Search</span>
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 px-3 text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                                      <path
                                        d="M12 1v6m0 6v6"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                      <path
                                        d="m21 12-6 0m-6 0-6 0"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                    <span className="text-sm font-normal">Reason</span>
                                  </Button>
                                </div>

                                <div className="flex items-center">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={handleVoiceControlClick}
                                    className="h-8 px-3 text-gray-700 hover:text-gray-800 hover:bg-gray-100 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                                      <path
                                        d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                      />
                                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="currentColor" strokeWidth="2" />
                                      <line x1="12" y1="19" x2="12" y2="23" stroke="currentColor" strokeWidth="2" />
                                      <line x1="8" y1="23" x2="16" y2="23" stroke="currentColor" strokeWidth="2" />
                                    </svg>
                                    <span className="text-sm font-normal">Voice</span>
                                  </Button>
                                </div>

                                <input
                                  type="file"
                                  ref={fileInputRef}
                                  onChange={handleFileChange}
                                  accept="image/*"
                                  className="hidden"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-1.5">
                                  <div className="h-10 w-10 flex items-center justify-center">
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      className="h-6 w-6 text-gray-600"
                                    >
                                      <path
                                        d="M12 5v14M5 12h14"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  </div>

                                  <div className="relative">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setShowToolsDropdown(!showToolsDropdown)}
                                      className="h-8 px-3 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-full flex items-center space-x-1"
                                    >
                                      <img
                                        src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/images%20%283%29-LSFWCKYGZBVNHxwac5Wi4Z2dburS4J.png"
                                        alt="Tools"
                                        className="h-4 w-4"
                                      />
                                      <span className="text-sm font-medium">Tools</span>
                                    </Button>

                                    {showToolsDropdown && (
                                      <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                        <div className="py-1">
                                          <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                            <span>🎨</span>
                                            <span>Create an image</span>
                                          </button>
                                          <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                            <span>🔍</span>
                                            <span>Search the web</span>
                                          </button>
                                          <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                            <span>💻</span>
                                            <span>Write or code</span>
                                          </button>
                                          <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                            <span>🔬</span>
                                            <span>Run deep research</span>
                                          </button>
                                          <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                            <span>🤔</span>
                                            <span>Think for longer</span>
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <div className="h-10 w-10 flex items-center justify-center">
                                    <img
                                      src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/f94fcf7c7d58a5807b64ea1019b6e045-multimedia-microphone-flat-icon-vC7pOiC8SL8MApRuxUApdmNiZr7iZi.webp"
                                      alt="Microphone"
                                      className="h-6 w-6"
                                    />
                                  </div>

                                  <Button
                                    type={isLoading || isExecutingCommands ? "button" : "submit"}
                                    onClick={
                                      isLoading || isExecutingCommands
                                        ? (e) => {
                                            e.preventDefault()
                                            if (isLoading) {
                                              stopGeneration()
                                            }
                                          }
                                        : undefined
                                    }
                                    disabled={
                                      !isLoading && !isExecutingCommands && !input.trim() && attachedImages.length === 0
                                    }
                                    className={`h-9 w-9 p-0 rounded-full focus:outline-none focus:ring-0 focus:shadow-none ${
                                      isLoading || isExecutingCommands
                                        ? "bg-black hover:bg-gray-800 text-white focus:bg-black"
                                        : input.trim() || attachedImages.length > 0
                                          ? "bg-black hover:bg-gray-800 text-white focus:bg-black"
                                          : "bg-gray-300 text-gray-500 cursor-not-allowed focus:bg-gray-300"
                                    }`}
                                  >
                                    {isLoading || isExecutingCommands ? (
                                      <div className="w-3 h-3 bg-white rounded-sm"></div>
                                    ) : input.trim() || attachedImages.length > 0 ? (
                                      <ArrowUp className="h-4 w-4" />
                                    ) : (
                                      <img
                                        src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/voice-control-2-Mj4rpDPipqbvIO1GrJQWKREvlRTfrW.png"
                                        alt="Voice control"
                                        className="h-4 w-4"
                                      />
                                    )}
                                  </Button>
                                </div>

                                <input
                                  type="file"
                                  ref={fileInputRef}
                                  onChange={handleFileChange}
                                  accept="image/*"
                                  className="hidden"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </form>

                      {/* Action buttons for different user states */}
                      {!user ? (
                        <div className="flex flex-col items-center space-y-4 pt-6">
                          <div className="flex items-center justify-center space-x-3 flex-wrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleQuickAction("Summarize this text for me")}
                              className="h-9 px-4 text-sm text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                className="h-4 w-4 text-orange-500"
                              >
                                <path
                                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  fill="none"
                                />
                                <polyline points="14,2 14,8 20,8" stroke="currentColor" strokeWidth="2" fill="none" />
                                <line
                                  x1="16"
                                  y1="13"
                                  x2="8"
                                  y2="13"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  fill="none"
                                />
                                <line
                                  x1="16"
                                  y1="17"
                                  x2="8"
                                  y2="17"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  fill="none"
                                />
                              </svg>
                              <span className="font-normal">Summarize text</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleQuickAction("Help me make a plan for my project")}
                              className="h-9 px-4 text-sm text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                className="h-4 w-4 text-yellow-500"
                              >
                                <path
                                  d="M9 11H5a2 2 0 0 0-2 2v3c0 1.1.9 2 2 2h4m0-7v7m0-7V9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-6 0h6m0 0v7a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-7"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              <span className="font-normal">Make a plan</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleQuickAction("Help me analyze this data")}
                              className="h-9 px-4 text-sm text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                className="h-4 w-4 text-blue-500"
                              >
                                <path d="M3 3v18h18" stroke="currentColor" strokeWidth="2" />
                                <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3" stroke="currentColor" strokeWidth="2" />
                              </svg>
                              <span className="font-normal">Analyze data</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleQuickAction("Help me brainstorm ideas")}
                              className="h-9 px-4 text-sm text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full flex items-center space-x-2 bg-white border border-gray-200"
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                className="h-4 w-4 text-yellow-500"
                              >
                                <path
                                  d="M9 12l2 2 4-4"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                              </svg>
                              <span className="font-normal">Brainstorm</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-9 px-4 text-sm text-gray-700 hover:text-gray-800 hover:bg-gray-50 rounded-full bg-white border border-gray-200"
                            >
                              <span className="font-normal">More</span>
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center space-x-3 pt-6">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuickAction("Clone this screenshot: [upload screenshot]")}
                            className="h-9 px-3 text-sm text-gray-700 bg-white border border-[#e8e8e8] rounded-full hover:bg-gray-50"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4 mr-2">
                              <path
                                d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="none"
                              />
                              <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                            Clone a Screenshot
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuickAction("Import this Figma design: [paste Figma URL]")}
                            className="h-9 px-3 text-sm text-gray-700 bg-white border border-[#e8e8e8] rounded-full hover:bg-gray-50"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="h-4 w-4 mr-2"
                            >
                              <path d="M12 12a4 4 0 1 1 8 0 4 4 0 0 1-8 0zM4 20a4 4 0 0 1 4-4h4v4a4 4 0 1 1-8 0zM12 0v8h4a4 4 0 1 0 0-8h-4zM4 4a4 4 0 0 0 4 4h4V0H8a4 4 0 0 0-4 4zM4 12 4 0 0 0 4 4h4V8H8a4 4 0 0 0-4 4z" />
                            </svg>
                            Import from Figma
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsUploadModalOpen(true)}
                            className="h-9 px-3 text-sm text-gray-700 bg-white border border-[#e8e8e8] rounded-full hover:bg-gray-50"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4 mr-2">
                              <path
                                d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="none"
                              />
                              <polyline points="14,2 14,8 20,8" stroke="currentColor" strokeWidth="2" fill="none" />
                              <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2" fill="none" />
                              <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="2" fill="none" />
                              <polyline points="10,9 9,9 8,9" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                            Upload a Project
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuickAction("Create a modern responsive landing page for my business")}
                            className="h-9 px-3 text-sm text-gray-700 bg-white border border-[#e8e8e8] rounded-full hover:bg-gray-50"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4 mr-2">
                              <rect
                                x="3"
                                y="4"
                                width="18"
                                height="16"
                                rx="2"
                                ry="2"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="none"
                              />
                              <rect x="6" y="7" width="12" height="3" rx="1" fill="currentColor" />
                              <rect x="6" y="12" width="8" height="1.5" rx="0.75" fill="currentColor" />
                              <rect x="6" y="15" width="6" height="1.5" rx="0.75" fill="currentColor" />
                              <rect x="15" y="12" width="3" height="4.5" rx="1" fill="currentColor" />
                            </svg>
                            Landing Page
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuickAction("Create a sign up form with validation")}
                            className="h-9 px-3 text-sm text-gray-700 bg-white border border-[#e8e8e8] rounded-full hover:bg-gray-50"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-4 w-4 mr-2">
                              <rect
                                x="4"
                                y="3"
                                width="16"
                                height="18"
                                rx="2"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="none"
                              />
                              <circle cx="12" cy="8" r="2" stroke="currentColor" strokeWidth="2" fill="none" />
                              <path
                                d="M8 15c0-2.2 1.8-4 4-4s4 1.8 4 4"
                                stroke="currentColor"
                                strokeWidth="2"
                                fill="none"
                              />
                              <rect x="7" y="18" width="10" height="1" fill="currentColor" />
                            </svg>
                            Sign Up Form
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Split Layout with Full Height Separator when there are messages */
            <ResizablePanelGroup direction="horizontal" className="w-full h-full">
              {/* Chat Messages Panel */}
              <ResizablePanel defaultSize={25} minSize={15} className="flex flex-col h-full relative">
                {/* Left Header */}
                <div
                  className={`h-14 flex items-center px-4 flex-shrink-0 ${rightPanelWidth < 60 ? "bg-[#f9f9f9]" : "bg-white"} border-b border-gray-200 transition-colors duration-200`}
                >
                  <div className="flex items-center space-x-3 flex-1">
                    {!sidebarOpen && user && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowOverlaySidebar(true)}
                        className="text-gray-600 hover:text-gray-900 p-1"
                      >
                        <img
                          src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/cc9b49b06fcd40981e16e39a543dc3be.jpg-VMrpFkhKcY2h5MnzXpaSW1sfa2Q6BQ.jpeg"
                          alt="Toggle sidebar"
                          className="h-5 w-5"
                        />
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleNewChat}
                      className="text-gray-600 hover:text-gray-900 p-1"
                      title="New chat"
                    >
                      <img
                        src="https://blobs.vusercontent.net/blob/pencil-chat-WmDXFnyZGJ4jwhJDbgAOYkl5r3QvlJ.svg"
                        alt="New chat"
                        className="h-5 w-5"
                      />
                    </Button>

                    <div className="relative">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCompanyInfoDialog(!showCompanyInfoDialog)}
                        className="flex items-center space-x-2 hover:bg-gray-50 rounded-lg p-2"
                      >
                        <img
                          src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Untitled%20design%20%281%29-ssriRkGzKiMXT0XdKlkEcR7txfnVn5.svg"
                          alt="Logo"
                          className="h-8 w-auto"
                        />
                      </Button>

                      <CompanyInfoDialog
                        isOpen={showCompanyInfoDialog}
                        onClose={() => setShowCompanyInfoDialog(false)}
                        onLoginClick={() => {
                          window.location.href = "/login"
                        }}
                        onSignupClick={() => {
                          window.location.href = "/signup"
                        }}
                      />
                    </div>
                  </div>

                  {/* Center - Get Plus Button */}
                  {(!userSubscription || userSubscription.is_free) && (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        size="sm"
                        className="bg-white text-purple-600 border border-purple-200 hover:bg-purple-50 hover:border-purple-300 px-3 py-2 rounded-full font-medium text-sm h-8 flex items-center space-x-1.5 shadow-sm transition-all duration-200"
                        onClick={() => (window.location.href = "/pricing")}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                          <path
                            d="M12 2L15.09 8.26L22 9L17 14L18.18 21L12 17.77L5.82 21L7 14L2 9L8.91 8.26L12 2Z"
                            fill="currentColor"
                          />
                        </svg>
                        <span>Plus</span>
                      </Button>
                    </div>
                  )}

                  <div className="flex-1"></div>
                </div>

                {/* Chat Messages with vertical scroll */}
                <div
                  className="flex-1 overflow-y-auto bg-[#f9f9f9] chat-messages-scroll"
                  style={{
                    paddingBottom: "60px",
                    scrollbarWidth: "auto",
                    boxShadow: "inset -3px 0 6px -3px rgba(0, 0, 0, 0.1)",
                  }}
                >
                  <div className="max-w-full mx-auto p-2 pb-60 space-y-1">
                    {messages.map((message, index) => (
                      <ChatMessage
                        key={`${message.id}-${index}`}
                        message={message}
                        onCodeExtracted={handleCodeExtracted}
                        versionHistory={versionHistory}
                        onRestoreVersion={handleRestoreVersion}
                        onViewVersion={handleViewVersion}
                        isMessageComplete={!isLoading || index < messages.length - 1}
                        onFileSelect={handleFileSelectFromVersion}
                        isLastUserMessage={
                          message.role === "user" && index === messages.findLastIndex((m) => m.role === "user")
                        }
                        isLastMessage={index === messages.length - 1}
                        isRegenerating={isRegenerating}
                        onEditMessage={handleEditMessage}
                        onVersionChange={handleVersionChange}
                        onRegenerateFromEdit={handleRegenerateFromEdit}
                        onDeleteMessage={handleDeleteMessage}
                      />
                    ))}
                    <div ref={messagesEndRef} />

                    {/* Regenerating indicator */}
                    {isRegenerating && (
                      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-2 text-sm flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-amber-600"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Regenerating responses...
                      </div>
                    )}
                  </div>
                </div>

                {/* Chat input form at bottom */}
                <div className="absolute bottom-0 left-0 right-5 z-10">
                  <div className="bg-transparent px-2 py-0" style={{ backgroundColor: "transparent" }}>
                    <div className="max-w-4xl mx-auto px-2">
                      {attachedImages.length > 0 && (
                        <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
                          {attachedImages.map((img, index) => (
                            <div key={index} className="relative flex-shrink-0">
                              <img
                                src={img.url || "/placeholder.svg"}
                                alt="Attached"
                                className="h-20 w-20 object-cover rounded-lg border"
                              />
                              <button
                                onClick={() => removeImage(index)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={isExecutingCommands ? (e) => e.preventDefault() : handleFormSubmit}
                        className="relative"
                      >
                        <div className="relative bg-[#f9f9f9] rounded-[2rem] border border-gray-200 shadow-sm p-4">
                          <div className="-mb-4">
                            <Textarea
                              ref={textareaRef}
                              value={input}
                              onChange={handleInputChange}
                              onInput={handleTextareaInput}
                              placeholder="Ask anything"
                              className="w-full min-h-[50px] max-h-[100px] resize-none border-0 bg-transparent text-2xl text-gray-900 placeholder:text-[#8f8f8f] focus:text-gray-900 focus:bg-transparent focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:shadow-none p-0"
                              style={{
                                boxShadow: "none !important",
                                border: "none !important",
                                outline: "none !important",
                              }}
                              rows={2}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault()
                                  handleFormSubmit(e)
                                }
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={handleImageClick}
                                className="h-8 w-9 p-0 text-[#4a4a4a] hover:text-gray-700 hover:bg-gray-100 rounded-full"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                                  <path
                                    d="M12 5v14M5 12h14"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </Button>

                              <div className="relative">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setShowToolsDropdown(!showToolsDropdown)}
                                  className="h-8 px-3 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-full flex items-center space-x-1"
                                >
                                  <img
                                    src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/images%20%283%29-LSFWCKYGZBVNHxwac5Wi4Z2dburS4J.png"
                                    alt="Tools"
                                    className="h-4 w-4"
                                  />
                                  <span className="text-sm font-medium">Tools</span>
                                </Button>

                                {showToolsDropdown && (
                                  <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                    <div className="py-1">
                                      <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                        <span>🎨</span>
                                        <span>Create an image</span>
                                      </button>
                                      <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                        <span>🔍</span>
                                        <span>Search the web</span>
                                      </button>
                                      <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                        <span>💻</span>
                                        <span>Write or code</span>
                                      </button>
                                      <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                        <span>🔬</span>
                                        <span>Run deep research</span>
                                      </button>
                                      <button className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2">
                                        <span>🤔</span>
                                        <span>Think for longer</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={handleVoiceControlClick}
                                className="h-8 w-9 p-0 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-full"
                              >
                                <img
                                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/f94fcf7c7d58a5807b64ea1019b6e045-multimedia-microphone-flat-icon-vC7pOiC8SL8MApRuxUApdmNiZr7iZi.webp"
                                  alt="Microphone"
                                  className="h-5 w-5"
                                />
                              </Button>

                              <Button
                                type={isLoading || isExecutingCommands ? "button" : "submit"}
                                onClick={
                                  isLoading || isExecutingCommands
                                    ? (e) => {
                                        e.preventDefault()
                                        if (isLoading) {
                                          stopGeneration()
                                        }
                                      }
                                    : undefined
                                }
                                disabled={
                                  !isLoading && !isExecutingCommands && !input.trim() && attachedImages.length === 0
                                }
                                className={`h-9 w-9 p-0 rounded-full focus:outline-none focus:ring-0 focus:shadow-none ${
                                  isLoading || isExecutingCommands
                                    ? "bg-black hover:bg-gray-800 text-white focus:bg-black"
                                    : input.trim() || attachedImages.length > 0
                                      ? "bg-black hover:bg-gray-800 text-white focus:bg-black"
                                      : "bg-gray-300 text-gray-500 cursor-not-allowed focus:bg-gray-300"
                                }`}
                              >
                                {isLoading || isExecutingCommands ? (
                                  <div className="w-3 h-3 bg-white rounded-sm"></div>
                                ) : input.trim() || attachedImages.length > 0 ? (
                                  <ArrowUp className="h-4 w-4" />
                                ) : (
                                  <img
                                    src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/voice-control-2-Mj4rpDPipqbvIO1GrJQWKREvlRTfrW.png"
                                    alt="Voice control"
                                    className="h-4 w-4"
                                  />
                                )}
                              </Button>
                            </div>

                            <input
                              type="file"
                              ref={fileInputRef}
                              onChange={handleFileChange}
                              accept="image/*"
                              className="hidden"
                            />
                          </div>
                        </div>
                      </form>
                    </div>
                  </div>
                  <div className="px-4 py-1 mr-5" style={{ backgroundColor: "#f9f9f9" }}>
                    <div className="text-center text-xs text-gray-500 flex flex-col items-center">
                      <div>Be can make mistakes. Check important info.</div>
                      <div className="mt-1">
                        See <span className="underline decoration-black cursor-pointer">Cookie Preferences</span>.
                      </div>
                    </div>
                  </div>
                </div>
              </ResizablePanel>

              {!rightPanelCollapsed && (
                <>
                  <ResizableHandle
                    withHandle={rightPanelWidth >= 60}
                    className={`${
                      rightPanelWidth >= 60
                        ? "bg-[#ececec] w-px hover:bg-gray-200 transition-colors"
                        : "bg-transparent w-px cursor-col-resize"
                    }`}
                  />

                  {/* Preview/Code Section - Right Side */}
                  <ResizablePanel
                    defaultSize={75}
                    minSize={50}
                    className={`flex flex-col h-full bg-white relative ${
                      rightPanelWidth < 60 ? "shadow-[-5px_0px_6px_-3px_rgba(0,0,0,0.08)]" : ""
                    } transition-shadow duration-200`}
                    onResize={(size) => setRightPanelWidth(size)}
                  >
                    {/* Right Header */}
                    <div className="h-14 flex items-center justify-between px-4 flex-shrink-0 bg-white">
                      <div className="flex items-center gap-3">
                        <button
                          className="p-2 hover:bg-gray-100 rounded transition-colors"
                          style={{ color: "#5d5d5d" }}
                          title="Close panel"
                          onClick={() => setRightPanelCollapsed(true)}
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

                        <Tabs value={activeTab} onValueChange={setActiveTab}>
                          <TabsList className="bg-transparent border-0 p-1 flex items-center">
                            <TabsTrigger
                              value="preview"
                              className="px-4 py-2 text-lg font-medium text-[#5d5d5d] hover:text-gray-800"
                            >
                              Preview
                            </TabsTrigger>
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="mx-1"
                              style={{ color: "#5d5d5d" }}
                            >
                              <path
                                d="M16.88 3.549L7.12 20.451"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <TabsTrigger
                              value="code"
                              className="px-4 py-2 text-lg font-medium text-[#5d5d5d] hover:text-gray-800"
                            >
                              Code
                            </TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>

                      {/* Right Controls */}
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={() => setShowTerminal(!showTerminal)}
                          className="p-2 hover:bg-gray-100 rounded transition-colors"
                          title="Toggle Terminal"
                          style={{ color: "#5d5d5d" }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                            <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2" />
                            <path
                              d="m6 9 4 4-4 4"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="m12 17 4 0"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        {/* Add Environment Manager here */}
                        <div onClick={() => console.log("EnvManager wrapper clicked")}>
                          <EnvManager projectId={currentChatId || undefined} projectName={projectName} />
                        </div>

                        <button
                          onClick={handleDownload}
                          className="p-2 hover:bg-gray-100 rounded transition-colors"
                          title="Download"
                          disabled={generatedFiles.length === 0}
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            style={{ color: generatedFiles.length > 0 ? "#5d5d5d" : "#cdcdcd" }}
                          >
                            <path
                              d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        <button
                          onClick={() => {
                            if (generatedFiles.length > 0) {
                              const allCode = generatedFiles
                                .map((file) => `// ${file.path}\n${file.content}`)
                                .join("\n\n")
                              navigator.clipboard.writeText(allCode)
                            }
                          }}
                          className="p-2 hover:bg-gray-100 rounded transition-colors"
                          title="Copy"
                          disabled={generatedFiles.length === 0}
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            style={{ color: generatedFiles.length > 0 ? "#5d5d5d" : "#cdcdcd" }}
                          >
                            <rect
                              x="9"
                              y="9"
                              width="13"
                              height="13"
                              rx="2"
                              ry="2"
                              stroke="currentColor"
                              strokeWidth="2"
                              fill="none"
                            />
                            <path
                              d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                              stroke="currentColor"
                              strokeWidth="2"
                              fill="none"
                            />
                          </svg>
                        </button>

                        {generatedFiles.length > 0 ? (
                          <DeployButton
                            files={generatedFiles}
                            projectName={projectName}
                            onRequestAiFix={handleRequestDeploymentAiFix} // Add this line
                          />
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled
                            className="flex items-center gap-2 px-3 py-2 text-gray-400 text-sm font-medium"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
                              <polygon points="10,8 16,12 10,16" fill="currentColor" />
                            </svg>
                            <span>Run</span>
                          </Button>
                        )}

                        {/* Enhanced Version Control with proper version number handling */}
                        <div className="relative">
                          <EnhancedVersionControl
                            versions={headerVersions}
                            currentVersionIndex={headerVersionIndex}
                            onVersionChange={(versionIndex) => {
                              console.log("Version control: Changing to version index:", versionIndex)
                              setHeaderVersionIndex(versionIndex)
                              const selectedVersion = headerVersions[versionIndex]
                              if (selectedVersion && selectedVersion.files) {
                                setGeneratedFiles(selectedVersion.files)
                                setActiveTab("code")
                              }
                            }}
                            onRestore={(versionId) => {
                              const version = headerVersions.find((v) => v.id === versionId)
                              if (version) {
                                setGeneratedFiles(version.files)
                                setActiveTab("code")
                              }
                            }}
                            onView={(versionId) => {
                              const version = headerVersions.find((v) => v.id === versionId)
                              if (version) {
                                setGeneratedFiles(version.files)
                                setActiveTab("code")
                              }
                            }}
                            totalVersions={headerVersions.length}
                            isHeaderVersion={true}
                            showDropdown={true}
                          />
                        </div>

                        {authLoading ? (
                          <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                        ) : user ? (
                          <AccountDropdown user={user} />
                        ) : (
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gray-600 hover:text-gray-900 px-4 py-2 rounded-full font-medium text-sm h-8"
                              onClick={() => (window.location.href = "/login")}
                            >
                              Log in
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-full font-medium text-sm h-8"
                              onClick={() => (window.location.href = "/signup")}
                            >
                              Sign up
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 flex flex-col overflow-hidden">
                      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
                        <TabsContent value="preview" className="h-full m-0 p-0 flex-1 overflow-hidden bg-white">
                          {generatedFiles.length > 0 && activeTab === "preview" ? (
                            <div className="h-full flex flex-col">
                              <div className="flex-1 flex flex-col overflow-hidden">
                                <div className="flex-1 overflow-auto" style={{ scrollbarWidth: "thin" }}>
                                  <Preview
                                    files={generatedFiles}
                                    projectName={projectName}
                                    onRequestFix={handleRequestFix}
                                  />
                                </div>

                                {/* Removed the duplicate console from ChatInterface as Preview manages its own */}
                              </div>
                            </div>
                          ) : (
                            <div className="h-full bg-white flex items-center justify-center">
                              <div className="text-center text-gray-500">
                                <div className="text-lg font-medium mb-2">Preview</div>
                                <div className="text-sm">Generated content will appear here</div>
                              </div>
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="code" className="h-full m-0 p-0 flex-1 overflow-hidden bg-white relative">
                          {generatedFiles.length > 0 ? (
                            <CodeViewer
                              files={generatedFiles}
                              projectName={projectName}
                              selectedFileFromVersion={selectedFileFromVersion}
                              currentLiveFile={currentLiveFile}
                              isLiveCoding={isLoading}
                            />
                          ) : (
                            <div className="h-full bg-white flex items-center justify-center">
                              <div className="text-center text-gray-400">
                                <div className="text-lg font-medium mb-2">No Code Generated</div>
                                <div className="text-sm">Code will appear here when generated</div>
                              </div>
                            </div>
                          )}
                        </TabsContent>
                      </Tabs>
                    </div>

                    {/* Terminal positioned at bottom of right panel */}
                    <div
                      className={`flex-shrink-0 border-t border-gray-200 ${showTerminal && activeTab === "code" ? "block" : "hidden"}`}
                    >
                      <Terminal
                        visible={showTerminal && activeTab === "code"}
                        onCommandExecuted={(command, output) => {
                          console.log(`Command executed: ${command}`, output)
                        }}
                        onFileSystemUpdate={handleTerminalFileSystemUpdate}
                        onOutputUpdate={handleTerminalOutput}
                        onExecutionComplete={handleCommandExecutionComplete}
                        isExecuting={isExecutingCommands}
                        onClose={() => setShowTerminal(false)}
                      />
                    </div>
                  </ResizablePanel>
                </>
              )}

              {rightPanelCollapsed && <></>}
            </ResizablePanelGroup>
          )}
        </div>
      </div>

      {/* Overlay Sidebar for Active Chat */}
      <OverlayChatSidebar
        isOpen={showOverlaySidebar}
        onClose={() => setShowOverlaySidebar(false)}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        user={user}
      />

      {/* Modals */}
      <UploadProjectModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onStartChat={handleStartChatWithProject}
      />

      <AuthDialog
        isOpen={showAuthDialog}
        onClose={() => setShowAuthDialog(false)}
        onLoginSuccess={(userData) => {
          setUser(userData)
          setAuthLoading(false)
        }}
      />
    </div>
  )
}
