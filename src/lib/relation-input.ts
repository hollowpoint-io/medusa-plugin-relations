import type {
  RelationGroupInput,
  RelationTarget,
  RelationType,
} from "../modules/relations/types"

export function normalizeRelationTargets(
  sourceProductId: string,
  targets: RelationTarget[],
): Required<RelationTarget>[] {
  const seen = new Set<string>()
  return targets.flatMap((target, index) => {
    const targetProductId = target.target_product_id.trim()
    if (
      !targetProductId ||
      targetProductId === sourceProductId ||
      seen.has(targetProductId)
    ) {
      return []
    }
    seen.add(targetProductId)
    return [{
      target_product_id: targetProductId,
      position: target.position ?? index,
    }]
  })
}

export type RelationCandidateRow = {
  target_product_id: string
  relation_type: RelationType
  position: number
}

const RECOMMENDATION_PRIORITY: RelationType[] = [
  "complementary",
  "cross_sell",
  "related",
]

export function selectRelationCandidates(
  rows: RelationCandidateRow[],
  type?: RelationType,
  limit = 8,
): Array<{ id: string; source: RelationType }> {
  const banned = new Set(
    rows
      .filter((row) => row.relation_type === "banned")
      .map((row) => row.target_product_id),
  )
  const priorities = type ? [type] : RECOMMENDATION_PRIORITY
  const seen = new Set<string>()
  const result: Array<{ id: string; source: RelationType }> = []

  for (const relationType of priorities) {
    if (relationType === "banned" || relationType === "newer_version") continue
    const matching = rows
      .filter((row) => row.relation_type === relationType)
      .sort((left, right) => left.position - right.position)
    for (const row of matching) {
      if (banned.has(row.target_product_id) || seen.has(row.target_product_id)) {
        continue
      }
      seen.add(row.target_product_id)
      result.push({ id: row.target_product_id, source: relationType })
      if (result.length >= limit) return result
    }
  }
  return result
}

export function normalizeRelationGroup(
  group: RelationGroupInput,
): RelationGroupInput {
  return {
    ...group,
    source_product_id: group.source_product_id.trim(),
    targets: normalizeRelationTargets(group.source_product_id.trim(), group.targets),
  }
}
