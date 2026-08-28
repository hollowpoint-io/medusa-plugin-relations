import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"
import { getRelationCandidates } from "../../../../../lib/relation-cache"
import type { RecommendationQuerySchema } from "../../../../middlewares"

type RecommendationQuery = z.infer<typeof RecommendationQuerySchema>
type ProductCard = {
  id: string
  title: string
  handle: string | null
  thumbnail: string | null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const options = req.validatedQuery as RecommendationQuery
  const candidates = await getRelationCandidates(
    req.scope,
    req.params.id,
    options,
  )
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const productById = new Map<string, ProductCard>()
  if (candidates.length) {
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle", "thumbnail"],
      filters: {
        id: candidates.map((candidate) => candidate.id),
        status: "published",
      },
    })
    for (const product of products as ProductCard[]) {
      productById.set(product.id, product)
    }
  }
  const products = candidates.flatMap((candidate) => {
    const product = productById.get(candidate.id)
    return product ? [{ ...product, source: candidate.source }] : []
  })
  return res.json({
    product_id: req.params.id,
    product_ids: products.map((product) => product.id),
    products,
    count: products.length,
  })
}
