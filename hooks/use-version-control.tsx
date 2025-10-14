"use client"

import { useState, useEffect, useCallback } from "react"

interface FileData {
  name: string
  content: string
  language: string
  path: string
}

interface Version {
  id: number
  timestamp: string
  files: FileData[]
  changedFiles: string[]
  messageId: string
}

export function useVersionControl(projectName = "default", chatId?: string) {
  const [versions, setVersions] = useState<Version[]>([])
  const [currentVersionIndex, setCurrentVersionIndex] = useState<number>(0)
  const [currentFiles, setCurrentFiles] = useState<FileData[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch versions from database
  const fetchVersions = useCallback(async () => {
    if (!chatId) return

    setLoading(true)
    try {
      const response = await fetch(`/api/chats/${chatId}/history`, {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()

        // Process versions from chat history
        const processedVersions: Version[] = []
        let versionCounter = 1

        // Group messages that contain code blocks
        data.messages.forEach((message: any) => {
          if (message.role === "assistant" && message.content.includes("```")) {
            const files = extractCodeBlocks(message.content)
            if (files.length > 0) {
              processedVersions.push({
                id: versionCounter++,
                timestamp: message.created_at,
                files,
                changedFiles: files.map((f) => f.name),
                messageId: message.message_id || message.id.toString(),
              })
            }
          }
        })

        setVersions(processedVersions)

        // Set latest version as current
        if (processedVersions.length > 0) {
          const latestIndex = processedVersions.length - 1
          setCurrentVersionIndex(latestIndex)
          setCurrentFiles(processedVersions[latestIndex].files)
        }
      }
    } catch (error) {
      console.error("Error fetching versions:", error)
    } finally {
      setLoading(false)
    }
  }, [chatId])

  // Extract code blocks from message content
  const extractCodeBlocks = (content: string): FileData[] => {
    const files: FileData[] = []
    const codeBlockRegex = /```(\w+)?\s*(?:file="([^"]+)")?\s*\n([\s\S]*?)```/g
    let match

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1] || "text"
      let filename = match[2]

      if (!filename) {
        const extension = getFileExtension(language)
        filename = `file.${extension}`
      }

      const code = match[3].trim()

      files.push({
        name: filename.split("/").pop() || filename,
        content: code,
        language: language,
        path: filename,
      })
    }

    return files
  }

  const getFileExtension = (language: string): string => {
    const extensions: { [key: string]: string } = {
      typescriptreact: "tsx",
      typescript: "ts",
      javascript: "js",
      css: "css",
      html: "html",
      json: "json",
    }
    return extensions[language] || language
  }

  // Save a new version
  const saveVersion = useCallback(
    async (files: FileData[], messageId?: string, changedFiles: string[] = []) => {
      if (!chatId) return null

      try {
        const nextVersionNumber = versions.length + 1

        // Save to database via the enhanced chat API
        const response = await fetch("/api/chats/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            chatId,
            messageId: messageId || `version_${nextVersionNumber}_${Date.now()}`,
            role: "assistant",
            content: generateCodeBlockContent(files),
            metadata: {
              isVersion: true,
              versionNumber: nextVersionNumber,
              files,
              changedFiles,
            },
          }),
        })

        if (response.ok) {
          await fetchVersions() // Refresh versions
          return { id: nextVersionNumber, files, changedFiles }
        }
      } catch (error) {
        console.error("Error saving version:", error)
      }
      return null
    },
    [chatId, versions.length, fetchVersions],
  )

  // Generate content with code blocks
  const generateCodeBlockContent = (files: FileData[]): string => {
    return files.map((file) => `\`\`\`${file.language} file="${file.path}"\n${file.content}\n\`\`\``).join("\n\n")
  }

  // Switch to a specific version
  const switchToVersion = useCallback(
    (versionIndex: number) => {
      if (versionIndex >= 0 && versionIndex < versions.length) {
        setCurrentVersionIndex(versionIndex)
        setCurrentFiles(versions[versionIndex].files)

        // Trigger global event for code editor to update
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("codeVersionChanged", {
              detail: {
                version: versions[versionIndex],
                files: versions[versionIndex].files,
                versionIndex,
              },
            }),
          )
        }
      }
    },
    [versions],
  )

  // Restore a version (make it the latest)
  const restoreVersion = useCallback(
    async (versionId: number) => {
      const version = versions.find((v) => v.id === versionId)
      if (version) {
        await saveVersion(version.files, `restored_from_version_${versionId}`)
      }
    },
    [versions, saveVersion],
  )

  useEffect(() => {
    if (chatId) {
      fetchVersions()
    }
  }, [fetchVersions, chatId])

  return {
    versions,
    currentVersionIndex,
    currentFiles,
    loading,
    saveVersion,
    switchToVersion,
    restoreVersion,
    refreshVersions: fetchVersions,
    totalVersions: versions.length,
  }
}
