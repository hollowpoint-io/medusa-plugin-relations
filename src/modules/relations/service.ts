import { MedusaService } from "@medusajs/framework/utils"
import ProductRelation from "./models/product-relation"

class RelationsModuleService extends MedusaService({
  ProductRelation,
}) {}

export default RelationsModuleService
