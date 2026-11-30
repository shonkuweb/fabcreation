import type { Order } from "@/lib/db";

/**
 * Checks whether an order matches a text query (name, order ID, or date text)
 * and an optional YYYY-MM-DD calendar date filter.
 */
export function matchesOrderFilter(
  order: Order,
  searchQuery: string,
  dateFilter: string
): boolean {
  const created = new Date(order.createdAt);
  const hasValidDate = !Number.isNaN(created.getTime());

  if (dateFilter) {
    if (!hasValidDate) return false;
    const localYmd = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(created.getDate()).padStart(2, "0")}`;
    if (localYmd !== dateFilter) return false;
  }

  const q = searchQuery.trim().toLowerCase();
  if (!q) return true;

  const shippingObj =
    order.shippingAddress && typeof order.shippingAddress === "object"
      ? order.shippingAddress
      : null;

  const searchableValues: Array<string | undefined> = [
    order.orderNumber,
    order.id,
    order.customerName,
    order.customerMobile,
    order.customerEmail,
    shippingObj?.contactName,
    shippingObj?.businessName,
    ...order.items.map((item) => item.name),
  ];

  if (hasValidDate) {
    const localYmd = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(created.getDate()).padStart(2, "0")}`;
    searchableValues.push(
      localYmd,
      created.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      created.toLocaleDateString("en-IN"),
      created.toLocaleDateString()
    );
  }

  return searchableValues.some((val) => (val || "").toLowerCase().includes(q));
}
