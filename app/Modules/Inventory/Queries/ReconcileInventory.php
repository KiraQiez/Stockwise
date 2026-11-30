<?php

namespace App\Modules\Inventory\Queries;

use Illuminate\Support\Facades\DB;
use stdClass;

final class ReconcileInventory
{
    /** @return array{total: int, rows: list<stdClass>} */
    public function discrepancies(): array
    {
        $rows = DB::select(<<<'SQL'
            with ledger as (
                select product_id, location_id, sum(on_hand_delta) as on_hand, sum(reserved_delta) as reserved
                from stock_movements group by product_id, location_id
            ), holds as (
                select product_id, location_id, sum(remaining) as reserved
                from stock_reservations group by product_id, location_id
            ), transit as (
                select items.product_id, location.id as location_id, sum(items.quantity - items.received - items.returned - items.lost) as outstanding
                from stock_transfer_items items
                join stock_transfers transfers on transfers.id = items.stock_transfer_id
                join storage_locations source on source.id = transfers.source_location_id
                join storage_locations location on location.warehouse_id = source.warehouse_id and location.is_transit
                where transfers.status = 'in_transit'
                group by items.product_id, location.id
            ), keys as (
                select product_id, location_id from stock_levels
                union select product_id, location_id from ledger
                union select product_id, location_id from holds
                union select product_id, location_id from transit
            )
            select keys.product_id, keys.location_id, products.sku, location.code, warehouses.code as warehouse_code, location.is_transit,
                coalesce(level.on_hand, 0)::text as on_hand, coalesce(level.reserved, 0)::text as reserved,
                coalesce(ledger.on_hand, 0)::text as ledger_on_hand, coalesce(ledger.reserved, 0)::text as ledger_reserved,
                coalesce(holds.reserved, 0)::text as reservation_total, coalesce(transit.outstanding, 0)::text as transit_outstanding,
                count(*) over () as discrepancy_count
            from keys
            join products on products.id = keys.product_id
            join storage_locations location on location.id = keys.location_id
            join warehouses on warehouses.id = location.warehouse_id
            left join stock_levels level using (product_id, location_id)
            left join ledger using (product_id, location_id)
            left join holds using (product_id, location_id)
            left join transit using (product_id, location_id)
            where coalesce(level.on_hand, 0) <> coalesce(ledger.on_hand, 0)
                or coalesce(level.reserved, 0) <> coalesce(ledger.reserved, 0)
                or coalesce(level.reserved, 0) <> coalesce(holds.reserved, 0)
                or (location.is_transit and coalesce(level.on_hand, 0) <> coalesce(transit.outstanding, 0))
            order by products.sku, warehouses.code, location.code
            limit 100
            SQL);

        return ['rows' => array_values($rows), 'total' => (int) ($rows[0]->discrepancy_count ?? 0)];
    }
}
