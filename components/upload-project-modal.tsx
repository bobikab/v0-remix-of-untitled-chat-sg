"use client"
import { Button } from "@/components/ui/button"
import type React from "react"

import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog"
import { Upload, ChevronDown, ChevronRight, File, Folder } from "lucide-react"
import { useState, useRef, useCallback } from "react"
import JSZip from "jszip"

// Define the interface with the correct types
interface FileNode {
  name: string
  type: "file" | "folder"
  path: string
  children?: FileNode[]
  selected: boolean
  expanded?: boolean
  size?: number
}

interface UploadProjectModalProps {
  isOpen: boolean
  onClose: () => void
  onStartChat: (selectedFiles: any[], projectName: string) => void
}

export default function UploadProjectModal({ isOpen, onClose, onStartChat }: UploadProjectModalProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<FileNode[]>([])
  const [showFileSelection, setShowFileSelection] = useState(false)
  const [projectName, setProjectName] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadedZipFile, setUploadedZipFile] = useState<File | null>(null)

  const resetModal = () => {
    setUploadedFiles([])
    setShowFileSelection(false)
    setProjectName("")
    setIsProcessing(false)
    setIsDragging(false)
    setUploadedZipFile(null) // Clear the stored ZIP file
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleClose = () => {
    resetModal()
    onClose()
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files)
    }
  }

  const handleBrowseClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files)
    }
  }

  const buildFileTree = (files: { [key: string]: JSZip.JSZipObject }): FileNode[] => {
    console.log("Building file tree from", Object.keys(files).length, "files")
    const root: { [key: string]: FileNode } = {}

    // First pass: create all files and directories
    Object.keys(files).forEach((path) => {
      const file = files[path]

      // Skip Mac OS specific files and hidden files
      if (path.includes("__MACOSX/") || path.includes(".DS_Store") || path.startsWith(".")) {
        return
      }

      const parts = path.split("/").filter((part) => part.length > 0)

      if (parts.length === 0) return

      let current = root
      let currentPath = ""

      parts.forEach((part, index) => {
        currentPath = currentPath ? `${currentPath}/${part}` : part

        if (!current[part]) {
          const isFile = index === parts.length - 1 && !file.dir
          current[part] = {
            name: part,
            type: isFile ? "file" : "folder",
            path: currentPath,
            selected: true,
            expanded: true,
            children: isFile ? undefined : {},
            size: isFile ? file._data?.uncompressedSize : undefined,
          }
        }

        if (current[part].children) {
          current = current[part].children as { [key: string]: FileNode }
        }
      })
    })

    // Convert to array format and sort
    const convertToArray = (obj: { [key: string]: FileNode }): FileNode[] => {
      return Object.values(obj)
        .map((node) => ({
          ...node,
          children: node.children ? convertToArray(node.children as { [key: string]: FileNode }) : undefined,
        }))
        .sort((a, b) => {
          // Folders first, then files
          if (a.type !== b.type) {
            return a.type === "folder" ? -1 : 1
          }
          return a.name.localeCompare(b.name)
        })
    }

    const result = convertToArray(root)
    console.log("File tree built with", result.length, "root nodes")
    return result
  }

  const processFiles = async (files: FileList) => {
    setIsProcessing(true)

    try {
      const file = files[0]
      setProjectName(file.name)
      setUploadedZipFile(file) // Store the ZIP file

      // Check if it's a zip file or similar archive
      if (
        file.name.endsWith(".zip") ||
        file.name.endsWith(".rar") ||
        file.name.endsWith(".7z") ||
        file.name.endsWith(".tar") ||
        file.name.endsWith(".gz")
      ) {
        // Handle zip files
        console.log("Processing archive file:", file.name, "size:", file.size)

        try {
          const zip = new JSZip()
          const zipContent = await zip.loadAsync(file)
          console.log("ZIP content loaded successfully, files count:", Object.keys(zipContent.files).length)

          const fileTree = buildFileTree(zipContent.files)
          setUploadedFiles(fileTree)
          setShowFileSelection(true)
        } catch (zipError) {
          console.error("Error processing ZIP file:", zipError)
          alert(
            `Error processing the archive: ${zipError instanceof Error ? zipError.message : "Unknown error"}. Please try with a different file.`,
          )
          setIsProcessing(false)
          return
        }
      } else {
        // Not a supported archive format
        alert("Please select a supported archive file (.zip, .rar, .7z, .tar, .gz)")
        setIsProcessing(false)
        return
      }
    } catch (error) {
      console.error("Error processing files:", error)
      alert(
        `Error processing the uploaded file: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.`,
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleFileSelection = (path: string) => {
    const updateNode = (nodes: FileNode[]): FileNode[] => {
      return nodes.map((node) => {
        if (node.path === path) {
          const newSelected = !node.selected
          return {
            ...node,
            selected: newSelected,
            children: node.children ? updateChildren(node.children, newSelected) : undefined,
          }
        }
        if (node.children) {
          return {
            ...node,
            children: updateNode(node.children),
          }
        }
        return node
      })
    }

    const updateChildren = (children: FileNode[], selected: boolean): FileNode[] => {
      return children.map((child) => ({
        ...child,
        selected,
        children: child.children ? updateChildren(child.children, selected) : undefined,
      }))
    }

    setUploadedFiles(updateNode(uploadedFiles))
  }

  const toggleExpanded = (path: string) => {
    const updateNode = (nodes: FileNode[]): FileNode[] => {
      return nodes.map((node) => {
        if (node.path === path) {
          return { ...node, expanded: !node.expanded }
        }
        if (node.children) {
          return { ...node, children: updateNode(node.children) }
        }
        return node
      })
    }

    setUploadedFiles(updateNode(uploadedFiles))
  }

  const countSelectedFiles = (nodes: FileNode[]): number => {
    let count = 0
    nodes.forEach((node) => {
      if (node.type === "file" && node.selected) {
        count++
      }
      if (node.children) {
        count += countSelectedFiles(node.children)
      }
    })
    return count
  }

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return ""
    const sizes = ["B", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`
  }

  // Completely rewritten handleStartChatWithProject function with better error handling
  const handleStartChatWithProject = useCallback(
    async (selectedFiles: any[], projectName: string) => {
      try {
        if (!uploadedZipFile) {
          console.error("No uploaded ZIP file found")
          alert("No uploaded ZIP file found. Please try uploading your project again.")
          return
        }

        console.log("Starting to process ZIP file for chat:", uploadedZipFile.name)

        // Read the actual file contents from the uploaded ZIP
        const zip = new JSZip()
        try {
          const zipContent = await zip.loadAsync(uploadedZipFile)
          console.log("ZIP loaded successfully, processing selected files")

          // Create the files array with actual content
          const filesWithContent = await Promise.all(
            selectedFiles.map(async (file) => {
              console.log("Processing file from ZIP:", file.path)
              const zipFile = zipContent.files[file.path]
              let content = `// File: ${file.path}\n// This file was imported from ${projectName}\n// Content could not be loaded`

              if (zipFile && !zipFile.dir) {
                try {
                  // Try to detect if it's a binary file
                  const fileExtension = file.path.split(".").pop()?.toLowerCase()
                  const binaryExtensions = [
                    "jpg",
                    "jpeg",
                    "png",
                    "gif",
                    "bmp",
                    "ico",
                    "pdf",
                    "doc",
                    "docx",
                    "xls",
                    "xlsx",
                    "ppt",
                    "pptx",
                    "zip",
                    "rar",
                    "tar",
                    "gz",
                    "exe",
                    "dll",
                  ]

                  if (binaryExtensions.includes(fileExtension || "")) {
                    content = `// Binary file: ${file.path}\n// This file was imported from ${projectName}\n// Binary content cannot be displayed`
                  } else {
                    content = await zipFile.async("string")
                  }
                } catch (error) {
                  console.error(`Error reading file ${file.path}:`, error)
                  content = `// File: ${file.path}\n// Error reading file content: ${error instanceof Error ? error.message : "Unknown error"}`
                }
              } else if (zipFile && zipFile.dir) {
                content = `// Directory: ${file.path}\n// This is a directory, not a file`
              } else {
                console.warn(`File not found in ZIP: ${file.path}`)
              }

              return {
                ...file,
                content: content,
                language: getLanguageFromPath(file.path),
              }
            }),
          )

          console.log("Files processed successfully:", filesWithContent.length)

          // Call the provided onStartChat function directly
          if (typeof onStartChat === "function") {
            onStartChat(filesWithContent, projectName.replace(/\.(zip|rar|7z|tar|gz)$/i, ""))
          } else {
            console.error("onStartChat is not a function:", onStartChat)
            alert("Project uploaded successfully, but the chat could not be started. Please try again.")
          }
        } catch (zipError) {
          console.error("Error processing ZIP content:", zipError)
          throw new Error(
            `Failed to process ZIP file: ${zipError instanceof Error ? zipError.message : "Unknown error"}`,
          )
        }
      } catch (error) {
        console.error("Error processing uploaded project:", error)
        alert(
          `Error processing the uploaded project: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.`,
        )
      }
    },
    [uploadedZipFile, onStartChat],
  )

  // Also update the handleStartChat function to directly call onStartChat:
  const handleStartChat = () => {
    try {
      const selectedFiles = getSelectedFiles(uploadedFiles)

      if (!selectedFiles || selectedFiles.length === 0) {
        alert("No files selected. Please select at least one file to continue.")
        return
      }

      // Process the files and start the chat
      handleStartChatWithProject(selectedFiles, projectName)

      // Close the modal
      resetModal()
      onClose()
    } catch (error) {
      console.error("Error in handleStartChat:", error)
      alert(`Error starting chat: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.`)
    }
  }

  const getSelectedFiles = (nodes: FileNode[]): FileNode[] => {
    const selected: FileNode[] = []
    nodes.forEach((node) => {
      if (node.selected) {
        if (node.type === "file") {
          selected.push(node)
        }
      }
      if (node.children) {
        selected.push(...getSelectedFiles(node.children))
      }
    })
    return selected
  }

  const renderFileTree = (nodes: FileNode[], depth = 0) => {
    return nodes.map((node) => (
      <div key={node.path} style={{ marginLeft: `${depth * 20}px` }}>
        <div className="flex items-center py-1 hover:bg-gray-50 rounded group">
          {node.type === "folder" && (
            <button onClick={() => toggleExpanded(node.path)} className="p-1 hover:bg-gray-200 rounded mr-1">
              {node.expanded ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
          )}
          {node.type === "file" && <div className="w-6" />}

          <div className="flex items-center flex-1 min-w-0">
            {node.type === "folder" ? (
              <Folder className="h-4 w-4 text-blue-500 mr-2 flex-shrink-0" />
            ) : (
              <File className="h-4 w-4 text-gray-500 mr-2 flex-shrink-0" />
            )}
            <span className="text-sm text-gray-700 flex-1 truncate" title={node.name}>
              {node.name}
            </span>
            {node.type === "file" && node.size && (
              <span className="text-xs text-gray-400 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {formatFileSize(node.size)}
              </span>
            )}
          </div>

          <button onClick={() => toggleFileSelection(node.path)} className="ml-2 p-1 flex-shrink-0">
            <div
              className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                node.selected ? "bg-black border-black" : "border-gray-300 hover:border-gray-400"
              }`}
            >
              {node.selected && (
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
          </button>
        </div>

        {node.type === "folder" && node.expanded && node.children && (
          <div>{renderFileTree(node.children, depth + 1)}</div>
        )}
      </div>
    ))
  }

  const selectedCount = countSelectedFiles(uploadedFiles)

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
      case "py":
        return "python"
      case "java":
        return "java"
      case "cpp":
      case "c":
        return "cpp"
      case "php":
        return "php"
      case "rb":
        return "ruby"
      case "go":
        return "go"
      case "rs":
        return "rust"
      case "sql":
        return "sql"
      case "xml":
        return "xml"
      case "scss":
      case "sass":
        return "scss"
      case "less":
        return "less"
      case "vue":
        return "vue"
      case "svelte":
        return "svelte"
      default:
        return "text"
    }
  }

  if (showFileSelection) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogOverlay className="bg-black/20 backdrop-blur-sm" />
        <DialogContent className="sm:max-w-2xl bg-white/95 backdrop-blur-md rounded-2xl border-0 shadow-2xl p-0 overflow-hidden">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-2">Upload a Project</h2>
            <p className="text-gray-600 mb-6">
              Bring your existing work into v0. Select the files you want to include in the chat from {projectName}.
            </p>

            <div className="max-h-96 overflow-y-auto border rounded-lg p-3 bg-gray-50">
              {uploadedFiles.length > 0 ? (
                renderFileTree(uploadedFiles)
              ) : (
                <div className="text-center text-gray-500 py-8">No files found in the uploaded archive.</div>
              )}
            </div>

            <div className="flex justify-between items-center mt-6">
              <span className="text-sm text-gray-500">{selectedCount} files selected</span>
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleClose} className="px-4 py-2 rounded-md">
                  Cancel
                </Button>
                <Button
                  className="px-4 py-2 rounded-md bg-black text-white hover:bg-gray-800"
                  disabled={selectedCount === 0}
                  onClick={handleStartChat}
                >
                  Start Chat
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogOverlay className="bg-black/20 backdrop-blur-sm" />
      <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-md rounded-2xl border-0 shadow-2xl p-0 overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-2">Upload a Project</h2>
          <p className="text-gray-600 mb-6">
            Bring your existing work into v0. Import a zip folder and select the files you want to include in the chat.
          </p>

          <div
            className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer ${
              isDragging ? "border-blue-500 bg-blue-50" : "border-gray-300"
            } ${isProcessing ? "pointer-events-none opacity-50" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleBrowseClick}
          >
            <Upload className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-gray-500 text-center">
              {isProcessing ? (
                "Processing files..."
              ) : (
                <>
                  Drop your project here or <span className="text-blue-500">click to browse</span>
                </>
              )}
            </p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".zip,.rar,.7z,.tar,.gz"
            />
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={handleClose} className="px-4 py-2 rounded-md">
              Cancel
            </Button>
            <Button
              className="px-4 py-2 rounded-md bg-gray-200 text-gray-800 hover:bg-gray-300"
              disabled={isProcessing}
            >
              Start Chat
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
