import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { RelationGroupInput } from "../modules/relations/types"
import { upsertProductRelationsStep } from "./steps/upsert-product-relations"

export const upsertProductRelationsWorkflow = createWorkflow(
  "upsert-product-relations",
  function (input: { groups: RelationGroupInput[] }) {
    return new WorkflowResponse(upsertProductRelationsStep(input))
  },
)
