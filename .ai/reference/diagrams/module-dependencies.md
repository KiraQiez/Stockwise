# Module dependencies

Arrows point from a caller to the module it is allowed to read or invoke. Identity supplies authentication and authorization at entry points. Business modules may call Audit’s public writer. Audit accepts actor and subject identifiers without importing business modules.

```mermaid
flowchart LR
    Procurement --> Inventory
    Fulfillment --> Inventory
    Procurement --> Catalog
    Procurement --> Warehouse
    Fulfillment --> Catalog
    Fulfillment --> Warehouse
    Inventory --> Catalog
    Inventory --> Warehouse
    Analytics --> Inventory
    Analytics --> Procurement
    Analytics --> Fulfillment
    Analytics --> Catalog
    Analytics --> Warehouse
    Intelligence --> Inventory
    Intelligence --> Procurement
    Intelligence --> Fulfillment
```

Publisher relationships are independent of subscriber dependencies. For example, Inventory publishes `StockChanged`, and a registered consumer can subscribe without introducing an Inventory import of the subscriber.

The application provider also wires the read-only archive checks used by Catalog and Warehouse. Phase 3 binds the master-data usage contract to an empty operational data source. Phases 4 and 5 supply the real Inventory, Procurement, and Fulfillment queries through that contract. Writers must lock affected master records before accepting work, using warehouse-before-location order.

See [Architecture](../../../docs/ARCHITECTURE.md) for the transaction boundary and [Database](../DATABASE.md) for table ownership.
