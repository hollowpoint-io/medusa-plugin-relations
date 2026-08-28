import { model } from "@medusajs/framework/utils"

const ProductRelation = model
  .define("product_relation", {
    id: model.id().primaryKey(),
    source_product_id: model.text(),
    target_product_id: model.text(),
    relation_type: model.enum([
      "complementary",
      "cross_sell",
      "related",
      "banned",
      "newer_version",
    ]),
    position: model.number().default(0),
    source: model.enum(["import", "manual"]).default("manual"),
    metadata: model.json().nullable(),
  })
  .indexes([
    {
      on: ["source_product_id", "target_product_id", "relation_type"],
      unique: true,
    },
    { on: ["source_product_id"] },
    { on: ["target_product_id"] },
  ])

export default ProductRelation
