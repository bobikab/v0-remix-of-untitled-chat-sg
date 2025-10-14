"use client"

import Link from "next/link"
import { useState, useEffect } from "react"

interface Tab {
  label: string
  url: string
}

const Header = () => {
  const [tabs, setTabs] = useState<Tab[]>([])

  useEffect(() => {
    // Function to check if the app is deployed on Vercel
    const isVercelDeployment = process.env.NEXT_PUBLIC_VERCEL_URL

    const initialTabs: Tab[] = []

    if (isVercelDeployment) {
      initialTabs.push({
        label: "Vercel Deployment",
        url: `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`,
      })
    }

    setTabs(initialTabs)
  }, [])

  return (
    <header className="bg-gray-800 text-white py-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/" className="text-xl font-bold">
          My App
        </Link>
        <nav>
          <ul className="flex space-x-4">
            {tabs.map((tab) => (
              <li key={tab.label}>
                <a href={tab.url} target="_blank" rel="noopener noreferrer" className="hover:text-gray-300">
                  {tab.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header
