"use client"

import { useState, useEffect, useRef } from "react"
import { tokenizeLine } from "@/lib/syntax-highlighter"
import type { JSX } from "react/jsx-runtime" // Import JSX to fix the undeclared variable error

interface EditorSuggestion {
  text: string
  type: "keyword" | "function" | "variable" | "property" | "class" | "module"
  description?: string
}

interface CodeEditorProps {
  content: string
  language: string
  isLiveCoding?: boolean
  readOnly?: boolean
}

export function CodeEditor({ content, language, isLiveCoding = false, readOnly = true }: CodeEditorProps) {
  const [suggestions, setSuggestions] = useState<EditorSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [cursorPosition, setCursorPosition] = useState({ line: 0, column: 0 })
  const [suggestionPosition, setSuggestionPosition] = useState({ top: 0, left: 0 })
  const [selectedSuggestion, setSelectedSuggestion] = useState(0)
  const editorRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<(HTMLDivElement | null)[]>([])

  // JavaScript language suggestions
  const jsSuggestions: Record<string, EditorSuggestion[]> = {
    // Common keywords
    im: [
      { text: "import", type: "keyword", description: "ES module import" },
      { text: "implements", type: "keyword", description: "TypeScript interface implementation" },
    ],
    fr: [
      { text: "from", type: "keyword", description: "ES module import source" },
      { text: "function", type: "keyword", description: "Function declaration" },
    ],
    co: [
      { text: "const", type: "keyword", description: "Constant variable declaration" },
      { text: "console.log", type: "function", description: "Log to console" },
      { text: "constructor", type: "function", description: "Class constructor" },
    ],
    le: [{ text: "let", type: "keyword", description: "Block-scoped variable declaration" }],
    fu: [{ text: "function", type: "keyword", description: "Function declaration" }],
    cl: [
      { text: "class", type: "keyword", description: "ES6 class declaration" },
      { text: "console.log", type: "function", description: "Log to console" },
    ],
    re: [
      { text: "return", type: "keyword", description: "Return statement" },
      { text: "React", type: "module", description: "React library" },
      { text: "require", type: "function", description: "CommonJS module import" },
    ],
    as: [
      { text: "async", type: "keyword", description: "Async function declaration" },
      { text: "await", type: "keyword", description: "Await expression" },
    ],
    ex: [
      { text: "export", type: "keyword", description: "ES module export" },
      { text: "extends", type: "keyword", description: "Class inheritance" },
    ],
    us: [
      { text: "useEffect", type: "function", description: "React hook" },
      { text: "useState", type: "function", description: "React hook" },
      { text: "useRef", type: "function", description: "React hook" },
      { text: "useCallback", type: "function", description: "React hook" },
      { text: "useMemo", type: "function", description: "React hook" },
    ],
    do: [
      { text: "document", type: "variable", description: "DOM document object" },
      { text: "document.getElementById", type: "function", description: "Get element by ID" },
      { text: "document.querySelector", type: "function", description: "Query selector" },
    ],
    // Common objects and methods
    ar: [
      { text: "Array", type: "class", description: "Array constructor" },
      { text: "Array.from", type: "function", description: "Create array from iterable" },
      { text: "Array.isArray", type: "function", description: "Check if value is array" },
    ],
    pr: [
      { text: "Promise", type: "class", description: "Promise constructor" },
      { text: "Promise.all", type: "function", description: "Wait for all promises" },
      { text: "Promise.race", type: "function", description: "Wait for first promise" },
    ],
  }

  // Simulate cursor position update during live coding
  useEffect(() => {
    if (isLiveCoding && content) {
      const lines = content.split("\n")
      const lastLine = lines.length - 1
      const lastColumn = lines[lastLine]?.length || 0
      setCursorPosition({ line: lastLine, column: lastColumn })
    }
  }, [content, isLiveCoding])

  // Check for suggestion triggers
  useEffect(() => {
    if (!isLiveCoding || (language !== "javascript" && language !== "typescript")) return

    const lines = content.split("\n")
    const currentLine = lines[cursorPosition.line] || ""
    const textBeforeCursor = currentLine.substring(0, cursorPosition.column)

    // Find the word being typed
    const wordMatch = textBeforeCursor.match(/[a-zA-Z0-9_]+$/)

    if (wordMatch) {
      const word = wordMatch[0].toLowerCase()
      if (word.length >= 2) {
        // Find matching suggestions
        const prefix = word.substring(0, 2)
        const matchingSuggestions = jsSuggestions[prefix] || []

        // Filter suggestions that start with the typed word
        const filteredSuggestions = matchingSuggestions.filter((s) => s.text.toLowerCase().startsWith(word))

        if (filteredSuggestions.length > 0) {
          setSuggestions(filteredSuggestions)
          setShowSuggestions(true)
          setSelectedSuggestion(0)

          // Position the suggestion box
          if (lineRefs.current[cursorPosition.line]) {
            const lineElement = lineRefs.current[cursorPosition.line]
            if (lineElement) {
              const rect = lineElement.getBoundingClientRect()
              // Calculate position based on cursor and word length
              const charWidth = 8 // Approximate character width
              const left = (cursorPosition.column - word.length) * charWidth

              setSuggestionPosition({
                top: rect.height,
                left: left,
              })
            }
          }
        } else {
          setShowSuggestions(false)
        }
      } else {
        setShowSuggestions(false)
      }
    } else {
      setShowSuggestions(false)
    }
  }, [cursorPosition, content, isLiveCoding, language])

  // Render a line of code with syntax highlighting
  const renderCodeLine = (line: string, lineIndex: number, isLastLine: boolean) => {
    const tokens = tokenizeLine(line)
    const isActiveLine = lineIndex === cursorPosition.line
    const isCurrentLiveLine = isLastLine && isLiveCoding

    return (
      <div
        key={`line-${lineIndex}`}
        ref={(el) => (lineRefs.current[lineIndex] = el)}
        className={`h-5 flex items-start relative ${isActiveLine ? "bg-gray-50" : ""} ${isCurrentLiveLine ? "bg-blue-500" : ""}`}
      >
        <span className="whitespace-pre font-mono text-sm">
          {tokens.map((token, tokenIndex) => (
            <span key={`token-${tokenIndex}`} className={`${getTokenStyle(token.type)}`}>
              {token.value}
            </span>
          ))}
          {isLastLine && isLiveCoding && <span className="animate-pulse bg-blue-500 w-2 h-5 ml-1 rounded-sm"></span>}
        </span>

        {/* Suggestions popup */}
        {showSuggestions && isActiveLine && (
          <div
            className="absolute z-10 bg-white border border-gray-200 shadow-lg rounded-md overflow-hidden"
            style={{
              top: suggestionPosition.top + "px",
              left: suggestionPosition.left + "px",
              minWidth: "200px",
            }}
          >
            <div className="max-h-60 overflow-y-auto">
              {suggestions.map((suggestion, index) => (
                <div
                  key={suggestion.text}
                  className={`px-3 py-1 flex items-center ${index === selectedSuggestion ? "bg-blue-100" : "hover:bg-gray-100"}`}
                >
                  <div className="mr-2">{getSuggestionIcon(suggestion.type)}</div>
                  <div>
                    <div className="font-medium">{suggestion.text}</div>
                    {suggestion.description && <div className="text-xs text-gray-500">{suggestion.description}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Get token style based on type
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

  // Get icon for suggestion type
  const getSuggestionIcon = (type: string): JSX.Element => {
    switch (type) {
      case "keyword":
        return <span className="text-purple-600 text-xs">K</span>
      case "function":
        return <span className="text-blue-600 text-xs">ƒ</span>
      case "variable":
        return <span className="text-orange-600 text-xs">V</span>
      case "property":
        return <span className="text-teal-600 text-xs">P</span>
      case "class":
        return <span className="text-yellow-600 text-xs">C</span>
      case "module":
        return <span className="text-green-600 text-xs">M</span>
      default:
        return <span className="text-gray-600 text-xs">?</span>
    }
  }

  if (!content) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <p className="text-gray-400">No code to display</p>
      </div>
    )
  }

  const lines = content.split("\n")

  return (
    <div ref={editorRef} className="h-full overflow-auto bg-white" style={{ scrollbarWidth: "thin" }}>
      <div className="py-4 pl-4 pr-4">{lines.map((line, i) => renderCodeLine(line, i, i === lines.length - 1))}</div>
    </div>
  )
}
