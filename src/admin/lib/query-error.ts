export function queryFailureMessage(
  error: unknown,
  fallback = "Could not load this section",
) {
  const status =
    error && typeof error === "object"
      ? (error as { status?: unknown }).status
      : undefined
  if (status === 401 || status === 403) return "You do not have access"
  if (error instanceof Error && error.message) return error.message
  return fallback
}
