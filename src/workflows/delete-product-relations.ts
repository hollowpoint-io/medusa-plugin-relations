import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  deleteProductRelationsStep,
  type DeleteProductRelationsInput,
} from "./steps/delete-product-relations"

export const deleteProductRelationsWorkflow = createWorkflow(
  "delete-product-relations",
  function (input: DeleteProductRelationsInput) {
    return new WorkflowResponse(deleteProductRelationsStep(input))
  },
)
