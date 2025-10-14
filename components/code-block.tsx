"use client"

interface CodeBlockProps {
  code: string
  language: string
}

export function CodeBlock({ code, language }: CodeBlockProps) {
  // Map file extensions to class names for basic styling
  const getLanguageClass = (lang: string) => {
    const map: Record<string, string> = {
      js: "language-javascript",
      jsx: "language-jsx",
      ts: "language-typescript",
      tsx: "language-tsx",
      css: "language-css",
      json: "language-json",
      md: "language-markdown",
      html: "language-html",
    }
    return map[lang] || "language-javascript"
  }

  return (
    <div className="p-4">
      <pre className="rounded-md bg-gray-50 p-4 overflow-x-auto text-sm font-mono text-gray-800 whitespace-pre">
        <code className={getLanguageClass(language)}>{code}</code>
      </pre>
    </div>
  )
}
