"use client"
import { useState, useEffect, useRef } from "react"

import {
  AlertCircle,
  RefreshCw,
  Maximize,
  CheckCircle,
  Smartphone,
  Monitor,
  Tablet,
  ExternalLink,
  Globe,
  Eye,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { deployToVercel } from "@/lib/deploy-service"

interface File {
  path: string
  content: string
  language: string
}

interface PreviewProps {
  files: File[]
  projectName?: string
  onRequestFix?: (errorMessage: string) => void
}

interface DeploymentInfo {
  url: string
  type: "preview" | "production"
  timestamp: Date
  status: "deploying" | "ready" | "error"
  id?: string
}

export function Preview({ files, projectName = "v0-project", onRequestFix }: PreviewProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>("")
  const [showConsole, setShowConsole] = useState(false) // This state controls the console panel visibility
  const [logs, setLogs] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"desktop" | "mobile" | "tablet">("desktop")
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [deployment, setDeployment] = useState<DeploymentInfo | null>(null)
  const [isDeploying, setIsDeploying] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const VERCEL_TOKEN = "wxzDJMxrcpJzZA5u6Dq13ohE"

  const addLog = (message: string, type: "info" | "success" | "error" | "deploy" = "info") => {
    const timestamp = new Date().toLocaleTimeString()
    const formattedMessage = `[${timestamp}] ${message}`
    setLogs((prev) => [...prev, formattedMessage])
    if (type === "error") console.error(message)
    else if (type === "success") console.log(`✅ ${message}`)
    else if (type === "deploy") console.log(`🚀 ${message}`)
    else console.log(message)
    if (type === "error" && !showConsole) {
      // Auto-open console for errors only if not already open
      setShowConsole(true)
    }
  }

  useEffect(() => {
    addLog("Publication console ready. Click 'Publish' to publish your app.", "info")
  }, [])

  const getProxiedUrl = (originalUrl: string) => {
    const fullUrl = originalUrl.startsWith("http") ? originalUrl : `https://${originalUrl}`
    return `/api/proxy?url=${encodeURIComponent(fullUrl)}`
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

  const handleVercelDeploy = async (command: string) => {
    if (files.length === 0) {
      addLog("❌ No files to publish. Please create some files first.", "error")
      return
    }
    const isProduction = command.includes("--prod")
    const deploymentType = isProduction ? "production" : "preview"
    setIsDeploying(true)
    setError("")
    setDeployment({ url: "", type: deploymentType, timestamp: new Date(), status: "deploying" })
    addLog(`🚀 Starting ${deploymentType} publication...`, "deploy")
    addLog(`📦 Preparing ${files.length} files for publication`, "info")
    try {
      const deployFiles = files.map((file) => ({ path: file.path, content: file.content }))
      addLog("🔄 Connecting to publishing service...", "info")
      const result = (await Promise.race([
        deployToVercel({
          files: deployFiles,
          projectName: projectName.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
          token: VERCEL_TOKEN,
          onLog: (logMessage) => addLog(logMessage, "info"),
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Publication timed out after 60 seconds")), 60000),
        ),
      ])) as any
      if (!result || !result.url) throw new Error("Invalid response from publishing service")
      setDeployment({ url: result.url, type: deploymentType, timestamp: new Date(), status: "ready", id: result.id })
      addLog(`🎉 Publication successful!`, "success")
      addLog(`🌐 ${isProduction ? "Production" : "Preview"} URL: ${result.url}`, "success")
      if (iframeRef.current) {
        const proxiedUrl = getProxiedUrl(result.url)
        iframeRef.current.src = proxiedUrl
        addLog(`📱 Loading published app in preview via proxy...`, "info")
      }
    } catch (err) {
      let errorMsg = "Publication failed"
      let detailedError = ""

      if (err instanceof Error) {
        detailedError = err.message
        if (err.message.includes("timeout") || err.message.includes("timed out")) {
          errorMsg = "Publication timed out after 60 seconds"
          detailedError =
            "The deployment process exceeded the maximum allowed time. This could be due to large file sizes, network issues, or server load."
        } else if (err.message.includes("401") || err.message.includes("unauthorized")) {
          errorMsg = "Authentication failed"
          detailedError = "Invalid or expired authentication token. Please check your deployment credentials."
        } else if (err.message.includes("403") || err.message.includes("forbidden")) {
          errorMsg = "Access denied"
          detailedError = "Insufficient permissions to deploy to this project. Please check your account permissions."
        } else if (err.message.includes("429") || err.message.includes("rate limit")) {
          errorMsg = "Rate limit exceeded"
          detailedError = "Too many deployment requests. Please wait a moment before trying again."
        } else if (err.message.includes("ENOTFOUND") || err.message.includes("network")) {
          errorMsg = "Network connection failed"
          detailedError = "Unable to connect to the deployment service. Please check your internet connection."
        } else if (err.message.includes("Invalid response")) {
          errorMsg = "Invalid deployment response"
          detailedError =
            "The deployment service returned an unexpected response. This may be a temporary service issue."
        } else {
          errorMsg = err.message
          detailedError = err.message
        }
      }

      setError(errorMsg)
      setIsDeploying(false)
      setDeployment((prev) => (prev ? { ...prev, status: "error" } : null))
      addLog(`❌ Publication failed: ${detailedError}`, "error")

      // Add additional context logs
      if (err instanceof Error && err.stack) {
        addLog(`❌ Error details: ${err.stack.split("\n")[0]}`, "error")
      }
    } finally {
      setIsDeploying(false)
    }
  }

  // Auto-deploy when component mounts and files are available
  useEffect(() => {
    if (files.length > 0 && !deployment && !isDeploying && !error) {
      // Auto-start deployment
      const timer = setTimeout(() => {
        handleVercelDeploy("vercel deploy")
      }, 1000) // Small delay to show the UI has loaded

      return () => clearTimeout(timer)
    }
  }, [files.length]) // Only depend on files.length to avoid infinite loops

  // Keep the existing useEffect for command handling but remove the auto-deploy logic from there
  useEffect(() => {
    const handleTerminalCommand = (event: CustomEvent) => {
      const { command } = event.detail
      if (command.startsWith("vercel deploy")) handleVercelDeploy(command)
    }
    const handleGlobalCommand = (command: string) => {
      if (command.startsWith("vercel deploy")) handleVercelDeploy(command)
    }
    if (typeof window !== "undefined") {
      ;(window as any).previewHandleCommand = handleGlobalCommand
      window.addEventListener("terminal-command", handleTerminalCommand as EventListener)
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("terminal-command", handleTerminalCommand as EventListener)
        delete (window as any).previewHandleCommand
      }
    }
  }, [files, projectName, showConsole])

  useEffect(() => {
    const handleDeploymentComplete = (event: CustomEvent) => {
      const { url, id } = event.detail
      setDeployment({ url, type: "preview", timestamp: new Date(), status: "ready", id })
      if (iframeRef.current) {
        const proxiedUrl = getProxiedUrl(url)
        iframeRef.current.src = proxiedUrl
        addLog(`📱 Loading published app via proxy: ${url}`, "info")
      }
    }
    const handleDeploymentError = (event: CustomEvent) => {
      const { error: deployError } = event.detail
      setIsDeploying(false)
      setError(deployError || "Deployment failed")
      setDeployment((prev) => (prev ? { ...prev, status: "error" } : null))
      addLog(`❌ Deployment failed: ${deployError}`, "error")
    }
    window.addEventListener("deployment-complete", handleDeploymentComplete as EventListener)
    window.addEventListener("deployment-error", handleDeploymentError as EventListener)
    return () => {
      window.removeEventListener("deployment-complete", handleDeploymentComplete as EventListener)
      window.removeEventListener("deployment-error", handleDeploymentError as EventListener)
    }
  }, [])

  const handleRefresh = () => {
    if (iframeRef.current) {
      if (deployment?.url && deployment.status === "ready") {
        const proxiedUrl = getProxiedUrl(deployment.url) + "&t=" + Date.now()
        iframeRef.current.src = proxiedUrl
        addLog("🔄 Refreshing published app", "info")
      } else {
        addLog('⚠️ No published version available. Click "Publish" to publish your app.', "info")
      }
    }
  }

  const handleFullScreen = () => setIsFullScreen(!isFullScreen)
  const handleOpenInNewTab = () => {
    if (deployment?.url && deployment.status === "ready") {
      const url = deployment.url.startsWith("http") ? deployment.url : `https://${deployment.url}`
      window.open(url, "_blank")
    }
  }

  const getViewportClass = () => {
    switch (viewMode) {
      case "mobile":
        return "w-[390px] max-w-[390px]"
      case "tablet":
        return "w-[768px] max-w-[768px]"
      default:
        return "w-full"
    }
  }

  const getDeploymentBadge = () => {
    if (!deployment) return null
    const badgeProps = {
      preview: { variant: "secondary" as const, icon: Eye, text: "Preview" },
      production: { variant: "default" as const, icon: Globe, text: "Live" },
    }
    const { variant, icon: Icon, text } = badgeProps[deployment.type]
    return (
      <Badge
        variant={variant}
        className={cn(
          "flex items-center gap-1",
          deployment.type === "preview"
            ? "bg-blue-100 text-blue-700 border border-blue-200"
            : "bg-green-100 text-green-700 border border-green-200",
        )}
      >
        <Icon className="h-3 w-3" />
        {text}
        {deployment.status === "deploying" && (
          <div className="animate-spin rounded-full h-2 w-2 border border-current border-t-transparent ml-1"></div>
        )}
      </Badge>
    )
  }

  return (
    <div className={cn("flex flex-col", isFullScreen ? "fixed inset-0 z-50 bg-background" : "h-full")}>
      {deployment && (
        <div className="bg-white border-b border-gray-200 flex items-center p-1 space-x-2">
          <Button variant="ghost" size="icon" onClick={handleRefresh} className="h-7 w-7">
            <RefreshCw className="h-4 w-4" />
            <span className="sr-only">Refresh</span>
          </Button>
          <div className="flex-1 flex items-center bg-gray-50 rounded px-3 py-1">
            <Globe className="h-3 w-3 text-gray-400 mr-2" />
            <span className="text-xs text-gray-600 truncate">{deployment?.url || "Ready to publish"}</span>
          </div>
          {getDeploymentBadge()}
          {deployment.url && deployment.status === "ready" && (
            <Button variant="ghost" size="icon" onClick={handleOpenInNewTab} className="h-7 w-7">
              <ExternalLink className="h-4 w-4" />
              <span className="sr-only">Open in new tab</span>
            </Button>
          )}
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode("mobile")}
              className={cn("h-7 w-7", viewMode === "mobile" && "bg-gray-100")}
            >
              <Smartphone className="h-4 w-4" />
              <span className="sr-only">Mobile view</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode("tablet")}
              className={cn("h-7 w-7", viewMode === "tablet" && "bg-gray-100")}
            >
              <Tablet className="h-4 w-4" />
              <span className="sr-only">Tablet view</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode("desktop")}
              className={cn("h-7 w-7", viewMode === "desktop" && "bg-gray-100")}
            >
              <Monitor className="h-4 w-4" />
              <span className="sr-only">Desktop view</span>
            </Button>
          </div>
          <Button variant="ghost" size="icon" onClick={handleFullScreen} className="h-7 w-7">
            <Maximize className="h-4 w-4" />
            <span className="sr-only">Full screen</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowConsole(!showConsole)} className="h-7 text-xs">
            Console
          </Button>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 flex items-center justify-center bg-white overflow-auto">
          {/* Loading state - just spinner, no text */}
          {(isDeploying || (!deployment && !error && files.length > 0)) && (
            <div className="flex items-center justify-center">
              <div className="relative">
                <div className="w-12 h-12 border-2 border-gray-200 rounded-full"></div>
                <div className="absolute top-0 left-0 w-12 h-12 border-2 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
              </div>
            </div>
          )}

          {/* Error state - Apple style */}
          {error && (
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-lg mx-auto">
              {/* Red circle with exclamation mark */}
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-6">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">!</span>
                  </div>
                </div>
              </div>

              {/* Title */}
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Publication Failed</h3>

              {/* Error message from logs - with more space for longer messages */}
              <p className="text-red-600 text-sm mb-8 leading-relaxed max-w-lg break-words">{getActualError()}</p>

              {/* Get AI Fix button - only sends the error message */}
              {onRequestFix && (
                <Button
                  onClick={() => onRequestFix(getActualError())}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium px-8 py-2.5 rounded-lg shadow-sm mb-4"
                >
                  Get AI Fix
                </Button>
              )}

              {/* View Logs link */}
              <button
                onClick={() => setShowConsole(true)}
                className="text-gray-500 text-sm hover:text-gray-700 transition-colors"
              >
                View Logs
              </button>
            </div>
          )}

          {/* No files state */}
          {!deployment && !isDeploying && !error && files.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center p-8 max-w-md">
              <div className="w-16 h-16 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-4">
                <Globe className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Files to Publish</h3>
              <p className="text-gray-600 mb-6">
                Create some components or pages first, then the preview will automatically publish your app.
              </p>
            </div>
          )}

          {/* Published app iframe */}
          {deployment?.url && deployment.status === "ready" && !isDeploying && !error && (
            <div
              className={cn(
                "transition-all duration-300 bg-white h-full shadow-sm border border-gray-200",
                getViewportClass(),
              )}
            >
              <iframe
                ref={iframeRef}
                className="w-full h-full border-0"
                title="Published Preview"
                src={getProxiedUrl(deployment.url)}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation"
                onLoad={() => addLog("✅ Preview loaded successfully via proxy", "success")}
                onError={() => addLog("❌ Failed to load preview via proxy", "error")}
              />
            </div>
          )}
        </div>

        {/* Console Panel */}
        {showConsole && (
          <div className="h-48 border-t border-gray-200 bg-gray-900 flex flex-col flex-shrink-0">
            <div className="h-8 border-b border-gray-700 px-4 flex items-center justify-between bg-gray-800">
              <h3 className="text-xs font-medium flex items-center text-gray-300">
                {isDeploying && !error ? (
                  <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-400 mr-2"></div>
                ) : error ? (
                  <AlertCircle className="h-3 w-3 text-red-400 mr-2" />
                ) : deployment?.status === "ready" ? (
                  <CheckCircle className="h-3 w-3 text-green-400 mr-2" />
                ) : (
                  <div className="h-3 w-3 rounded-full bg-gray-500 mr-2"></div>
                )}
                Publication Console
              </h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowConsole(false)}
                className="h-6 w-6 p-0 text-gray-400 hover:text-gray-200"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close console</span>
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs text-green-400 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
              {logs.length === 0 && <div className="text-gray-500">No logs yet...</div>}
              {logs.map((log, index) => (
                <div
                  key={index}
                  className={cn(
                    "mb-1 whitespace-pre-wrap",
                    log.includes("❌") || log.includes("Error") || log.includes("failed")
                      ? "text-red-400"
                      : log.includes("✅") || log.includes("successful") || log.includes("completed")
                        ? "text-green-400"
                        : log.includes("🚀") || log.includes("🎉")
                          ? "text-blue-400"
                          : "text-gray-300",
                  )}
                >
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
