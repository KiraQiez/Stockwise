# Initial entity relationships

This diagram shows the proposed core business relationships. The role-assignment entities represent permission-package pivots. Stock operations associate postings with their source workflows. The [database design](../DATABASE.md) describes the additional constraints.

```mermaid
erDiagram
    USERS ||--o{ USER_ROLE_ASSIGNMENTS : holds
    ROLES ||--o{ USER_ROLE_ASSIGNMENTS : assigned
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : includes
    CATEGORIES ||--o{ PRODUCTS : classifies
    UNITS_OF_MEASURE ||--o{ PRODUCTS : measures
    WAREHOUSES ||--o{ STORAGE_LOCATIONS : contains
    PRODUCTS ||--o{ STOCK_LEVELS : stocked
    STORAGE_LOCATIONS ||--o{ STOCK_LEVELS : holds
    STOCK_LEVELS ||--o{ STOCK_MOVEMENTS : tracks
    STOCK_OPERATIONS ||--|{ STOCK_MOVEMENTS : posts
    STOCK_LEVELS ||--o{ STOCK_RESERVATIONS : reserves
    STOCK_TRANSFERS ||--|{ STOCK_TRANSFER_ITEMS : contains
    PRODUCTS ||--o{ STOCK_TRANSFER_ITEMS : moves
    STORAGE_LOCATIONS ||--o{ STOCK_TRANSFER_ITEMS : sources
    STORAGE_LOCATIONS ||--o{ STOCK_TRANSFER_ITEMS : receives
    PRODUCTS ||--o{ STOCK_THRESHOLDS : monitored
    WAREHOUSES ||--o{ STOCK_THRESHOLDS : configures
    SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
    WAREHOUSES ||--o{ PURCHASE_ORDERS : receives
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : ordered
    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : receives
    GOODS_RECEIPTS ||--|{ GOODS_RECEIPT_ITEMS : contains
    PURCHASE_ORDER_ITEMS ||--o{ GOODS_RECEIPT_ITEMS : fulfills
    STOCK_OPERATIONS ||--o| GOODS_RECEIPTS : posts
    WAREHOUSES ||--o{ OUTBOUND_ORDERS : ships
    OUTBOUND_ORDERS ||--|{ OUTBOUND_ORDER_ITEMS : contains
    PRODUCTS ||--o{ OUTBOUND_ORDER_ITEMS : ordered
    OUTBOUND_ORDERS ||--o{ SHIPMENTS : ships
    SHIPMENTS ||--|{ SHIPMENT_ITEMS : contains
    OUTBOUND_ORDER_ITEMS ||--o{ SHIPMENT_ITEMS : fulfills
    STOCK_OPERATIONS ||--o| SHIPMENTS : posts
    PRODUCTS ||--o{ DEMAND_FORECASTS : forecast
    WAREHOUSES ||--o{ DEMAND_FORECASTS : forecast
    PRODUCTS ||--o{ INVENTORY_INSIGHTS : analyzed
    WAREHOUSES ||--o{ INVENTORY_INSIGHTS : analyzed
    USERS o|--o{ AUDIT_RECORDS : acts
```
