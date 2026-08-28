import { Module } from "@medusajs/framework/utils"
import RelationsModuleService from "./service"

export const RELATIONS_MODULE = "relations"

export default Module(RELATIONS_MODULE, {
  service: RelationsModuleService,
})
