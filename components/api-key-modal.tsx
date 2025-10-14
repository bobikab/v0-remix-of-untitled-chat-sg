"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ExternalLink } from "lucide-react"

interface ApiKeyModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (apiKey: string) => void
  apiKey: string
}

export default function ApiKeyModal({ isOpen, onClose, onSave, apiKey }: ApiKeyModalProps) {
  const [key, setKey] = useState(apiKey)

  useEffect(() => {
    setKey(apiKey)
  }, [apiKey])

  const handleSave = () => {
    onSave(key)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>v0 API Key</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="api-key">Enter your v0 API Key</Label>
            <Input
              id="api-key"
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="v0_api_xxxxxxxxxxxxxxxx"
            />
          </div>
          <div className="text-sm text-gray-500">
            <p>
              You can get your API key from{" "}
              <a
                href="https://v0.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline inline-flex items-center"
              >
                v0.dev
                <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            </p>
            <p className="mt-2">Your API key is stored locally in your browser and never sent to our servers.</p>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={!key}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
