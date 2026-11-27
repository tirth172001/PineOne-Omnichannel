"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CaretRight,
  CheckCircle,
  GlobeHemisphereWest,
  Info,
  MagnifyingGlass,
  Microphone,
  Paperclip,
  Plus,
  Robot,
  SpinnerGap,
  Star,
} from "@/lib/reicon"

import { ThemeModeSwitcher } from "@/components/theme-mode-switcher"
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

type Language = "en" | "hi"

function t(language: Language, hi: string, en: string) {
  return language === "hi" ? hi : en
}

export default function Page() {
  const [language, setLanguage] = React.useState<Language>("en")
  const prefix = `preview-panel-${language}`

  React.useEffect(() => {
    const root = document.documentElement
    root.classList.toggle("lang-hi", language === "hi")

    return () => {
      root.classList.remove("lang-hi")
    }
  }, [language])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="border-y border-border">
        <div className="flex flex-col gap-3 py-4 container-padding-x md:h-[72px] md:flex-row md:items-center md:justify-between md:py-0">
          <div>
            <p className="mb-2 font-mono text-xs uppercase tracking-[0.6px] text-muted-foreground/60">
              {t(language, "दस्तावेज़ीकरण", "Documentation")}
            </p>
            <h1 className="heading-md md:heading-xl">{t(language, "थीम पूर्वावलोकन", "Theme Preview")}</h1>
            <Link href="/component/outputs" className="mt-1 inline-flex text-sm font-medium text-primary hover:underline">
              Agent outputs →
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3 md:justify-end">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base">
              <a
                href="https://ui.shadcn.com/themes"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t(language, "डेवलपर डॉक्स", "Developer docs")}
              </a>
              <a
                href="https://www.shadcndesign.com/docs/theming"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t(language, "डिज़ाइनर डॉक्स", "Designer docs")}
              </a>
            </div>
            <ThemeModeSwitcher language={language} onLanguageChange={setLanguage} />
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="container-padding-x py-4">
          <p className="max-w-[576px] text-lg text-muted-foreground">
            {t(
              language,
              "थीम पूर्वावलोकन के लिए ऊपर भाषा और मोड स्विचर का उपयोग करें। 2. Theme वैरिएबल्स कलेक्शन में मान बदलें या Manage Variables > Create का उपयोग करें और बदलाव को लाइव देखें।",
              "Use the language and mode switchers above to preview this theme. Update values in the 2. Theme variables collection or use Manage Variables > Create and see changes live."
            )}
          </p>
        </div>
      </section>

      <section className="container-padding-x section-padding-y">
        <h2 className="mb-4 text-[28px] leading-7 font-semibold">{t(language, "प्लेग्राउंड", "Playground")}</h2>
        <ThemePanel language={language} prefix={prefix} />
      </section>

      <footer className="pt-16">
        <div className="border-y border-border">
          <div className="flex flex-col gap-4 container-padding-x py-4 text-lg text-muted-foreground md:flex-row md:items-center md:justify-between">
            <p>
              © 2026{" "}
              <a
                href="https://www.shadcndesign.com/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                shadcndesign.com
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <a
                href="https://www.shadcndesign.com/docs/getting-started"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t(language, "डॉक्स", "Docs")}
              </a>
              <a
                href="https://www.shadcndesign.com/docs/licensing"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t(language, "लाइसेंसिंग", "Licensing")}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}

function ThemePanel({ language, prefix }: { language: Language; prefix: string }) {
  return (
    <section className="w-full py-6 xl:py-12">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <ColumnOne prefix={prefix} language={language} />
        <ColumnTwo prefix={prefix} language={language} />
        <ColumnThree prefix={prefix} language={language} />
        <ColumnFour prefix={prefix} language={language} />
      </div>
    </section>
  )
}

function ColumnOne({ prefix, language }: { prefix: string; language: Language }) {
  return (
    <Card className="w-full rounded-lg border-border bg-card p-6 xl:h-[690px]">
      <div className="flex h-full flex-col gap-5">
        <div className="space-y-0.5">
          <p className="text-base leading-6 font-medium">{t(language, "भुगतान विधि", "Payment Method")}</p>
          <p className="text-sm text-muted-foreground">
            {t(language, "सभी लेनदेन सुरक्षित और एन्क्रिप्टेड हैं।", "All transactions are secure and encrypted.")}
          </p>
        </div>

        <div className="space-y-2">
          <Label>{t(language, "कार्ड पर नाम", "Name on card")}</Label>
          <Input className="h-8" defaultValue={t(language, "जॉन डो", "John Doe")} />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="w-full space-y-2 sm:w-[192px]">
            <Label>{t(language, "कार्ड संख्या", "Card number")}</Label>
            <Input className="h-8" defaultValue={t(language, "१२३४ ५६७८ ९०१२ ३४५६", "1234 5678 9012 3456")} />
            <p className="text-sm text-muted-foreground">
              {t(language, "अपना 16-अंकीय नंबर दर्ज करें।", "Enter your 16-digit number.")}
            </p>
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <Label>CVV</Label>
            <Input className="h-8" defaultValue={t(language, "१२३", "123")} />
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="min-w-0 flex-1 space-y-2">
            <Label>{t(language, "महीना", "Month")}</Label>
            <Select defaultValue="mm">
              <SelectTrigger className="h-8 w-full rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mm">MM</SelectItem>
                <SelectItem value="jan">{t(language, "जनवरी", "January")}</SelectItem>
                <SelectItem value="feb">{t(language, "फ़रवरी", "February")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <Label>{t(language, "वर्ष", "Year")}</Label>
            <Select defaultValue="yyyy">
              <SelectTrigger className="h-8 w-full rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="yyyy">YYYY</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2027">2027</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div className="space-y-0.5">
          <p className="text-base leading-6 font-medium">{t(language, "बिलिंग पता", "Billing Address")}</p>
          <p className="text-sm text-muted-foreground">
            {t(
              language,
              "आपके भुगतान तरीके से जुड़ा बिलिंग पता।",
              "The billing address associated with your payment method"
            )}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Checkbox id={`${prefix}-shipping`} defaultChecked />
          <Label htmlFor={`${prefix}-shipping`} className="pt-0.5 font-normal">
            {t(language, "शिपिंग पते के समान", "Same as shipping address")}
          </Label>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label>{t(language, "टिप्पणियाँ", "Comments")}</Label>
          <Textarea
            className="h-16 min-h-16 resize-none"
            defaultValue={t(language, "कोई अतिरिक्त टिप्पणी जोड़ें", "Add any additional comments")}
          />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-3">
          <Button size="sm">{t(language, "सबमिट करें", "Submit")}</Button>
          <Button size="sm" variant="outline">
            {t(language, "रद्द करें", "Cancel")}
          </Button>
        </div>
      </div>
    </Card>
  )
}

function ColumnTwo({ prefix, language }: { prefix: string; language: Language }) {
  return (
    <div className="flex w-full flex-col gap-6 xl:h-[689px]">
      <Card className="border-dashed p-6 text-center">
        <AvatarGroup className="mx-auto mb-4">
          <Avatar><AvatarFallback>A</AvatarFallback></Avatar>
          <Avatar><AvatarFallback>B</AvatarFallback></Avatar>
          <Avatar><AvatarFallback>C</AvatarFallback></Avatar>
        </AvatarGroup>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t(language, "कोई टीम सदस्य नहीं", "No Team Members")}</p>
          <p className="text-sm text-muted-foreground">
            {t(
              language,
              "इस प्रोजेक्ट पर सहयोग के लिए अपनी टीम को आमंत्रित करें।",
              "Invite your team to collaborate on this project."
            )}
          </p>
        </div>
        <Button className="h-8" size="sm">
          <Plus className="size-3.5" />
          {t(language, "सदस्यों को आमंत्रित करें", "Invite Members")}
        </Button>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Badge className="gap-1" variant="default">
          <SpinnerGap className="size-3 animate-spin" />
          {t(language, "सिंक हो रहा है", "Syncing")}
        </Badge>
        <Badge className="gap-1" variant="secondary">
          <SpinnerGap className="size-3 animate-spin" />
          {t(language, "अपडेट हो रहा है", "Updating")}
        </Badge>
        <Badge className="gap-1" variant="outline">
          <SpinnerGap className="size-3 animate-spin" />
          {t(language, "लोड हो रहा है", "Loading")}
        </Badge>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-input bg-input/30 px-2 py-1">
        <Button size="icon" variant="outline" className="size-8 rounded-full">
          <Plus className="size-4" />
        </Button>
        <p className="flex-1 text-sm text-muted-foreground">{t(language, "संदेश भेजें", "Send a message")}</p>
        <Microphone className="size-4 text-muted-foreground" />
      </div>

      <div className="space-y-2">
        <Label>{t(language, "मूल्य सीमा", "Price Range")}</Label>
        <p className="text-sm text-muted-foreground">
          {t(language, "अपना बजट दायरा सेट करें ($200 - 800)।", "Set your budget range ($200 - 800).")}
        </p>
        <Slider defaultValue={[20, 80]} min={0} max={100} />
      </div>

      <div className="flex h-8 items-center gap-2 rounded-lg border border-input bg-input/30 px-2">
        <MagnifyingGlass className="size-4 text-muted-foreground" />
        <span className="flex-1 text-sm text-muted-foreground">{t(language, "खोजें...", "Search...")}</span>
        <span className="text-sm text-muted-foreground">{t(language, "12 परिणाम", "12 results")}</span>
      </div>

      <div className="flex h-8 items-center gap-2 rounded-lg border border-input bg-input/30 px-2">
        <span className="text-sm text-muted-foreground">https://</span>
        <span className="flex-1 text-sm text-muted-foreground">{t(language, "उदाहरण.कॉम", "example.com")}</span>
        <Info className="size-4 text-muted-foreground" />
      </div>

      <div className="rounded-lg border border-input bg-input/30">
        <Textarea
          className="h-16 min-h-16 resize-none border-0 shadow-none"
          defaultValue={t(language, "पूछें, खोजें या चैट करें...", "Ask, Search or Chat...")}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-2">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" className="size-8">
              <Plus className="size-4" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 text-muted-foreground">
              {t(language, "ऑटो", "Auto")}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{t(language, "52% उपयोग", "52% used")}</span>
            <Button size="icon" className="size-8 rounded-full">
              <ArrowUp className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex h-8 items-center gap-2 rounded-lg border border-input bg-input/30 px-2">
        <span className="text-sm text-muted-foreground">https://</span>
        <span className="flex-1 text-sm text-muted-foreground">@shadcn</span>
        <div className="rounded-full bg-foreground p-0.5 text-background">
          <CheckCircle className="size-4" weight="fill" />
        </div>
      </div>
    </div>
  )
}

function ColumnThree({ prefix, language }: { prefix: string; language: Language }) {
  return (
    <div className="flex w-full flex-col gap-6 xl:h-[752px]">
      <div className="flex h-8 items-center gap-2 rounded-full border border-input bg-input/30 px-2">
        <div className="flex size-6 items-center justify-center rounded-full bg-secondary">
          <Star className="size-3.5 text-secondary-foreground" weight="fill" />
        </div>
        <span className="text-sm text-muted-foreground">https://</span>
        <span className="flex-1 text-sm text-muted-foreground" />
        <Info className="size-4 text-muted-foreground" />
      </div>

      <Card className="rounded-xl p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-sm font-medium leading-4">{t(language, "दो-स्तरीय प्रमाणीकरण", "Two-factor authentication")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(language, "ईमेल या फ़ोन नंबर से सत्यापित करें।", "Verify via email or phone number.")}
            </p>
          </div>
          <Button size="sm" className="h-7 text-xs">{t(language, "सक्षम करें", "Enable")}</Button>
        </div>
      </Card>

      <Card className="rounded-xl p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <CheckCircle className="size-4" weight="fill" />
          <p className="flex-1 text-sm font-medium leading-4">
            {t(language, "आपकी प्रोफ़ाइल सत्यापित हो चुकी है।", "Your profile has been verified.")}
          </p>
          <CaretRight className="size-4" />
        </div>
      </Card>

      <div className="relative py-4">
        <Separator />
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-sm text-muted-foreground">
          {t(language, "रूप-रंग सेटिंग्स", "Appearance Settings")}
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-base font-medium">{t(language, "कंप्यूट परिवेश", "Compute Environment")}</p>
        <p className="text-sm text-muted-foreground">
          {t(language, "अपने क्लस्टर के लिए कंप्यूट परिवेश चुनें।", "Select the compute environment for your cluster.")}
        </p>
        <RadioGroup defaultValue="k8s" className="gap-3">
          <label
            htmlFor={`${prefix}-k8s`}
            className="flex cursor-pointer items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-2.5 dark:border-primary/40 dark:bg-primary/10"
          >
            <div className="flex-1">
              <p className="text-sm leading-none font-medium">{t(language, "कुबेरनेटिस", "Kubernetes")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(
                  language,
                  "K8s कॉन्फ़िगर किए गए क्लस्टर पर GPU वर्कलोड चलाएँ। यह डिफ़ॉल्ट विकल्प है।",
                  "Run GPU workloads on a K8s configured cluster. This is the default."
                )}
              </p>
            </div>
            <RadioGroupItem id={`${prefix}-k8s`} value="k8s" />
          </label>
          <label
            htmlFor={`${prefix}-vm`}
            className="flex cursor-pointer items-start gap-2 rounded-xl border border-border p-2.5"
          >
            <div className="flex-1">
              <p className="text-sm leading-none font-medium">{t(language, "वर्चुअल मशीन", "Virtual Machine")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(
                  language,
                  "वर्कलोड चलाने के लिए VM कॉन्फ़िगर क्लस्टर एक्सेस करें। (जल्द आ रहा है)",
                  "Access a VM configured cluster to run workloads. (Coming soon)"
                )}
              </p>
            </div>
            <RadioGroupItem id={`${prefix}-vm`} value="vm" />
          </label>
        </RadioGroup>
      </div>

      <Separator />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex-1">
          <p className="text-sm font-medium">{t(language, "GPU की संख्या", "Number of GPUs")}</p>
          <p className="text-sm text-muted-foreground">{t(language, "आप बाद में और जोड़ सकते हैं।", "You can add more later.")}</p>
        </div>
        <div className="flex h-8 w-full max-w-[220px] overflow-hidden rounded-lg border border-input sm:w-[162px]">
          <Input className="h-8 rounded-none border-0 shadow-none" defaultValue="8" />
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 rounded-none border-y-0 border-r-0"
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>

      <Separator />

      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="text-sm font-medium">{t(language, "वॉलपेपर टिन्टिंग", "Wallpaper Tinting")}</p>
          <p className="text-sm text-muted-foreground">
            {t(language, "वॉलपेपर को टिंट करने की अनुमति दें।", "Allow the wallpaper to be tinted.")}
          </p>
        </div>
        <Switch defaultChecked />
      </div>
    </div>
  )
}

function ColumnFour({ prefix, language }: { prefix: string; language: Language }) {
  return (
    <div className="flex w-full flex-col gap-6 xl:h-[804px]">
      <div className="rounded-lg border border-input bg-input/30">
        <div className="p-2">
          <Button variant="outline" className="h-8 rounded-full">
            <Plus className="size-4" />
            {t(language, "संदर्भ जोड़ें", "Add context")}
          </Button>
        </div>
        <Textarea
          className="h-16 min-h-16 resize-none border-0 shadow-none"
          defaultValue={t(language, "पूछें, खोजें या कुछ भी बनाएं...", "Ask, search or make anything...")}
        />
        <div className="flex flex-col gap-2 px-2 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1">
            <Button size="icon" variant="ghost" className="size-8">
              <Paperclip className="size-4" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 text-muted-foreground">
              {t(language, "ऑटो", "Auto")}
            </Button>
            <Button size="sm" variant="outline" className="h-8">
              <GlobeHemisphereWest className="size-4" />
              {t(language, "सभी स्रोत", "All Sources")}
            </Button>
          </div>
          <Button size="icon" className="size-8 rounded-full">
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-lg border border-input">
          <Button variant="outline" className="h-7 rounded-none border-0">{t(language, "संग्रहित करें", "Archive")}</Button>
          <Button variant="outline" className="h-7 rounded-none border-y-0 border-r-0">{t(language, "रिपोर्ट", "Report")}</Button>
        </div>
        <div className="flex overflow-hidden rounded-lg border border-input">
          <Button variant="outline" className="h-7 rounded-none border-0">{t(language, "स्नूज़", "Snooze")}</Button>
          <Button size="icon" variant="outline" className="h-7 w-7 rounded-none border-y-0 border-r-0">
            <SpinnerGap className="size-3.5" />
          </Button>
        </div>
      </div>

      <label
        htmlFor={`${prefix}-terms`}
        className="flex items-start gap-2 rounded-md border border-primary/30 bg-primary/5 p-2.5 dark:border-primary/40 dark:bg-primary/10"
      >
        <Checkbox id={`${prefix}-terms`} defaultChecked />
        <span className="text-sm leading-none font-medium">
          {t(language, "मैं नियम और शर्तों से सहमत हूँ", "I agree to the terms and conditions")}
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-lg border border-input">
          <Button variant="outline" className="h-7 rounded-none border-0 text-xs">1</Button>
          <Button variant="outline" className="h-7 rounded-none border-y-0 border-r-0 text-xs">2</Button>
          <Button variant="outline" className="h-7 rounded-none border-y-0 border-r-0 text-xs">3</Button>
        </div>
        <div className="flex overflow-hidden rounded-lg border border-input">
          <Button size="icon" variant="outline" className="h-7 w-7 rounded-none border-0">
            <ArrowLeft className="size-4" />
          </Button>
          <Button size="icon" variant="outline" className="h-7 w-7 rounded-none border-y-0 border-r-0">
            <ArrowRight className="size-4" />
          </Button>
        </div>
        <div className="flex overflow-hidden rounded-lg border border-input">
          <Button variant="outline" className="h-7 rounded-none border-0 text-xs">
            <Robot className="size-3.5" />
            {t(language, "कोपायलट", "Copilot")}
          </Button>
          <Button size="icon" variant="outline" className="h-7 w-7 rounded-none border-y-0 border-r-0">
            <CaretRight className="size-4 rotate-90" />
          </Button>
        </div>
      </div>

      <Card className="rounded-xl p-4">
        <div className="space-y-1">
          <p className="text-base font-medium">{t(language, "आपने हमारे बारे में कैसे सुना?", "How did you hear about us?")}</p>
          <p className="text-sm text-muted-foreground">
            {t(
              language,
              "यह एक नमूना विवरण है जिसे लेआउट और टाइपोग्राफी की जाँच के लिए रखा गया है।",
              "Lorem ipsum dolor sit amet, consectetur adipiscing elit interdum hendrerit ex vitae sodales."
            )}
          </p>
          <p className="text-sm text-muted-foreground">
            {t(language, "वह विकल्प चुनें जो सबसे बेहतर तरीके से बताता हो...", "Select the option that best describes how...")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            className="rounded-full border-primary/30 bg-primary/5 text-foreground dark:border-primary/50 dark:bg-primary/15"
          >
            <CheckCircle className="size-4" weight="fill" />
            {t(language, "सोशल मीडिया", "Social Media")}
          </Button>
          <Button size="sm" variant="outline" className="rounded-full">{t(language, "सर्च इंजन", "Search Engine")}</Button>
          <Button size="sm" variant="outline" className="rounded-full">{t(language, "रेफ़रल", "Referral")}</Button>
          <Button size="sm" variant="outline" className="rounded-full">{t(language, "अन्य", "Other")}</Button>
        </div>
      </Card>

      <Card className="rounded-lg border-dashed p-6 text-center">
        <div className="mx-auto flex size-8 items-center justify-center rounded-lg bg-muted">
          <SpinnerGap className="size-4 animate-spin" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t(language, "आपका अनुरोध प्रोसेस हो रहा है", "Processing your request")}</p>
          <p className="text-sm text-muted-foreground">
            {t(
              language,
              "कृपया प्रतीक्षा करें, आपका अनुरोध प्रोसेस किया जा रहा है। कृपया पेज रीफ़्रेश न करें।",
              "Please wait while we process your request. Do not refresh the page."
            )}
          </p>
        </div>
        <Button size="sm" variant="outline">
          {t(language, "रद्द करें", "Cancel")}
        </Button>
      </Card>
    </div>
  )
}
