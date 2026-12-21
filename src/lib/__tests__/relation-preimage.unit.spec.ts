import { MedusaError } from "@medusajs/framework/utils"
import { assertExpectedTargetIds } from "../relation-preimage"

describe("assertExpectedTargetIds", () => {
  it("allows writes when no preimage is supplied", () => {
    expect(() => assertExpectedTargetIds(["prod_1"])).not.toThrow()
  })

  it("rejects a stale relation list", () => {
    expect(() =>
      assertExpectedTargetIds(["prod_2"], ["prod_1"]),
    ).toThrow(MedusaError)
  })
})
