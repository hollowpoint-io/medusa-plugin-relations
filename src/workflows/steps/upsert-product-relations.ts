import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { assertExpectedTargetIds } from "../../lib/relation-preimage"
import { normalizeRelationGroup } from "../../lib/relation-input"
import { RELATIONS_MODULE } from "../../modules/relations"
import type RelationsModuleService from "../../modules/relations/service"
import type { RelationGroupInput } from "../../modules/relations/types"

type Snapshot = {
  createdIds: string[]
  previousRows: Array<Record<string, unknown>>
}

export const upsertProductRelationsStep = createStep(
  "upsert-product-relations",
  async (input: { groups: RelationGroupInput[] }, { container }) => {
    const service = container.resolve<RelationsModuleService>(RELATIONS_MODULE)
    const { report, snapshot } = await service.withWriteLock(async (context) => {
    const snapshot: Snapshot = { createdIds: [], previousRows: [] }
    const report = {
      groups: input.groups.length,
      created: 0,
      removed: 0,
      repositioned: 0,
      unchanged: 0,
    }

    for (const rawGroup of input.groups) {
      const group = normalizeRelationGroup(rawGroup)
      if (!group.source_product_id) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Source product id is required",
        )
      }
      const desired = new Map(
        group.targets.map((target) => [
          target.target_product_id,
          target.position ?? 0,
        ]),
      )
      const existing = await service.listProductRelations(
        {
          source_product_id: group.source_product_id,
          relation_type: group.relation_type,
        },
        { take: 1000, order: { position: "ASC", target_product_id: "ASC" } },
        context,
      )
      assertExpectedTargetIds(
        existing.map((row) => row.target_product_id),
        rawGroup.expected_target_ids,
      )
      const existingByTarget = new Map(
        existing.map((row) => [row.target_product_id, row]),
      )
      const stale = existing.filter(
        (row) => !desired.has(row.target_product_id),
      )
      const reposition = existing.filter(
        (row) =>
          desired.has(row.target_product_id) &&
          row.position !== desired.get(row.target_product_id),
      )
      const missing = [...desired.entries()].filter(
        ([targetId]) => !existingByTarget.has(targetId),
      )

      if (stale.length) {
        snapshot.previousRows.push(...stale)
        await service.deleteProductRelations(stale.map((row) => row.id), context)
      }
      if (reposition.length) {
        snapshot.previousRows.push(...reposition)
        await service.updateProductRelations(
          reposition.map((row) => ({
            id: row.id,
            position: desired.get(row.target_product_id)!,
          })),
          context,
        )
      }
      if (missing.length) {
        const created = await service.createProductRelations(
          missing.map(([targetId, position]) => ({
            source_product_id: group.source_product_id,
            target_product_id: targetId,
            relation_type: group.relation_type,
            position,
            source: group.source ?? "manual",
          })),
          context,
        )
        snapshot.createdIds.push(...created.map((row) => row.id))
      }

      report.created += missing.length
      report.removed += stale.length
      report.repositioned += reposition.length
      report.unchanged += existing.length - stale.length - reposition.length
    }

    return { report, snapshot }
    })
    return new StepResponse(report, snapshot)
  },
  async (snapshot, { container }) => {
    if (!snapshot) return
    const service = container.resolve<RelationsModuleService>(RELATIONS_MODULE)
    if (snapshot.createdIds.length) {
      await service.deleteProductRelations(snapshot.createdIds)
    }
    for (const row of snapshot.previousRows) {
      const current = await service.listProductRelations(
        { id: row.id as string },
        { take: 1 },
      )
      if (current.length) {
        await service.updateProductRelations([row])
      } else {
        await service.createProductRelations(row)
      }
    }
  },
)
