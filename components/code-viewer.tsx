"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { FileTree } from "@/components/file-tree"
import { CodeEditor } from "@/components/code-editor"

interface File {
  name: string
  path: string
  content: string
  language: string
  isActive?: boolean
}

interface CodeViewerProps {
  files: File[]
  projectName: string
  selectedFileFromVersion?: { name: string; content: string; language: string; path: string } | null
  currentLiveFile?: string
  isLiveCoding?: boolean
}

interface Token {
  type: "keyword" | "string" | "comment" | "number" | "tag" | "attribute" | "text" | "punctuation"
  value: string
}

interface WrappedLine {
  originalLineNumber: number
  content: string
  isWrapped: boolean
}

export function CodeViewer({
  files,
  projectName,
  selectedFileFromVersion,
  currentLiveFile,
  isLiveCoding = false,
}: CodeViewerProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [wrappedLines, setWrappedLines] = useState<WrappedLine[]>([])
  const [containerWidth, setContainerWidth] = useState(0)
  const codeRef = useRef<HTMLDivElement>(null)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-select file when files are first generated - FIXED
  useEffect(() => {
    if (files.length > 0 && !selectedFile) {
      setSelectedFile(files[0])
    }
  }, [files]) // Only depend on files.length, not selectedFile

  // Handle live file switching during code generation - FIXED
  useEffect(() => {
    if (currentLiveFile && isLiveCoding && files.length > 0) {
      const liveFile = files.find((f) => f.path === currentLiveFile)
      if (liveFile) {
        setSelectedFile((prev) => {
          // Only update if it's actually different
          if (!prev || prev.path !== currentLiveFile) {
            return liveFile
          }
          return prev
        })
      }
    }
  }, [currentLiveFile, isLiveCoding, files]) // Remove selectedFile from dependencies

  // Update selected file content during live coding - FIXED
  useEffect(() => {
    if (selectedFile && isLiveCoding) {
      const updatedFile = files.find((f) => f.path === selectedFile.path)
      if (updatedFile && updatedFile.content !== selectedFile.content) {
        setSelectedFile(updatedFile)

        // Auto-scroll to bottom during live coding
        if (scrollRef.current) {
          setTimeout(() => {
            if (scrollRef.current) {
              scrollRef.current.scrollTop = scrollRef.current.scrollHeight
            }
          }, 50)
        }
      }
    }
  }, [files, selectedFile?.path, selectedFile?.content, isLiveCoding]) // More specific dependencies

  // Handle file selection from version control - FIXED
  useEffect(() => {
    if (selectedFileFromVersion) {
      const fileToSelect = files.find((f) => f.path === selectedFileFromVersion.path) || {
        name: selectedFileFromVersion.name,
        path: selectedFileFromVersion.path,
        content: selectedFileFromVersion.content,
        language: selectedFileFromVersion.language,
      }
      setSelectedFile(fileToSelect)
    }
  }, [selectedFileFromVersion?.path, selectedFileFromVersion?.content, files])

  // Remove the problematic useEffect that checks if selectedFile exists in files
  // Replace with a more stable version
  useEffect(() => {
    if (selectedFile && files.length > 0) {
      const fileExists = files.some((f) => f.path === selectedFile.path)
      if (!fileExists) {
        setSelectedFile(files[0])
      }
    }
  }, [files.length, selectedFile?.path])

  // Add useEffect to listen for file system updates from terminal
  useEffect(() => {
    const handleFileSystemUpdate = (event: CustomEvent) => {
      const newFiles = event.detail
      // This will be handled by parent component that manages files
      console.log("File system updated from terminal:", newFiles)
    }

    window.addEventListener("fileSystemUpdate", handleFileSystemUpdate as EventListener)

    return () => {
      window.removeEventListener("fileSystemUpdate", handleFileSystemUpdate as EventListener)
    }
  }, [])

  // Also add real-time file content updates when commands are executed
  useEffect(() => {
    // Check if the current file is being modified by terminal commands
    if (selectedFile && isLiveCoding) {
      const currentFileContent = files.find((f) => f.path === selectedFile.path)?.content
      if (currentFileContent && currentFileContent !== selectedFile.content) {
        setSelectedFile({
          ...selectedFile,
          content: currentFileContent,
        })
      }
    }
  }, [files, selectedFile, isLiveCoding])

  // Set up ResizeObserver to watch container width changes
  useEffect(() => {
    if (!codeRef.current) return

    const handleResize = (entries: ResizeObserverEntry[]) => {
      for (const entry of entries) {
        const { width } = entry.contentRect
        setContainerWidth((prevWidth) => {
          // Only update if width actually changed to prevent unnecessary re-renders
          if (Math.abs(prevWidth - width) > 1) {
            return width
          }
          return prevWidth
        })
      }
    }

    resizeObserverRef.current = new ResizeObserver(handleResize)
    resizeObserverRef.current.observe(codeRef.current)

    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect()
      }
    }
  }, []) // Remove selectedFile from dependency array

  // Separate useEffect for initial width measurement
  useEffect(() => {
    if (codeRef.current && containerWidth === 0) {
      const rect = codeRef.current.getBoundingClientRect()
      setContainerWidth(rect.width)
    }
  }, [selectedFile, containerWidth])

  // Listen for version changes from header
  useEffect(() => {
    const handleVersionChange = (event: CustomEvent) => {
      const { version, files } = event.detail

      if (files && files.length > 0) {
        // Update the selected file if it exists in the new version
        if (selectedFile) {
          const newSelectedFile = files.find((f: any) => f.path === selectedFile.path)
          if (newSelectedFile) {
            setSelectedFile(newSelectedFile)
          } else {
            setSelectedFile(files[0])
          }
        }
      }
    }

    window.addEventListener("versionChanged", handleVersionChange as EventListener)
    return () => {
      window.removeEventListener("versionChanged", handleVersionChange as EventListener)
    }
  }, [selectedFile])

  // Calculate wrapped lines based on container width
  const calculateWrappedLines = useCallback((content: string, width: number) => {
    if (!content || width <= 0) return []

    const charWidth = 8.4 // Approximate character width in monospace font
    const maxCharsPerLine = Math.max(20, Math.floor((width - 32) / charWidth)) // Minimum 20 chars

    const lines = content.replace(/\n$/, "").split("\n")
    const wrapped: WrappedLine[] = []

    lines.forEach((line, index) => {
      if (line.length <= maxCharsPerLine) {
        wrapped.push({
          originalLineNumber: index + 1,
          content: line,
          isWrapped: false,
        })
      } else {
        // Split long line into multiple wrapped lines
        let remainingLine = line
        let isFirstPart = true

        while (remainingLine.length > 0) {
          const chunk = remainingLine.slice(0, maxCharsPerLine)
          wrapped.push({
            originalLineNumber: isFirstPart ? index + 1 : -1, // -1 for continuation lines
            content: chunk,
            isWrapped: !isFirstPart,
          })
          remainingLine = remainingLine.slice(maxCharsPerLine)
          isFirstPart = false
        }
      }
    })

    return wrapped
  }, [])

  // Recalculate wrapped lines when content or width changes - FIXED
  useEffect(() => {
    if (selectedFile?.content && containerWidth > 0) {
      const newWrappedLines = calculateWrappedLines(selectedFile.content, containerWidth)
      setWrappedLines((prev) => {
        // Only update if the content actually changed
        if (JSON.stringify(prev) !== JSON.stringify(newWrappedLines)) {
          return newWrappedLines
        }
        return prev
      })
    }
  }, [selectedFile?.content, containerWidth]) // Remove calculateWrappedLines from dependencies

  const handleFileSelect = (file: File) => {
    if (file && file.path) {
      setSelectedFile(file)
    }
  }

  const getFileLines = (content: string) => {
    const trimmedContent = content.replace(/\n$/, "")
    return trimmedContent.split("\n").length
  }

  const tokenizeLine = (line: string): Token[] => {
    const tokens: Token[] = []
    let i = 0

    while (i < line.length) {
      const remaining = line.slice(i)

      // Skip whitespace but preserve it
      if (remaining.match(/^\s/)) {
        const whitespaceMatch = remaining.match(/^\s+/)
        if (whitespaceMatch) {
          tokens.push({ type: "text", value: whitespaceMatch[0] })
          i += whitespaceMatch[0].length
          continue
        }
      }

      // Keywords (expanded list)
      const keywordMatch = remaining.match(
        /^(import|export|from|const|let|var|function|return|if|else|for|while|class|interface|type|async|await|try|catch|finally|default|extends|implements|public|private|protected|static|readonly|enum|namespace|declare|module|require|typeof|instanceof|new|this|super|null|undefined|true|false|break|continue|switch|case|do|throw|delete|void|in|of)\b/,
      )
      if (keywordMatch) {
        tokens.push({ type: "keyword", value: keywordMatch[0] })
        i += keywordMatch[0].length
        continue
      }

      // String literals (improved)
      const stringMatch = remaining.match(/^(['"`])((?:\\.|(?!\1)[^\\])*?)\1/)
      if (stringMatch) {
        tokens.push({ type: "string", value: stringMatch[0] })
        i += stringMatch[0].length
        continue
      }

      // Template literals
      const templateMatch = remaining.match(/^`((?:\\.|[^\\`])*?)`/)
      if (templateMatch) {
        tokens.push({ type: "string", value: templateMatch[0] })
        i += templateMatch[0].length
        continue
      }

      // Comments (improved)
      const commentMatch = remaining.match(/^(\/\/.*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/)
      if (commentMatch) {
        tokens.push({ type: "comment", value: commentMatch[0] })
        i += commentMatch[0].length
        continue
      }

      // Numbers (improved)
      const numberMatch = remaining.match(/^\d+(\.\d+)?([eE][+-]?\d+)?/)
      if (numberMatch) {
        tokens.push({ type: "number", value: numberMatch[0] })
        i += numberMatch[0].length
        continue
      }

      // JSX/HTML tags (improved)
      const tagMatch = remaining.match(/^<\/?[a-zA-Z][a-zA-Z0-9-]*/)
      if (tagMatch) {
        tokens.push({ type: "tag", value: tagMatch[0] })
        i += tagMatch[0].length
        continue
      }

      // HTML/JSX attributes
      const attributeMatch = remaining.match(/^[a-zA-Z][a-zA-Z0-9-]*(?=\s*=)/)
      if (attributeMatch) {
        tokens.push({ type: "attribute", value: attributeMatch[0] })
        i += attributeMatch[0].length
        continue
      }

      // Functions and method calls
      const functionMatch = remaining.match(/^[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\()/)
      if (functionMatch) {
        tokens.push({ type: "keyword", value: functionMatch[0] })
        i += functionMatch[0].length
        continue
      }

      // Punctuation and operators (expanded)
      const punctMatch = remaining.match(/^[{}()[\];,.<>=!&|+\-*/%?:~^]/)
      if (punctMatch) {
        tokens.push({ type: "punctuation", value: punctMatch[0] })
        i += punctMatch[0].length
        continue
      }

      // Default: single character as text
      tokens.push({ type: "text", value: remaining[0] })
      i++
    }

    return tokens
  }

  const renderToken = (token: Token, index: number) => {
    const getTokenStyle = (type: string): string => {
      switch (type) {
        case "keyword":
          return "text-purple-600 font-semibold"
        case "string":
          return "text-green-600"
        case "comment":
          return "text-gray-500 italic"
        case "number":
          return "text-blue-600"
        case "tag":
          return "text-red-600"
        case "attribute":
          return "text-red-500"
        case "punctuation":
          return "text-gray-700"
        default:
          return "text-gray-800"
      }
    }

    return (
      <span key={`token-${index}`} className={getTokenStyle(token.type)}>
        {token.value}
      </span>
    )
  }

  const renderWrappedLine = (
    wrappedLine: WrappedLine,
    lineIndex: number,
    isLastLine: boolean,
    showLiveCursor: boolean,
  ) => {
    // Check if this is the current line being written during live coding
    const isCurrentLiveLine = isLastLine && showLiveCursor

    if (wrappedLine.content.length === 0) {
      return (
        <div key={`line-${lineIndex}`} className={`h-5 flex items-start ${isCurrentLiveLine ? "bg-blue-500" : ""}`}>
          <span className="text-gray-800">&nbsp;</span>
          {isLastLine && showLiveCursor && <span className="animate-pulse bg-blue-500 w-2 h-5 ml-1 rounded-sm"></span>}
        </div>
      )
    }

    const tokens = tokenizeLine(wrappedLine.content)
    return (
      <div key={`line-${lineIndex}`} className={`h-5 flex items-start ${isCurrentLiveLine ? "bg-blue-500" : ""}`}>
        <span className="whitespace-pre font-mono text-sm">
          {tokens.map((token, tokenIndex) => renderToken(token, tokenIndex))}
          {isLastLine && showLiveCursor && <span className="animate-pulse bg-blue-500 w-2 h-5 ml-1 rounded-sm"></span>}
        </span>
      </div>
    )
  }

  if (!files.length) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <p className="text-gray-400">No code generated yet</p>
      </div>
    )
  }

  // Detect if this is the active file being live coded
  const isActiveFile = selectedFile && selectedFile.isActive && isLiveCoding
  const showLiveCursor = isActiveFile && selectedFile.path === currentLiveFile

  return (
    <div className="h-full flex bg-white">
      {/* File Tree Sidebar */}
      <div className="w-64 bg-white flex flex-col h-full">
        <div className="p-3 flex-shrink-0 bg-white">
          <h3 className="text-sm font-semibold text-gray-900">Project Files</h3>
        </div>
        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          <div className="p-2">
            <FileTree
              files={files}
              selectedFile={selectedFile}
              onSelectFile={handleFileSelect}
              currentLiveFile={currentLiveFile}
              isLiveCoding={isLiveCoding}
            />
          </div>
        </div>
      </div>

      {/* Code Content Area */}
      <div className="flex-1 flex flex-col h-full">
        {selectedFile ? (
          <>
            {/* File Header */}
            <div className="h-12 px-4 flex items-center justify-between bg-white flex-shrink-0">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-900 font-mono font-medium truncate">{selectedFile.path}</span>
                {showLiveCursor && <span className="text-xs text-blue-600 font-medium animate-pulse">● Live</span>}
              </div>
              <span className="text-xs text-gray-600 font-mono">{getFileLines(selectedFile.content)} lines</span>
            </div>

            {/* Code Content */}
            <div ref={scrollRef} className="flex-1 overflow-auto bg-white code-viewer-scroll">
              {selectedFile && (selectedFile.language === "javascript" || selectedFile.language === "typescript") ? (
                <CodeEditor
                  content={selectedFile.content}
                  language={selectedFile.language}
                  isLiveCoding={showLiveCursor}
                />
              ) : (
                <div className="flex min-h-full">
                  {/* Line Numbers */}
                  <div className="w-12 bg-white flex-shrink-0 select-none">
                    <div className="py-4 pr-2 text-right font-mono text-sm leading-5" style={{ color: "#d0d0d0" }}>
                      {wrappedLines.map((wrappedLine, i) => {
                        const isCurrentLiveLine = i === wrappedLines.length - 1 && showLiveCursor
                        return (
                          <div
                            key={i}
                            className={`h-5 flex items-center justify-end ${isCurrentLiveLine ? "bg-blue-500" : ""}`}
                          >
                            {wrappedLine.originalLineNumber > 0 ? wrappedLine.originalLineNumber : ""}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Code Content */}
                  <div className="flex-1 py-4 pl-4 pr-4 overflow-hidden" ref={codeRef}>
                    <div className="font-mono text-sm leading-5 w-full">
                      {wrappedLines.map((wrappedLine, i) =>
                        renderWrappedLine(wrappedLine, i, i === wrappedLines.length - 1, showLiveCursor),
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-gray-400">Select a file to view its content</p>
          </div>
        )}
      </div>

      {/* Stop Button (shows when code is being generated) */}
      {isLiveCoding && (
        <div className="absolute right-4 bottom-8 z-10">
          <button
            className="bg-black hover:bg-gray-800 text-white w-12 h-12 rounded-full flex items-center justify-center shadow-md"
            onClick={() => {
              const stopEvent = new CustomEvent("stopGeneration")
              window.dispatchEvent(stopEvent)
            }}
          >
            <div className="w-4 h-4 bg-white rounded-sm"></div>
          </button>
        </div>
      )}
    </div>
  )
}
