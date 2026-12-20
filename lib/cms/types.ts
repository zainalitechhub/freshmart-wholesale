import type { WholesaleProduct } from "@/data/products-data"

export type SocialPlatform =
  | "linkedin"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "x"
  | "youtube"
  | "website"

export interface SocialLinkItem {
  id: string
  platform: SocialPlatform
  label: string
  url: string
  visible: boolean
}

export interface FooterNavLinkItem {
  id: string
  label: string
  href: string
  visible: boolean
}

export interface CmsSiteSettings {
  name: string
  shortName: string
  tagline: string
  description: string
  companyNumber: string
  sicCode: string
  sicDescription: string
  address: {
    street: string
    city: string
    region: string
    country: string
    postcode: string
    full: string
  }
  contact: {
    phone: string
    email: string
    hours: string
  }
  branding: {
    logoLightUrl: string
    logoDarkUrl: string
    faviconUrl?: string
    themePreset?:
      | "default"
      | "navy-amber"
      | "forest-gold"
      | "crimson-citrus"
      | "cobalt-mint"
      | "charcoal-terracotta"
      | "slate-emerald"
      | "custom"
    primaryColor?: string
    accentColor?: string
    defaultThemeMode?: "light" | "dark" | "system"
    headerCtaLabel: string
    headerCtaHref: string
    footerStatement: string
    footerCtaLabel: string
    footerCtaHref: string
    copyrightNote: string
  }
  socials: SocialLinkItem[]
  footerLinksTitle: string
  footerLinks: FooterNavLinkItem[]
}

export interface CmsPageConfig {
  slug: string
  navLabel: string
  metaTitle: string
  metaDescription: string
  visible: boolean
  sortOrder: number
}

export interface CmsSectionRecord {
  id: string
  pageSlug: string
  title: string
  description: string
  sortOrder: number
  visible: boolean
  data: Record<string, unknown>
}

export interface CmsProductRecord extends WholesaleProduct {
  visible: boolean
  sortOrder: number
}

export type EnquiryStatus = "new" | "reviewed" | "quoted" | "archived"

export interface CmsEnquiryRecord {
  id: string
  siteId: string
  referenceCode: string
  source: string
  customerName: string
  companyName: string
  email: string
  phone: string
  subject: string
  summaryText: string
  payload: Record<string, unknown>
  status: EnquiryStatus
  createdAt: string
}

export interface PaginatedEnquiriesResult {
  items: CmsEnquiryRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  counts: Record<"all" | EnquiryStatus, number>
}

export interface CmsSnapshot {
  siteId: string
  settings: CmsSiteSettings
  pages: CmsPageConfig[]
  sections: Record<string, CmsSectionRecord>
  sectionList: CmsSectionRecord[]
  products: CmsProductRecord[]
  status: {
    dbConnected: boolean
    cloudinaryConfigured: boolean
    authConfigured: boolean
  }
}
