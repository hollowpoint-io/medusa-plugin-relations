import Medusa from "@medusajs/js-sdk"

declare const __BACKEND_URL__: string | undefined

export const sdk = new Medusa({
  baseUrl: typeof __BACKEND_URL__ !== "undefined" ? __BACKEND_URL__ : "/",
  debug: import.meta.env.DEV,
  auth: {
    type: (import.meta.env.VITE_ADMIN_AUTH_TYPE || "session") as
      | "jwt"
      | "session",
  },
})
