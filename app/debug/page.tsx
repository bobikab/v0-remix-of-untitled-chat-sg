"use client"
import { useEffect, useState } from "react"

export default function DebugPage() {
  const [cookies, setCookies] = useState<string>("")
  const [apiResponse, setApiResponse] = useState<any>(null)

  useEffect(() => {
    // Check document cookies
    setCookies(document.cookie)

    // Test the API endpoint
    fetch("/api/auth/me", {
      method: "GET",
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => setApiResponse(data))
      .catch((err) => setApiResponse({ error: err.message }))
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Debug Authentication</h1>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Document Cookies:</h2>
        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">{cookies || "No cookies found"}</pre>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">API Response (/api/auth/me):</h2>
        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">{JSON.stringify(apiResponse, null, 2)}</pre>
      </div>

      <button onClick={() => window.location.reload()} className="bg-blue-500 text-white px-4 py-2 rounded">
        Refresh
      </button>
    </div>
  )
}
