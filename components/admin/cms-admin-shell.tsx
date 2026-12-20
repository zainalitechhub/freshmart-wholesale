"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  DatabaseIcon,
  Edit3Icon,
  FileSpreadsheetIcon,
  GlobeIcon,
  ImageIcon,
  InboxIcon,
  LayersIcon,
  LayoutGridIcon,
  Loader2Icon,
  LockIcon,
  LogOutIcon,
  PackageIcon,
  PaletteIcon,
  PlusIcon,
  RotateCcwIcon,
  SaveIcon,
  SearchIcon,
  Settings2Icon,
  Share2Icon,
  ShieldCheckIcon,
  Trash2Icon,
} from "lucide-react"

import { BulkUploadDrawer } from "@/components/admin/bulk-upload-drawer"
import { EnquiryDetailDrawer } from "@/components/admin/enquiry-detail-drawer"
import { LeadsInboxTab } from "@/components/admin/leads-inbox-tab"
import { MediaPickerField } from "@/components/admin/media-picker-field"
import { PageMetaDrawer } from "@/components/admin/page-meta-drawer"
import {
  createEmptyProduct,
  ProductEditorDrawer,
} from "@/components/admin/product-editor-drawer"
import { SectionEditorDrawer } from "@/components/admin/section-editor-drawer"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { THEME_PRESETS, type ThemePresetId } from "@/lib/cms/theme"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { productCategoryTabs } from "@/data/products-data"
import type {
  CmsEnquiryRecord,
  CmsPageConfig,
  CmsProductRecord,
  CmsSectionRecord,
  CmsSiteSettings,
  CmsSnapshot,
  EnquiryStatus,
  PaginatedEnquiriesResult,
  SocialPlatform,
} from "@/lib/cms/types"

interface CmsAdminShellProps {
  initialAuthenticated: boolean
  initialEmail: string | null
  initialSnapshot: CmsSnapshot
  initialEnquiriesPage?: PaginatedEnquiriesResult
}

const socialPlatformOptions: { value: SocialPlatform; label: string }[] = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "x", label: "X / Twitter" },
  { value: "youtube", label: "YouTube" },
  { value: "website", label: "Website / Portal" },
]

export function CmsAdminShell({
  initialAuthenticated,
  initialEmail,
  initialSnapshot,
  initialEnquiriesPage,
}: CmsAdminShellProps) {
  const router = useRouter()
  const [authenticated, setAuthenticated] = React.useState(initialAuthenticated)
  const [adminEmail, setAdminEmail] = React.useState(initialEmail ?? "")
  const [snapshot, setSnapshot] = React.useState<CmsSnapshot>(initialSnapshot)
  const [leadsCounts, setLeadsCounts] = React.useState<
    Record<"all" | EnquiryStatus, number>
  >(
    initialEnquiriesPage?.counts ?? {
      all: 0,
      new: 0,
      reviewed: 0,
      quoted: 0,
      archived: 0,
    }
  )
  const [leadsSyncVersion, setLeadsSyncVersion] = React.useState(0)
  const [viewingEnquiry, setViewingEnquiry] =
    React.useState<CmsEnquiryRecord | null>(null)
  const [enquiryDrawerOpen, setEnquiryDrawerOpen] = React.useState(false)

  // Login form state
  const [loginEmail, setLoginEmail] = React.useState("")
  const [loginPassword, setLoginPassword] = React.useState("")
  const [loginBusy, setLoginBusy] = React.useState(false)
  const [loginError, setLoginError] = React.useState<string | null>(null)

  // Notice banner
  const [notice, setNotice] = React.useState<string | null>(null)
  const [actionError, setActionError] = React.useState<string | null>(null)

  // Section & Page Drawers
  const [selectedPageSlug, setSelectedPageSlug] = React.useState<string>("all")
  const [editingPage, setEditingPage] = React.useState<CmsPageConfig | null>(null)
  const [pageDrawerOpen, setPageDrawerOpen] = React.useState(false)
  const [editingSection, setEditingSection] =
    React.useState<CmsSectionRecord | null>(null)
  const [sectionDrawerOpen, setSectionDrawerOpen] = React.useState(false)

  // Product state & Drawers
  const [prodSearch, setProdSearch] = React.useState("")
  const [prodCategory, setProdCategory] = React.useState("all")
  const [editingProduct, setEditingProduct] =
    React.useState<CmsProductRecord | null>(null)
  const [isNewProduct, setIsNewProduct] = React.useState(false)
  const [productDrawerOpen, setProductDrawerOpen] = React.useState(false)
  const [bulkDrawerOpen, setBulkDrawerOpen] = React.useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  )

  // Settings form state
  const [settingsDraft, setSettingsDraft] = React.useState<CmsSiteSettings>(
    initialSnapshot.settings
  )
  const [savingSettings, setSavingSettings] = React.useState(false)

  const { dbConnected, cloudinaryConfigured, authConfigured } = snapshot.status

  async function refreshSnapshot() {
    const res = await fetch("/api/cms/snapshot", { cache: "no-store" })
    if (!res.ok) return
    const next = (await res.json()) as CmsSnapshot
    setSnapshot(next)
    setSettingsDraft(next.settings)
    setLeadsSyncVersion((v) => v + 1)
    router.refresh()
  }

  async function handleUpdateEnquiryStatus(id: string, status: EnquiryStatus) {
    const res = await fetch(`/api/cms/enquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    if (!res.ok) return
    setViewingEnquiry((prev) =>
      prev && prev.id === id ? { ...prev, status } : prev
    )
    setLeadsSyncVersion((v) => v + 1)
    setNotice(`Lead marked as ${status}.`)
  }

  async function handleDeleteEnquiry(id: string) {
    const res = await fetch(`/api/cms/enquiries/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
    if (!res.ok) return
    setViewingEnquiry(null)
    setLeadsSyncVersion((v) => v + 1)
    setNotice("Lead removed from portal.")
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginBusy(true)
    setLoginError(null)
    try {
      const res = await fetch("/api/cms/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginEmail, password: loginPassword }),
      })
      const payload = (await res.json()) as {
        ok?: boolean
        username?: string
        email?: string
        error?: string
      }
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Sign in failed.")
      }
      setAuthenticated(true)
      setAdminEmail(payload.username ?? payload.email ?? loginEmail)
      await refreshSnapshot()
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Sign in failed.")
    } finally {
      setLoginBusy(false)
    }
  }

  async function handleLogout() {
    await fetch("/api/cms/auth/logout", { method: "POST" })
    setAuthenticated(false)
    setLoginPassword("")
  }

  async function handleQuickTogglePage(page: CmsPageConfig, nextVisible: boolean) {
    setActionError(null)
    const updated = { ...page, visible: nextVisible }
    try {
      const res = await fetch("/api/cms/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      })
      const payload = (await res.json()) as {
        page?: CmsPageConfig
        error?: string
      }
      if (!res.ok || !payload.page) {
        throw new Error(payload.error || "Failed to toggle page.")
      }
      setSnapshot((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.slug === page.slug ? payload.page! : p
        ),
      }))
      setNotice(
        `${page.navLabel} page is now ${nextVisible ? "Visible" : "Hidden"}.`
      )
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed")
    }
  }

  async function handleQuickToggleSection(
    sec: CmsSectionRecord,
    nextVisible: boolean
  ) {
    setActionError(null)
    try {
      const res = await fetch(
        `/api/cms/sections/${encodeURIComponent(sec.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visible: nextVisible }),
        }
      )
      const payload = (await res.json()) as {
        section?: CmsSectionRecord
        error?: string
      }
      if (!res.ok || !payload.section) {
        throw new Error(payload.error || "Failed to update section.")
      }
      setSnapshot((prev) => ({
        ...prev,
        sections: { ...prev.sections, [sec.id]: payload.section! },
        sectionList: prev.sectionList.map((s) =>
          s.id === sec.id ? payload.section! : s
        ),
      }))
      setNotice(
        `${sec.title} is now ${nextVisible ? "Visible" : "Hidden"} on live site.`
      )
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed")
    }
  }

  async function handleQuickToggleProduct(
    prod: CmsProductRecord,
    nextVisible: boolean
  ) {
    setActionError(null)
    try {
      const res = await fetch(
        `/api/cms/products/${encodeURIComponent(prod.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...prod, visible: nextVisible }),
        }
      )
      const payload = (await res.json()) as {
        product?: CmsProductRecord
        error?: string
      }
      if (!res.ok || !payload.product) {
        throw new Error(payload.error || "Failed to update product.")
      }
      setSnapshot((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === prod.id ? payload.product! : p
        ),
      }))
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed")
    }
  }

  async function handleDeleteProduct(id: string) {
    setActionError(null)
    try {
      const res = await fetch(`/api/cms/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(payload.error || "Delete failed.")

      setSnapshot((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }))
      setConfirmDeleteId(null)
      setNotice("Product and any associated uploaded media removed.")
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Delete failed")
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    setActionError(null)
    try {
      const res = await fetch("/api/cms/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsDraft),
      })
      const payload = (await res.json()) as {
        settings?: CmsSiteSettings
        error?: string
      }
      if (!res.ok || !payload.settings) {
        throw new Error(payload.error || "Failed to save settings.")
      }
      setSettingsDraft(payload.settings)
      setSnapshot((prev) => ({ ...prev, settings: payload.settings! }))
      setNotice("Header, Footer, Contact & Social settings published live.")
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Save failed")
    } finally {
      setSavingSettings(false)
    }
  }

  const filteredSections = snapshot.sectionList.filter(
    (s) => selectedPageSlug === "all" || s.pageSlug === selectedPageSlug
  )

  const filteredProducts = snapshot.products.filter((p) => {
    if (prodCategory !== "all" && p.category !== prodCategory) return false
    if (!prodSearch.trim()) return true
    const q = prodSearch.trim().toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.packSize.toLowerCase().includes(q)
    )
  })

  if (!authenticated) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted/35 p-6">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="gap-2 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <LockIcon className="size-6" />
            </div>
            <CardTitle className="text-2xl">CMS Studio Sign In</CardTitle>
            <CardDescription>
              Manage pages, sections, images, products, and contact details for{" "}
              <span className="font-semibold text-foreground">
                {snapshot.settings.shortName}
              </span>
              .
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {!authConfigured && (
              <Alert variant="destructive">
                <AlertTriangleIcon className="size-4" />
                <AlertTitle>Admin Credentials Not Set</AlertTitle>
                <AlertDescription>
                  Configure{" "}
                  <code className="font-mono text-xs">CMS_ADMIN_USERNAME</code>{" "}
                  and{" "}
                  <code className="font-mono text-xs">CMS_ADMIN_PASSWORD</code>{" "}
                  in environment variables to enable sign-in.
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cms-username">Admin Username</Label>
                <Input
                  id="cms-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="e.g. 101"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cms-password">Password</Label>
                <Input
                  id="cms-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              {loginError && (
                <p className="text-xs font-medium text-destructive">
                  {loginError}
                </p>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={loginBusy || !authConfigured}
              >
                {loginBusy ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <ShieldCheckIcon className="size-4" />
                )}
                Sign In to CMS
              </Button>
            </form>

            <div className="flex justify-center pt-1">
              <Button
                variant="ghost"
                size="sm"
                render={<Link href="/" />}
                nativeButton={false}
              >
                Back to Public Website
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="min-h-svh bg-muted/25">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-md">
        <div className="site-container flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Settings2Icon className="size-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-base font-bold text-foreground sm:text-lg">
                  {snapshot.settings.shortName} · CMS Studio
                </h1>
                <Badge
                  variant={dbConnected ? "default" : "destructive"}
                  className="font-mono text-[10px]"
                >
                  <DatabaseIcon className="size-3" />
                  {dbConnected ? "Database Connected" : "Database Missing"}
                </Badge>
                <Badge
                  variant={cloudinaryConfigured ? "secondary" : "outline"}
                  className="font-mono text-[10px]"
                >
                  <ImageIcon className="size-3" />
                  {cloudinaryConfigured
                    ? "Media CDN Ready"
                    : "Media CDN Off"}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  Site ID: {snapshot.siteId}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Signed in as User #{adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              render={<Link href="/" target="_blank" />}
              nativeButton={false}
            >
              View Live Site
              <ArrowUpRightIcon className="size-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOutIcon className="size-3.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="site-container flex flex-col gap-6 py-8">
        {!dbConnected && (
          <Alert variant="destructive">
            <AlertTriangleIcon className="size-4" />
            <AlertTitle>Database Not Connected Yet</AlertTitle>
            <AlertDescription>
              The studio is previewing default static data. Configure your
              database connection and media storage environment variables to
              enable live persistence — schema &amp; starter records auto-create
              on first connect.
            </AlertDescription>
          </Alert>
        )}

        {notice && (
          <Alert>
            <CheckCircle2Icon className="size-4 text-primary" />
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{notice}</span>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setNotice(null)}
              >
                Dismiss
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {actionError && (
          <Alert variant="destructive">
            <AlertTriangleIcon className="size-4" />
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="pages" className="flex flex-col gap-6">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-2xl border bg-card p-1.5">
            <TabsTrigger value="pages" className="gap-2 px-4 py-2">
              <LayoutGridIcon className="size-4" />
              Pages & Visibility ({snapshot.pages.length})
            </TabsTrigger>
            <TabsTrigger value="sections" className="gap-2 px-4 py-2">
              <LayersIcon className="size-4" />
              Sections Content & Media ({snapshot.sectionList.length})
            </TabsTrigger>
            <TabsTrigger value="products" className="gap-2 px-4 py-2">
              <PackageIcon className="size-4" />
              Products & Bulk Sheet ({snapshot.products.length})
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2 px-4 py-2">
              <GlobeIcon className="size-4" />
              Header, Footer, Contact &amp; Socials
            </TabsTrigger>
            <TabsTrigger
              value="enquiries"
              onClick={() => {
                if (dbConnected) {
                  setLeadsSyncVersion((v) => v + 1)
                }
              }}
              className="gap-2 px-4 py-2"
            >
              <InboxIcon className="size-4" />
              Leads &amp; Enquiries ({leadsCounts.all})
              {leadsCounts.new > 0 && (
                <Badge variant="default" className="ml-1 h-4 px-1.5 text-[10px]">
                  {leadsCounts.new} new
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: PAGES & ROUTE VISIBILITY */}
          <TabsContent value="pages" className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Visible Pages</CardDescription>
                  <CardTitle className="text-2xl">
                    {snapshot.pages.filter((p) => p.visible).length} /{" "}
                    {snapshot.pages.length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Active Sections</CardDescription>
                  <CardTitle className="text-2xl">
                    {snapshot.sectionList.filter((s) => s.visible).length} /{" "}
                    {snapshot.sectionList.length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Published Products</CardDescription>
                  <CardTitle className="text-2xl">
                    {snapshot.products.filter((p) => p.visible).length} /{" "}
                    {snapshot.products.length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Social Links</CardDescription>
                  <CardTitle className="text-2xl">
                    {settingsDraft.socials.filter((s) => s.visible).length} Active
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Website Pages Control</CardTitle>
                <CardDescription>
                  Toggle any page OFF to hide its links across Header, Mobile Menu,
                  Footer & block direct visits, or open its drawer to rename nav
                  titles and SEO metadata.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Route</TableHead>
                      <TableHead>Navigation Label</TableHead>
                      <TableHead>SEO Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {snapshot.pages.map((pg) => (
                      <TableRow key={pg.slug}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {pg.slug}
                        </TableCell>
                        <TableCell className="font-medium">
                          {pg.navLabel}
                        </TableCell>
                        <TableCell className="max-w-72 truncate text-xs text-muted-foreground">
                          {pg.metaTitle}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              disabled={!dbConnected || pg.slug === "/"}
                              checked={pg.visible}
                              onCheckedChange={(v) =>
                                handleQuickTogglePage(pg, v)
                              }
                            />
                            <span className="text-xs text-muted-foreground">
                              {pg.visible ? "Live" : "Hidden"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingPage(pg)
                              setPageDrawerOpen(true)
                            }}
                          >
                            <Edit3Icon className="size-3.5" />
                            Edit Page Drawer
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SECTIONS CONTENT & MEDIA */}
          <TabsContent value="sections" className="flex flex-col gap-5">
            <Card>
              <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <CardTitle>Page Sections Studio</CardTitle>
                  <CardDescription>
                    Edit any headline, copy, list item, button or uploaded media —
                    or toggle any individual section ON/OFF cleanly.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">
                    Filter Page:
                  </Label>
                  <Select
                    value={selectedPageSlug}
                    onValueChange={(v) => setSelectedPageSlug(v || "all")}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Pages</SelectItem>
                      {snapshot.pages.map((p) => (
                        <SelectItem key={p.slug} value={p.slug}>
                          {p.navLabel} ({p.slug})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4 md:grid-cols-2">
                {filteredSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {sec.pageSlug} · {sec.id}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {sec.visible ? "Visible" : "Hidden"}
                          </span>
                          <Switch
                            disabled={!dbConnected}
                            checked={sec.visible}
                            onCheckedChange={(v) =>
                              handleQuickToggleSection(sec, v)
                            }
                          />
                        </div>
                      </div>
                      <h3 className="pt-1 font-heading text-base font-semibold">
                        {sec.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {sec.description}
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setEditingSection(sec)
                          setSectionDrawerOpen(true)
                        }}
                      >
                        <Edit3Icon className="size-3.5" />
                        Open Section Drawer
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: PRODUCTS & BULK SHEET */}
          <TabsContent value="products" className="flex flex-col gap-5">
            <Card>
              <CardHeader className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <CardTitle>Products & Wholesale SKUs</CardTitle>
                  <CardDescription>
                    Manage manual listings or upload Excel/CSV spreadsheets in safe
                    25-row database batches.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => setBulkDrawerOpen(true)}
                  >
                    <FileSpreadsheetIcon className="size-4" />
                    Bulk Upload Sheet & Sample
                  </Button>
                  <Button
                    onClick={() => {
                      setIsNewProduct(true)
                      setEditingProduct(createEmptyProduct())
                      setProductDrawerOpen(true)
                    }}
                  >
                    <PlusIcon className="size-4" />
                    Add Product
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-56">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Filter SKU, name, or pack..."
                      className="pl-9"
                    />
                  </div>
                  <Select
                    value={prodCategory}
                    onValueChange={(v) => setProdCategory(v || "all")}
                  >
                    <SelectTrigger className="w-56">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {productCategoryTabs.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Image</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Pack & MOQ</TableHead>
                        <TableHead>Visible</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProducts.map((prod) => (
                        <TableRow key={prod.id}>
                          <TableCell>
                            <div className="size-10 overflow-hidden rounded-lg border bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold">
                            {prod.sku}
                          </TableCell>
                          <TableCell className="max-w-56">
                            <p className="truncate font-medium">{prod.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {prod.availability}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs">
                            {prod.categoryLabel}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            <div>{prod.packSize}</div>
                            <div className="font-mono text-[11px]">
                              MOQ {prod.moqCases} · Plt {prod.palletCases}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Switch
                              disabled={!dbConnected}
                              checked={prod.visible}
                              onCheckedChange={(v) =>
                                handleQuickToggleProduct(prod, v)
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setIsNewProduct(false)
                                  setEditingProduct(prod)
                                  setProductDrawerOpen(true)
                                }}
                              >
                                <Edit3Icon className="size-3.5" />
                                Edit
                              </Button>

                              {confirmDeleteId === prod.id ? (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={!dbConnected}
                                  onClick={() => handleDeleteProduct(prod.id)}
                                >
                                  Confirm Delete
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  disabled={!dbConnected}
                                  onClick={() => setConfirmDeleteId(prod.id)}
                                >
                                  <Trash2Icon className="size-4 text-destructive" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredProducts.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-10 text-center text-sm text-muted-foreground"
                          >
                            No matching products found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: HEADER, FOOTER, CONTACT, LOGOS & SOCIALS */}
          <TabsContent value="settings">
            <form onSubmit={handleSaveSettings} className="flex flex-col gap-6">
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Brand Logos */}
                <Card>
                  <CardHeader>
                    <CardTitle>Brand Logos (Header & Dark Footer)</CardTitle>
                    <CardDescription>
                      Replacing an uploaded logo automatically removes the old file
                      from media storage.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <MediaPickerField
                      label="Primary Logo (Light Mode Header)"
                      value={settingsDraft.branding.logoLightUrl}
                      defaultValue="/images/logo-light.png"
                      folder="branding"
                      cloudinaryConfigured={cloudinaryConfigured}
                      onChange={(url) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          branding: {
                            ...settingsDraft.branding,
                            logoLightUrl: url,
                          },
                        })
                      }
                    />
                    <MediaPickerField
                      label="Inverted Logo (Dark Mode & Footer)"
                      value={settingsDraft.branding.logoDarkUrl}
                      defaultValue="/images/logo-dark.png"
                      folder="branding"
                      cloudinaryConfigured={cloudinaryConfigured}
                      onChange={(url) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          branding: {
                            ...settingsDraft.branding,
                            logoDarkUrl: url,
                          },
                        })
                      }
                    />
                    <MediaPickerField
                      label="Browser Favicon (Optional Override)"
                      value={settingsDraft.branding.faviconUrl ?? ""}
                      defaultValue=""
                      folder="branding"
                      cloudinaryConfigured={cloudinaryConfigured}
                      helperText="Square PNG (512x512 recommended). Leave blank to keep default branded icon."
                      onChange={(url) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          branding: {
                            ...settingsDraft.branding,
                            faviconUrl: url,
                          },
                        })
                      }
                    />

                    <Separator className="my-1" />

                    {/* Theme & Brand Color Customization */}
                    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/25 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PaletteIcon className="size-4 text-primary" />
                          <span className="text-sm font-semibold text-foreground">
                            Website Theme &amp; Brand Colors
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2.5 text-xs"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              branding: {
                                ...settingsDraft.branding,
                                themePreset: "default",
                                primaryColor: "",
                                accentColor: "",
                                defaultThemeMode: "light",
                              },
                            })
                          }
                        >
                          <RotateCcwIcon className="mr-1.5 size-3" />
                          Reset Default
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <Label>Colour Theme Preset</Label>
                          <Select
                            value={settingsDraft.branding.themePreset ?? "default"}
                            onValueChange={(value) => {
                              const nextPreset = value as ThemePresetId
                              const matched = THEME_PRESETS.find(
                                (item) => item.id === nextPreset
                              )
                              setSettingsDraft({
                                ...settingsDraft,
                                branding: {
                                  ...settingsDraft.branding,
                                  themePreset: nextPreset,
                                  ...(matched
                                    ? {
                                        primaryColor: matched.primary,
                                        accentColor: matched.accent,
                                      }
                                    : nextPreset === "default"
                                      ? { primaryColor: "", accentColor: "" }
                                      : {}),
                                },
                              })
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="default">
                                Original Default Site Theme
                              </SelectItem>
                              {THEME_PRESETS.map((preset) => (
                                <SelectItem key={preset.id} value={preset.id}>
                                  {preset.label}
                                </SelectItem>
                              ))}
                              <SelectItem value="custom">
                                Custom Brand Colours
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label>Default Visitor Appearance</Label>
                          <Select
                            value={
                              settingsDraft.branding.defaultThemeMode ?? "light"
                            }
                            onValueChange={(value) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                branding: {
                                  ...settingsDraft.branding,
                                  defaultThemeMode: value as
                                    | "light"
                                    | "dark"
                                    | "system",
                                },
                              })
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="light">Light Mode</SelectItem>
                              <SelectItem value="dark">Dark Mode</SelectItem>
                              <SelectItem value="system">
                                Follow Visitor Device
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <Label>Primary Colour (Hex)</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              aria-label="Pick primary colour"
                              value={
                                /^#[0-9a-fA-F]{6}$/.test(
                                  settingsDraft.branding.primaryColor ?? ""
                                )
                                  ? settingsDraft.branding.primaryColor
                                  : "#164A33"
                              }
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  branding: {
                                    ...settingsDraft.branding,
                                    themePreset: "custom",
                                    primaryColor: e.target.value.toUpperCase(),
                                  },
                                })
                              }
                              className="h-9 w-11 cursor-pointer rounded-md border border-border bg-background p-1"
                            />
                            <Input
                              placeholder="#164A33"
                              value={settingsDraft.branding.primaryColor ?? ""}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  branding: {
                                    ...settingsDraft.branding,
                                    themePreset: "custom",
                                    primaryColor: e.target.value,
                                  },
                                })
                              }
                              className="font-mono text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label>Accent Colour (Hex)</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              aria-label="Pick accent colour"
                              value={
                                /^#[0-9a-fA-F]{6}$/.test(
                                  settingsDraft.branding.accentColor ?? ""
                                )
                                  ? settingsDraft.branding.accentColor
                                  : "#C88A1E"
                              }
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  branding: {
                                    ...settingsDraft.branding,
                                    themePreset: "custom",
                                    accentColor: e.target.value.toUpperCase(),
                                  },
                                })
                              }
                              className="h-9 w-11 cursor-pointer rounded-md border border-border bg-background p-1"
                            />
                            <Input
                              placeholder="#C88A1E"
                              value={settingsDraft.branding.accentColor ?? ""}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  branding: {
                                    ...settingsDraft.branding,
                                    themePreset: "custom",
                                    accentColor: e.target.value,
                                  },
                                })
                              }
                              className="font-mono text-xs"
                            />
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Save settings to publish colour or appearance changes
                        across buttons, highlights, and browser chrome.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Contact & Email/Phone */}
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Email, Phone & Corporate Details</CardTitle>
                    <CardDescription>
                      When Email or Phone are filled in, clickable mailto:/tel:
                      links appear automatically across Footer & Trade Enquiry desk.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Trade Contact Email</Label>
                        <Input
                          type="email"
                          value={settingsDraft.contact.email}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              contact: {
                                ...settingsDraft.contact,
                                email: e.target.value,
                              },
                            })
                          }
                          placeholder="sales@freshmartwholesale.co.uk"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Trade Contact Phone</Label>
                        <Input
                          value={settingsDraft.contact.phone}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              contact: {
                                ...settingsDraft.contact,
                                phone: e.target.value,
                              },
                            })
                          }
                          placeholder="+44 1902 ..."
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label>Trade Desk Hours / Service Note</Label>
                      <Input
                        value={settingsDraft.contact.hours}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            contact: {
                              ...settingsDraft.contact,
                              hours: e.target.value,
                            },
                          })
                        }
                      />
                    </div>

                    <Separator className="my-1" />

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Legal Company Name</Label>
                        <Input
                          value={settingsDraft.name}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              name: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Short Display Name</Label>
                        <Input
                          value={settingsDraft.shortName}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              shortName: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Company Number</Label>
                        <Input
                          value={settingsDraft.companyNumber}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              companyNumber: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>SIC Code</Label>
                        <Input
                          value={settingsDraft.sicCode}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              sicCode: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Registered Office Address & Header/Footer Copy */}
                <Card>
                  <CardHeader>
                    <CardTitle>Address, Header CTA & Footer Text</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Street</Label>
                        <Input
                          value={settingsDraft.address.street}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              address: {
                                ...settingsDraft.address,
                                street: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>City</Label>
                        <Input
                          value={settingsDraft.address.city}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              address: {
                                ...settingsDraft.address,
                                city: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Postcode</Label>
                        <Input
                          value={settingsDraft.address.postcode}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              address: {
                                ...settingsDraft.address,
                                postcode: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Country</Label>
                        <Input
                          value={settingsDraft.address.country}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              address: {
                                ...settingsDraft.address,
                                country: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Header CTA Button Label</Label>
                        <Input
                          value={settingsDraft.branding.headerCtaLabel}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              branding: {
                                ...settingsDraft.branding,
                                headerCtaLabel: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Header CTA Route</Label>
                        <Input
                          value={settingsDraft.branding.headerCtaHref}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              branding: {
                                ...settingsDraft.branding,
                                headerCtaHref: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label>Footer Statement</Label>
                      <Textarea
                        rows={2}
                        value={settingsDraft.branding.footerStatement}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            branding: {
                              ...settingsDraft.branding,
                              footerStatement: e.target.value,
                            },
                          })
                        }
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label>Footer CTA Button Label</Label>
                        <Input
                          value={settingsDraft.branding.footerCtaLabel}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              branding: {
                                ...settingsDraft.branding,
                                footerCtaLabel: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Footer CTA Route</Label>
                        <Input
                          value={settingsDraft.branding.footerCtaHref}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              branding: {
                                ...settingsDraft.branding,
                                footerCtaHref: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Social Links & Footer Quick Links */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Share2Icon className="size-4 text-primary" />
                      Social Media & Footer Category Links
                    </CardTitle>
                    <CardDescription>
                      Add, hide, or remove social profiles and footer links.
                      Visible social links automatically render in your site footer.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-5">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold uppercase">
                          Social Profiles ({settingsDraft.socials.length})
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              socials: [
                                ...settingsDraft.socials,
                                {
                                  id: `soc-${Date.now().toString(36)}`,
                                  platform: "linkedin",
                                  label: "LinkedIn",
                                  url: "https://",
                                  visible: true,
                                },
                              ],
                            })
                          }
                        >
                          <PlusIcon className="size-3" />
                          Add Social Link
                        </Button>
                      </div>

                      {settingsDraft.socials.length === 0 && (
                        <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                          No social links added yet. Click &ldquo;Add Social Link&rdquo;
                          when ready to publish LinkedIn, WhatsApp, Instagram, etc.
                        </p>
                      )}

                      {settingsDraft.socials.map((soc, idx) => (
                        <div
                          key={soc.id}
                          className="grid gap-2 rounded-xl border bg-muted/25 p-3 sm:grid-cols-12 sm:items-center"
                        >
                          <div className="sm:col-span-4">
                            <Select
                              value={soc.platform}
                              onValueChange={(v) => {
                                const next = [...settingsDraft.socials]
                                next[idx] = {
                                  ...soc,
                                  platform: (v as SocialPlatform) || "website",
                                }
                                setSettingsDraft({
                                  ...settingsDraft,
                                  socials: next,
                                })
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {socialPlatformOptions.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="sm:col-span-6">
                            <Input
                              className="h-8 text-xs"
                              value={soc.url}
                              placeholder="https://..."
                              onChange={(e) => {
                                const next = [...settingsDraft.socials]
                                next[idx] = { ...soc, url: e.target.value }
                                setSettingsDraft({
                                  ...settingsDraft,
                                  socials: next,
                                })
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
                            <Switch
                              checked={soc.visible}
                              onCheckedChange={(v) => {
                                const next = [...settingsDraft.socials]
                                next[idx] = { ...soc, visible: v }
                                setSettingsDraft({
                                  ...settingsDraft,
                                  socials: next,
                                })
                              }}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  socials: settingsDraft.socials.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs font-semibold uppercase">
                          Footer Column Links ({settingsDraft.footerLinks.length})
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              footerLinks: [
                                ...settingsDraft.footerLinks,
                                {
                                  id: `fl-${Date.now().toString(36)}`,
                                  label: "New Category Link",
                                  href: "/products",
                                  visible: true,
                                },
                              ],
                            })
                          }
                        >
                          <PlusIcon className="size-3" />
                          Add Footer Link
                        </Button>
                      </div>

                      {settingsDraft.footerLinks.map((fl, idx) => (
                        <div
                          key={fl.id}
                          className="grid gap-2 rounded-xl border bg-muted/20 p-2.5 sm:grid-cols-12 sm:items-center"
                        >
                          <Input
                            className="h-8 text-xs sm:col-span-5"
                            value={fl.label}
                            onChange={(e) => {
                              const next = [...settingsDraft.footerLinks]
                              next[idx] = { ...fl, label: e.target.value }
                              setSettingsDraft({
                                ...settingsDraft,
                                footerLinks: next,
                              })
                            }}
                          />
                          <Input
                            className="h-8 font-mono text-xs sm:col-span-5"
                            value={fl.href}
                            onChange={(e) => {
                              const next = [...settingsDraft.footerLinks]
                              next[idx] = { ...fl, href: e.target.value }
                              setSettingsDraft({
                                ...settingsDraft,
                                footerLinks: next,
                              })
                            }}
                          />
                          <div className="flex items-center justify-end gap-1 sm:col-span-2">
                            <Switch
                              checked={fl.visible}
                              onCheckedChange={(v) => {
                                const next = [...settingsDraft.footerLinks]
                                next[idx] = { ...fl, visible: v }
                                setSettingsDraft({
                                  ...settingsDraft,
                                  footerLinks: next,
                                })
                              }}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  footerLinks: settingsDraft.footerLinks.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="lg"
                  disabled={!dbConnected || savingSettings}
                >
                  {savingSettings ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <SaveIcon className="size-4" />
                  )}
                  Publish Site Settings, Contact &amp; Socials
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 5: CUSTOMER LEADS & ENQUIRIES */}
          <TabsContent value="enquiries">
            <LeadsInboxTab
              siteId={snapshot.siteId}
              dbConnected={dbConnected}
              initialPage={initialEnquiriesPage}
              statusSyncVersion={leadsSyncVersion}
              onCountsChange={setLeadsCounts}
              onNotice={(msg) => setNotice(msg)}
              onError={(msg) => setActionError(msg)}
              onViewEnquiry={(item) => {
                setViewingEnquiry(item)
                setEnquiryDrawerOpen(true)
              }}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* DRAWERS */}
      <PageMetaDrawer
        page={editingPage}
        open={pageDrawerOpen}
        dbConnected={dbConnected}
        onOpenChange={setPageDrawerOpen}
        onSaved={(updatedPage) => {
          setSnapshot((prev) => ({
            ...prev,
            pages: prev.pages.map((p) =>
              p.slug === updatedPage.slug ? updatedPage : p
            ),
          }))
          setNotice(`Saved page settings for ${updatedPage.slug}.`)
          router.refresh()
        }}
      />

      <SectionEditorDrawer
        section={editingSection}
        open={sectionDrawerOpen}
        cloudinaryConfigured={cloudinaryConfigured}
        dbConnected={dbConnected}
        onOpenChange={setSectionDrawerOpen}
        onSaved={(updatedSection) => {
          setSnapshot((prev) => ({
            ...prev,
            sections: {
              ...prev.sections,
              [updatedSection.id]: updatedSection,
            },
            sectionList: prev.sectionList.map((s) =>
              s.id === updatedSection.id ? updatedSection : s
            ),
          }))
          setNotice(`Published updates for "${updatedSection.title}".`)
          router.refresh()
        }}
      />

      <ProductEditorDrawer
        product={editingProduct}
        open={productDrawerOpen}
        isNew={isNewProduct}
        cloudinaryConfigured={cloudinaryConfigured}
        dbConnected={dbConnected}
        onOpenChange={setProductDrawerOpen}
        onSaved={(savedProd, wasNew) => {
          setSnapshot((prev) => ({
            ...prev,
            products: wasNew
              ? [savedProd, ...prev.products]
              : prev.products.map((p) => (p.id === savedProd.id ? savedProd : p)),
          }))
          setNotice(
            wasNew
              ? `Created product ${savedProd.sku}.`
              : `Updated product ${savedProd.sku}.`
          )
          router.refresh()
        }}
      />

      <BulkUploadDrawer
        open={bulkDrawerOpen}
        dbConnected={dbConnected}
        onOpenChange={setBulkDrawerOpen}
        onCompleted={refreshSnapshot}
      />

      <EnquiryDetailDrawer
        enquiry={viewingEnquiry}
        open={enquiryDrawerOpen}
        onOpenChange={setEnquiryDrawerOpen}
        onStatusChanged={handleUpdateEnquiryStatus}
        onDeleted={handleDeleteEnquiry}
      />
    </main>
  )
}
