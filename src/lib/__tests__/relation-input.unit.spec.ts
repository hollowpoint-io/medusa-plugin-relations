import {
  normalizeRelationTargets,
  selectRelationCandidates,
} from "../relation-input"

describe("normalizeRelationTargets", () => {
  it("drops self references, blanks, and duplicates", () => {
    expect(normalizeRelationTargets("prod_1", [
      { target_product_id: "prod_1" },
      { target_product_id: " " },
      { target_product_id: "prod_2" },
      { target_product_id: "prod_2" },
      { target_product_id: "prod_3", position: 8 },
    ])).toEqual([
      { target_product_id: "prod_2", position: 2 },
      { target_product_id: "prod_3", position: 8 },
    ])
  })
})

describe("selectRelationCandidates", () => {
  const rows = [
    { target_product_id: "prod_2", relation_type: "related" as const, position: 0 },
    { target_product_id: "prod_3", relation_type: "cross_sell" as const, position: 1 },
    { target_product_id: "prod_4", relation_type: "complementary" as const, position: 0 },
    { target_product_id: "prod_3", relation_type: "banned" as const, position: 0 },
  ]

  it("uses relation priority and applies banned targets", () => {
    expect(selectRelationCandidates(rows)).toEqual([
      { id: "prod_4", source: "complementary" },
      { id: "prod_2", source: "related" },
    ])
  })

  it("can restrict results to one type", () => {
    expect(selectRelationCandidates(rows, "related", 1)).toEqual([
      { id: "prod_2", source: "related" },
    ])
  })
})
