export const RELATION_TYPES = [
  "complementary",
  "cross_sell",
  "related",
  "banned",
  "newer_version",
] as const

export type RelationType = (typeof RELATION_TYPES)[number]

export type RelationTarget = {
  target_product_id: string
  position?: number
}

export type RelationGroupInput = {
  source_product_id: string
  relation_type: RelationType
  targets: RelationTarget[]
  source?: "import" | "manual"
  expected_target_ids?: string[]
}
