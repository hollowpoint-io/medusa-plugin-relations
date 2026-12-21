import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { RELATION_TYPES } from "../modules/relations/types"

export const RelationTypeSchema = z.enum(RELATION_TYPES)

export const SetProductRelationsSchema = z.object({
  relation_type: RelationTypeSchema,
  target_ids: z.array(z.string().trim().min(1)).max(1000),
  expected_target_ids: z.array(z.string().trim().min(1)).max(1000).optional(),
})
export type SetProductRelationsBody = z.infer<
  typeof SetProductRelationsSchema
>

export const DeleteProductRelationsQuerySchema = z.object({
  type: RelationTypeSchema.optional(),
})

export const RecommendationQuerySchema = z.object({
  type: RelationTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(24).default(8),
})

const adminAuth = authenticate("user", ["session", "bearer"])

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/products/:id/relations",
      method: "GET",
      middlewares: [adminAuth],
    },
    {
      matcher: "/admin/products/:id/relations",
      method: "POST",
      middlewares: [
        adminAuth,
        validateAndTransformBody(SetProductRelationsSchema),
      ],
    },
    {
      matcher: "/admin/products/:id/relations",
      method: "DELETE",
      middlewares: [
        adminAuth,
        validateAndTransformQuery(DeleteProductRelationsQuerySchema, {}),
      ],
    },
    {
      matcher: "/store/products/:id/recommendations",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(RecommendationQuerySchema, {}),
      ],
    },
  ],
})
