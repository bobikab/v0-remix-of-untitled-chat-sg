"use client"

import { useEffect, useCallback, useState, useRef } from "react"
import type { ProjectConfig } from "@/types/projectConfig"
import { X } from "lucide-react"

interface TerminalProps {
  onCommandExecuted?: (command: string, output: string) => void
  onFileSystemUpdate?: (files: any[]) => void
  visible?: boolean
  onOutputUpdate?: (output: string) => void
  onExecutionComplete?: () => void
  isExecuting?: boolean
  onClose?: () => void
}

export function Terminal({
  onCommandExecuted,
  onFileSystemUpdate,
  visible = false,
  onOutputUpdate,
  onExecutionComplete,
  isExecuting = false,
  onClose,
}: TerminalProps) {
  const [output, setOutput] = useState<string[]>([])
  const [projectConfig, setProjectConfig] = useState<ProjectConfig>({
    packageManager: "npm",
    framework: "nextjs",
    typescript: true,
  })
  const outputRef = useRef<HTMLDivElement>(null)
  const [commandQueue, setCommandQueue] = useState<string[]>([])
  const [currentlyExecuting, setCurrentlyExecuting] = useState(false)
  const [isExecutingState, setIsExecuting] = useState(false)

  // Reset terminal state when visibility changes
  useEffect(() => {
    if (visible) {
      setCurrentlyExecuting(false)
      setIsExecuting(false)
      setCommandQueue([])
    }
  }, [visible])

  // Auto-scroll to bottom when new output is added
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [output])

  const addOutput = useCallback(
    (text: string, type: "info" | "success" | "error" | "command" | "progress" = "info") => {
      const timestamp = new Date().toLocaleTimeString()
      const formattedOutput = `[${timestamp}] ${text}`

      setOutput((prev) => [...prev, formattedOutput])
      onOutputUpdate?.(formattedOutput)

      // Also log to browser console for debugging
      if (type === "error") console.error(text)
      else if (type === "success") console.log(`✅ ${text}`)
      else console.log(text)
    },
    [onOutputUpdate],
  )

  const executeCommand = useCallback(
    async (command: string, currentFiles: any[] = []) => {
      addOutput(`$ ${command}`, "command")

      try {
        // Handle Vercel deployment commands
        if (command.startsWith("vercel deploy")) {
          await handleVercelDeploy(command, currentFiles)
        } else if (command.includes("npx create-next-app")) {
          await handleCreateNextApp(command)
        } else if (command.includes("npx shadcn") || command.includes("npx shadcn")) {
          await handleShadcnCommand(command, currentFiles)
        } else if (command.includes("cd ")) {
          await handleCdCommand(command)
        } else if (command.includes("npm") || command.includes("yarn") || command.includes("pnpm")) {
          await handlePackageManagerCommand(command)
        } else if (command.includes("git")) {
          await handleGitCommand(command)
        } else {
          addOutput(`Executing: ${command}`, "info")
          await new Promise((resolve) => setTimeout(resolve, 500))
          addOutput(`✅ Command completed successfully`, "success")
        }

        onCommandExecuted?.(command, "Success")
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : "Unknown error"
        addOutput(`❌ Error executing command: ${errorMsg}`, "error")
        onCommandExecuted?.(command, `Error: ${errorMsg}`)
        throw error
      }
    },
    [addOutput, onCommandExecuted, onFileSystemUpdate],
  )

  const handleVercelDeploy = async (command: string, currentFiles: any[]) => {
    const isProduction = command.includes("--prod")
    const deploymentType = isProduction ? "Production" : "Preview"

    addOutput(`🚀 Initiating Vercel ${deploymentType} deployment...`, "progress")
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Notify preview component about deployment
    if (typeof window !== "undefined" && (window as any).previewHandleCommand) {
      ;(window as any).previewHandleCommand(command)
    }

    // Emit custom event for preview component
    window.dispatchEvent(
      new CustomEvent("terminal-command", {
        detail: { command, files: currentFiles },
      }),
    )

    addOutput(`📋 Command sent to deployment service`, "info")
    addOutput(`⏳ Check the Preview panel for deployment progress`, "info")
  }

  const handleCreateNextApp = async (command: string) => {
    addOutput("🚀 Creating Next.js application...", "progress")
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Extract project name from command
    const projectNameMatch = command.match(/create-next-app@latest\s+([^\s]+)/)
    const projectName = projectNameMatch?.[1] || "my-app"

    addOutput(`📦 Installing dependencies for ${projectName}...`, "progress")
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // Create basic Next.js project structure
    const nextJsFiles = [
      {
        name: "package.json",
        path: "package.json",
        content: JSON.stringify(
          {
            name: projectName,
            version: "0.1.0",
            private: true,
            scripts: {
              dev: "next dev",
              build: "next build",
              start: "next start",
              lint: "next lint",
            },
            dependencies: {
              react: "^18",
              "react-dom": "^18",
              next: "14.0.4",
            },
            devDependencies: {
              typescript: "^5",
              "@types/node": "^20",
              "@types/react": "^18",
              "@types/react-dom": "^18",
              autoprefixer: "^10.0.1",
              eslint: "^8",
              "eslint-config-next": "14.0.4",
              postcss: "^8",
              tailwindcss: "^3.3.0",
            },
          },
          null,
          2,
        ),
        language: "json",
      },
      {
        name: "next.config.js",
        path: "next.config.js",
        content: `/** @type {import('next').NextConfig} */
const nextConfig = {}

module.exports = nextConfig`,
        language: "javascript",
      },
      {
        name: "tailwind.config.ts",
        path: "tailwind.config.ts",
        content: `import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
export default config`,
        language: "typescript",
      },
      {
        name: "globals.css",
        path: "app/globals.css",
        content: `@tailwind base;
@tailwind components;
@tailwind utilities;`,
        language: "css",
      },
      {
        name: "layout.tsx",
        path: "app/layout.tsx",
        content: `import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Create Next App',
  description: 'Generated by create next app',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}`,
        language: "typescriptreact",
      },
      {
        name: "page.tsx",
        path: "app/page.tsx",
        content: `export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold">Welcome to Next.js!</h1>
        <p className="mt-4 text-lg">
          Get started by editing{' '}
          <code className="font-mono font-bold">app/page.tsx</code>
        </p>
      </div>
    </main>
  )
}`,
        language: "typescriptreact",
      },
    ]

    onFileSystemUpdate?.(nextJsFiles)
    addOutput(`✅ Successfully created ${projectName}`, "success")
    addOutput("📁 Project structure created", "info")
  }

  const handleShadcnCommand = async (command: string, currentFiles: any[]) => {
    if (command.includes("init")) {
      addOutput("🎨 Initializing shadcn/ui...", "progress")
      await new Promise((resolve) => setTimeout(resolve, 1500))

      addOutput("📝 Setting up configuration...", "progress")
      await new Promise((resolve) => setTimeout(resolve, 800))

      // Create shadcn/ui configuration
      const shadcnConfig = {
        $schema: "https://ui.shadcn.com/schema.json",
        style: "default",
        rsc: true,
        tsx: true,
        tailwind: {
          config: "tailwind.config.ts",
          css: "app/globals.css",
          baseColor: "slate",
          cssVariables: true,
          prefix: "",
        },
        aliases: {
          components: "@/components",
          utils: "@/lib/utils",
          ui: "@/components/ui",
        },
      }

      const shadcnFiles = [
        {
          name: "components.json",
          path: "components.json",
          content: JSON.stringify(shadcnConfig, null, 2),
          language: "json",
        },
        {
          name: "utils.ts",
          path: "lib/utils.ts",
          content: `import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}`,
          language: "typescript",
        },
      ]

      onFileSystemUpdate?.(shadcnFiles)
      addOutput("✅ shadcn/ui initialized successfully", "success")
      addOutput("📁 Created components.json and lib/utils.ts", "info")
    } else if (command.includes("add")) {
      // Extract component names from command
      const addMatch = command.match(/add\s+(.+)$/)
      const componentNames = addMatch?.[1]?.split(/\s+/) || []

      addOutput(`📦 Installing ${componentNames.length} component(s)...`, "progress")

      for (const componentName of componentNames) {
        addOutput(`🔧 Adding ${componentName} component...`, "progress")
        await new Promise((resolve) => setTimeout(resolve, 600))

        const componentContent = generateShadcnComponent(componentName)
        const newFiles = [
          {
            name: `${componentName}.tsx`,
            path: `components/ui/${componentName}.tsx`,
            content: componentContent,
            language: "typescriptreact",
          },
        ]

        onFileSystemUpdate?.(newFiles)
        addOutput(`✅ Added ${componentName}`, "success")
      }

      addOutput(`🎉 Successfully installed all components`, "success")
    }
  }

  const handleCdCommand = async (command: string) => {
    const dirMatch = command.match(/cd\s+(.+)/)
    const dirName = dirMatch?.[1]?.trim() || "."
    addOutput(`📂 Changed directory to: ${dirName}`, "info")
  }

  const handlePackageManagerCommand = async (command: string) => {
    const packageMatch = command.match(/(?:npm|yarn|pnpm)\s+(?:install|add|i)\s+(.+)/)
    const packages = packageMatch?.[1]?.split(/\s+/) || []

    if (packages.length > 0) {
      addOutput(`📦 Installing packages: ${packages.join(", ")}`, "progress")

      for (const pkg of packages) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        addOutput(`  ✓ ${pkg}`, "info")
      }

      addOutput(`✅ Successfully installed ${packages.length} package(s)`, "success")
    }
  }

  const handleGitCommand = async (command: string) => {
    if (command.includes("init")) {
      addOutput("📁 Initialized empty Git repository", "success")
    } else if (command.includes("add")) {
      addOutput("📝 Files staged for commit", "success")
    } else if (command.includes("commit")) {
      addOutput("💾 Changes committed successfully", "success")
    }
  }

  const generateShadcnComponent = (componentName: string): string => {
    const componentTemplates: Record<string, string> = {
      button: `"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }`,
    }

    return (
      componentTemplates[componentName] ||
      `// Basic ${componentName} component
export function ${componentName.charAt(0).toUpperCase() + componentName.slice(1)}() {
  return <div>Basic ${componentName} component</div>
}`
    )
  }

  const executeCommandQueue = useCallback(
    async (commands: string[], currentFiles: any[] = []) => {
      if (currentlyExecuting) {
        addOutput("⚠️ Commands already executing, please wait...", "info")
        return
      }

      setCurrentlyExecuting(true)
      setIsExecuting(true)

      for (let i = 0; i < commands.length; i++) {
        const command = commands[i].trim()
        addOutput(`[${i + 1}/${commands.length}] Executing: ${command}`, "info")

        try {
          await executeCommand(command, currentFiles)
          addOutput(`✅ Command ${i + 1} completed successfully`, "success")
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : "Unknown error"
          addOutput(`❌ Command ${i + 1} failed: ${errorMsg}`, "error")
        }

        // Small delay between commands for better UX
        if (i < commands.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 500))
        }
      }

      setCurrentlyExecuting(false)
      setIsExecuting(false)
      setCommandQueue([])
      addOutput(`🎉 All commands completed!`, "success")

      // Notify parent that execution is complete
      onExecutionComplete?.()
    },
    [addOutput, onExecutionComplete, currentlyExecuting, executeCommand],
  )

  // Function to detect commands in text and execute them
  const detectAndExecuteCommands = useCallback(
    (text: string, currentFiles: any[] = []) => {
      // Enhanced command patterns to match deployment commands
      const commandPatterns = [
        /vercel deploy(?:\s+--prod)?/gi,
        /npx create-next-app@latest[\s\S]*?(?=\n|$)/gi,
        /npx shadcn@latest init/gi,
        /npx shadcn@latest add[\s\S]*?(?=\n|$)/gi,
      ]

      const detectedCommands: string[] = []

      // Extract commands from code blocks first
      const codeBlockRegex = /```(?:bash|shell|terminal|sh)\n([\s\S]*?)\n```/gi
      let codeBlockMatch
      while ((codeBlockMatch = codeBlockRegex.exec(text)) !== null) {
        const codeContent = codeBlockMatch[1]
        const lines = codeContent.split("\n").filter((line) => line.trim() && !line.startsWith("#"))
        detectedCommands.push(...lines.map((line) => line.trim().replace(/^\$\s*/, "")))
      }

      // Also check for inline commands
      commandPatterns.forEach((pattern) => {
        const matches = text.match(pattern)
        if (matches) {
          detectedCommands.push(...matches)
        }
      })

      // Remove duplicates and filter for vercel commands
      const uniqueCommands = [...new Set(detectedCommands)]
      const vercelCommands = uniqueCommands.filter((cmd) => cmd.toLowerCase().includes("vercel deploy"))

      if (vercelCommands.length > 0) {
        addOutput(`🔍 Detected ${vercelCommands.length} Vercel command(s):`, "info")
        vercelCommands.forEach((cmd) => addOutput(`  → ${cmd}`, "command"))

        // Execute Vercel commands immediately
        executeCommandQueue(vercelCommands, currentFiles)
        return true
      }

      // Handle other commands
      const otherCommands = uniqueCommands.filter((cmd) => !cmd.toLowerCase().includes("vercel deploy"))
      if (otherCommands.length > 0) {
        addOutput(`🔍 Detected ${otherCommands.length} other command(s):`, "info")
        otherCommands.forEach((cmd) => addOutput(`  → ${cmd}`, "command"))
        executeCommandQueue(otherCommands, currentFiles)
        return true
      }

      return false
    },
    [addOutput, executeCommandQueue],
  )

  // Expose global functions
  useEffect(() => {
    const detectCommands = (text: string, files?: any[]) => detectAndExecuteCommands(text, files || [])
    const executeCmd = (command: string, files?: any[]) => executeCommand(command, files || [])
    const clearOutput = () => setOutput([])
    const addOutputGlobal = (text: string, type?: string) => addOutput(text, type as any)
    ;(window as any).terminalDetectCommands = detectCommands
    ;(window as any).terminalExecuteCommand = executeCmd
    ;(window as any).terminalClearOutput = clearOutput
    ;(window as any).terminalAddOutput = addOutputGlobal

    // Cleanup function
    return () => {
      // Don't remove global functions on cleanup to maintain availability
      // They will be overwritten by the new instance
    }
  }, [detectAndExecuteCommands, executeCommand, addOutput])

  // Render terminal console when visible
  if (visible) {
    return (
      <div className="h-64 bg-gray-900 text-green-400 font-mono text-sm flex flex-col">
        <div className="h-8 bg-gray-800 flex items-center px-4 text-gray-300 text-xs">
          <span>Terminal</span>
          {currentlyExecuting && (
            <span className="ml-2 text-blue-400 flex items-center">
              <div className="animate-spin h-3 w-3 border border-blue-400 border-t-transparent rounded-full mr-1"></div>
              Executing commands... ({commandQueue.length} remaining)
            </span>
          )}
          <div className="ml-auto flex space-x-2">
            <button
              onClick={() => setOutput([])}
              className="text-gray-400 hover:text-gray-200"
              title="Clear output"
              disabled={currentlyExecuting}
            >
              Clear
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-200"
              title="Close terminal"
              disabled={currentlyExecuting}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div ref={outputRef} className="flex-1 overflow-y-auto p-3 bg-gray-900" style={{ scrollbarWidth: "thin" }}>
          {output.length === 0 ? (
            <div className="text-gray-500">
              Terminal ready. Commands will be executed automatically when detected in AI responses.
              <br />
              <br />
              <span className="text-blue-400">Vercel Commands:</span>
              <br />
              <span className="text-gray-400">vercel deploy</span> - 🔄 Deploy to Preview
              <br />
              <span className="text-gray-400">vercel deploy --prod</span> - 🚀 Deploy to Production
            </div>
          ) : (
            output.map((line, index) => (
              <div key={index} className="mb-1">
                {line}
              </div>
            ))
          )}
          {isExecutingState && (
            <div className="flex items-center text-blue-400 mt-2">
              <div className="animate-spin h-3 w-3 border border-blue-400 border-t-transparent rounded-full mr-2"></div>
              Executing command...
            </div>
          )}
        </div>
      </div>
    )
  }

  // Hidden terminal for background operations
  return null
}
