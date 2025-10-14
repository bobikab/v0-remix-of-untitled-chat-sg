"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Upload, Camera, Link, X } from "lucide-react"

interface CloneScreenshotDialogProps {
  isOpen: boolean
  onClose: () => void
  onClone?: (data: any) => void
}

export function CloneScreenshotDialog({ isOpen, onClose, onClone }: CloneScreenshotDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [url, setUrl] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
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

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0])
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0])
    }
  }

  const handleClone = async () => {
    setIsLoading(true)
    // Simulate cloning process
    await new Promise((resolve) => setTimeout(resolve, 2000))

    if (onClone) {
      onClone({ file: selectedFile, url })
    }

    setIsLoading(false)
    onClose()
  }

  const handleCancel = () => {
    setSelectedFile(null)
    setUrl("")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="p-0 gap-0 border-none overflow-hidden w-[500px] max-w-[95vw]">
        <div className="flex flex-col bg-[#f5f5f7] bg-opacity-80 backdrop-blur-xl rounded-lg overflow-hidden">
          {/* Header with liquid effect */}
          <div className="w-full flex justify-center pt-8 pb-4 relative">
            <div className="w-20 h-20 rounded-[22px] bg-gradient-to-br from-blue-300 to-purple-400 flex items-center justify-center shadow-lg relative overflow-hidden">
              {/* Liquid blob effects */}
              <div className="absolute w-24 h-24 bg-blue-200 rounded-full blur-md opacity-60 animate-blob"></div>
              <div className="absolute w-20 h-20 bg-purple-300 rounded-full blur-md opacity-60 animate-blob animation-delay-2000"></div>
              <div className="absolute w-16 h-16 bg-blue-400 rounded-full blur-md opacity-60 animate-blob animation-delay-4000"></div>

              <Camera className="w-10 h-10 text-white relative z-10" />
            </div>
          </div>

          <div className="text-center px-8 pt-2">
            <h2 className="text-xl font-semibold text-gray-800">Clone a Screenshot</h2>
            <p className="text-sm text-gray-600 mt-1 mb-6">Upload an image or provide a URL to clone the design</p>
          </div>

          <div className="px-8 pb-8 space-y-6">
            {/* File Upload Area */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive ? "border-blue-400 bg-blue-50" : "border-gray-300 bg-white bg-opacity-50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {selectedFile ? (
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6 text-green-600" />
                  </div>
                  <p className="text-sm font-medium text-gray-800">{selectedFile.name}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm text-gray-600">Drag and drop an image here</p>
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white bg-opacity-70"
                  >
                    Choose File
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex-1 h-px bg-gray-300"></div>
              <span className="text-sm text-gray-500">or</span>
              <div className="flex-1 h-px bg-gray-300"></div>
            </div>

            {/* URL Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Website URL</label>
              <div className="relative">
                <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="pl-10 bg-white bg-opacity-70 border border-gray-200"
                />
              </div>
            </div>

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
                onClick={handleClone}
                className="w-[48%] bg-blue-500 hover:bg-blue-600 text-white"
                disabled={isLoading || (!selectedFile && !url.trim())}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Cloning...</span>
                  </div>
                ) : (
                  "Clone Design"
                )}
              </Button>
            </div>
          </div>

          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
        </div>
      </DialogContent>
    </Dialog>
  )
}
