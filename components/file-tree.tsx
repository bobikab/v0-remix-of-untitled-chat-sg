"use client"

import type React from "react"

import { useState } from "react"
import { ChevronRight, ChevronDown, FileIcon, FolderIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface File {
  name: string
  path: string
  content: string
  language: string
  isActive?: boolean
}

interface FileTreeProps {
  files: File[]
  selectedFile: File | null
  onSelectFile: (file: File) => void
  currentLiveFile?: string
  isLiveCoding?: boolean
}

interface TreeNode {
  name: string
  path: string
  isDirectory: boolean
  children: TreeNode[]
  file?: File
}

export function FileTree({ files, selectedFile, onSelectFile, currentLiveFile, isLiveCoding }: FileTreeProps) {
  const buildTree = (files: File[]): TreeNode[] => {
    if (!files || files.length === 0) return []

    const root: TreeNode[] = []
    const map: Record<string, TreeNode> = {}

    files.forEach((file) => {
      if (!file || !file.path || typeof file.path !== "string") {
        console.warn("Invalid file object:", file)
        return
      }

      const parts = file.path.split("/").filter((part) => part.length > 0)
      let currentPath = ""

      parts.forEach((part, index) => {
        const isLast = index === parts.length - 1
        currentPath = currentPath ? `${currentPath}/${part}` : part

        if (!map[currentPath]) {
          const node: TreeNode = {
            name: part,
            path: currentPath,
            isDirectory: !isLast,
            children: [],
            file: isLast ? file : undefined,
          }
          map[currentPath] = node
        }
      })
    })

    Object.values(map).forEach((node) => {
      const parts = node.path.split("/")

      if (parts.length === 1) {
        root.push(node)
      } else {
        const parentPath = parts.slice(0, -1).join("/")
        if (map[parentPath]) {
          map[parentPath].children.push(node)
        }
      }
    })

    const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
      return nodes
        .sort((a, b) => {
          if (a.isDirectory && !b.isDirectory) return -1
          if (!a.isDirectory && b.isDirectory) return 1
          return a.name.localeCompare(b.name)
        })
        .map((node) => {
          if (node.children.length) {
            node.children = sortNodes(node.children)
          }
          return node
        })
    }

    return sortNodes(root)
  }

  const tree = buildTree(files)

  if (!files || files.length === 0) {
    return (
      <div className="text-sm p-4 text-gray-600 bg-white">
        <h3 className="font-medium mb-2 text-gray-900">Files</h3>
        <p>No files generated yet</p>
      </div>
    )
  }

  return (
    <div className="text-sm overflow-y-auto bg-white project-files-scroll">
      <div className="space-y-0.5">
        {tree.map((node) => (
          <TreeNode
            key={node.path}
            node={node}
            level={0}
            selectedFile={selectedFile}
            onSelectFile={onSelectFile}
            currentLiveFile={currentLiveFile}
            isLiveCoding={isLiveCoding}
          />
        ))}
      </div>
    </div>
  )
}

interface TreeNodeProps {
  node: TreeNode
  level: number
  selectedFile: File | null
  onSelectFile: (file: File) => void
  currentLiveFile?: string
  isLiveCoding?: boolean
}

function TreeNode({ node, level, selectedFile, onSelectFile, currentLiveFile, isLiveCoding }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(true)

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (node.isDirectory) {
      setExpanded(!expanded)
    } else if (node.file) {
      onSelectFile(node.file)
    }
  }

  const isSelected = selectedFile?.path === node.path
  const isLiveFile = currentLiveFile === node.path && isLiveCoding

  return (
    <div>
      <div
        className={cn(
          "flex items-center py-1.5 px-2 rounded-md cursor-pointer hover:bg-gray-200 transition-colors",
          isSelected && "bg-blue-100 text-blue-900 hover:bg-blue-100",
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleToggle}
      >
        {node.isDirectory ? (
          <>
            {expanded ? (
              <ChevronDown className="h-3 w-3 mr-1 text-gray-600 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-3 w-3 mr-1 text-gray-600 flex-shrink-0" />
            )}
            <FolderIcon className="h-4 w-4 mr-2 text-blue-600 flex-shrink-0" />
          </>
        ) : (
          <>
            <div className="w-3 h-3 mr-1 flex-shrink-0"></div>
            <FileIcon className="h-4 w-4 mr-2 text-gray-600 flex-shrink-0" />
          </>
        )}
        <span className="truncate text-sm min-w-0 text-gray-900 font-medium flex-1">{node.name}</span>
      </div>

      {node.isDirectory && expanded && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              level={level + 1}
              selectedFile={selectedFile}
              onSelectFile={onSelectFile}
              currentLiveFile={currentLiveFile}
              isLiveCoding={isLiveCoding}
            />
          ))}
        </div>
      )}
    </div>
  )
}
