"use client"

import { useState, useCallback } from "react"
import { ChevronDown } from "lucide-react"

interface Version {
  id: string
  timestamp: string
  files: any[]
  changedFiles: string[]
  messageId: string
  content?: string
  isOriginal?: boolean
  versionNumber: number
}

interface EnhancedVersionControlProps {
  versions: Version[]
  currentVersionIndex: number
  onVersionChange: (versionIndex: number) => void
  onRestore: (versionId: string) => void
  onView: (versionId: string) => void
  totalVersions: number
  isHeaderVersion?: boolean
  showDropdown?: boolean
}

export function EnhancedVersionControl({
  versions,
  currentVersionIndex,
  onVersionChange,
  onRestore,
  onView,
  totalVersions,
  isHeaderVersion = false,
  showDropdown = false,
}: EnhancedVersionControlProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  // Calculate display version number directly from props
  const displayVersionNumber = Math.max(1, versions.length)

  const handleVersionSelect = useCallback(
    (versionIndex: number) => {
      console.log("Version control: Selecting version index:", versionIndex)
      onVersionChange(versionIndex)
      setIsDropdownOpen(false)
    },
    [onVersionChange],
  )

  const currentVersion = versions[currentVersionIndex]
  const hasVersions = versions.length > 0

  if (!hasVersions) {
    return (
      <button
        className="flex items-center gap-1 p-2 hover:bg-gray-100 rounded transition-colors"
        title="No versions available"
        disabled
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ color: "#cdcdcd" }}>
          <path
            d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-xs font-medium" style={{ color: "#cdcdcd" }}>
          1
        </span>
      </button>
    )
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-1 p-2 hover:bg-gray-100 rounded transition-colors"
        title={`Version ${displayVersionNumber} of ${versions.length}`}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ color: "#5d5d5d" }}>
          <path
            d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-xs font-medium" style={{ color: "#5d5d5d" }}>
          {displayVersionNumber}
        </span>
        {showDropdown && versions.length > 1 && <ChevronDown className="h-3 w-3" style={{ color: "#5d5d5d" }} />}
      </button>

      {isDropdownOpen && showDropdown && versions.length > 1 && (
        <div className="absolute top-full right-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="py-2">
            <div className="px-3 py-1 text-xs font-medium text-gray-500 border-b border-gray-100">
              Code Versions ({versions.length})
            </div>
            <div className="max-h-64 overflow-y-auto">
              {versions.map((version, index) => {
                const versionNumber = index + 1
                const isCurrentVersion = index === currentVersionIndex
                const timeAgo = new Date(version.timestamp).toLocaleString()

                return (
                  <div
                    key={version.id}
                    className={`px-3 py-2 hover:bg-gray-50 cursor-pointer border-l-2 ${
                      isCurrentVersion ? "border-blue-500 bg-blue-50" : "border-transparent"
                    }`}
                    onClick={() => handleVersionSelect(index)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium text-gray-900">Version {versionNumber}</span>
                        {isCurrentVersion && (
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">Current</span>
                        )}
                        {version.isOriginal && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Original</span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {version.files?.length || 0} files • {timeAgo}
                    </div>
                    {version.content && <div className="text-xs text-gray-600 mt-1 truncate">{version.content}</div>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Click outside to close */}
      {isDropdownOpen && <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />}
    </div>
  )
}
