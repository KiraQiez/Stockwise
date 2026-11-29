# Intelligence

Intelligence turns warehouse activity into explainable recommendations. It ships after the MVP once there is usable operating history. Staff review suggestions and carry out any decision through the normal authorized workflow.

| Area                | Contract                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `demand_forecasts`, `inventory_insights`                                                                                                                |
| Actions and queries | Refresh a forecast, evaluate its error, generate reorder and anomaly insights, and query recommendations with supporting evidence                       |
| Dependencies        | Inventory availability and thresholds, Procurement confirmed inbound and lead-time inputs, Fulfillment demand history, and Laravel Scheduler and queues |
| Permissions         | `intelligence.view`, plus the relevant business permission for any resulting manual action                                                              |
| Events              | Schedule reproducible recalculation from committed source data. Use stock events only as optional refresh triggers.                                     |

## Initial methods

- Use a trailing 28-day daily demand baseline per product and warehouse. Use confirmed outbound demand, exclude canceled quantities and internal transfers, and include known zero-demand days. Distinguish sparse or incomplete history from established zero demand.
- Estimate the reorder point from expected demand over lead time plus safety stock. Compare against available stock plus relevant confirmed inbound. Show the input values, calculation date, and reason for the suggestion. Withhold quantity recommendations when required inputs are absent.
- Begin anomaly checks with explainable conditions such as a large adjustment or a reconciliation discrepancy. Show the rule and supporting operation references. Tune parameters against warehouse usage.
- Make forecast refreshes safe to repeat for the same run date and method. Retain evidence and method identifiers needed to reproduce results. Use rolling holdouts and report MAE and WAPE where the denominator is positive. Evaluate gaps in data and potential bias from stockouts before release.

## Acceptance tests

Use known steady, sparse, and zero-demand fixtures. Test missing lead time, inbound stock, exclusion of canceled and transfer quantities, result consistency after rerun, and authorization. Verify displayed evidence explains each recommendation.
