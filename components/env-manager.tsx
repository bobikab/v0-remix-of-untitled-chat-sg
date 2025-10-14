"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Settings, Plus, Copy, Eye, EyeOff, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface EnvVariable {
  id: string
  key: string
  value: string
  description?: string
  category: "ai" | "database" | "storage" | "other"
  isSecret: boolean
  projectId?: string
  createdAt: string
  updatedAt: string
}

interface NewEnvVariable {
  id: string
  key: string
  value: string
}

interface EnvManagerProps {
  projectId?: string
  projectName?: string
}

export function EnvManager({ projectId, projectName }: EnvManagerProps) {
  const [envVars, setEnvVars] = useState<EnvVariable[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showValues, setShowValues] = useState<Record<string, boolean>>({})
  const [newVars, setNewVars] = useState<NewEnvVariable[]>([{ id: crypto.randomUUID(), key: "", value: "" }])
  const { toast } = useToast()

  const handleButtonClick = () => {
    setIsOpen(true)
  }

  useEffect(() => {
    if (isOpen) {
      loadEnvVars()
    }
  }, [isOpen])

  const loadEnvVars = async () => {
    setIsLoading(true)
    try {
      const url = new URL("/api/env-vars", window.location.origin)
      if (projectId) {
        url.searchParams.set("project_id", projectId)
      }

      const response = await fetch(url.toString(), {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setEnvVars(data.envVars || [])
      } else {
        const errorData = await response.json()
        toast({
          title: "Error",
          description: errorData.error || "Failed to load environment variables",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load environment variables",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const addNewVariableRow = () => {
    setNewVars((prev) => [...prev, { id: crypto.randomUUID(), key: "", value: "" }])
  }

  const removeVariableRow = (id: string) => {
    if (newVars.length > 1) {
      setNewVars((prev) => prev.filter((v) => v.id !== id))
    }
  }

  const updateVariable = (id: string, field: "key" | "value", value: string) => {
    setNewVars((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: field === "key" ? value.toUpperCase() : value } : v)),
    )
  }

  const saveEnvVars = async () => {
    const validVars = newVars.filter((v) => v.key.trim() && v.value.trim())

    if (validVars.length === 0) {
      toast({
        title: "Error",
        description: "At least one key and value pair is required",
        variant: "destructive",
      })
      return
    }

    try {
      const savePromises = validVars.map(async (newVar) => {
        const payload = {
          key: newVar.key,
          value: newVar.value,
          description: "",
          category: "other" as const,
          isSecret: true,
          projectId: projectId || null,
        }

        const response = await fetch("/api/env-vars", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `Failed to save ${newVar.key}`)
        }
      })

      await Promise.all(savePromises)

      toast({
        title: "Success",
        description: `${validVars.length} environment variable${validVars.length > 1 ? "s" : ""} saved`,
      })

      setNewVars([{ id: crypto.randomUUID(), key: "", value: "" }])
      setIsAddDialogOpen(false)
      loadEnvVars()
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to save environment variables",
        variant: "destructive",
      })
    }
  }

  const deleteEnvVar = async (id: string) => {
    try {
      const response = await fetch(`/api/env-vars/${id}`, {
        method: "DELETE",
        credentials: "include",
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Environment variable deleted",
        })
        loadEnvVars()
      } else {
        throw new Error("Failed to delete")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete environment variable",
        variant: "destructive",
      })
    }
  }

  const toggleShowValue = (id: string) => {
    setShowValues((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({
        title: "Copied",
        description: "Value copied to clipboard",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      })
    }
  }

  const handleDialogClose = (open: boolean) => {
    setIsAddDialogOpen(open)
    if (!open) {
      // Reset to single empty row when dialog closes
      setNewVars([{ id: crypto.randomUUID(), key: "", value: "" }])
    }
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <style jsx global>{`
          [data-radix-dialog-overlay] {
            background-color: rgba(255, 255, 255, 0.8) !important;
            backdrop-filter: blur(2px);
          }
        `}</style>
        <SheetTrigger asChild>
          <button
            onClick={handleButtonClick}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
            title="Environment Variables"
            style={{ color: "#5d5d5d" }}
          >
            <Settings className="h-5 w-5" />
          </button>
        </SheetTrigger>
        <SheetContent className="w-[400px] sm:w-[540px] data-[state=open]:bg-white/95 backdrop-blur-sm">
          <SheetHeader>
            <div className="flex items-center justify-between">
              <div>
                <SheetTitle>Environment Variables</SheetTitle>
                <SheetDescription>Manage your project's environment variables securely.</SheetDescription>
              </div>
              <Button onClick={() => setIsAddDialogOpen(true)} size="sm" className="flex items-center gap-1">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </SheetHeader>

          <div className="mt-6">
            <ScrollArea className="h-[calc(100vh-120px)]">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : envVars.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No environment variables configured</p>
                  <Button variant="outline" className="mt-4" onClick={() => setIsAddDialogOpen(true)}>
                    Add your first variable
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {envVars.map((envVar) => (
                    <div
                      key={envVar.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm mb-1">{envVar.key}</div>
                        <div className="flex items-center gap-2">
                          <code className="text-xs text-muted-foreground font-mono">
                            {showValues[envVar.id] ? envVar.value : "•".repeat(Math.min(envVar.value.length, 12))}
                          </code>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleShowValue(envVar.id)}
                          className="h-8 w-8 p-0"
                        >
                          {showValues[envVar.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(envVar.value)}
                          className="h-8 w-8 p-0"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteEnvVar(envVar.id)}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={isAddDialogOpen} onOpenChange={handleDialogClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Environment Variables</DialogTitle>
            <DialogDescription>
              Environment variables will be encrypted and stored securely on Vercel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {newVars.map((newVar) => (
                <div key={newVar.id} className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="API_KEY"
                      value={newVar.key}
                      onChange={(e) => updateVariable(newVar.id, "key", e.target.value)}
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      placeholder="my-api-key"
                      type="password"
                      value={newVar.value}
                      onChange={(e) => updateVariable(newVar.id, "value", e.target.value)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeVariableRow(newVar.id)}
                    className="px-3"
                    disabled={newVars.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button variant="outline" onClick={addNewVariableRow} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Variable
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => handleDialogClose(false)}>
              Cancel
            </Button>
            <Button onClick={saveEnvVars}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
