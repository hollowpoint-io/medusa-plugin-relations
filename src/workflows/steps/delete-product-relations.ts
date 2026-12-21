import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { RELATIONS_MODULE } from "../../modules/relations"
import type RelationsModuleService from "../../modules/relations/service"
import type { RelationType } from "../../modules/relations/types"

export type DeleteProductRelationsInput = {
  source_product_id: string
  relation_type?: RelationType
}

export const deleteProductRelationsStep = createStep(
  "delete-product-relations",
  async (input: DeleteProductRelationsInput, { container }) => {
    const service = container.resolve<RelationsModuleService>(RELATIONS_MODULE)
    return service.withWriteLock(async (context) => {
    const filters: Record<string, unknown> = {
      source_product_id: input.source_product_id,
    }
    if (input.relation_type) filters.relation_type = input.relation_type
    const rows = await service.listProductRelations(filters, { take: 5000 }, context)
    if (rows.length) {
      await service.deleteProductRelations(rows.map((row) => row.id), context)
    }
    return new StepResponse({ deleted: rows.length }, rows)
    })
  },
  async (rows, { container }) => {
    if (!rows?.length) return
    const service = container.resolve<RelationsModuleService>(RELATIONS_MODULE)
    await service.createProductRelations(rows)
  },
)
