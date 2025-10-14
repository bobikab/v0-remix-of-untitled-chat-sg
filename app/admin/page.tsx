"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, MessageSquare, Shield, Trash2, Plus, LogOut, Database, CreditCard, Edit, Save, X } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface User {
  id: string
  email: string
  created_at: string
  subscription_plan?: string
  stripe_subscription_id?: string
  status?: string
}

interface Stats {
  totalUsers: number
  newUsersToday: number
  totalChats: number
  newChatsToday: number
  activeLimits: number
}

interface Limit {
  id: string
  user_id: string
  user_email: string
  daily_prompts: number
  monthly_prompts: number
  max_chats: number
  created_at: string
}

interface Subscription {
  id: string
  name: string
  description: string
  price: {
    amount: number
    currency: string
    interval: string
  } | null
  limits: {
    daily_prompts: number
    monthly_prompts: number
    max_chats: number
  }
}

interface SubscriptionUser {
  id: string
  email: string
  subscription_plan: string
  stripe_subscription_id: string
  status: string
}

export default function AdminPanel() {
  const [users, setUsers] = useState<User[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [limits, setLimits] = useState<Limit[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [subscriptionUsers, setSubscriptionUsers] = useState<SubscriptionUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState("dashboard")
  const [editingSubscription, setEditingSubscription] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<{
    [key: string]: { daily_prompts: number; monthly_prompts: number; max_chats: number }
  }>({})
  const router = useRouter()

  // New limit form state
  const [newLimit, setNewLimit] = useState({
    userEmail: "",
    dailyPrompts: 100,
    monthlyPrompts: 1000,
    maxChats: 50,
  })

  useEffect(() => {
    verifyAuth()
    loadData()
  }, [])

  const verifyAuth = async () => {
    try {
      const response = await fetch("/api/admin/auth/verify")
      if (!response.ok) {
        router.push("/admin/login")
        return
      }
    } catch (error) {
      console.error("Auth verification failed:", error)
      router.push("/admin/login")
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)

      // Load stats
      const statsResponse = await fetch("/api/admin/stats")
      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        setStats(statsData)
      }

      // Load users
      const usersResponse = await fetch("/api/admin/users")
      if (usersResponse.ok) {
        const usersData = await usersResponse.json()
        setUsers(usersData)
      }

      // Load limits
      const limitsResponse = await fetch("/api/admin/limits")
      if (limitsResponse.ok) {
        const limitsData = await limitsResponse.json()
        setLimits(limitsData)
      }

      // Load subscriptions
      const subscriptionsResponse = await fetch("/api/admin/subscriptions")
      if (subscriptionsResponse.ok) {
        const subscriptionsData = await subscriptionsResponse.json()
        setSubscriptions(subscriptionsData.subscriptions)
        setSubscriptionUsers(subscriptionsData.users)
      }
    } catch (error) {
      console.error("Failed to load data:", error)
      setError("Failed to load admin data")
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" })
      router.push("/admin/login")
    } catch (error) {
      console.error("Logout failed:", error)
    }
  }

  const deleteUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setUsers(users.filter((user) => user.id !== userId))
      } else {
        setError("Failed to delete user")
      }
    } catch (error) {
      console.error("Delete user failed:", error)
      setError("Failed to delete user")
    }
  }

  const addLimit = async () => {
    try {
      const response = await fetch("/api/admin/limits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newLimit),
      })

      if (response.ok) {
        const newLimitData = await response.json()
        setLimits([...limits, newLimitData])
        setNewLimit({
          userEmail: "",
          dailyPrompts: 100,
          monthlyPrompts: 1000,
          maxChats: 50,
        })
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to add limit")
      }
    } catch (error) {
      console.error("Add limit failed:", error)
      setError("Failed to add limit")
    }
  }

  const deleteLimit = async (limitId: string) => {
    try {
      const response = await fetch(`/api/admin/limits/${limitId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setLimits(limits.filter((limit) => limit.id !== limitId))
      } else {
        setError("Failed to delete limit")
      }
    } catch (error) {
      console.error("Delete limit failed:", error)
      setError("Failed to delete limit")
    }
  }

  const startEditingSubscription = (subscription: Subscription) => {
    setEditingSubscription(subscription.name)
    setEditValues({
      [subscription.name]: {
        daily_prompts: subscription.limits.daily_prompts,
        monthly_prompts: subscription.limits.monthly_prompts,
        max_chats: subscription.limits.max_chats,
      },
    })
  }

  const saveSubscriptionLimits = async (subscriptionName: string) => {
    try {
      const values = editValues[subscriptionName]
      const response = await fetch(`/api/admin/subscriptions/${subscriptionName}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dailyPrompts: values.daily_prompts,
          monthlyPrompts: values.monthly_prompts,
          maxChats: values.max_chats,
        }),
      })

      if (response.ok) {
        // Update local state
        setSubscriptions(subscriptions.map((sub) => (sub.name === subscriptionName ? { ...sub, limits: values } : sub)))
        setEditingSubscription(null)
        setEditValues({})
      } else {
        setError("Failed to update subscription limits")
      }
    } catch (error) {
      console.error("Update subscription failed:", error)
      setError("Failed to update subscription limits")
    }
  }

  const cancelEditingSubscription = () => {
    setEditingSubscription(null)
    setEditValues({})
  }

  const formatPrice = (price: { amount: number; currency: string; interval: string } | null) => {
    if (!price) return "Free"
    const amount = price.amount / 100
    return `$${amount}/${price.interval}`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading admin panel...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-primary" />
              <h1 className="text-2xl font-bold">Admin Panel</h1>
            </div>
            <Button onClick={handleLogout} variant="outline">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="limits">Limits</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
                  <p className="text-xs text-muted-foreground">+{stats?.newUsersToday || 0} today</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Chats</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalChats || 0}</div>
                  <p className="text-xs text-muted-foreground">+{stats?.newChatsToday || 0} today</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Subscriptions</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{subscriptionUsers.length}</div>
                  <p className="text-xs text-muted-foreground">Active subscribers</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">System Status</CardTitle>
                  <Database className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    <Badge variant="default" className="bg-green-500">
                      Online
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">All systems operational</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage registered users and their accounts</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{user.email}</p>
                        <p className="text-sm text-muted-foreground">
                          Joined: {new Date(user.created_at).toLocaleDateString()}
                        </p>
                        {user.subscription_plan && (
                          <Badge variant="secondary" className="mt-1">
                            {user.subscription_plan}
                          </Badge>
                        )}
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete {user.email}? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteUser(user.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                  {users.length === 0 && <p className="text-center text-muted-foreground py-8">No users found</p>}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Plans</CardTitle>
                <CardDescription>Manage Stripe subscription plans and their prompt limits</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {subscriptions.map((subscription) => (
                    <div key={subscription.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-lg">{subscription.name}</h3>
                          <p className="text-sm text-muted-foreground">{subscription.description}</p>
                          <Badge variant="outline" className="mt-1">
                            {formatPrice(subscription.price)}
                          </Badge>
                        </div>
                        <div className="flex space-x-2">
                          {editingSubscription === subscription.name ? (
                            <>
                              <Button size="sm" onClick={() => saveSubscriptionLimits(subscription.name)}>
                                <Save className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={cancelEditingSubscription}>
                                <X className="w-4 h-4" />
                              </Button>
                            </>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => startEditingSubscription(subscription)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor={`daily-${subscription.id}`}>Daily Prompts</Label>
                          {editingSubscription === subscription.name ? (
                            <Input
                              id={`daily-${subscription.id}`}
                              type="number"
                              value={editValues[subscription.name]?.daily_prompts || subscription.limits.daily_prompts}
                              onChange={(e) =>
                                setEditValues({
                                  ...editValues,
                                  [subscription.name]: {
                                    ...editValues[subscription.name],
                                    daily_prompts: Number.parseInt(e.target.value) || 0,
                                  },
                                })
                              }
                            />
                          ) : (
                            <div className="p-2 bg-gray-100 rounded">{subscription.limits.daily_prompts}</div>
                          )}
                        </div>

                        <div>
                          <Label htmlFor={`monthly-${subscription.id}`}>Monthly Prompts</Label>
                          {editingSubscription === subscription.name ? (
                            <Input
                              id={`monthly-${subscription.id}`}
                              type="number"
                              value={
                                editValues[subscription.name]?.monthly_prompts || subscription.limits.monthly_prompts
                              }
                              onChange={(e) =>
                                setEditValues({
                                  ...editValues,
                                  [subscription.name]: {
                                    ...editValues[subscription.name],
                                    monthly_prompts: Number.parseInt(e.target.value) || 0,
                                  },
                                })
                              }
                            />
                          ) : (
                            <div className="p-2 bg-gray-100 rounded">{subscription.limits.monthly_prompts}</div>
                          )}
                        </div>

                        <div>
                          <Label htmlFor={`chats-${subscription.id}`}>Max Chats</Label>
                          {editingSubscription === subscription.name ? (
                            <Input
                              id={`chats-${subscription.id}`}
                              type="number"
                              value={editValues[subscription.name]?.max_chats || subscription.limits.max_chats}
                              onChange={(e) =>
                                setEditValues({
                                  ...editValues,
                                  [subscription.name]: {
                                    ...editValues[subscription.name],
                                    max_chats: Number.parseInt(e.target.value) || 0,
                                  },
                                })
                              }
                            />
                          ) : (
                            <div className="p-2 bg-gray-100 rounded">{subscription.limits.max_chats}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {subscriptions.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">No subscription plans found</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Subscribers</CardTitle>
                <CardDescription>Users with active subscriptions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {subscriptionUsers.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{user.email}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge variant="secondary">{user.subscription_plan}</Badge>
                          <Badge variant={user.status === "active" ? "default" : "destructive"}>{user.status}</Badge>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">ID: {user.stripe_subscription_id}</div>
                    </div>
                  ))}
                  {subscriptionUsers.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">No active subscribers</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Limits Tab */}
          <TabsContent value="limits" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Add New Limit</CardTitle>
                <CardDescription>Set usage limits for specific users</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="userEmail">User Email</Label>
                    <Input
                      id="userEmail"
                      type="email"
                      placeholder="user@example.com"
                      value={newLimit.userEmail}
                      onChange={(e) => setNewLimit({ ...newLimit, userEmail: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="dailyPrompts">Daily Prompts</Label>
                    <Input
                      id="dailyPrompts"
                      type="number"
                      value={newLimit.dailyPrompts}
                      onChange={(e) => setNewLimit({ ...newLimit, dailyPrompts: Number.parseInt(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="monthlyPrompts">Monthly Prompts</Label>
                    <Input
                      id="monthlyPrompts"
                      type="number"
                      value={newLimit.monthlyPrompts}
                      onChange={(e) => setNewLimit({ ...newLimit, monthlyPrompts: Number.parseInt(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxChats">Max Chats</Label>
                    <Input
                      id="maxChats"
                      type="number"
                      value={newLimit.maxChats}
                      onChange={(e) => setNewLimit({ ...newLimit, maxChats: Number.parseInt(e.target.value) })}
                    />
                  </div>
                </div>
                <Button onClick={addLimit} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Limit
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Existing Limits</CardTitle>
                <CardDescription>Current user limits and restrictions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {limits.map((limit) => (
                    <div key={limit.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{limit.user_email}</p>
                        <div className="flex space-x-4 text-sm text-muted-foreground">
                          <span>Daily: {limit.daily_prompts}</span>
                          <span>Monthly: {limit.monthly_prompts}</span>
                          <span>Max Chats: {limit.max_chats}</span>
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Limit</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the limit for {limit.user_email}?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteLimit(limit.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                  {limits.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">No limits configured</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Information</CardTitle>
                <CardDescription>Current system status and configuration</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Database Status</span>
                    <Badge variant="default" className="bg-green-500">
                      Connected
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Stripe Integration</span>
                    <Badge variant="default" className="bg-green-500">
                      Active
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Admin Session</span>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Total Users</span>
                    <span>{stats?.totalUsers || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Total Chats</span>
                    <span>{stats?.totalChats || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Active Subscriptions</span>
                    <span>{subscriptionUsers.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
