import { blocksClient } from "./client";
const PAGE_SIZE = 100;
function readPage(response, querySchema) {
    const record = response;
    const gateway = record.data?.[`get${querySchema}`];
    const items = (gateway && "items" in gateway ? gateway.items : undefined) ?? record.data?.items ?? record.items ?? [];
    const totalCount = (gateway && "totalCount" in gateway ? gateway.totalCount : undefined) ?? record.data?.totalCount ?? record.totalCount ?? items.length;
    return { items, totalCount };
}
function readItemId(response) {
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
export function recordStore(schemaName, querySchema, fields) {
    const collection = blocksClient.data.collection(schemaName, { fields: [...fields, "studioId"] });
    /** Every record matching `filter` (field: value pairs), following pages until all are loaded. */
    async function listWhere(filter) {
        const all = [];
        for (let pageNo = 1;; pageNo++) {
            const page = readPage(await collection.list({ pageNo, pageSize: PAGE_SIZE, filter }), querySchema);
            for (const item of page.items) {
                const itemId = item.ItemId ?? item.itemId;
                if (itemId)
                    all.push({ ...item, itemId });
            }
            if (page.items.length < PAGE_SIZE || all.length >= page.totalCount)
                return all;
        }
    }
    return {
        listWhere,
        /** Every record of one studio. */
        listAll(studioId) {
            return listWhere({ studioId });
        },
        /** Saves a new record in the given studio. */
        async create(studioId, input) {
            return readItemId(await collection.create({ ...input, studioId }));
        },
        async update(itemId, input) {
            await collection.update(itemId, input);
        },
        async remove(itemId) {
            await collection.delete(itemId);
        }
    };
}
