import { blocksClient } from "./client";

// Every studio record (Studio, Room, StaffMember, ...) is stored in a Blocks
// Data schema. This wraps the SDK's collection helper so feature code gets
// plain arrays and ids, and never has to know the GraphQL response shape.

export type WithId = { itemId: string };

const PAGE_SIZE = 100;
export const TEST_STUDIO = "rule-test";

type ListResponse<T> = {
  data?: Record<string, { items?: T[]; totalCount?: number } | undefined> & { items?: T[]; totalCount?: number };
  items?: T[];
  totalCount?: number;
};

function readPage<T>(response: unknown, querySchema: string): { items: T[]; totalCount: number } {
  const record = response as ListResponse<T>;
  const gateway = record.data?.[`get${querySchema}`];
  const items = (gateway && "items" in gateway ? gateway.items : undefined) ?? record.data?.items ?? record.items ?? [];
  const totalCount = (gateway && "totalCount" in gateway ? gateway.totalCount : undefined) ?? record.data?.totalCount ?? record.totalCount ?? items.length;
  return { items, totalCount };
}

function readItemId(response: unknown): string | undefined {
  const text = JSON.stringify(response);
  const match = /"itemId":"([^"]+)"/.exec(text);
  return match?.[1];
}

/**
 * schemaName: the Blocks schema (e.g. "Room").
 * querySchema: its generated plural, read from `blocks data schema list` (e.g. "Rooms").
 * fields: the schema fields to fetch.
 */
export function recordStore<T extends object>(schemaName: string, querySchema: string, fields: (keyof T & string)[]) {
  // studioId is always read so rows can be told apart by studio.
  const collection = blocksClient.data.collection<T>(schemaName, { fields: [...fields, "studioId"] as (keyof T & string)[] });

  return {
    /** Every record, following pages until all are loaded. */
    async listAll(): Promise<(T & WithId)[]> {
      const all: (T & WithId)[] = [];
      for (let pageNo = 1; ; pageNo++) {
        const page = readPage<T & { ItemId?: string; itemId?: string }>(await collection.list({ pageNo, pageSize: PAGE_SIZE }), querySchema);
        for (const item of page.items) {
          const itemId = item.ItemId ?? item.itemId;
          // Rows written by the data-rules test (docs/demo/phase1-design.md §4b) are never shown.
          if (itemId && (item as { studioId?: string }).studioId !== TEST_STUDIO) all.push({ ...item, itemId } as T & WithId);
        }
        if (page.items.length < PAGE_SIZE || all.length >= page.totalCount) return all;
      }
    },
    async create(input: T): Promise<string | undefined> {
      return readItemId(await collection.create(input));
    },
    async update(itemId: string, input: Partial<T>): Promise<void> {
      await collection.update(itemId, input);
    },
    async remove(itemId: string): Promise<void> {
      await collection.delete(itemId);
    }
  };
}
