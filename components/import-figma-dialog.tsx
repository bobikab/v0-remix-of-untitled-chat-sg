"use client"
import { useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Figma, Link, Key } from "lucide-react"

interface ImportFigmaDialogProps {
  isOpen: boolean
  onClose: () => void
  onImport?: (data: any) => void
}

export function ImportFigmaDialog({ isOpen, onClose, onImport }: ImportFigmaDialogProps) {
  const [figmaUrl, setFigmaUrl] = useState("")
  const [accessToken, setAccessToken] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showTokenInput, setShowTokenInput] = useState(false)

  const handleImport = async () => {
    setIsLoading(true)
    // Simulate import process
    await new Promise((resolve) => setTimeout(resolve, 3000))

    if (onImport) {
      onImport({ url: figmaUrl, token: accessToken })
    }

    setIsLoading(false)
    onClose()
  }

  const handleCancel = () => {
    setFigmaUrl("")
    setAccessToken("")
    setShowTokenInput(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="p-0 gap-0 border-none overflow-hidden w-[500px] max-w-[95vw]">
        <div className="flex flex-col bg-[#f5f5f7] bg-opacity-80 backdrop-blur-xl rounded-lg overflow-hidden">
          {/* Header with liquid effect */}
          <div className="w-full flex justify-center pt-8 pb-4 relative">
            <div className="w-20 h-20 rounded-[22px] bg-gradient-to-br from-purple-300 to-pink-400 flex items-center justify-center shadow-lg relative overflow-hidden">
              {/* Liquid blob effects */}
              <div className="absolute w-24 h-24 bg-purple-200 rounded-full blur-md opacity-60 animate-blob"></div>
              <div className="absolute w-20 h-20 bg-pink-300 rounded-full blur-md opacity-60 animate-blob animation-delay-2000"></div>
              <div className="absolute w-16 h-16 bg-purple-400 rounded-full blur-md opacity-60 animate-blob animation-delay-4000"></div>

              <Figma className="w-10 h-10 text-white relative z-10" />
            </div>
          </div>

          <div className="text-center px-8 pt-2">
            <h2 className="text-xl font-semibold text-gray-800">Import from Figma</h2>
            <p className="text-sm text-gray-600 mt-1 mb-6">Import your Figma designs directly into the editor</p>
          </div>

          <div className="px-8 pb-8 space-y-6">
            {/* Figma URL Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Figma File URL</label>
              <div className="relative">
                <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="url"
                  placeholder="https://www.figma.com/file/..."
                  value={figmaUrl}
                  onChange={(e) => setFigmaUrl(e.target.value)}
                  className="pl-10 bg-white bg-opacity-70 border border-gray-200"
                />
              </div>
              <p className="text-xs text-gray-500">Copy the URL from your Figma file's address bar</p>
            </div>

            {/* Access Token Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Access Token</label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTokenInput(!showTokenInput)}
                  className="text-xs text-blue-500 hover:text-blue-700"
                >
                  {showTokenInput ? "Hide" : "Add Token"}
                </Button>
              </div>

              {showTokenInput && (
                <div className="space-y-2">
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="password"
                      placeholder="Your Figma access token"
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      className="pl-10 bg-white bg-opacity-70 border border-gray-200"
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Required for private files. Get your token from{" "}
                    <a
                      href="https://www.figma.com/developers/api#access-tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:underline"
                    >
                      Figma Settings
                    </a>
                  </p>
                </div>
              )}
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 bg-opacity-70 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">What gets imported:</h4>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Component structures and layouts</li>
                <li>• Colors, fonts, and styling</li>
                <li>• Images and icons</li>
                <li>• Text content and hierarchy</li>
              </ul>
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
                onClick={handleImport}
                className="w-[48%] bg-purple-500 hover:bg-purple-600 text-white"
                disabled={isLoading || !figmaUrl.trim()}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Importing...</span>
                  </div>
                ) : (
                  "Import Design"
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
