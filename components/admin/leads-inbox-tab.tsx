"use client"

import * as React from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  EyeIcon,
  Loader2Icon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type {
  CmsEnquiryRecord,
  EnquiryStatus,
  PaginatedEnquiriesResult,
} from "@/lib/cms/types"

interface LeadsInboxTabProps {
  siteId: string
  dbConnected: boolean
  initialPage?: PaginatedEnquiriesResult
  onViewEnquiry: (enquiry: CmsEnquiryRecord) => void
  onCountsChange?: (counts: Record<"all" | EnquiryStatus, number>) => void
  onNotice?: (message: string) => void
  onError?: (message: string) => void
  statusSyncVersion?: number
}

const DEFAULT_COUNTS: Record<"all" | EnquiryStatus, number> = {
  all: 0,
  new: 0,
  reviewed: 0,
  quoted: 0,
  archived: 0,
}

const STATUS_TABS: { value: "all" | EnquiryStatus; label: string }[] = [
  { value: "all", label: "All Leads" },
  { value: "new", label: "New" },
  { value: "reviewed", label: "Reviewed" },
  { value: "quoted", label: "Quoted" },
  { value: "archived", label: "Archived" },
]

function buildPageNumbers(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const start = Math.max(1, Math.min(current - 2, total - 4))
  return Array.from({ length: 5 }, (_, i) => start + i)
}

export function LeadsInboxTab({
  siteId,
  dbConnected,
  initialPage,
  onViewEnquiry,
  onCountsChange,
  onNotice,
  onError,
  statusSyncVersion = 0,
}: LeadsInboxTabProps) {
  const [items, setItems] = React.useState<CmsEnquiryRecord[]>(
    initialPage?.items ?? []
  )
  const [counts, setCounts] = React.useState<Record<"all" | EnquiryStatus, number>>(
    initialPage?.counts ?? DEFAULT_COUNTS
  )
  const [page, setPage] = React.useState<number>(initialPage?.page ?? 1)
  const [pageSize, setPageSize] = React.useState<number>(
    initialPage?.pageSize ?? 10
  )
  const [total, setTotal] = React.useState<number>(initialPage?.total ?? 0)
  const [totalPages, setTotalPages] = React.useState<number>(
    initialPage?.totalPages ?? 1
  )
  const [statusFilter, setStatusFilter] = React.useState<"all" | EnquiryStatus>(
    "all"
  )
  const [searchInput, setSearchInput] = React.useState("")
  const [appliedSearch, setAppliedSearch] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  )

  const fetchLeads = React.useCallback(
    async (opts?: {
      nextPage?: number
      nextPageSize?: number
      nextStatus?: "all" | EnquiryStatus
      nextSearch?: string
    }) => {
      if (!dbConnected) return
      const targetPage = opts?.nextPage ?? page
      const targetSize = opts?.nextPageSize ?? pageSize
      const targetStatus = opts?.nextStatus ?? statusFilter
      const targetSearch = opts?.nextSearch ?? appliedSearch

      setLoading(true)
      try {
        const qs = new URLSearchParams({
          page: String(targetPage),
          pageSize: String(targetSize),
          status: targetStatus,
        })
        if (targetSearch.trim()) {
          qs.set("q", targetSearch.trim())
        }
        const res = await fetch(`/api/cms/enquiries?${qs.toString()}`, {
          cache: "no-store",
        })
        if (!res.ok) {
          throw new Error("Failed to load leads.")
        }
        const data = (await res.json()) as PaginatedEnquiriesResult
        setItems(data.items ?? [])
        setTotal(data.total ?? 0)
        setPage(data.page ?? 1)
        setPageSize(data.pageSize ?? targetSize)
        setTotalPages(data.totalPages ?? 1)
        const nextCounts = data.counts ?? DEFAULT_COUNTS
        setCounts(nextCounts)
        onCountsChange?.(nextCounts)
      } catch (err) {
        onError?.(err instanceof Error ? err.message : "Failed to load leads.")
      } finally {
        setLoading(false)
      }
    },
    [
      appliedSearch,
      dbConnected,
      onCountsChange,
      onError,
      page,
      pageSize,
      statusFilter,
    ]
  )

  React.useEffect(() => {
    if (statusSyncVersion <= 0) return
    let active = true
    const timer = setTimeout(() => {
      if (active) void fetchLeads()
    }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [statusSyncVersion, fetchLeads])

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== appliedSearch) {
        const nextQ = searchInput.trim()
        setAppliedSearch(nextQ)
        void fetchLeads({ nextPage: 1, nextSearch: nextQ })
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, appliedSearch, fetchLeads])

  async function handleStatusChange(id: string, nextStatus: EnquiryStatus) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/cms/enquiries/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) throw new Error("Failed to update lead status.")
      onNotice?.(`Lead marked as ${nextStatus}.`)
      await fetchLeads()
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Failed to update lead status."
      )
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/cms/enquiries/${encodeURIComponent(id)}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete lead.")
      setConfirmDeleteId(null)
      onNotice?.("Lead deleted from portal.")
      await fetchLeads()
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to delete lead.")
    } finally {
      setBusyId(null)
    }
  }

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endIndex = Math.min(page * pageSize, total)
  const pageNumbers = buildPageNumbers(page, totalPages)

  return (
    <div className="flex flex-col gap-5">
      {/* Status Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value)
                void fetchLeads({ nextPage: 1, nextStatus: tab.value })
              }}
              className={`flex flex-col gap-1 rounded-2xl border p-4 text-left transition-all ${
                active
                  ? "border-primary bg-primary/8 shadow-xs"
                  : "bg-card hover:border-primary/40"
              }`}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {tab.label}
              </span>
              <span className="font-heading text-2xl font-bold text-foreground">
                {counts[tab.value] ?? 0}
              </span>
            </button>
          )
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Leads &amp; Trade Enquiries ({counts.all})</CardTitle>
            <CardDescription>
              All website form leads are saved directly to this portal for review,
              status tracking, and follow-up.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!dbConnected || loading}
            onClick={() => void fetchLeads()}
          >
            {loading ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <RefreshCwIcon className="size-3.5" />
            )}
            Refresh Leads
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {/* Search & Page Size Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-60 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reference, company, contact, email, or brief..."
                className="pr-9 pl-9"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear lead search"
                  onClick={() => {
                    setSearchInput("")
                    setAppliedSearch("")
                    void fetchLeads({ nextPage: 1, nextSearch: "" })
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Rows per page:</span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  const nextSize = Number(val) || 10
                  setPageSize(nextSize)
                  void fetchLeads({ nextPage: 1, nextPageSize: nextSize })
                }}
              >
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {appliedSearch || statusFilter !== "all"
                ? "No leads match the current search or status filter."
                : `No leads or enquiries recorded yet for ${siteId}.`}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference &amp; Date</TableHead>
                    <TableHead>Company / Buyer</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {item.referenceCode}
                          </span>
                          {item.status === "new" && (
                            <Badge variant="default" className="h-4 px-1.5 text-[9px]">
                              NEW
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="font-medium text-foreground">
                          {item.companyName || "Individual Trade Buyer"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {item.customerName}
                        </div>
                      </TableCell>

                      <TableCell className="align-top text-xs">
                        <a
                          href={`mailto:${item.email}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {item.email}
                        </a>
                        {item.phone && (
                          <div className="mt-0.5 text-muted-foreground">
                            {item.phone}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="max-w-56 align-top text-xs text-muted-foreground">
                        <p className="line-clamp-2">
                          {item.subject || item.source}
                        </p>
                      </TableCell>

                      <TableCell className="align-top">
                        <Select
                          value={item.status}
                          disabled={!dbConnected || busyId === item.id}
                          onValueChange={(val) => {
                            if (val) {
                              void handleStatusChange(
                                item.id,
                                val as EnquiryStatus
                              )
                            }
                          }}
                        >
                          <SelectTrigger className="h-8 w-30 text-xs capitalize">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="new">New</SelectItem>
                            <SelectItem value="reviewed">Reviewed</SelectItem>
                            <SelectItem value="quoted">Quoted</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>

                      <TableCell className="text-right align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => onViewEnquiry(item)}
                          >
                            <EyeIcon className="size-3.5" />
                            View
                          </Button>

                          {confirmDeleteId === item.id ? (
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              disabled={busyId === item.id}
                              onClick={() => void handleDelete(item.id)}
                            >
                              Confirm
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={!dbConnected || busyId === item.id}
                              onClick={() => setConfirmDeleteId(item.id)}
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination Bar */}
          {total > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground sm:flex-row">
              <div>
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {startIndex}–{endIndex}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">{total}</span>{" "}
                leads · Page {page} of {totalPages}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  disabled={loading || page <= 1}
                  onClick={() => void fetchLeads({ nextPage: 1 })}
                  aria-label="First page"
                >
                  <ChevronsLeftIcon className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  disabled={loading || page <= 1}
                  onClick={() => void fetchLeads({ nextPage: page - 1 })}
                  aria-label="Previous page"
                >
                  <ChevronLeftIcon className="size-3.5" />
                </Button>

                {pageNumbers.map((num) => (
                  <Button
                    key={num}
                    type="button"
                    variant={num === page ? "default" : "outline"}
                    size="xs"
                    className="min-w-7 px-2 font-mono"
                    disabled={loading}
                    onClick={() => void fetchLeads({ nextPage: num })}
                  >
                    {num}
                  </Button>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  disabled={loading || page >= totalPages}
                  onClick={() => void fetchLeads({ nextPage: page + 1 })}
                  aria-label="Next page"
                >
                  <ChevronRightIcon className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  disabled={loading || page >= totalPages}
                  onClick={() => void fetchLeads({ nextPage: totalPages })}
                  aria-label="Last page"
                >
                  <ChevronsRightIcon className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
