"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Upload, FolderOpen, FileText, X, Github } from "lucide-react"

interface UploadProjectDialogProps {
  isOpen: boolean
  onClose: () => void
  onUpload?: (data: any) => void
}

export function UploadProjectDialog({ isOpen, onClose, onUpload }: UploadProjectDialogProps) {
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null)
  const [projectName, setProjectName] = useState("")
  const [githubUrl, setGithubUrl] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [uploadMethod, setUploadMethod] = useState<"files" | "github">("files")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files) {
      setSelectedFiles(e.dataTransfer.files)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(e.target.files)
    }
  }

  const handleUpload = async () => {
    setIsLoading(true)
    // Simulate upload process
    await new Promise((resolve) => setTimeout(resolve, 3000))

    if (onUpload) {
      onUpload({
        files: selectedFiles,
        projectName,
        githubUrl: uploadMethod === "github" ? githubUrl : null,
        method: uploadMethod,
      })
    }

    setIsLoading(false)
    onClose()
  }

  const handleCancel = () => {
    setSelectedFiles(null)
    setProjectName("")
    setGithubUrl("")
    setUploadMethod("files")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="p-0 gap-0 border-none overflow-hidden w-[500px] max-w-[95vw]">
        <div className="flex flex-col bg-[#f5f5f7] bg-opacity-80 backdrop-blur-xl rounded-lg overflow-hidden">
          {/* Header with liquid effect */}
          <div className="w-full flex justify-center pt-8 pb-4 relative">
            <div className="w-20 h-20 rounded-[22px] bg-gradient-to-br from-green-300 to-teal-400 flex items-center justify-center shadow-lg relative overflow-hidden">
              {/* Liquid blob effects */}
              <div className="absolute w-24 h-24 bg-green-200 rounded-full blur-md opacity-60 animate-blob"></div>
              <div className="absolute w-20 h-20 bg-teal-300 rounded-full blur-md opacity-60 animate-blob animation-delay-2000"></div>
              <div className="absolute w-16 h-16 bg-green-400 rounded-full blur-md opacity-60 animate-blob animation-delay-4000"></div>

              <FolderOpen className="w-10 h-10 text-white relative z-10" />
            </div>
          </div>

          <div className="text-center px-8 pt-2">
            <h2 className="text-xl font-semibold text-gray-800">Upload a Project</h2>
            <p className="text-sm text-gray-600 mt-1 mb-6">Upload your existing project files or import from GitHub</p>
          </div>

          <div className="px-8 pb-8 space-y-6">
            {/* Upload Method Tabs */}
            <div className="flex bg-white bg-opacity-50 rounded-lg p-1">
              <button
                onClick={() => setUploadMethod("files")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  uploadMethod === "files" ? "bg-white text-gray-800 shadow-sm" : "text-gray-600 hover:text-gray-800"
                }`}
              >
                <Upload className="w-4 h-4 inline mr-2" />
                Upload Files
              </button>
              <button
                onClick={() => setUploadMethod("github")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  uploadMethod === "github" ? "bg-white text-gray-800 shadow-sm" : "text-gray-600 hover:text-gray-800"
                }`}
              >
                <Github className="w-4 h-4 inline mr-2" />
                From GitHub
              </button>
            </div>

            {/* Project Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Project Name</label>
              <Input
                type="text"
                placeholder="My Awesome Project"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="bg-white bg-opacity-70 border border-gray-200"
              />
            </div>

            {uploadMethod === "files" ? (
              /* File Upload Area */
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  dragActive ? "border-green-400 bg-green-50" : "border-gray-300 bg-white bg-opacity-50"
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                {selectedFiles && selectedFiles.length > 0 ? (
                  <div className="space-y-2">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-800">
                      {selectedFiles.length} file{selectedFiles.length > 1 ? "s" : ""} selected
                    </p>
                    <div className="text-xs text-gray-600 max-h-20 overflow-y-auto">
                      {Array.from(selectedFiles)
                        .slice(0, 5)
                        .map((file, index) => (
                          <div key={index}>{file.name}</div>
                        ))}
                      {selectedFiles.length > 5 && <div>... and {selectedFiles.length - 5} more</div>}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFiles(null)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Clear
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                      <Upload className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-600">Drag and drop your project files here</p>
                    <p className="text-xs text-gray-500">Supports .zip, .tar.gz, or individual files</p>
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white bg-opacity-70"
                    >
                      Choose Files
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              /* GitHub URL Input */
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">GitHub Repository URL</label>
                <div className="relative">
                  <Github className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="url"
                    placeholder="https://github.com/username/repository"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="pl-10 bg-white bg-opacity-70 border border-gray-200"
                  />
                </div>
                <p className="text-xs text-gray-500">Public repositories only. Private repos require authentication.</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                onClick={handleCancel}
                className="w-[48%] bg-gray-200 hover:bg-gray-300 border-0 text-gray-800"
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                className="w-[48%] bg-green-500 hover:bg-green-600 text-white"
                disabled={
                  isLoading ||
                  !projectName.trim() ||
                  (uploadMethod === "files" && (!selectedFiles || selectedFiles.length === 0)) ||
                  (uploadMethod === "github" && !githubUrl.trim())
                }
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Uploading...</span>
                  </div>
                ) : (
                  "Upload Project"
                )}
              </Button>
            </div>
          </div>

          <input ref={fileInputRef} type="file" multiple onChange={handleFileSelect} className="hidden" />
        </div>
      </DialogContent>
    </Dialog>
  )
}
