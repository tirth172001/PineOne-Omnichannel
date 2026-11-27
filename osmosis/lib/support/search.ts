import type {
  SupportArticle,
  SupportFabProduct,
  SupportProduct,
  SupportTopic,
} from "@/lib/support/types"

type SupportSearchTopicResult = {
  product: SupportProduct
  topic: SupportTopic
  matchCount: number
  matchedQuestions: string[]
}

type SupportSearchFaqResult = {
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle
}

type SupportSearchOptions = {
  routeProduct?: SupportFabProduct
  deviceModel?: string
}

function searchSupportTopics(
  products: SupportProduct[],
  rawQuery: string,
  options: SupportSearchOptions = {}
): SupportSearchTopicResult[] {
  const query = normalizeSupportSearchText(rawQuery)

  if (!query) {
    return []
  }

  return products
    .flatMap((product) => {
      const productMatched = normalizeSupportSearchText(product.label).includes(query)

      return product.topics.flatMap((topic) => {
        const topicMatched = normalizeSupportSearchText(`${topic.label} ${topic.gapNote ?? ""}`).includes(query)
        const matchedArticles = productMatched || topicMatched
          ? topic.articles
          : topic.articles.filter((article) => buildArticleSearchText(article).includes(query))

        if (!productMatched && !topicMatched && matchedArticles.length === 0) {
          return []
        }

        return [
          {
            product,
            topic,
            matchCount: matchedArticles.length || topic.articles.length,
            matchedQuestions: matchedArticles.map((article) => article.question),
          },
        ]
      })
    })
    .sort((leftResult, rightResult) =>
      compareSupportSearchProducts(leftResult.product, rightResult.product, options)
        || leftResult.topic.label.localeCompare(rightResult.topic.label)
        || leftResult.product.label.localeCompare(rightResult.product.label)
    )
}

function searchSupportFaqs(
  products: SupportProduct[],
  rawQuery: string,
  options: SupportSearchOptions = {}
): SupportSearchFaqResult[] {
  const query = normalizeSupportSearchText(rawQuery)

  if (!query) {
    return []
  }

  return products
    .flatMap((product) =>
      product.topics.flatMap((topic) =>
        topic.articles
          .filter((article) => buildArticleSearchText(article).includes(query))
          .map((article) => ({
            product,
            topic,
            article,
          }))
      )
    )
    .sort((leftResult, rightResult) =>
      compareSupportSearchProducts(leftResult.product, rightResult.product, options)
        || leftResult.article.question.localeCompare(rightResult.article.question)
        || leftResult.topic.label.localeCompare(rightResult.topic.label)
    )
}

function normalizeSupportSearchText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
}

function buildArticleSearchText(article: SupportArticle) {
  return normalizeSupportSearchText(
    `${article.question} ${article.taggedVideos.join(" ")} ${article.answerMarkdown} ${article.gapNote ?? ""}`
  )
}

function compareSupportSearchProducts(
  leftProduct: SupportProduct,
  rightProduct: SupportProduct,
  options: SupportSearchOptions
) {
  return getSupportSearchRank(leftProduct, options) - getSupportSearchRank(rightProduct, options)
}

function getSupportSearchRank(product: SupportProduct, options: SupportSearchOptions) {
  if (!options.routeProduct) {
    return 1
  }

  if (options.routeProduct === "offline_device") {
    if (!product.isOfflineDevice) {
      return 2
    }

    if (options.deviceModel && product.id === options.deviceModel) {
      return 0
    }

    return 1
  }

  const routeProductId = getCatalogProductIdForRouteProduct(options.routeProduct)

  if (routeProductId && product.id === routeProductId) {
    return 0
  }

  return 1
}

function getCatalogProductIdForRouteProduct(routeProduct: SupportFabProduct) {
  if (routeProduct === "pine_checkout") {
    return "pine-checkout"
  }

  if (routeProduct === "upi") {
    return "upi"
  }

  if (routeProduct === "dcc") {
    return "dcc-dynamic-currency-conversion"
  }

  if (routeProduct === "vas") {
    return "vas-value-added-services"
  }

  if (routeProduct === "growthhub") {
    return "growthhub"
  }

  if (routeProduct === "training") {
    return "training-requests"
  }

  return null
}

export type {
  SupportSearchFaqResult,
  SupportSearchOptions,
  SupportSearchTopicResult,
}
export {
  normalizeSupportSearchText,
  searchSupportFaqs,
  searchSupportTopics,
}
