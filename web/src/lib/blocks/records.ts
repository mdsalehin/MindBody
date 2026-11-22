import { blocksClient } from "./client";

// Every studio record (Studio, Room, StaffMember, ...) is stored in a Blocks
// Data schema. This wraps the SDK's collection helper so feature code gets
// plain arrays and ids, and never has to know the GraphQL response shape.

export type WithId = { itemId: string };

const PAGE_SIZE = 100;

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
 *
 * Every row carries a studioId. Pages read and write only the signed-in person's studio
 * (lib/studio/StudioProvider), so rows of other studios, old rows without a studioId and
 * the data-rules test rows (studioId "rule-test") are never loaded.
 */
export function recordStore<T extends object>(schemaName: string, querySchema: string, fields: (keyof T & string)[]) {
  const collection = blocksClient.data.collection<T>(schemaName, { fields: [...fields, "studioId"] as (keyof T & string)[] });

  /** Every record matching `filter` (field: value pairs), following pages until all are loaded. */
  async function listWhere(filter: Record<string, string>): Promise<(T & WithId)[]> {
    const all: (T & WithId)[] = [];
    for (let pageNo = 1; ; pageNo++) {
      const page = readPage<T & { ItemId?: string; itemId?: string }>(await collection.list({ pageNo, pageSize: PAGE_SIZE, filter }), querySchema);
      for (const item of page.items) {
        const itemId = item.ItemId ?? item.itemId;
        if (itemId) all.push({ ...item, itemId } as T & WithId);
      }
      if (page.items.length < PAGE_SIZE || all.length >= page.totalCount) return all;
    }
  }

  return {
    listWhere,
    /** Every record of one studio. */
    listAll(studioId: string): Promise<(T & WithId)[]> {
      return listWhere({ studioId });
    },
    /** Saves a new record in the given studio. */
    async create(studioId: string, input: T): Promise<string | undefined> {
      return readItemId(await collection.create({ ...input, studioId }));
    },
    async update(itemId: string, input: Partial<T>): Promise<void> {
      await collection.update(itemId, input);
    },
    async remove(itemId: string): Promise<void> {
      await collection.delete(itemId);
    }
  };
}
