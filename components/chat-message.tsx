"use client"
import { useState, useEffect, useRef, useMemo } from "react"
import type React from "react"

import ReactMarkdown from "react-markdown"
import { cn } from "@/lib/utils"
import { VersionControl } from "@/components/version-control"

interface ChatMessageProps {
  message: {
    id: string
    role: "user" | "assistant"
    content: string
    images?: Array<{ url: string; file?: File }>
    isEdited?: boolean
    versions?: Array<{ content: string; timestamp: string; version_number?: number }>
    currentVersion?: number
  }
  onCodeExtracted?: (
    files: Array<{ name: string; content: string; language: string; path: string }>,
    messageId: string,
  ) => void
  versionHistory?: Array<{
    id: number
    timestamp: string
    files: any[]
    changedFiles: string[]
    messageId: string
  }>
  onRestoreVersion?: (versionId: number) => void
  onViewVersion?: (versionId: number) => void
  onFileSelect?: (file: { name: string; content: string; language: string; path: string }) => void
  isMessageComplete?: boolean
  onEditMessage?: (
    messageId: string,
    newContent: string,
    newVersions?: Array<{ content: string; timestamp: string; version_number?: number }>,
  ) => void
  isLastUserMessage?: boolean
  isLastMessage?: boolean
  onVersionChange?: (messageId: string, versionIndex: number) => void
  onRegenerateFromEdit?: (newContent: string, messageId: string) => void // Update signature
  isRegenerating?: boolean
  onDeleteMessage?: (messageId: string) => void
}

export default function ChatMessage({
  message,
  onCodeExtracted,
  versionHistory = [],
  onRestoreVersion,
  onViewVersion,
  onFileSelect,
  isMessageComplete = false,
  onEditMessage,
  isLastUserMessage = false,
  isLastMessage = false,
  onVersionChange,
  onRegenerateFromEdit,
  isRegenerating,
  onDeleteMessage,
}: ChatMessageProps) {
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({})
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState(message.content)
  const hasExtractedRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [originalCodeContext, setOriginalCodeContext] = useState<any[] | null>(null)
  const [editMode, setEditMode] = useState<"simple" | "regenerate">("simple")
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedStates((prev) => ({ ...prev, [id]: true }))
      setTimeout(() => {
        setCopiedStates((prev) => ({ ...prev, [id]: false }))
      }, 2000)
    } catch (err) {
      console.error("Failed to copy text: ", err)
    }
  }

  const extractCodeBlocks = (content: string) => {
    const codeBlockRegex = /```(\w+)?\s*(?:file="([^"]+)")?\s*\n([\s\S]*?)```/g
    const files: Array<{ name: string; content: string; language: string; path: string }> = []
    let match

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1] || "text"
      let filename = match[2]

      // If no filename specified, create a meaningful default
      if (!filename) {
        const extension =
          language === "typescriptreact"
            ? "tsx"
            : language === "typescript"
              ? "ts"
              : language === "javascript"
                ? "js"
                : language === "css"
                  ? "css"
                  : language === "html"
                    ? "html"
                    : language === "json"
                      ? "json"
                      : language
        filename = `file.${extension}`
      }

      const code = match[3].trim()

      files.push({
        name: filename,
        content: code,
        language: language,
        path: filename,
      })
    }

    // Special handling for project structure markdown - extract file references
    if (content.includes("# Project Structure") && content.includes("Total files:")) {
      const structureMatch = content.match(/```typescript file="project-structure\.md"\n([\s\S]*?)```/)
      if (structureMatch) {
        // This indicates an uploaded project, don't extract as a regular code block
        // The files will be handled by the upload process
        return []
      }
    }

    console.log("Extracted files:", files) // Debug log
    return files
  }

  // Memoize extracted files to prevent unnecessary re-extractions
  const extractedFiles = useMemo(() => {
    if (message.role === "assistant") {
      return extractCodeBlocks(message.content)
    }
    return []
  }, [message.content, message.role])

  // Use useEffect with proper dependency management
  useEffect(() => {
    if (
      message.role === "assistant" &&
      onCodeExtracted &&
      extractedFiles.length > 0 &&
      !hasExtractedRef.current &&
      isMessageComplete // Only extract when the message is complete
    ) {
      console.log("Extracting code blocks, found:", extractedFiles.length, "files")
      hasExtractedRef.current = true
      onCodeExtracted(extractedFiles, message.id)
    }
  }, [extractedFiles, onCodeExtracted, message.role, message.id, isMessageComplete])

  // Reset extraction flag when message changes
  useEffect(() => {
    hasExtractedRef.current = false
  }, [message.id])

  const handleEditClick = () => {
    setIsEditing(true)
    setEditedContent(message.content)

    // Store the original code context for reference
    if (extractedFiles.length > 0) {
      setOriginalCodeContext(extractedFiles)
    }

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
        textareaRef.current.style.height = "auto"
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 300)}px`
      }
    }, 0)
  }

  const handleSaveEdit = () => {
    if (onEditMessage && editedContent.trim() !== message.content) {
      // Create proper versions array
      const currentVersions = message.versions || []

      // If this is the first edit, add the original content as version 1
      if (currentVersions.length === 0) {
        currentVersions.push({
          content: message.content,
          timestamp: new Date().toISOString(),
          version_number: 1,
        })
      }

      // Add the new edited content as the next version
      const newVersions = [
        ...currentVersions,
        {
          content: editedContent.trim(),
          timestamp: new Date().toISOString(),
          version_number: currentVersions.length + 1,
        },
      ]

      onEditMessage(message.id, editedContent.trim(), newVersions)

      // If this is a user message and it's the last user message, trigger regeneration
      if (message.role === "user" && isLastUserMessage && onRegenerateFromEdit) {
        onRegenerateFromEdit(editedContent.trim(), message.id)
      }
    }
    setIsEditing(false)
    setOriginalCodeContext(null)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditedContent(message.content)
  }

  // Auto-resize textarea as user types
  const handleTextareaInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement
    target.style.height = "auto"
    target.style.height = `${Math.min(target.scrollHeight, 300)}px`
  }

  // Custom renderer that skips code blocks for assistant messages
  const customRenderers = {
    pre: ({ children, ...props }: any) => {
      // Skip rendering pre elements (code blocks) for assistant messages
      if (message.role === "assistant") {
        return null
      }
      return <pre {...props}>{children}</pre>
    },
    code: ({ inline, children, ...props }: any) => {
      // Only skip non-inline code blocks for assistant messages
      if (message.role === "assistant" && !inline) {
        return null
      }

      if (inline) {
        return (
          <code
            className={cn(
              "px-1.5 py-0.5 rounded text-sm font-mono",
              message.role === "user" ? "bg-blue-400/20 text-white" : "bg-gray-100 text-gray-800",
            )}
            {...props}
          >
            {children}
          </code>
        )
      }

      return (
        <pre className="bg-gray-50 border rounded-lg p-4 overflow-x-auto text-sm font-mono">
          <code {...props}>{String(children).replace(/\n$/, "")}</code>
        </pre>
      )
    },
  }

  const handleDeleteMessage = () => {
    if (onDeleteMessage) {
      onDeleteMessage(message.id)
    }
    setShowDeleteConfirm(false)
  }

  return (
    <div className={cn("w-full flex flex-col", message.role === "user" ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed",
          message.role === "user" ? "bg-blue-500 text-white ml-12" : "text-gray-900 mr-12",
        )}
      >
        {/* Display attached images for user messages */}
        {message.role === "user" && message.images && message.images.length > 0 && (
          <div className="mb-3 space-y-2">
            {message.images.map((img, index) => (
              <img
                key={index}
                src={img.url || "/placeholder.svg"}
                alt="Attached"
                className="max-w-full h-auto rounded-lg"
                style={{ maxHeight: "200px" }}
              />
            ))}
          </div>
        )}

        {/* Message content */}
        {isEditing ? (
          <div className="w-full">
            <textarea
              ref={textareaRef}
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              onInput={handleTextareaInput}
              className={cn(
                "w-full min-h-[60px] resize-none border-0 bg-transparent placeholder:text-blue-200 focus:outline-none focus:ring-0 text-[15px] leading-relaxed rounded p-2",
                message.role === "user" ? "text-white" : "text-gray-900 border border-gray-200",
              )}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey) {
                  handleSaveEdit()
                } else if (e.key === "Escape") {
                  handleCancelEdit()
                }
              }}
              style={{
                backgroundColor: message.role === "user" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.02)",
              }}
            />
            {/* Show original code context during editing */}
            {isEditing && originalCodeContext && originalCodeContext.length > 0 && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
                <div className="text-xs font-medium text-gray-600 mb-2">
                  Original Code Context ({originalCodeContext.length} files):
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {originalCodeContext.map((file, index) => (
                    <div key={index} className="text-xs text-gray-500 font-mono">
                      📄 {file.path} ({file.language})
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={handleCancelEdit}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-lg transition-colors",
                  message.role === "user"
                    ? "bg-white/20 text-white hover:bg-white/30"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                )}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-lg transition-colors font-medium",
                  message.role === "user"
                    ? "bg-white text-blue-500 hover:bg-gray-100"
                    : "bg-black text-white hover:bg-gray-800",
                )}
              >
                {message.role === "user" && isLastUserMessage ? "Save & Submit" : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <div className={cn("prose prose-sm max-w-none", message.role === "user" && "prose-invert")}>
            <ReactMarkdown components={customRenderers}>{message.content}</ReactMarkdown>
            {message.isEdited && (
              <div className={cn("text-xs mt-1 italic", message.role === "user" ? "text-blue-200" : "text-gray-500")}>
                (edited)
              </div>
            )}
          </div>
        )}
      </div>

      {/* Version Navigation - Show for edited messages with multiple versions */}
      {!isEditing && message.versions && message.versions.length > 1 && (
        <div className={cn("flex items-center justify-center mt-2 mb-1", message.role === "user" ? "mr-12" : "ml-0")}>
          <div className="flex items-center space-x-3 bg-gray-100 rounded-full px-3 py-1.5">
            <button
              onClick={() => {
                const prevVersion = Math.max(0, (message.currentVersion || 0) - 1)
                onVersionChange?.(message.id, prevVersion)
              }}
              disabled={!message.currentVersion || message.currentVersion === 0}
              className="p-1 hover:bg-gray-200 rounded-full disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Previous version"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path
                  d="M15 18l-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <span className="text-sm font-medium text-gray-700 min-w-[35px] text-center tabular-nums">
              {(message.currentVersion || 0) + 1}/{message.versions.length}
            </span>

            <button
              onClick={() => {
                const nextVersion = Math.min(message.versions!.length - 1, (message.currentVersion || 0) + 1)
                onVersionChange?.(message.id, nextVersion)
              }}
              disabled={!message.versions || (message.currentVersion || 0) >= message.versions.length - 1}
              className="p-1 hover:bg-gray-200 rounded-full disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Next version"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 18l6-6-6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Action buttons */}
      {!isEditing && (
        <div
          className={cn(
            "flex items-center gap-2 mt-2",
            message.role === "user" ? "mr-12 justify-end" : "ml-0 justify-start",
          )}
        >
          {message.role === "user" ? (
            // User message actions: Edit, Copy, Delete
            <>
              <button
                onClick={handleEditClick}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Edit"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                onClick={() => copyToClipboard(message.content, `copy-${message.id}`)}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title={copiedStates[`copy-${message.id}`] ? "Copied!" : "Copy"}
              >
                {copiedStates[`copy-${message.id}`] ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M20 6L9 17l-5-5"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect
                      x="9"
                      y="9"
                      width="13"
                      height="13"
                      rx="2"
                      ry="2"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      fill="none"
                    />
                    <path
                      d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      fill="none"
                    />
                  </svg>
                )}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Delete"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <polyline
                    points="3,6 5,6 21,6"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    fill="none"
                  />
                </svg>
              </button>
            </>
          ) : (
            // AI message actions: Copy, Edit, Again, Doesn't like, Like
            <>
              <button
                onClick={() => copyToClipboard(message.content, `copy-${message.id}`)}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title={copiedStates[`copy-${message.id}`] ? "Copied!" : "Copy"}
              >
                {copiedStates[`copy-${message.id}`] ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M20 6L9 17l-5-5"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect
                      x="9"
                      y="9"
                      width="13"
                      height="13"
                      rx="2"
                      ry="2"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      fill="none"
                    />
                    <path
                      d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      fill="none"
                    />
                  </svg>
                )}
              </button>
              {isLastMessage && (
                <button
                  onClick={handleEditClick}
                  className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                  title="Edit"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"
                      stroke="#5d5d5d"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
              <button
                onClick={() => {
                  /* Handle again/regenerate */
                }}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Try again"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <polyline
                    points="1 4 1 10 7 10"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points="23 20 23 14 17 14"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                onClick={() => {
                  /* Handle dislike */
                }}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Doesn't like"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                onClick={() => {
                  /* Handle like */
                }}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                title="Like"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"
                    stroke="#5d5d5d"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </>
          )}
        </div>
      )}

      {/* Delete confirmation dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Message</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this message? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteMessage}
                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version Control - Show for assistant messages that generated code AND are complete */}
      {message.role === "assistant" && extractedFiles.length > 0 && isMessageComplete && versionHistory.length > 0 && (
        <div className="w-full max-w-[600px] mr-12 mt-3">
          <VersionControl
            versions={versionHistory.map((version, index) => ({
              ...version,
              files: extractedFiles.map((file) => ({
                ...file,
                path: file.path || file.name,
              })),
            }))}
            currentVersionIndex={versionHistory.findIndex((v) => v.messageId === message.id)}
            onVersionChange={(versionIndex) => {
              const version = versionHistory[versionIndex]
              if (version && onViewVersion) {
                onViewVersion(version.id)
              }
            }}
            onRestore={onRestoreVersion || (() => {})}
            onView={onViewVersion || (() => {})}
            onFileSelect={onFileSelect}
            onCodeChange={(files) => {
              // Trigger code editor update
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("codeVersionChanged", {
                    detail: { files, version: versionHistory[0] },
                  }),
                )
              }
            }}
            totalVersions={versionHistory.length}
          />
        </div>
      )}
    </div>
  )
}
