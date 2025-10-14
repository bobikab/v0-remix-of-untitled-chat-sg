"use client"

import { useCallback } from "react"

export function useTerminal() {
  const detectAndExecuteCommands = useCallback((text: string, files: any[] = []) => {
    // Use the global terminal function if available, passing current files
    if (typeof window !== "undefined" && (window as any).terminalDetectCommands) {
      return (window as any).terminalDetectCommands(text, files)
    }
    return false
  }, [])

  const executeCommand = useCallback((command: string, files: any[] = []) => {
    if (typeof window !== "undefined" && (window as any).terminalExecuteCommand) {
      return (window as any).terminalExecuteCommand(command, files)
    }
  }, [])

  const clearOutput = useCallback(() => {
    if (typeof window !== "undefined" && (window as any).terminalClearOutput) {
      return (window as any).terminalClearOutput()
    }
  }, [])

  const addOutput = useCallback((text: string, type = "info") => {
    if (typeof window !== "undefined" && (window as any).terminalAddOutput) {
      return (window as any).terminalAddOutput(text, type)
    }
  }, [])

  return {
    detectAndExecuteCommands,
    executeCommand,
    clearOutput,
    addOutput,
  }
}
