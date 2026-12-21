import { useQuery } from "@tanstack/react-query"
import { sdk } from "./sdk"

type StaffAccess = {
  owner?: boolean
  administrator?: boolean
  disabled?: boolean
  permissions?: string[]
}

const STANDALONE_ADMIN_ACCESS: StaffAccess = {
  administrator: true,
  disabled: false,
  permissions: [],
}

/**
 * Optionally integrates with `@hollowpoint/medusa-plugin-staff-permissions`.
 * When that plugin is not installed (404), falls back cleanly to standard
 * authenticated Medusa Admin access.
 */
export function useStaffAccess() {
  return useQuery({
    queryKey: ["staff-access-me"],
    retry: false,
    queryFn: async () => {
      try {
        return await sdk.client.fetch<{ access: StaffAccess }>(
          "/admin/staff-access/me"
        )
      } catch {
        return { access: STANDALONE_ADMIN_ACCESS }
      }
    },
  })
}

export function canManageCatalog(access?: StaffAccess) {
  if (!access) return true
  if (access.disabled) return false
  if (access.owner || access.administrator) return true
  return (access.permissions ?? []).some(
    (permission) => permission === "catalog.manage",
  )
}

export function canReadContent(access?: StaffAccess) {
  if (!access) return true
  if (access.disabled) return false
  if (access.owner || access.administrator) return true
  return (access.permissions ?? []).some(
    (permission) =>
      permission === "content.read" || permission === "content.manage",
  )
}

export function canManageContent(access?: StaffAccess) {
  if (!access) return true
  if (access.disabled) return false
  if (access.owner || access.administrator) return true
  return (access.permissions ?? []).some(
    (permission) => permission === "content.manage",
  )
}

export function isLayoutAdministrator(access?: StaffAccess) {
  if (!access) return true
  if (access.disabled) return false
  return Boolean(access.owner || access.administrator)
}
