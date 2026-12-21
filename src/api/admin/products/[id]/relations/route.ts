import {
  type AuthenticatedMedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"
import { invalidateRelationCache } from "../../../../../lib/relation-cache"
import { RELATIONS_MODULE } from "../../../../../modules/relations"
import type RelationsModuleService from "../../../../../modules/relations/service"
import {
  RELATION_TYPES,
  type RelationType,
} from "../../../../../modules/relations/types"
import { deleteProductRelationsWorkflow } from "../../../../../workflows/delete-product-relations"
import { upsertProductRelationsWorkflow } from "../../../../../workflows/upsert-product-relations"
import type {
  DeleteProductRelationsQuerySchema,
  SetProductRelationsBody,
} from "../../../../middlewares"

type ProductCard = {
  id: string
  title: string
  handle: string | null
  thumbnail: string | null
  status: string | null
}

type RelationRow = {
  id: string
  target_product_id: string
  position: number
  source: string
  product: ProductCard | null
}

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const service = req.scope.resolve<RelationsModuleService>(RELATIONS_MODULE)
  const rows = await service.listProductRelations(
    { source_product_id: req.params.id },
    { take: 1000, order: { relation_type: "ASC", position: "ASC" } },
  )
  const targetIds = [...new Set(rows.map((row) => row.target_product_id))]
  const productById = new Map<string, ProductCard>()
  if (targetIds.length) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle", "thumbnail", "status"],
      filters: { id: targetIds },
    })
    for (const product of products as ProductCard[]) {
      productById.set(product.id, product)
    }
  }
  const grouped = Object.fromEntries(
    RELATION_TYPES.map((type) => [type, [] as RelationRow[]]),
  ) as Record<RelationType, RelationRow[]>
  for (const row of rows) {
    grouped[row.relation_type as RelationType].push({
      id: row.id,
      target_product_id: row.target_product_id,
      position: row.position,
      source: row.source,
      product: productById.get(row.target_product_id) ?? null,
    })
  }
  return res.json({
    product_id: req.params.id,
    relations: grouped,
    count: rows.length,
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<SetProductRelationsBody>,
  res: MedusaResponse,
) {
  const body = req.validatedBody
  const { result } = await upsertProductRelationsWorkflow(req.scope).run({
    input: {
      groups: [{
        source_product_id: req.params.id,
        relation_type: body.relation_type,
        targets: body.target_ids.map((target_product_id, position) => ({
          target_product_id,
          position,
        })),
        source: "manual",
        expected_target_ids: body.expected_target_ids,
      }],
    },
  })
  invalidateRelationCache(req.params.id)
  return res.json(result)
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  type DeleteQuery = z.infer<typeof DeleteProductRelationsQuerySchema>
  const query = req.validatedQuery as DeleteQuery
  const { result } = await deleteProductRelationsWorkflow(req.scope).run({
    input: {
      source_product_id: req.params.id,
      relation_type: query.type,
    },
  })
  invalidateRelationCache(req.params.id)
  return res.json(result)
}
