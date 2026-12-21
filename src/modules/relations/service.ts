import type { Context } from "@medusajs/framework/types"
import { InjectTransactionManager, MedusaContext, MedusaService } from "@medusajs/framework/utils"
import ProductRelation from "./models/product-relation"

class RelationsModuleService extends MedusaService({
  ProductRelation,
}) {
  @InjectTransactionManager()
  async withWriteLock<Result>(
    action: (context: Context) => Promise<Result>,
    @MedusaContext() context: Context = {},
  ): Promise<Result> {
    const manager = context.transactionManager as { execute: (sql: string, parameters: unknown[]) => Promise<unknown> }
    await manager.execute("select pg_advisory_xact_lock(?, ?)", [19444002, 1])
    return action(context)
  }
}

export default RelationsModuleService
