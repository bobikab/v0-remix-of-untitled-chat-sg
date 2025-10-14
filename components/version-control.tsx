"use client"
import { ChevronLeft, ChevronRight, Eye, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface FileData {
  name: string
  content: string
  language: string
  path: string
}

interface VersionProps {
  versions: Array<{
    id: number
    timestamp: string
    files: FileData[]
    changedFiles: string[]
    messageId: string
  }>
  currentVersionIndex: number
  onVersionChange: (versionIndex: number) => void
  onRestore: (versionId: number) => void
  onView: (versionId: number) => void
  onFileSelect?: (file: FileData) => void
  onCodeChange?: (files: FileData[]) => void
  totalVersions: number
}

export function VersionControl({
  versions,
  currentVersionIndex,
  onVersionChange,
  onRestore,
  onView,
  onFileSelect,
  onCodeChange,
  totalVersions,
}: VersionProps) {
  const currentVersion = versions[currentVersionIndex]

  const handlePrevious = () => {
    if (currentVersionIndex > 0) {
      const newIndex = currentVersionIndex - 1
      onVersionChange(newIndex)
      if (onCodeChange && versions[newIndex]) {
        onCodeChange(versions[newIndex].files)
      }
    }
  }

  const handleNext = () => {
    if (currentVersionIndex < versions.length - 1) {
      const newIndex = currentVersionIndex + 1
      onVersionChange(newIndex)
      if (onCodeChange && versions[newIndex]) {
        onCodeChange(versions[newIndex].files)
      }
    }
  }

  const handleView = () => {
    if (currentVersion) {
      onView(currentVersion.id)
      if (onCodeChange) {
        onCodeChange(currentVersion.files)
      }
    }
  }

  const handleRestore = () => {
    if (currentVersion) {
      onRestore(currentVersion.id)
    }
  }

  if (!currentVersion) return null

  return (
    <div className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handlePrevious}
            disabled={currentVersionIndex === 0}
            className="h-8 w-8 p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <span className="text-sm font-medium text-gray-700 min-w-[60px] text-center">
            Version {currentVersionIndex + 1}
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleNext}
            disabled={currentVersionIndex >= versions.length - 1}
            className="h-8 w-8 p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="text-xs text-gray-500">{currentVersion.files?.length || 0} files</div>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={handleView} className="h-8 px-3 text-xs">
          <Eye className="h-3 w-3 mr-1" />
          View
        </Button>

        <Button variant="ghost" size="sm" onClick={handleRestore} className="h-8 px-3 text-xs">
          <RotateCcw className="h-3 w-3 mr-1" />
          Restore
        </Button>
      </div>
    </div>
  )
}
