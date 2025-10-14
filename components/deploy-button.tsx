"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ExternalLink, AlertCircle, Globe, Copy, X, RefreshCw } from "lucide-react"
import { deployToVercel } from "@/lib/deploy-service"
import { cn } from "@/lib/utils"

interface DeployButtonProps {
  files: Array<{
    path: string
    content: string
    language: string
  }>
  projectName?: string
  className?: string
  onRequestAiFix: (prompt: string) => void
}

export function DeployButton({ files, projectName = "v0-project", className, onRequestAiFix }: DeployButtonProps) {
  const [isDeploying, setIsDeploying] = useState(false)
  const [deploymentUrl, setDeploymentUrl] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [logs, setLogs] = useState<string[]>([])
  const [showPopup, setShowPopup] = useState(false)
  const [deploymentId, setDeploymentId] = useState<string>("")
  const [deploymentStatus, setDeploymentStatus] = useState<"idle" | "deploying" | "success" | "error">("idle")
  const [hasDeployedBefore, setHasDeployedBefore] = useState(false)
  const [lastDeployedFiles, setLastDeployedFiles] = useState<string>("")

  // Hardcoded Vercel token - no modal needed
  const VERCEL_TOKEN = "wxzDJMxrcpJzZA5u6Dq13ohE"

  const addLog = (message: string) => {
    setLogs((prev) => [...prev, message])
  }

  // Clean ANSI color codes from text
  const cleanAnsiCodes = (text: string) => {
    return text.replace(/\x1b\[[0-9;]*m/g, "")
  }

  // Get the actual error from logs - enhanced to capture full error context including code snippets
  const getActualError = () => {
    const allLogs = logs.join("\n")
    const cleanLogs = cleanAnsiCodes(allLogs)

    // Look for the complete error block with all context lines
    const completeErrorPattern = /Error:\s*([^\n\r]+)[\s\S]*?,-\[([^\]]+)\]([\s\S]*?)`----/
    const completeMatch = cleanLogs.match(completeErrorPattern)
    if (completeMatch) {
      const [, errorMsg, filePath, codeBlock] = completeMatch

      // Extract file name from path
      const fileName = filePath.split("/").pop() || filePath

      // Clean and format the code block
      const lines = codeBlock.split("\n")
      const cleanedLines = []
      let errorLineFound = false

      for (const line of lines) {
        // Skip empty lines at the start
        if (!line.trim() && cleanedLines.length === 0) continue

        // Clean line numbers and formatting
        let cleanLine = line
          .replace(/\[\d+m/g, "") // Remove ANSI codes
          .replace(/^\s*\[\d+\]\s*\|\s*/, "") // Remove line number prefix
          .replace(/^\s*\d+\s*\|\s*/, "") // Remove simple line numbers

        // Mark error location
        if (line.includes("^^^") || line.includes("^")) {
          cleanLine = "    ^^^^ Error here"
          errorLineFound = true
        }

        if (cleanLine.trim()) {
          cleanedLines.push(cleanLine)
        }
      }

      const codeContext = cleanedLines.join("\n")
      return `${errorMsg} in ${fileName}\n\nCode context:\n${codeContext}`
    }

    // Alternative pattern for different error formats
    const altErrorPattern =
      /Error:\s*([^\n\r]+)[\s\S]*?\/([^/\s]+\.tsx?)[^:]*:(\d+):(\d+)[\s\S]*?(\d+\s*\|[\s\S]*?)(?=Build log|$)/
    const altMatch = cleanLogs.match(altErrorPattern)
    if (altMatch) {
      const [, errorMsg, file, line, col, context] = altMatch

      // Clean the context
      const cleanContext = context
        .split("\n")
        .map((line) => {
          // Remove ANSI codes and line prefixes
          return line
            .replace(/\[\d+m/g, "")
            .replace(/^\s*\[\d+\]\s*\|\s*/, "")
            .replace(/^\s*\d+\s*\|\s*/, "")
            .replace(/^\s*:\s*\^\^\^.*$/, "    ^^^^ Error here")
        })
        .filter((line) => line.trim())
        .join("\n")

      return `${errorMsg} in ${file} at line ${line}:${col}\n\nCode context:\n${cleanContext}`
    }

    // Look for any error with file path and line numbers
    const fileErrorPattern = /Error:\s*([^\n\r]+)[\s\S]*?\/([^/\s]+\.tsx?)[^:]*:(\d+):(\d+)/
    const fileMatch = cleanLogs.match(fileErrorPattern)
    if (fileMatch) {
      const [, errorMsg, file, line, col] = fileMatch
      return `${errorMsg} in ${file} at line ${line}:${col}`
    }

    // Look for build errors
    const buildErrorPattern = /Build failed because of (.*?)[\n\r].*?error: script ".*?" exited with code (\d+)/s
    const buildMatch = cleanLogs.match(buildErrorPattern)
    if (buildMatch) {
      const [, reason, code] = buildMatch
      return `Build failed: ${reason}. Script exited with code ${code}.`
    }

    // Look for TypeScript errors
    const tsErrorPattern = /Type error:\s*(.*?)[\n\r].*?in (.*?)[\n\r]/s
    const tsMatch = cleanLogs.match(tsErrorPattern)
    if (tsMatch) {
      const [, error, file] = tsMatch
      return `TypeScript Error: ${error} in ${file}`
    }

    // Look for module resolution errors
    const moduleErrorPattern = /Module not found:\s*(.*?)[\n\r]/
    const moduleMatch = cleanLogs.match(moduleErrorPattern)
    if (moduleMatch) {
      return `Module Error: ${moduleMatch[1]}`
    }

    // Extract from error logs as fallback
    const errorLogs = logs.filter(
      (log) =>
        log.includes("❌") ||
        log.includes("Error:") ||
        log.includes("failed") ||
        log.includes("SyntaxError") ||
        log.includes("TypeError") ||
        log.includes("Build failed") ||
        log.includes("exited with code") ||
        log.includes("Unexpected token") ||
        log.includes("Expected"),
    )

    if (errorLogs.length > 0) {
      // Get the most recent detailed error
      for (const log of errorLogs.reverse()) {
        const cleanLog = cleanAnsiCodes(log)
        const errorText = cleanLog.replace(/^\[.*?\]\s*❌?\s*/, "").trim()

        // Skip generic messages
        if (
          errorText.includes("Publication failed: Deployment failed") ||
          errorText.includes("You can try again") ||
          errorText.length < 15
        ) {
          continue
        }

        if (errorText.length > 25) {
          return errorText
        }
      }
    }

    // Fallback
    return error || "Deployment failed"
  }

  // Filter out v0 boilerplate files
  const getProjectFiles = () => {
    const excludedPaths = [
      "components/theme-provider.tsx",
      "hooks/use-mobile.tsx",
      "hooks/use-toast.ts",
      "lib/utils.ts",
      "next.config.mjs",
      "postcss.config.mjs",
      "tailwind.config.ts",
      "tsconfig.json",
      "components.json",
    ]

    const excludedPrefixes = ["components/ui/"]

    return files.filter((file) => {
      if (excludedPaths.includes(file.path)) {
        return false
      }
      if (excludedPrefixes.some((prefix) => file.path.startsWith(prefix))) {
        return false
      }
      return true
    })
  }

  const handlePublishClick = () => {
    const projectFiles = getProjectFiles()

    if (projectFiles.length === 0) {
      setError("No project files to publish. Create some components or pages first.")
      setDeploymentStatus("error")
      setShowPopup(true)
      return
    }

    // Clear any previous errors
    setError("")

    // If we have deployed before, always show the popup first
    if (hasDeployedBefore) {
      setShowPopup(true)
      return
    }

    // If this IS the first deployment, deploy immediately
    startDeployment()
  }

  const handleClosePopup = () => {
    setShowPopup(false)
    // Clear error state when closing popup so publish button shows again
    if (deploymentStatus === "error") {
      setError("")
      setDeploymentStatus("idle")
    }
  }

  const generateFilesHash = (files: Array<{ path: string; content: string }>) => {
    return files.map((f) => `${f.path}:${f.content}`).join("|")
  }

  const startDeployment = async () => {
    const projectFiles = getProjectFiles()

    setIsDeploying(true)
    setDeploymentStatus("deploying")
    setError("")
    setLogs([])
    setShowPopup(true)

    try {
      // Convert files to the format expected by deployToVercel
      const deployFiles = projectFiles.map((file) => ({
        path: file.path,
        content: file.content,
      }))

      const result = await deployToVercel({
        files: deployFiles,
        projectName: projectName.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        token: VERCEL_TOKEN,
        onLog: addLog,
      })

      setDeploymentUrl(result.url)
      setDeploymentId(result.id || "")
      setDeploymentStatus("success")
      setHasDeployedBefore(true)

      // Store the deployed files hash
      const currentFilesHash = generateFilesHash(deployFiles)
      setLastDeployedFiles(currentFilesHash)

      // Notify preview component to load the URL
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("deployment-complete", {
            detail: { url: result.url, id: result.id },
          }),
        )
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Publication failed"

      // Enhanced error extraction
      const getActualErrorFallback = (content: string): string => {
        // Try to extract the full error context including code snippet
        const fullErrorMatch = content.match(/Error:\s*(.+?)(?:\n.*?,-\[.*?\n(?:.*?\n)*?.*?`----)/s)
        if (fullErrorMatch) {
          return fullErrorMatch[0].replace(/\[[\d;]+m/g, "").trim()
        }

        // Try to extract syntax errors with file context
        const syntaxErrorMatch = content.match(
          /Error:\s*(.+?)\n\s*,-\[.*?([^:]+):(\d+):(\d+)\]\n((?:.*?\n)*?).*?`----/s,
        )
        if (syntaxErrorMatch) {
          const [, errorMsg, filePath, line, col, codeContext] = syntaxErrorMatch
          const fileName = filePath.split("/").pop() || filePath
          const cleanCodeContext = codeContext.replace(/\[[\d;]+m/g, "").trim()
          return `${errorMsg.trim()} in ${fileName} at line ${line}:${col}\n\n${cleanCodeContext}`
        }

        // Try to extract TypeScript errors
        const tsErrorMatch = content.match(/Error:\s*(.+?)\n.*?([^/\s]+\.tsx?):(\d+):(\d+)/s)
        if (tsErrorMatch) {
          const [, errorMsg, fileName, line, col] = tsErrorMatch
          return `${errorMsg.trim()} in ${fileName} at line ${line}:${col}`
        }

        // Try to extract build errors
        const buildErrorMatch = content.match(/Error:\s*(.+?)(?:\n|$)/s)
        if (buildErrorMatch) {
          return buildErrorMatch[1].trim()
        }

        return content.includes("Deployment failed") ? content : `Deployment failed: ${content}`
      }

      const actualError = getActualError()
      setError(actualError)
      addLog(`❌ ${actualError}`)
      setDeploymentStatus("error")
    } finally {
      setIsDeploying(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const getTimeAgo = () => {
    if (deploymentStatus === "success") {
      return "Just now"
    }
    return "1m ago"
  }

  const handleFix = () => {
    onRequestAiFix(getActualError())
    setShowPopup(false)
    setDeploymentStatus("idle")
    setError("")
    setLogs([])
  }

  const hasFileChanges = () => {
    if (!lastDeployedFiles) return true
    const currentFiles = getProjectFiles().map((file) => ({
      path: file.path,
      content: file.content,
    }))
    const currentHash = generateFilesHash(currentFiles)
    return currentHash !== lastDeployedFiles
  }

  const projectFiles = getProjectFiles()

  return (
    <div className={cn("relative", className)}>
      <Button
        onClick={handlePublishClick}
        disabled={isDeploying || projectFiles.length === 0}
        className={cn("flex items-center gap-2", isDeploying && "opacity-75")}
      >
        {isDeploying ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
            Publishing...
          </>
        ) : (
          "Publish"
        )}
      </Button>

      {/* Error Display */}
      {error && !showPopup && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md mt-2">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-800 font-medium">Publication failed</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Deployment Popup */}
      {showPopup && (
        <div className="absolute top-full -left-32 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {deploymentStatus === "deploying" && "Deploying..."}
                {deploymentStatus === "success" && "Deployment Complete"}
                {deploymentStatus === "error" && "Deployment Failed"}
                {deploymentStatus === "idle" && hasDeployedBefore && "Deployment Complete"}
              </h3>
              <Button variant="ghost" size="icon" onClick={handleClosePopup} className="h-6 w-6">
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Deployment Logs */}
            {deploymentStatus === "deploying" && (
              <div className="mb-4">
                <div className="bg-gray-50 rounded-lg p-3 max-h-40 overflow-y-auto font-mono text-xs">
                  {logs.map((log, index) => (
                    <div key={index} className="text-gray-700 mb-1">
                      {log}
                    </div>
                  ))}
                  {isDeploying && logs.length === 0 && (
                    <div className="flex items-center gap-2 text-blue-600">
                      <div className="animate-spin rounded-full h-3 w-3 border border-current border-t-transparent"></div>
                      <span>Starting deployment...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Success State or Idle State with Previous Deployment */}
            {(deploymentStatus === "success" || (deploymentStatus === "idle" && hasDeployedBefore)) && (
              <>
                {/* Preview Image */}
                <div className="w-full h-32 bg-gray-100 rounded-lg mb-4 flex items-center justify-center border">
                  <div className="text-center">
                    <Globe className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Preview Available</p>
                  </div>
                </div>

                {/* Deployment URL */}
                <div className="mb-4">
                  <div className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                    <span className="text-sm font-mono text-gray-700 flex-1 truncate">{deploymentUrl}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(deploymentUrl)}
                      className="h-6 w-6"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => window.open(deploymentUrl, "_blank")}
                      className="h-6 w-6"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Last updated {getTimeAgo()}</span>
                  <span className="text-gray-400">•</span>
                  <span>{deploymentId.slice(-4) || "prod"}</span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mb-2">
                  <Button
                    variant="outline"
                    onClick={() => window.open(deploymentUrl, "_blank")}
                    className="flex-1 text-xs"
                  >
                    <Globe className="h-3 w-3 mr-1" />
                    View on Vercel
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      console.log("Add domain clicked")
                    }}
                    className="flex-1 text-xs"
                  >
                    Add a Domain
                  </Button>
                </div>

                <Button
                  variant="default"
                  onClick={() => {
                    setShowPopup(false)
                    startDeployment()
                  }}
                  className="w-full bg-black text-white hover:bg-gray-800 text-xs"
                >
                  {hasFileChanges() ? "Deploy Changes" : "Redeploy"}
                </Button>
              </>
            )}

            {/* Error State */}
            {deploymentStatus === "error" && (
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600 mb-2 font-semibold">Deployment Stopped</p>
                <p className="text-red-600 mb-4 text-sm">{error}</p>
                <div className="space-y-2">
                  <Button onClick={handleFix} variant="outline" className="w-full bg-transparent">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Get AI Fix
                  </Button>
                  <Button onClick={startDeployment} variant="default" className="w-full">
                    Try Again
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
