import type { MedusaRequest } from "@medusajs/framework/http"
import { selectRelationCandidates } from "./relation-input"
import { RELATIONS_MODULE } from "../modules/relations"
import type RelationsModuleService from "../modules/relations/service"
import type { RelationType } from "../modules/relations/types"

type CachedRelationRow = {
  target_product_id: string
  relation_type: RelationType
  position: number
}

const TTL_MS = 5 * 60 * 1000
const cache = new Map<
  string,
  { rows: CachedRelationRow[]; updatedAt: number }
>()

export function invalidateRelationCache(productId?: string): void {
  if (productId) {
    cache.delete(productId)
  } else {
    cache.clear()
  }
}

async function getRows(
  scope: MedusaRequest["scope"],
  productId: string,
): Promise<CachedRelationRow[]> {
  const cached = cache.get(productId)
  if (cached && Date.now() - cached.updatedAt <= TTL_MS) {
    return cached.rows
  }

  try {
    const service = scope.resolve<RelationsModuleService>(RELATIONS_MODULE)
    const rows = await service.listProductRelations(
      { source_product_id: productId },
      { take: 5000 },
    )
    const normalized = rows.map((row) => ({
      target_product_id: row.target_product_id,
      relation_type: row.relation_type as RelationType,
      position: row.position,
    }))
    cache.set(productId, { rows: normalized, updatedAt: Date.now() })
    return normalized
  } catch {
    return cached?.rows ?? []
  }
}

export async function getRelationCandidates(
  scope: MedusaRequest["scope"],
  productId: string,
  options: { type?: RelationType; limit: number },
) {
  const rows = await getRows(scope, productId)
  return selectRelationCandidates(rows, options.type, options.limit)
}
