"use client"

interface ExtractedCommand {
  command: string
  type: "npm" | "npx" | "yarn" | "pnpm" | "git" | "cd" | "mkdir" | "touch" | "other"
  priority: number
}

export class CommandExtractor {
  private static commandPatterns = [
    // NPX commands (highest priority)
    { pattern: /npx\s+[^\n]+/g, type: "npx" as const, priority: 1 },

    // Package manager commands
    { pattern: /npm\s+(?:install|i|add|run|start|dev|build)\s*[^\n]*/g, type: "npm" as const, priority: 2 },
    { pattern: /yarn\s+(?:add|install|dev|start|build)\s*[^\n]*/g, type: "yarn" as const, priority: 2 },
    { pattern: /pnpm\s+(?:add|install|dev|start|build)\s*[^\n]*/g, type: "pnpm" as const, priority: 2 },

    // Directory navigation (should run early)
    { pattern: /cd\s+[^\n]+/g, type: "cd" as const, priority: 3 },

    // File/directory creation
    { pattern: /mkdir\s+[^\n]+/g, type: "mkdir" as const, priority: 4 },
    { pattern: /touch\s+[^\n]+/g, type: "touch" as const, priority: 4 },

    // Git commands
    { pattern: /git\s+[^\n]+/g, type: "git" as const, priority: 5 },

    // Generic shell commands (lowest priority)
    { pattern: /(?:ls|pwd|whoami|echo)\s*[^\n]*/g, type: "other" as const, priority: 6 },
  ]

  static extractFromText(text: string): ExtractedCommand[] {
    const commands: ExtractedCommand[] = []

    // First, extract commands from code blocks
    const codeBlockCommands = this.extractFromCodeBlocks(text)
    commands.push(...codeBlockCommands)

    // Then, extract inline commands
    const inlineCommands = this.extractInlineCommands(text)
    commands.push(...inlineCommands)

    // Remove duplicates and sort by priority
    const uniqueCommands = this.removeDuplicates(commands)
    return this.sortByPriority(uniqueCommands)
  }

  private static extractFromCodeBlocks(text: string): ExtractedCommand[] {
    const commands: ExtractedCommand[] = []

    // Match various code block formats
    const codeBlockPatterns = [
      /```(?:bash|shell|terminal|sh|zsh|fish)\n([\s\S]*?)\n?```/g,
      /```\n([^`]*(?:npm|npx|yarn|pnpm|git|cd|mkdir|touch)[^`]*)\n?```/g,
    ]

    codeBlockPatterns.forEach((pattern) => {
      let match
      while ((match = pattern.exec(text)) !== null) {
        const codeContent = match[1]
        const blockCommands = this.parseCommandsFromBlock(codeContent)
        commands.push(...blockCommands)
      }
    })

    return commands
  }

  private static parseCommandsFromBlock(codeContent: string): ExtractedCommand[] {
    const commands: ExtractedCommand[] = []
    const lines = codeContent.split("\n")

    lines.forEach((line) => {
      const trimmedLine = line.trim()

      // Skip empty lines, comments, and output lines
      if (
        !trimmedLine ||
        trimmedLine.startsWith("#") ||
        trimmedLine.startsWith("//") ||
        trimmedLine.startsWith("$") ||
        trimmedLine.match(/^[\w-]+:/)
      ) {
        // Skip lines that look like output
        return
      }

      // Remove leading $ if present
      const cleanLine = trimmedLine.replace(/^\$\s*/, "")

      // Check if this looks like a command
      if (this.isLikelyCommand(cleanLine)) {
        const commandType = this.detectCommandType(cleanLine)
        const priority = this.getCommandPriority(commandType)

        commands.push({
          command: cleanLine,
          type: commandType,
          priority,
        })
      }
    })

    return commands
  }

  private static extractInlineCommands(text: string): ExtractedCommand[] {
    const commands: ExtractedCommand[] = []

    this.commandPatterns.forEach(({ pattern, type, priority }) => {
      let match
      while ((match = pattern.exec(text)) !== null) {
        const command = match[0].trim()

        // Skip if this command is already in a code block (avoid duplicates)
        if (!this.isInCodeBlock(text, match.index)) {
          commands.push({
            command,
            type,
            priority,
          })
        }
      }
    })

    return commands
  }

  private static isInCodeBlock(text: string, index: number): boolean {
    const beforeText = text.substring(0, index)
    const afterText = text.substring(index)

    // Count code block markers before and after
    const beforeBlocks = (beforeText.match(/```/g) || []).length
    const afterBlocks = (afterText.match(/```/g) || []).length

    // If we have an odd number of ``` before us, we're inside a block
    return beforeBlocks % 2 === 1
  }

  private static isLikelyCommand(line: string): boolean {
    // Check if the line starts with common command patterns
    const commandStarters = [
      /^(?:npm|npx|yarn|pnpm)\s+/,
      /^git\s+/,
      /^cd\s+/,
      /^mkdir\s+/,
      /^touch\s+/,
      /^ls\s*$/,
      /^pwd\s*$/,
      /^whoami\s*$/,
      /^echo\s+/,
      /^curl\s+/,
      /^wget\s+/,
      /^chmod\s+/,
      /^chown\s+/,
      /^cp\s+/,
      /^mv\s+/,
      /^rm\s+/,
      /^grep\s+/,
      /^find\s+/,
      /^which\s+/,
    ]

    return commandStarters.some((pattern) => pattern.test(line))
  }

  private static detectCommandType(command: string): ExtractedCommand["type"] {
    if (command.startsWith("npx ")) return "npx"
    if (command.startsWith("npm ")) return "npm"
    if (command.startsWith("yarn ")) return "yarn"
    if (command.startsWith("pnpm ")) return "pnpm"
    if (command.startsWith("git ")) return "git"
    if (command.startsWith("cd ")) return "cd"
    if (command.startsWith("mkdir ")) return "mkdir"
    if (command.startsWith("touch ")) return "touch"
    return "other"
  }

  private static getCommandPriority(type: ExtractedCommand["type"]): number {
    const priorityMap = {
      npx: 1,
      npm: 2,
      yarn: 2,
      pnpm: 2,
      cd: 3,
      mkdir: 4,
      touch: 4,
      git: 5,
      other: 6,
    }
    return priorityMap[type] || 6
  }

  private static removeDuplicates(commands: ExtractedCommand[]): ExtractedCommand[] {
    const seen = new Set<string>()
    return commands.filter((cmd) => {
      const normalized = cmd.command.toLowerCase().trim()
      if (seen.has(normalized)) {
        return false
      }
      seen.add(normalized)
      return true
    })
  }

  private static sortByPriority(commands: ExtractedCommand[]): ExtractedCommand[] {
    return commands.sort((a, b) => {
      // First sort by priority
      if (a.priority !== b.priority) {
        return a.priority - b.priority
      }

      // Then by command type (keep npx commands first)
      if (a.type === "npx" && b.type !== "npx") return -1
      if (b.type === "npx" && a.type !== "npx") return 1

      return 0
    })
  }

  static executeCommands(commands: ExtractedCommand[], files: any[] = []) {
    if (commands.length === 0) return

    console.log(`🎯 Extracted ${commands.length} commands for execution:`)
    commands.forEach((cmd, index) => {
      console.log(`  ${index + 1}. [${cmd.type.toUpperCase()}] ${cmd.command}`)
    })

    // Execute commands through the global terminal interface
    if (typeof window !== "undefined" && (window as any).terminalExecuteCommand) {
      commands.forEach((cmd, index) => {
        setTimeout(() => {
          ;(window as any).terminalExecuteCommand(cmd.command, files)
        }, index * 1500) // Stagger execution by 1.5 seconds
      })
    }
  }

  static extractAndExecute(text: string, files: any[] = []) {
    const commands = this.extractFromText(text)
    this.executeCommands(commands, files)
    return commands
  }
}

// Helper function to be used in chat interface
export function processAIResponse(text: string, files: any[] = []) {
  return CommandExtractor.extractAndExecute(text, files)
}
