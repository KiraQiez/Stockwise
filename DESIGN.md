# StockWise design

StockWise adapts Koppiku Backoffice’s dark navigation, Outfit typography, and light slate workspace. Blue is the action and selection color. The transparent StockWise box is the app mark. [Koppiku Backoffice design guide](https://github.com/Koppiku/koppiku-v2-backend/blob/5e043142b8f98fe07f2947cbc165947d96de3ad7/.ai/rules/design.md)

## Color

| Role                  | Light     | Dark      |
| --------------------- | --------- | --------- |
| Navigation and header | `#0F172A` | `#0B1323` |
| Workspace             | `#F1F5F9` | `#101722` |
| Panel                 | `#FFFFFF` | `#1B2533` |
| Text                  | `#0F172A` | `#F1F5F9` |
| Secondary text        | `#475569` | `#BECBDD` |
| Divider               | `#DBE3EE` | `#37465B` |
| Primary action        | `#1D4ED8` | `#93C5FD` |
| Selected surface      | `#EAF2FF` | `#203654` |

Use blue for primary actions, current navigation, focus, and capacity progress. Keep green for success, amber for warnings, and red for errors or destructive actions. Pair status colors with a label.

## Workspace

Use Outfit at weights 400, 500, and 600, semibold page titles, and tabular figures for quantities and dates. Use the shared page gutters, rounded panels, and slate dividers. Keep page actions near the heading. Use compact filters with **Apply** and **Clear**, and keep wide tables scrollable within their own panel.

Keep the navy sidebar and header in both appearances. Use filled icons for active main navigation and highlight the current child in blue. Preserve the collapsible desktop rail, mobile drawer, and header search placeholder. Inventory navigation offers **Balances** and **Ledger**.

Use visible form labels, nearby validation errors, and muted surfaces for read-only or disabled inputs. Keep calendar popovers anchored to the date field. Use **Back** with a left arrow on create and edit screens. Keep product and warehouse previews alongside their forms on desktop and below the fields on narrow screens.

## Sign-in

Place the StockWise logo and manual sign-in in the left pane and the demo accounts on a blue-tinted right pane. Stack the panes on narrow screens so both methods remain available. Give manual sign-in fields and the primary button at least 44 px of height. Keep password managers, keyboard focus, validation and processing feedback available.
