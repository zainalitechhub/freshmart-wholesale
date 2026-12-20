"use client"

import * as React from "react"
import {
  CheckIcon,
  CopyIcon,
  MailIcon,
  PhoneIcon,
  Trash2Icon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { CmsEnquiryRecord, EnquiryStatus } from "@/lib/cms/types"

interface EnquiryDetailDrawerProps {
  enquiry: CmsEnquiryRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatusChanged: (id: string, status: EnquiryStatus) => Promise<void>
  onDeleted: (id: string) => Promise<void>
}

const statusOptions: { value: EnquiryStatus; label: string }[] = [
  { value: "new", label: "New Lead" },
  { value: "reviewed", label: "Reviewed" },
  { value: "quoted", label: "Quoted" },
  { value: "archived", label: "Archived" },
]

function formatPayloadKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}

function formatPayloadValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map(String).join(", ") : "—"
  }
  if (value === null || value === undefined || value === "") {
    return "—"
  }
  return String(value)
}

export function EnquiryDetailDrawer({
  enquiry,
  open,
  onOpenChange,
  onStatusChanged,
  onDeleted,
}: EnquiryDetailDrawerProps) {
  const [copied, setCopied] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [confirmDelete, setConfirmDelete] = React.useState(false)

  const resetKey = `${enquiry?.id ?? ""}|${open}`
  const [prevResetKey, setPrevResetKey] = React.useState(resetKey)
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey)
    setConfirmDelete(false)
    setCopied(false)
  }

  if (!enquiry) return null

  const payloadEntries = Object.entries(enquiry.payload ?? {}).filter(
    ([, v]) => v !== undefined && v !== null && v !== ""
  )

  async function handleCopy() {
    if (!enquiry) return
    try {
      await navigator.clipboard.writeText(enquiry.summaryText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  async function handleSetStatus(status: EnquiryStatus) {
    if (!enquiry || enquiry.status === status) return
    setBusy(true)
    try {
      await onStatusChanged(enquiry.id, status)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!enquiry) return
    setBusy(true)
    try {
      await onDeleted(enquiry.id)
      onOpenChange(false)
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
      >
        <SheetHeader className="border-b px-6 py-4">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <Badge variant="outline" className="font-mono text-[11px]">
              {enquiry.referenceCode}
            </Badge>
            <Badge
              variant={
                enquiry.status === "new"
                  ? "default"
                  : enquiry.status === "quoted"
                    ? "secondary"
                    : "outline"
              }
              className="uppercase"
            >
              {enquiry.status}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[10px]">
              {enquiry.source}
            </Badge>
          </div>
          <SheetTitle className="pt-1">
            {enquiry.companyName || enquiry.customerName}
          </SheetTitle>
          <SheetDescription>
            Submitted {new Date(enquiry.createdAt).toLocaleString("en-GB")}
            {enquiry.subject ? ` · ${enquiry.subject}` : ""}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {/* Lead Workflow Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3.5">
            <span className="font-mono text-xs font-semibold text-muted-foreground uppercase">
              Lead Stage
            </span>
            <div className="flex flex-wrap gap-1.5">
              {statusOptions.map((opt) => (
                <Button
                  key={opt.value}
                  type="button"
                  size="xs"
                  variant={
                    enquiry.status === opt.value ? "default" : "outline"
                  }
                  disabled={busy}
                  onClick={() => handleSetStatus(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Buyer Contact Card */}
          <div className="grid gap-3 rounded-xl border bg-muted/30 p-4 text-sm sm:grid-cols-2">
            <div>
              <span className="font-mono text-[10px] text-muted-foreground uppercase">
                Contact Name
              </span>
              <p className="font-semibold text-foreground">
                {enquiry.customerName}
              </p>
            </div>
            <div>
              <span className="font-mono text-[10px] text-muted-foreground uppercase">
                Company
              </span>
              <p className="font-semibold text-foreground">
                {enquiry.companyName || "Not provided"}
              </p>
            </div>
            <div>
              <span className="font-mono text-[10px] text-muted-foreground uppercase">
                Business Email
              </span>
              <a
                href={`mailto:${enquiry.email}`}
                className="flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <MailIcon className="size-3.5" />
                {enquiry.email}
              </a>
            </div>
            <div>
              <span className="font-mono text-[10px] text-muted-foreground uppercase">
                Phone
              </span>
              <p className="flex items-center gap-1.5 text-foreground">
                <PhoneIcon className="size-3.5 text-muted-foreground" />
                {enquiry.phone || "Not provided"}
              </p>
            </div>
          </div>

          {/* Structured Payload Fields */}
          {payloadEntries.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs font-semibold text-muted-foreground uppercase">
                Submitted Parameters
              </span>
              <div className="grid gap-2.5 rounded-xl border bg-card p-4 text-xs sm:grid-cols-2">
                {payloadEntries.map(([key, val]) => (
                  <div key={key} className="flex flex-col gap-0.5">
                    <span className="font-mono text-[10px] text-muted-foreground uppercase">
                      {formatPayloadKey(key)}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatPayloadValue(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full Enquiry Brief */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-muted-foreground uppercase">
                Full Lead Brief
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <CheckIcon className="size-3" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopyIcon className="size-3" />
                    Copy Brief
                  </>
                )}
              </Button>
            </div>
            <pre className="rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
              {enquiry.summaryText}
            </pre>
          </div>
        </div>

        <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            render={
              <a
                href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.referenceCode} — ${enquiry.subject || enquiry.companyName}`)}`}
              />
            }
            nativeButton={false}
          >
            <MailIcon className="size-3.5" />
            Reply in Email App
          </Button>

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={handleDelete}
              >
                Confirm Delete
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2Icon className="size-3.5" />
              Delete Lead
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
