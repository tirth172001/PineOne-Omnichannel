// Lucide-named icons for the Market Agent screens, drawn with Reicon so they
// match the rest of Osmosis. The screens were ported from a Lucide-based
// prototype; keeping the names avoids rewriting every call site.

import {
  AlertTriangle as RAlertTriangle,
  ArrowLeft as RArrowLeft,
  ArrowRight as RArrowRight,
  ArrowUpRight as RArrowUpRight,
  Building2 as RBuilding2,
  Calendar as RCalendar,
  Call as RCall,
  Check as RCheck,
  ChevronDown as RChevronDown,
  ChevronLeft as RChevronLeft,
  ChevronRight as RChevronRight,
  CloseCircle as RCloseCircle,
  Code2 as RCode2,
  Copy as RCopy,
  Download as RDownload,
  Edit2 as REdit2,
  Element as RElement,
  FileText as RFileText,
  Forbidden as RForbidden,
  Gallery as RGallery,
  Globe as RGlobe,
  HelpCircle as RHelpCircle,
  InfoCircle as RInfoCircle,
  Link2 as RLink2,
  LinkBroken as RLinkBroken,
  Loader as RLoader,
  Location as RLocation,
  Lock as RLock,
  MessageCircle as RMessageCircle,
  MessageSquare as RMessageSquare,
  Mic as RMic,
  MicOff as RMicOff,
  Mobile as RMobile,
  Monitor as RMonitor,
  Pause as RPause,
  Play as RPlay,
  Plus as RPlus,
  Refresh as RRefresh,
  Repeat as RRepeat,
  SearchNormal as RSearchNormal,
  Send as RSend,
  Setting2 as RSetting2,
  Setting4 as RSetting4,
  Shield as RShield,
  ShieldAlert as RShieldAlert,
  ShoppingBag as RShoppingBag,
  Sms as RSms,
  Sparkles as RSparkles,
  Star as RStar,
  Store as RStore,
  Target as RTarget,
  Text as RText,
  TickCircle as RTickCircle,
  Trash2 as RTrash2,
  TrendDown as RTrendDown,
  TrendUp as RTrendUp,
  Upload as RUpload,
  Users as RUsers,
  Video as RVideo,
  Wallet as RWallet,
  Wallet2 as RWallet2,
  WalletMoney as RWalletMoney,
  Wand2 as RWand2,
  X as RX,
} from "reicon-react"

import type * as React from "react"

import { adaptIcon } from "@/lib/reicon"

// Plain function type with Lucide's prop shape, so the icons fit the
// `ComponentType<{ className; strokeWidth }>` annotations in the screens.
type LucideLikeIcon = (
  props: Omit<React.SVGProps<SVGSVGElement>, "strokeWidth" | "ref"> & {
    strokeWidth?: number
    size?: number | string
  }
) => React.ReactNode

const lucide = (icon: Parameters<typeof adaptIcon>[0]) => adaptIcon(icon) as unknown as LucideLikeIcon

export const AlertTriangle = lucide(RAlertTriangle)
export const ArrowLeft = lucide(RArrowLeft)
export const ArrowRight = lucide(RArrowRight)
export const Ban = lucide(RForbidden)
export const Building2 = lucide(RBuilding2)
export const Calendar = lucide(RCalendar)
export const CalendarIcon = lucide(RCalendar)
export const Check = lucide(RCheck)
export const CheckCircle2 = lucide(RTickCircle)
export const ChevronDown = lucide(RChevronDown)
export const ChevronLeft = lucide(RChevronLeft)
export const ChevronRight = lucide(RChevronRight)
export const Code2 = lucide(RCode2)
export const Copy = lucide(RCopy)
export const Download = lucide(RDownload)
export const ExternalLink = lucide(RArrowUpRight)
export const FileText = lucide(RFileText)
export const Globe = lucide(RGlobe)
export const HelpCircle = lucide(RHelpCircle)
export const Image = lucide(RGallery)
export const ImageIcon = lucide(RGallery)
export const IndianRupee = lucide(RWalletMoney)
export const Info = lucide(RInfoCircle)
export const LayoutGrid = lucide(RElement)
export const Link2 = lucide(RLink2)
export const Loader2 = lucide(RLoader)
export const Lock = lucide(RLock)
export const Mail = lucide(RSms)
export const MapPin = lucide(RLocation)
export const MessageCircle = lucide(RMessageCircle)
export const MessageSquare = lucide(RMessageSquare)
export const Mic = lucide(RMic)
export const MicOff = lucide(RMicOff)
export const Monitor = lucide(RMonitor)
export const Pause = lucide(RPause)
export const Pencil = lucide(REdit2)
export const Phone = lucide(RCall)
export const Play = lucide(RPlay)
export const Plus = lucide(RPlus)
export const RefreshCw = lucide(RRefresh)
export const Repeat = lucide(RRepeat)
export const Search = lucide(RSearchNormal)
export const Send = lucide(RSend)
export const Settings2 = lucide(RSetting4)
export const Shield = lucide(RShield)
export const ShieldAlert = lucide(RShieldAlert)
export const ShoppingBag = lucide(RShoppingBag)
export const Smartphone = lucide(RMobile)
export const Sparkles = lucide(RSparkles)
export const Star = lucide(RStar)
export const Store = lucide(RStore)
export const Target = lucide(RTarget)
export const Trash2 = lucide(RTrash2)
export const TrendingDown = lucide(RTrendDown)
export const TrendingUp = lucide(RTrendUp)
export const Type = lucide(RText)
export const TypeIcon = lucide(RText)
export const Unlink = lucide(RLinkBroken)
export const Upload = lucide(RUpload)
export const Users = lucide(RUsers)
export const Video = lucide(RVideo)
export const Wallet = lucide(RWallet)
export const WalletCards = lucide(RWallet2)
export const Wand2 = lucide(RWand2)
export const Wrench = lucide(RSetting2)
export const X = lucide(RX)
export const XCircle = lucide(RCloseCircle)
