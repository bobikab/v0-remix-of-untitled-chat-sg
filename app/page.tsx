"use client"

import ChatInterface from "@/components/chat-interface"
import { Terminal } from "@/components/terminal"

export default function Home() {
  const handleCommandExecuted = (command: string, output: string) => {
    console.log(`Background command executed: ${command}`)
  }

  const handleFileSystemUpdate = (files: any[]) => {
    console.log("File system updated with new components:", files)
    // Trigger file tree update through global event
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("fileSystemUpdate", { detail: files }))
    }
  }

  return (
    <main className="h-screen">
      <ChatInterface />
      {/* Hidden terminal that runs in background */}
      <Terminal onCommandExecuted={handleCommandExecuted} onFileSystemUpdate={handleFileSystemUpdate} />
    </main>
  )
}
