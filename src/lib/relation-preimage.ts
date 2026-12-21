import { MedusaError } from "@medusajs/framework/utils"

export function sortedUniqueIds(ids: string[]) {
  return [...new Set(ids.filter(Boolean))].sort()
}

export function assertExpectedTargetIds(
  currentIds: string[],
  expectedIds?: string[] | null,
) {
  if (!expectedIds) return
  const current = sortedUniqueIds(currentIds)
  const expected = sortedUniqueIds(expectedIds)
  if (
    current.length !== expected.length ||
    current.some((id, index) => id !== expected[index])
  ) {
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "This relation list changed elsewhere. Reload latest before saving.",
    )
  }
}
