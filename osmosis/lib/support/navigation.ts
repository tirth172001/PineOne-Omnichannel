import type {
  FabContext,
  SupportArticle,
  SupportCatalog,
  SupportFabProduct,
  SupportNavigationArticle,
  SupportNavigationCatalog,
  SupportNavigationProduct,
  SupportNavigationTopic,
  SupportProduct,
  SupportRouteContext,
  SupportTicketRecord,
  SupportTopic,
} from "@/lib/support/types"

const OFFLINE_DEVICE_DEFAULT_PRODUCT_ID = "touch"

const TOPIC_ALIAS_TO_TOPIC_SLUG = {
  terminal_issues: "terminal-and-hardware-issues",
  payments_transactions: "payments-and-transactions",
  brand_bank_emi: "brand-and-bank-emi",
  settlements_mpr: "settlements-and-mpr",
  payment_acceptance: "payment-acceptance",
  settlements: "settlements",
  upi: "upi",
  dcc: "dcc-dynamic-currency-conversion",
  vas: "vas-value-added-services",
  training: "training-requests",
} as const

const TOPIC_ALIAS_TO_LABEL = {
  terminal_issues: "Terminal issues",
  payments_transactions: "Payments & transactions",
  brand_bank_emi: "Brand & Bank EMI",
  settlements_mpr: "Settlements & MPR",
  payment_acceptance: "Payments & transactions",
  settlements: "Settlements & MPR",
  upi: "Payments & transactions",
  dcc: "Merchant services",
  vas: "Merchant services",
  training: "Training requests",
} as const

const FAQ_ALIAS_TO_ARTICLE_SLUG = {
  failed_transaction: "failed-transaction-what-to-do",
  pending_transaction: "pending-transaction-how-to-check-status",
  session_expired_transaction: "session-expired-transaction-what-to-do",
  settlement_not_received: "settlement-not-received-what-to-do",
  generate_mpr_report: "how-to-generate-mpr-report",
  transaction_data_beyond_6_months: "where-to-find-transaction-data-beyond-6-months",
  brand_emi_activation_requirements: "what-do-i-need-to-activate-brand-emi",
  track_emi_activation_request: "how-to-track-a-brand-or-bank-emi-activation-request",
  pos_not_responding: "pos-terminal-not-responding-during-a-transaction",
} as const

const PAGE_TOPIC_ORDER = {
  dashboard: ["terminal_issues", "payments_transactions", "settlements_mpr", "brand_bank_emi"],
  payments: ["payments_transactions", "terminal_issues", "settlements_mpr"],
  settlements: ["settlements_mpr", "payments_transactions", "terminal_issues"],
  reports: ["settlements_mpr", "payments_transactions"],
  affordability: ["brand_bank_emi", "terminal_issues", "payments_transactions"],
  devices: ["terminal_issues", "payments_transactions"],
  pine_checkout: ["payment_acceptance", "settlements"],
} as const

type RouteTopicAlias = keyof typeof TOPIC_ALIAS_TO_TOPIC_SLUG
type RouteFaqAlias = keyof typeof FAQ_ALIAS_TO_ARTICLE_SLUG

type NavigationCatalogLike = {
  products: Array<
    Pick<SupportProduct, "id" | "label" | "kind" | "isOfflineDevice"> & {
      topics: Array<
        Pick<SupportTopic, "id" | "slug" | "label" | "productId" | "productLabel" | "hasGap" | "gapNote" | "routeToTicketDirectly"> & {
          articles: Array<
            Pick<
              SupportArticle,
              | "id"
              | "slug"
              | "question"
              | "topicId"
              | "topicLabel"
              | "productId"
              | "productLabel"
              | "deviceCheck"
              | "routeToTicketDirectly"
            >
          >
        }
      >
    }
  >
}

type SupportTopicRoute<TCatalog extends NavigationCatalogLike = SupportNavigationCatalog> = {
  product: TCatalog["products"][number]
  topic: TCatalog["products"][number]["topics"][number]
}

type SupportArticleRoute<TCatalog extends NavigationCatalogLike = SupportNavigationCatalog> = {
  product: TCatalog["products"][number]
  topic: TCatalog["products"][number]["topics"][number]
  article: TCatalog["products"][number]["topics"][number]["articles"][number]
}

type SupportFabTopicShortcut = {
  topicAlias: RouteTopicAlias
  label: string
  href: string
}

type SupportFabFaqShortcut = {
  faqAlias: RouteFaqAlias
  question: string
  href: string
}

function createSupportNavigationCatalog(catalog: SupportCatalog): SupportNavigationCatalog {
  return {
    products: catalog.products.map<SupportNavigationProduct>((product) => ({
      id: product.id,
      label: product.label,
      kind: product.kind,
      isOfflineDevice: product.isOfflineDevice,
      topics: product.topics.map<SupportNavigationTopic>((topic) => ({
        id: topic.id,
        slug: topic.slug,
        label: topic.label,
        productId: topic.productId,
        productLabel: topic.productLabel,
        hasGap: topic.hasGap,
        gapNote: topic.gapNote,
        routeToTicketDirectly: topic.routeToTicketDirectly,
        articles: topic.articles.map<SupportNavigationArticle>((article) => ({
          id: article.id,
          slug: article.slug,
          question: article.question,
          topicId: article.topicId,
          topicLabel: article.topicLabel,
          productId: article.productId,
          productLabel: article.productLabel,
          deviceCheck: article.deviceCheck,
          routeToTicketDirectly: article.routeToTicketDirectly,
        })),
      })),
    })),
  }
}

function resolveFabContext(pathname: string, searchParams: URLSearchParams): FabContext | null {
  if (pathname.startsWith("/auth")) {
    return null
  }

  if (pathname === "/support") {
    const supportContext = parseSupportRouteContext(searchParams)

    return {
      page: supportContext?.page || "dashboard",
      product: supportContext?.product ?? "offline_device",
      topic: supportContext?.topic,
      faq: supportContext?.faq,
      entity_type: supportContext?.entity_type,
      entity_id: supportContext?.entity_id,
      entity_state: supportContext?.entity_state,
      device_id: supportContext?.device_id,
      device_model: supportContext?.device_model,
    }
  }

  const overrides = readContextOverrides(searchParams)

  if (pathname === "/") {
    const deviceAlertActive = searchParams.get("fabDeviceAlert") === "1"

    return buildResolvedFabContext({
      page: "dashboard",
      product: "offline_device",
      topic: deviceAlertActive ? "terminal_issues" : undefined,
      device_id: deviceAlertActive ? overrides.device_id : undefined,
      device_model: deviceAlertActive ? overrides.device_model : undefined,
    }, overrides)
  }

  if (pathname === "/payments") {
    return buildResolvedFabContext({
      page: "payments",
      product: "offline_device",
      topic: "payments_transactions",
      entity_type: "transaction",
    }, overrides)
  }

  if (pathname === "/settlements") {
    return buildResolvedFabContext({
      page: "settlements",
      product: "offline_device",
      topic: "settlements_mpr",
      entity_type: "settlement",
    }, overrides)
  }

  if (pathname === "/reports") {
    return buildResolvedFabContext({
      page: "reports",
      product: "offline_device",
      topic: "settlements_mpr",
      entity_type: "report",
    }, overrides)
  }

  if (pathname === "/affordability") {
    return buildResolvedFabContext({
      page: "affordability",
      product: "offline_device",
      topic: "brand_bank_emi",
      entity_type: "emi",
    }, overrides)
  }

  if (pathname === "/devices") {
    return buildResolvedFabContext({
      page: "devices",
      product: "offline_device",
      topic: "terminal_issues",
      entity_type: "device",
    }, overrides)
  }

  if (pathname === "/pine_checkout") {
    return buildResolvedFabContext({
      page: "pine_checkout",
      product: "pine_checkout",
      topic: "payment_acceptance",
      entity_type: "transaction",
    }, overrides)
  }

  return null
}

function buildResolvedFabContext(baseContext: FabContext, overrides: Partial<FabContext>): FabContext {
  return {
    page: baseContext.page,
    product: overrides.product ?? baseContext.product,
    topic: overrides.topic ?? baseContext.topic,
    faq: overrides.faq ?? baseContext.faq,
    entity_type: overrides.entity_type ?? baseContext.entity_type,
    entity_id: overrides.entity_id ?? baseContext.entity_id,
    entity_state: overrides.entity_state ?? baseContext.entity_state,
    device_id: overrides.device_id ?? baseContext.device_id,
    device_model: overrides.device_model ?? baseContext.device_model,
  }
}

function buildFabTopicShortcuts(
  catalog: NavigationCatalogLike,
  context: FabContext,
  maxTopics = 3
): SupportFabTopicShortcut[] {
  const aliases = getTopicAliasesForFabContext(context)

  return aliases
    .filter((alias): alias is RouteTopicAlias => hasTopicRoutes(catalog, context.product, alias, context.device_model))
    .slice(0, maxTopics)
    .map((alias) => ({
      topicAlias: alias,
      label: formatTopicLabel(alias, context),
      href: buildSupportHref({
        page: context.page,
        product: context.product,
        topic: alias,
        entity_type: context.entity_type,
        entity_id: context.entity_id,
        entity_state: context.entity_state,
        device_id: context.device_id,
        device_model: context.device_model,
      }),
    }))
}

function buildFabFaqShortcuts(
  catalog: NavigationCatalogLike,
  context: FabContext,
  maxFaqs = 3
): SupportFabFaqShortcut[] {
  const directFaqAlias = getDirectFaqAliasForFabContext(context)
  if (directFaqAlias) {
    const articleRoute = findArticleRoutes(
      catalog,
      context.product,
      context.topic ?? getPrimaryTopicAliasForFaq(directFaqAlias),
      directFaqAlias,
      context.device_model
    )[0]

    if (!articleRoute) {
      return []
    }

    return [
      {
        faqAlias: directFaqAlias,
        question: articleRoute.article.question,
        href: buildSupportHref({
          page: context.page,
          product: context.product,
          topic: context.topic ?? getPrimaryTopicAliasForFaq(directFaqAlias),
          faq: directFaqAlias,
          entity_type: context.entity_type,
          entity_id: context.entity_id,
          entity_state: context.entity_state,
          device_id: context.device_id,
          device_model: context.device_model,
        }),
      },
    ]
  }

  if (!context.topic) {
    return []
  }

  const uniqueRoutes = dedupeArticleRoutesBySlug(
    findTopicRoutes(catalog, context.product, context.topic, context.device_model).flatMap((route) =>
      route.topic.articles.map((article) => ({
        product: route.product,
        topic: route.topic,
        article,
      }))
    )
  )

  return uniqueRoutes.slice(0, maxFaqs).map((route) => ({
    faqAlias: getFaqAliasByArticleSlug(route.article.slug) ?? (route.article.slug as RouteFaqAlias),
    question: route.article.question,
    href: buildSupportHref({
      page: context.page,
      product: context.product,
      topic: context.topic,
      faq: getFaqAliasByArticleSlug(route.article.slug) ?? route.article.slug,
      entity_type: context.entity_type,
      entity_id: context.entity_id,
      entity_state: context.entity_state,
      device_id: context.device_id,
      device_model: context.device_model,
    }),
  }))
}

function findTopicRoutes<TCatalog extends NavigationCatalogLike>(
  catalog: TCatalog,
  routeProduct: SupportFabProduct | undefined,
  topicAlias: string | undefined,
  deviceModel?: string
): SupportTopicRoute<TCatalog>[] {
  if (!routeProduct || !topicAlias) {
    return []
  }

  const canonicalTopicSlug = getCanonicalTopicSlug(topicAlias)
  if (!canonicalTopicSlug) {
    return []
  }

  const matchingProducts = resolveProductsForRouteProduct(catalog, routeProduct, deviceModel)

  return matchingProducts.flatMap((product) =>
    product.topics
      .filter((topic) => topic.slug === canonicalTopicSlug)
      .map((topic) => ({
        product,
        topic,
      }))
  )
}

function findArticleRoutes<TCatalog extends NavigationCatalogLike>(
  catalog: TCatalog,
  routeProduct: SupportFabProduct | undefined,
  topicAlias: string | undefined,
  faqAlias: string | undefined,
  deviceModel?: string
): SupportArticleRoute<TCatalog>[] {
  const canonicalArticleSlug = getCanonicalFaqSlug(faqAlias)
  if (!canonicalArticleSlug) {
    return []
  }

  return findTopicRoutes(catalog, routeProduct, topicAlias, deviceModel).flatMap((route) =>
    route.topic.articles
      .filter((article) => article.slug === canonicalArticleSlug)
      .map((article) => ({
        product: route.product,
        topic: route.topic,
        article,
      }))
  )
}

function buildSupportHref(context: Partial<SupportRouteContext>) {
  const params = new URLSearchParams()

  if (context.page) {
    params.set("page", context.page)
  }
  if (context.product) {
    params.set("product", context.product)
  }
  if (context.topic) {
    params.set("topic", context.topic)
  }
  if (context.faq) {
    params.set("faq", context.faq)
  }
  if (context.entity_type) {
    params.set("entity_type", context.entity_type)
  }
  if (context.entity_id) {
    params.set("entity_id", context.entity_id)
  }
  if (context.entity_state) {
    params.set("entity_state", context.entity_state)
  }
  if (context.device_id) {
    params.set("device_id", context.device_id)
  }
  if (context.device_model) {
    params.set("device_model", context.device_model)
  }
  if (context.ticket_ref) {
    params.set("ticket_ref", context.ticket_ref)
  }

  const queryString = params.toString()
  return queryString.length > 0 ? `/support?${queryString}` : "/support"
}

function parseSupportRouteContext(
  searchParams:
    | Record<string, string | string[] | undefined>
    | URLSearchParams
    | undefined
): SupportRouteContext | null {
  if (!searchParams) {
    return null
  }

  const readValue = (key: string) => {
    if (searchParams instanceof URLSearchParams) {
      return searchParams.get(key) ?? undefined
    }

    const value = searchParams[key]
    return Array.isArray(value) ? value[0] : value
  }

  const context: SupportRouteContext = {
    page: readValue("page") ?? "",
    product: readRouteProduct(readValue("product")),
    topic: readValue("topic"),
    faq: readValue("faq"),
    entity_type: readRouteEntityType(readValue("entity_type")),
    entity_id: readValue("entity_id"),
    entity_state: readValue("entity_state"),
    device_id: readValue("device_id"),
    device_model: readValue("device_model"),
    ticket_ref: readValue("ticket_ref"),
  }

  const hasMeaningfulValue =
    Boolean(context.product) ||
    Boolean(context.topic) ||
    Boolean(context.faq) ||
    Boolean(context.ticket_ref) ||
    Boolean(context.entity_id) ||
    Boolean(context.device_id)

  return hasMeaningfulValue ? context : null
}

function resolveSupportRouteTargets<TCatalog extends NavigationCatalogLike>(
  catalog: TCatalog,
  context: SupportRouteContext | null
) {
  if (!context?.product) {
    return {
      mode: "landing" as const,
      product: null,
      topic: null,
      article: null,
      topicRoutes: [],
      deviceId: context?.device_id ?? null,
      deviceModel: context?.device_model ?? null,
      entityType: context?.entity_type ?? null,
      entityId: context?.entity_id ?? null,
      entityState: context?.entity_state ?? null,
      ticketRef: context?.ticket_ref ?? null,
    }
  }

  const topicRoutes = context.topic
    ? findTopicRoutes(catalog, context.product, context.topic, context.device_model)
    : []

  const articleRoutes =
    context.topic && context.faq
      ? findArticleRoutes(catalog, context.product, context.topic, context.faq, context.device_model)
      : []

  const exactProduct =
    context.product === "offline_device"
      ? resolveProductsForRouteProduct(catalog, context.product, context.device_model)[0] ?? null
      : resolveProductsForRouteProduct(catalog, context.product, context.device_model)[0] ?? null

  if (context.faq && articleRoutes.length > 0) {
    return {
      mode: "article" as const,
      product: articleRoutes[0]?.product ?? exactProduct,
      topic: articleRoutes[0]?.topic ?? null,
      article: articleRoutes[0]?.article ?? null,
      topicRoutes,
      deviceId: context.device_id ?? null,
      deviceModel: context.device_model ?? null,
      entityType: context.entity_type ?? null,
      entityId: context.entity_id ?? null,
      entityState: context.entity_state ?? null,
      ticketRef: context.ticket_ref ?? null,
    }
  }

  if (context.product === "offline_device" && !context.device_model && !context.device_id && topicRoutes.length > 0) {
    return {
      mode: "quick_topic" as const,
      product: null,
      topic: null,
      article: null,
      topicRoutes,
      deviceId: context.device_id ?? null,
      deviceModel: context.device_model ?? null,
      entityType: context.entity_type ?? null,
      entityId: context.entity_id ?? null,
      entityState: context.entity_state ?? null,
      ticketRef: context.ticket_ref ?? null,
    }
  }

  if (topicRoutes.length > 0) {
    return {
      mode: "topic" as const,
      product: topicRoutes[0]?.product ?? exactProduct,
      topic: topicRoutes[0]?.topic ?? null,
      article: null,
      topicRoutes,
      deviceId: context.device_id ?? null,
      deviceModel: context.device_model ?? null,
      entityType: context.entity_type ?? null,
      entityId: context.entity_id ?? null,
      entityState: context.entity_state ?? null,
      ticketRef: context.ticket_ref ?? null,
    }
  }

  return {
    mode: "landing" as const,
    product: exactProduct,
    topic: null,
    article: null,
    topicRoutes: [],
    deviceId: context.device_id ?? null,
    deviceModel: context.device_model ?? null,
    entityType: context.entity_type ?? null,
    entityId: context.entity_id ?? null,
    entityState: context.entity_state ?? null,
    ticketRef: context.ticket_ref ?? null,
  }
}

function mergeDevicesWithContext<TDevice extends { id: string; label: string; storeLabel: string; status: string }>(
  devices: TDevice[],
  context: Pick<SupportRouteContext, "device_id" | "device_model">
) {
  if (!context.device_id) {
    return devices
  }

  if (devices.some((device) => device.id === context.device_id)) {
    return devices
  }

  return [
    {
      id: context.device_id,
      label: context.device_model ? `${formatModelLabel(context.device_model)} • Context device` : "Context device",
      storeLabel: "Current view",
      status: "needs_attention",
    } as TDevice,
    ...devices,
  ]
}

function findTicketByReference(tickets: SupportTicketRecord[], reference: string | null | undefined) {
  if (!reference) {
    return null
  }

  return tickets.find((ticket) => ticket.reference === reference) ?? null
}

function resolveProductsForRouteProduct<TCatalog extends NavigationCatalogLike>(
  catalog: TCatalog,
  routeProduct: SupportFabProduct,
  deviceModel?: string
) {
  if (routeProduct === "offline_device") {
    const offlineProducts = catalog.products.filter((product) => product.isOfflineDevice)
    if (deviceModel) {
      const matchingProduct = offlineProducts.find((product) => product.id === slugifySupportValue(deviceModel))
      return matchingProduct ? [matchingProduct] : offlineProducts
    }

    return offlineProducts
  }

  const directProductId =
    routeProduct === "pine_checkout"
      ? "pine-checkout"
      : routeProduct === "upi"
        ? "upi"
        : routeProduct === "dcc"
          ? "dcc-dynamic-currency-conversion"
          : routeProduct === "vas"
            ? "vas-value-added-services"
            : routeProduct === "growthhub"
              ? "growthhub"
              : routeProduct === "training"
                ? "training-requests"
              : null

  return directProductId
    ? catalog.products.filter((product) => product.id === directProductId)
    : []
}

function dedupeArticleRoutesBySlug<TCatalog extends NavigationCatalogLike>(
  routes: SupportArticleRoute<TCatalog>[]
) {
  const seen = new Set<string>()

  return routes.filter((route) => {
    if (seen.has(route.article.slug)) {
      return false
    }

    seen.add(route.article.slug)
    return true
  })
}

function hasTopicRoutes(
  catalog: NavigationCatalogLike,
  routeProduct: SupportFabProduct | undefined,
  topicAlias: RouteTopicAlias,
  deviceModel?: string
) {
  return findTopicRoutes(catalog, routeProduct, topicAlias, deviceModel).length > 0
}

function getTopicAliasesForFabContext(context: FabContext) {
  const pageKey = context.page as keyof typeof PAGE_TOPIC_ORDER
  return [...(PAGE_TOPIC_ORDER[pageKey] ?? PAGE_TOPIC_ORDER.dashboard)] as RouteTopicAlias[]
}

function getDirectFaqAliasForFabContext(context: FabContext): RouteFaqAlias | null {
  if (context.page === "payments") {
    if (context.entity_state === "failed") return "failed_transaction"
    if (context.entity_state === "pending") return "pending_transaction"
    if (context.entity_state === "session_expired") return "session_expired_transaction"
  }

  if (context.page === "settlements" && context.entity_state === "missing") {
    return "settlement_not_received"
  }

  if (context.page === "reports") {
    if (context.entity_state === "mpr") return "generate_mpr_report"
    if (context.entity_state === "transaction_detail") return "transaction_data_beyond_6_months"
  }

  if (context.page === "affordability") {
    if (context.entity_state === "not_activated") return "brand_emi_activation_requirements"
    if (context.entity_state === "pending_activation") return "track_emi_activation_request"
  }

  if (context.page === "devices" && (context.entity_state === "unresponsive" || context.entity_state === "offline")) {
    return "pos_not_responding"
  }

  if (context.page === "pine_checkout") {
    if (context.entity_state === "failed") return "failed_transaction"
    if (context.entity_state === "pending") return "pending_transaction"
  }

  return null
}

function getPrimaryTopicAliasForFaq(faqAlias: RouteFaqAlias): RouteTopicAlias {
  if (faqAlias === "settlement_not_received" || faqAlias === "generate_mpr_report" || faqAlias === "transaction_data_beyond_6_months") {
    return "settlements_mpr"
  }

  if (faqAlias === "brand_emi_activation_requirements" || faqAlias === "track_emi_activation_request") {
    return "brand_bank_emi"
  }

  if (faqAlias === "pos_not_responding") {
    return "terminal_issues"
  }

  return "payments_transactions"
}

function getCanonicalTopicSlug(topicAlias: string) {
  return TOPIC_ALIAS_TO_TOPIC_SLUG[topicAlias as RouteTopicAlias] ?? slugifySupportValue(topicAlias)
}

function getCanonicalFaqSlug(faqAlias: string | undefined) {
  if (!faqAlias) {
    return null
  }

  return FAQ_ALIAS_TO_ARTICLE_SLUG[faqAlias as RouteFaqAlias] ?? slugifySupportValue(faqAlias)
}

function getFaqAliasByArticleSlug(articleSlug: string) {
  return (Object.entries(FAQ_ALIAS_TO_ARTICLE_SLUG).find(([, slug]) => slug === articleSlug)?.[0] ?? null) as RouteFaqAlias | null
}

function formatTopicLabel(topicAlias: RouteTopicAlias, context: FabContext) {
  if (topicAlias !== "terminal_issues" || (!context.device_id && !context.device_model)) {
    return TOPIC_ALIAS_TO_LABEL[topicAlias]
  }

  return `${TOPIC_ALIAS_TO_LABEL[topicAlias]} — ${formatDeviceContextLabel(context)}`
}

function formatDeviceContextLabel(context: Pick<FabContext, "device_id" | "device_model">) {
  if (!context.device_id && !context.device_model) {
    return "Current device"
  }

  const modelLabel = context.device_model ? formatModelLabel(context.device_model) : "Device"
  const instanceMatch = context.device_id?.match(/(\d{1,2})$/)
  const instanceLabel = instanceMatch ? `#${Number.parseInt(instanceMatch[1] ?? "", 10)}` : context.device_id

  return instanceLabel ? `${modelLabel} ${instanceLabel}` : modelLabel
}

function formatModelLabel(model: string) {
  const normalizedModel = slugifySupportValue(model)
  if (normalizedModel === "voicepod") {
    return "VoicePod"
  }

  return normalizedModel.charAt(0).toUpperCase() + normalizedModel.slice(1)
}

function readContextOverrides(searchParams: URLSearchParams) {
  const product = readRouteProduct(searchParams.get("fabProduct") ?? undefined)
  const entityType = readRouteEntityType(searchParams.get("fabEntityType") ?? undefined)

  return {
    product,
    topic: searchParams.get("fabTopic") ?? undefined,
    faq: searchParams.get("fabFaq") ?? undefined,
    entity_type: entityType,
    entity_id: searchParams.get("fabEntityId") ?? undefined,
    entity_state: searchParams.get("fabEntityState") ?? undefined,
    device_id: searchParams.get("fabDeviceId") ?? undefined,
    device_model: searchParams.get("fabDeviceModel") ?? undefined,
  } satisfies Partial<FabContext>
}

function readRouteProduct(value: string | undefined) {
  if (
    value === "offline_device" ||
    value === "pine_checkout" ||
    value === "upi" ||
    value === "vas" ||
    value === "dcc" ||
    value === "growthhub" ||
    value === "training"
  ) {
    return value
  }

  return undefined
}

function readRouteEntityType(value: string | undefined) {
  if (value === "transaction" || value === "settlement" || value === "device" || value === "report" || value === "emi") {
    return value
  }

  return undefined
}

function slugifySupportValue(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export {
  OFFLINE_DEVICE_DEFAULT_PRODUCT_ID,
  PAGE_TOPIC_ORDER,
  TOPIC_ALIAS_TO_LABEL,
  buildFabFaqShortcuts,
  buildFabTopicShortcuts,
  buildSupportHref,
  createSupportNavigationCatalog,
  findArticleRoutes,
  findTicketByReference,
  findTopicRoutes,
  getDirectFaqAliasForFabContext,
  getTopicAliasesForFabContext,
  mergeDevicesWithContext,
  parseSupportRouteContext,
  resolveFabContext,
  resolveSupportRouteTargets,
}
export type {
  RouteFaqAlias,
  RouteTopicAlias,
  SupportArticleRoute,
  SupportFabFaqShortcut,
  SupportFabTopicShortcut,
  SupportTopicRoute,
}
