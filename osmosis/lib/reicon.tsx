"use client"

import * as React from "react"
import {
  Add as ReiconAdd,
  AngleDown,
  AngleLeft,
  AngleRight,
  AngleUp,
  ArrowLeft as ReiconArrowLeft,
  ArrowRight as ReiconArrowRight,
  ArrowRotate,
  ArrowUp as ReiconArrowUp,
  ArrowUpRight as ReiconArrowUpRight,
  ArrowsRotate,
  Bank as ReiconBank,
  Battery as ReiconBattery,
  Bell as ReiconBell,
  BellRing as ReiconBellRing,
  BookOpen as ReiconBookOpen,
  Briefcase as ReiconBriefcase,
  Calculator as ReiconCalculator,
  CardPos as ReiconCardPos,
  ChartBar as ReiconChartBar,
  ChartLine as ReiconChartLine,
  ChatRound as ReiconChatRound,
  Check as ReiconCheck,
  CheckCircle as ReiconCheckCircle,
  ChevronDown as ReiconChevronDown,
  ChevronLeft as ReiconChevronLeft,
  ChevronRight as ReiconChevronRight,
  ChevronUp as ReiconChevronUp,
  Clock as ReiconClock,
  Copy as ReiconCopy,
  CreditCard as ReiconCreditCard,
  DollarCircle as ReiconDollarCircle,
  Download as ReiconDownload,
  Envelope as ReiconEnvelope,
  FileText as ReiconFileText,
  Filter as ReiconFilter,
  Globe as ReiconGlobe,
  GraduationCap as ReiconGraduationCap,
  History as ReiconHistory,
  House as ReiconHouse,
  InfoCircle as ReiconInfoCircle,
  Lightning as ReiconLightning,
  Loader as ReiconLoader,
  Location as ReiconLocation,
  Lock as ReiconLock,
  Logout as ReiconLogout,
  Menu as ReiconMenu,
  MessageCircle as ReiconMessageCircle,
  Mic as ReiconMic,
  Mobile as ReiconMobile,
  Monitor as ReiconMonitor,
  Moon as ReiconMoon,
  Paperclip as ReiconPaperclip,
  Play as ReiconPlay,
  Plus as ReiconPlus,
  Printer as ReiconPrinter,
  Qr as ReiconQr,
  Receipt as ReiconReceipt,
  ReceiptText as ReiconReceiptText,
  TruckTick as ReiconTruckTick,
  Invoice as ReiconInvoice,
  Headphones as ReiconHeadphones,
  PaperPlane as ReiconPaperPlane,
  Target as ReiconTarget,
  Link2 as ReiconLink2,
  MagicStar as ReiconMagicStar,
  CalendarTick as ReiconCalendarTick,
  ChartSuccess as ReiconChartSuccess,
  Flash as ReiconFlash,
  ArrowSwapHorizontal as ReiconArrowSwapHorizontal,
  ReceiptSearch as ReiconReceiptSearch,
  TrendDown as ReiconTrendDown,
  MessageSearch as ReiconMessageSearch,
  SearchStatus as ReiconSearchStatus,
  FolderOpen as ReiconFolderOpen,
  DocumentText as ReiconDocumentText,
  ShieldTick as ReiconShieldTick,
  UserTick as ReiconUserTick,
  SendSquare as ReiconSendSquare,
  Scale as ReiconScale,
  Search as ReiconSearch,
  Setting as ReiconSetting,
  SidebarLeft as ReiconSidebarLeft,
  Star as ReiconStar,
  Store as ReiconStore,
  Sun as ReiconSun,
  ThumbsDown as ReiconThumbsDown,
  ThumbsUp as ReiconThumbsUp,
  Trash2 as ReiconTrash2,
  TrendUp as ReiconTrendUp,
  TriangleWarning as ReiconTriangleWarning,
  User as ReiconUser,
  Users as ReiconUsers,
  Wallet as ReiconWallet,
  Wifi as ReiconWifi,
  X as ReiconX,
  type IconComponent,
} from "reicon-react"

type LegacyWeight = "fill" | "regular" | "bold" | "light" | "thin" | "duotone" | "Outline" | "Filled"

type IconProps = React.SVGProps<SVGSVGElement> & {
  size?: number | string
  weight?: LegacyWeight
  strokeWidth?: number | string
  absoluteStrokeWidth?: boolean
}

export type Icon = React.ComponentType<IconProps>

export function adaptIcon(ReiconIcon: IconComponent): Icon {
  const AdaptedIcon = React.forwardRef<SVGSVGElement, IconProps>(
    ({ weight, absoluteStrokeWidth, ...props }, ref) => {
      void absoluteStrokeWidth

      return (
      <ReiconIcon
        ref={ref}
        weight={weight === "fill" || weight === "Filled" ? "Filled" : "Outline"}
        {...props}
      />
      )
    }
  )

  AdaptedIcon.displayName = `ReiconAdapter(${ReiconIcon.displayName ?? "Icon"})`
  return AdaptedIcon
}

// Existing app names stay stable while every rendered glyph comes from Reicon.
export const AddCircle = adaptIcon(ReiconAdd)
export const ArrowClockwise = adaptIcon(ArrowRotate)
export const ArrowLeft = adaptIcon(ReiconArrowLeft)
export const ArrowRight = adaptIcon(ReiconArrowRight)
export const ArrowUp = adaptIcon(ReiconArrowUp)
export const ArrowUpRight = adaptIcon(ReiconArrowUpRight)
export const ArrowsClockwise = adaptIcon(ArrowsRotate)
export const BankIcon = adaptIcon(ReiconBank)
export const Bank = adaptIcon(ReiconBank)
export const Battery = adaptIcon(ReiconBattery)
export const Bell = adaptIcon(ReiconBell)
export const Briefcase = adaptIcon(ReiconBriefcase)
export const Calculator = adaptIcon(ReiconCalculator)
// Reicon's carets are hollow triangles; the app uses plain chevrons instead.
export const CaretLeft = adaptIcon(ReiconChevronLeft)
export const CaretRight = adaptIcon(ReiconChevronRight)
export const ChartBar = adaptIcon(ReiconChartBar)
export const Check = adaptIcon(ReiconCheck)
export const CheckCircle = adaptIcon(ReiconCheckCircle)
export const Clock = adaptIcon(ReiconClock)
export const Copy = adaptIcon(ReiconCopy)
export const CreditCard = adaptIcon(ReiconCreditCard)
export const Download = adaptIcon(ReiconDownload)
export const FileText = adaptIcon(ReiconFileText)
export const GraduationCap = adaptIcon(ReiconGraduationCap)
export const History = adaptIcon(ReiconHistory)
export const House = adaptIcon(ReiconHouse)
export const Lightning = adaptIcon(ReiconLightning)
export const Lock = adaptIcon(ReiconLock)
export const MessageCircle = adaptIcon(ReiconMessageCircle)
export const Mic = adaptIcon(ReiconMic)
export const Moon = adaptIcon(ReiconMoon)
export const Monitor = adaptIcon(ReiconMonitor)
export const Paperclip = adaptIcon(ReiconPaperclip)
export const Play = adaptIcon(ReiconPlay)
export const Plus = adaptIcon(ReiconPlus)
export const Printer = adaptIcon(ReiconPrinter)
export const Receipt = adaptIcon(ReiconReceipt)
export const ReceiptText = adaptIcon(ReiconReceiptText)
export const TruckTick = adaptIcon(ReiconTruckTick)
export const Invoice = adaptIcon(ReiconInvoice)
export const Headphones = adaptIcon(ReiconHeadphones)
export const PaperPlane = adaptIcon(ReiconPaperPlane)
export const Target = adaptIcon(ReiconTarget)
export const Link2 = adaptIcon(ReiconLink2)
export const MagicStar = adaptIcon(ReiconMagicStar)
export const TrendUp = adaptIcon(ReiconTrendUp)
export const CalendarTick = adaptIcon(ReiconCalendarTick)
export const ChartSuccess = adaptIcon(ReiconChartSuccess)
export const Flash = adaptIcon(ReiconFlash)
export const ArrowSwapHorizontal = adaptIcon(ReiconArrowSwapHorizontal)
export const ReceiptSearch = adaptIcon(ReiconReceiptSearch)
export const TrendDown = adaptIcon(ReiconTrendDown)
export const MessageSearch = adaptIcon(ReiconMessageSearch)
export const SearchStatus = adaptIcon(ReiconSearchStatus)
export const FolderOpen = adaptIcon(ReiconFolderOpen)
export const DocumentText = adaptIcon(ReiconDocumentText)
export const ShieldTick = adaptIcon(ReiconShieldTick)
export const UserTick = adaptIcon(ReiconUserTick)
export const SendSquare = adaptIcon(ReiconSendSquare)
export const Star = adaptIcon(ReiconStar)
export const Sun = adaptIcon(ReiconSun)
export const ThumbsDown = adaptIcon(ReiconThumbsDown)
export const ThumbsUp = adaptIcon(ReiconThumbsUp)
export const Trash2 = adaptIcon(ReiconTrash2)
export const User = adaptIcon(ReiconUser)
export const Users = adaptIcon(ReiconUsers)
export const Wallet = adaptIcon(ReiconWallet)
export const Wifi = adaptIcon(ReiconWifi)
export const X = adaptIcon(ReiconX)
export const BellRinging = adaptIcon(ReiconBellRing)
export const BookOpenText = adaptIcon(ReiconBookOpen)
export const ChartLineUp = adaptIcon(ReiconChartLine)
export const ChatsCircle = adaptIcon(ReiconChatRound)
export const CheckCircle2 = adaptIcon(ReiconCheckCircle)
export const ChevronDownIcon = adaptIcon(ReiconChevronDown)
export const ChevronLeftIcon = adaptIcon(ReiconChevronLeft)
export const ChevronRightIcon = adaptIcon(ReiconChevronRight)
export const ChevronRight = adaptIcon(ReiconChevronRight)
export const ChevronUpIcon = adaptIcon(ReiconChevronUp)
export const CircleDashed = adaptIcon(ReiconLoader)
export const CircleNotch = adaptIcon(ReiconLoader)
export const LoaderCircle = adaptIcon(ReiconLoader)
export const ContactlessPayment = adaptIcon(ReiconCardPos)
export const CurrencyCircleDollar = adaptIcon(ReiconDollarCircle)
export const CurrencyInr = adaptIcon(ReiconDollarCircle)
export const DeviceMobile = adaptIcon(ReiconMobile)
export const EnvelopeSimple = adaptIcon(ReiconEnvelope)
export const FunnelSimple = adaptIcon(ReiconFilter)
export const GearSix = adaptIcon(ReiconSetting)
export const GlobeHemisphereWest = adaptIcon(ReiconGlobe)
export const IndianRupee = adaptIcon(ReiconDollarCircle)
export const Info = adaptIcon(ReiconInfoCircle)
export const MagnifyingGlass = adaptIcon(ReiconSearch)
export const Menu = adaptIcon(ReiconMenu)
export const MapPin = adaptIcon(ReiconLocation)
export const Microphone = adaptIcon(ReiconMic)
export const PanelLeft = adaptIcon(ReiconSidebarLeft)
export const QrCode = adaptIcon(ReiconQr)

// UPI mark redrawn as a line icon from the official two-triangle logo
// (vectorlogo.zone/logos/upi/upi-icon.svg), on Reicon's 24px grid with the
// same stroke family (1.75 by default: the acute angles read thinner than
// the 1.5 used by rounder glyphs). The back triangle stops short of the front one so the
// strokes read as overlapping instead of crossing. weight="fill" renders the
// solid version, with a gap masked between the two shapes.
const UPI_FRONT = "M14.1 2 19.2 12.17 8.43 22Z"
const UPI_BACK_FILLED = "M10.47 2 15.57 12.17 4.8 22Z"
const UPI_BACK_OUTLINE = "M12.07 5.19 10.47 2 4.8 22 8.52 18.61"

export const Upi: Icon = React.forwardRef<SVGSVGElement, IconProps>(function Upi(
  { size = 24, weight, strokeWidth = 1.5, absoluteStrokeWidth, ...props },
  ref
) {
  void absoluteStrokeWidth
  const maskId = React.useId()
  const filled = weight === "fill" || weight === "Filled"

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {filled ? (
        <>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <rect width="24" height="24" fill="white" />
            <path d={UPI_FRONT} fill="black" stroke="black" strokeWidth={2.5} strokeLinejoin="round" />
          </mask>
          <path d={UPI_BACK_FILLED} fill="currentColor" mask={`url(#${maskId})`} />
          <path d={UPI_FRONT} fill="currentColor" />
        </>
      ) : (
        <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <path d={UPI_FRONT} />
          <path d={UPI_BACK_OUTLINE} />
        </g>
      )}
    </svg>
  )
})
export const Robot = adaptIcon(ReiconChatRound)
export const Bot = adaptIcon(ReiconChatRound)
export const Scales = adaptIcon(ReiconScale)
export const SignOut = adaptIcon(ReiconLogout)
export const SpinnerGap = adaptIcon(ReiconLoader)
export const Storefront = adaptIcon(ReiconStore)
export const TrendingUp = adaptIcon(ReiconTrendUp)
export const WarningCircle = adaptIcon(ReiconTriangleWarning)
export const Wrench = adaptIcon(ReiconSetting)
export const XIcon = adaptIcon(ReiconX)
export const CheckIcon = adaptIcon(ReiconCheck)
export const ChevronDownLegacy = adaptIcon(ReiconChevronDown)
export const CaretDown = adaptIcon(AngleDown)
export const CaretUp = adaptIcon(AngleUp)
export const ChevronDown = adaptIcon(ReiconChevronDown)
export const ChevronLeftLegacy = adaptIcon(AngleLeft)
export const ChevronRightLegacy = adaptIcon(AngleRight)
