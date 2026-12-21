import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types"
import {
  Badge,
  Button,
  Container,
  FocusModal,
  Heading,
  Input,
  Select,
  Text,
  toast,
} from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { queryFailureMessage } from "../lib/query-error"
import { sdk } from "../lib/sdk"
import { canManageCatalog, useStaffAccess } from "../lib/staff-access"

const RELATION_TYPES = [
  "complementary",
  "cross_sell",
  "related",
  "banned",
  "newer_version",
] as const
type RelationType = (typeof RELATION_TYPES)[number]

const TYPE_LABELS: Record<RelationType, string> = {
  complementary: "Frequently bought together",
  cross_sell: "Cross-sell",
  related: "Related",
  banned: "Never recommend",
  newer_version: "Newer version",
}

type RelationRow = {
  id: string
  target_product_id: string
  position: number
  source: string
  product: {
    id: string
    title: string
    handle: string | null
    thumbnail: string | null
    status: string | null
  } | null
}

type RelationsResponse = {
  product_id: string
  relations: Record<RelationType, RelationRow[]>
  count: number
}

const ProductRelationsWidget = ({
  data: product,
}: DetailWidgetProps<HttpTypes.AdminProduct>) => {
  const queryClient = useQueryClient()
  const { data: staff } = useStaffAccess()
  const writable = canManageCatalog(staff?.access)
  const [type, setType] = useState<RelationType>("complementary")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [offset, setOffset] = useState(0)
  const limit = 20
  const queryKey = ["product-relations", product.id]
  const query = useQuery<RelationsResponse>({
    queryKey,
    queryFn: () =>
      sdk.client.fetch("/admin/products/" + product.id + "/relations"),
  })
  const productList = useQuery({
    queryKey: ["product-relations-picker", search, offset, limit],
    queryFn: () => sdk.admin.product.list({
      limit,
      offset,
      ...(/^prod_/.test(search.trim()) ? { id: [search.trim()] } : { q: search || undefined }),
      status: ["published", "draft", "proposed", "rejected"],
      fields: "id,title,thumbnail,status,variants.sku",
    }),
    enabled: pickerOpen,
  })

  const rows = query.data?.relations[type] ?? []
  const save = useMutation({
    mutationFn: (targetIds: string[]) =>
      sdk.client.fetch("/admin/products/" + product.id + "/relations", {
        method: "POST",
        body: {
          relation_type: type,
          target_ids: targetIds,
          expected_target_ids: rows.map((row) => row.target_product_id),
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey })
      setPickerOpen(false)
      toast.success("Product relations saved")
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey })
      toast.error(error instanceof Error ? error.message : "Save failed")
    },
  })

  const addTarget = (targetId: string) => {
    save.mutate([
      ...rows.map((row) => row.target_product_id),
      targetId,
    ])
  }

  const removeTarget = (targetId: string) => {
    save.mutate(
      rows
        .filter((row) => row.target_product_id !== targetId)
        .map((row) => row.target_product_id),
    )
  }

  const selectedIds = new Set(rows.map((row) => row.target_product_id))
  const choices = (productList.data?.products ?? []).filter(
    (candidate) =>
      candidate.id !== product.id && !selectedIds.has(candidate.id),
  )

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <Heading level="h2">Product relations</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Curated recommendation, exclusion, and replacement links.
          </Text>
        </div>
        {writable && <Button
          size="small"
          variant="secondary"
          disabled={query.isError || query.isPending || save.isPending}
          onClick={() => setPickerOpen(true)}
        >
          Add product
        </Button>}
      </div>

      <div className="flex flex-col gap-4 px-6 py-4">
        <Select
          value={type}
          onValueChange={(value) => setType(value as RelationType)}
        >
          <Select.Trigger className="w-full max-w-sm">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            {RELATION_TYPES.map((relationType) => (
              <Select.Item key={relationType} value={relationType}>
                {TYPE_LABELS[relationType]}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>

        {query.isLoading ? (
          <Text size="small" className="text-ui-fg-subtle">
            Loading relations...
          </Text>
        ) : query.isError ? (
          <div className="flex flex-col gap-2">
            <Text size="small">{queryFailureMessage(query.error)}</Text>
            <Button size="small" variant="secondary" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : rows.length ? (
          <div className="flex flex-col gap-2">
            {rows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-ui-border-base px-4 py-3"
              >
                <div className="flex flex-col gap-1">
                  <Text size="small" weight="plus">
                    {row.product?.title ?? row.target_product_id}
                  </Text>
                  <div className="flex items-center gap-2">
                    <Badge size="2xsmall">{row.source}</Badge>
                    {row.product?.status && (
                      <Text size="small" className="text-ui-fg-subtle">
                        {row.product.status}
                      </Text>
                    )}
                  </div>
                </div>
                {writable && <Button
                  size="small"
                  variant="secondary"
                  disabled={save.isPending}
                  onClick={() => removeTarget(row.target_product_id)}
                >
                  Remove
                </Button>}
              </div>
            ))}
          </div>
        ) : (
          <Text size="small" className="text-ui-fg-subtle">
            No {TYPE_LABELS[type].toLowerCase()} products selected.
          </Text>
        )}
      </div>

      <FocusModal open={pickerOpen} onOpenChange={setPickerOpen}>
        <FocusModal.Content>
          <FocusModal.Header>
            <FocusModal.Close asChild>
              <Button size="small" variant="secondary">Close</Button>
            </FocusModal.Close>
          </FocusModal.Header>
          <FocusModal.Body>
            <div className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-8">
              <div className="flex flex-col gap-1">
                <Heading level="h1">Add {TYPE_LABELS[type]}</Heading>
                <Text size="small" className="text-ui-fg-subtle">
                  Search the product catalog. Selection is kept if you change page.
                </Text>
              </div>
              <Input
                placeholder="Search products or paste an id"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setOffset(0)
                }}
              />
              {productList.isLoading ? (
                <Text size="small" className="text-ui-fg-subtle">
                  Loading products...
                </Text>
              ) : productList.isError ? (
                <div className="flex flex-col gap-2">
                  <Text size="small">{queryFailureMessage(productList.error)}</Text>
                  <Button size="small" variant="secondary" onClick={() => productList.refetch()}>
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {choices.map((choice) => (
                    <Button
                      key={choice.id}
                      size="small"
                      variant="secondary"
                      className="h-auto justify-start px-4 py-3"
                      disabled={save.isPending}
                      onClick={() => addTarget(choice.id)}
                    >
                      {choice.thumbnail && <img src={choice.thumbnail} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />}
                      <span className="flex flex-col text-left">
                        <Text size="small" weight="plus">{choice.title}</Text>
                        <Text size="xsmall" className="text-ui-fg-subtle">
                          {choice.status}
                          {choice.variants?.[0]?.sku ? ` · ${choice.variants[0].sku}` : ""}
                        </Text>
                      </span>
                    </Button>
                  ))}
                  {!choices.length && (
                    <Text size="small" className="text-ui-fg-subtle">
                      No available products found.
                    </Text>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between">
                <Text size="small" className="text-ui-fg-subtle">
                  {productList.data?.count ?? 0} products
                </Text>
                <div className="flex gap-2">
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={offset === 0}
                    onClick={() => setOffset(Math.max(0, offset - limit))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={offset + limit >= (productList.data?.count ?? 0)}
                    onClick={() => setOffset(offset + limit)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          </FocusModal.Body>
        </FocusModal.Content>
      </FocusModal>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
  id: "hollowpoint-relations:product-relations",
})

export default ProductRelationsWidget
