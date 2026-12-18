# Stock: what the screens need from the server

The screens run on sample data (`v2/modules/stock/data.js`). That file is the only place to change when a real source exists. Everything below comes from reading the sibling Stock app's API layer; nothing was called. How the Stock backend signs people in is open question 1 in `API_REQUESTS.md`.

## Methods that already exist (Frappe app `stocker`)

All are `/api/method/stocker.stocker.api.<name>`. Create and update send form-encoded fields; delete sends JSON.

| Method | Verb | In | Out | Screens |
| --- | --- | --- | --- | --- |
| `warehouse_list` | GET | none | list of `{ warehouse_id, warehouse_name }` | H2, K1, K7, K8 (warehouse name in the subtitle and picker) |
| `list_items` | GET | `warehouse` (optional) | groups of items: `item_id`, `item_code`, `item_name`, `description`, `item_group`, `barcodes[{ id, barcode, uom }]`, `uom[{ uom, conversion_factor, price, barcode }]`, `qty` | K8 list and search (search can be done on the phone), K9 name, code, unit |
| `get_items` | GET | `barcode`, `warehouse` | `{ item_id, item_name, uom, total_qty, shelf_qty }` or nothing | K1/K6 find by barcode (K5 when nothing), K2 current quantity |
| `create_stock_entry` | POST | `item_id`, `uom`, `qty`, `warehouse`, `barcode`, `shelf`, optional `date_time`, `employee` | `{ status, id, item_code, warehouse, shelf, barcode, uom, qty, date, employee }` | K2, K4 save a count (total on the shelf, zero allowed) |
| `list_stock_entries` | GET | `today_only` (`True`) optional | list of `{ entry_id, warehouse, item_code, barcode, shelf, uom, qty, date }` | H2/K13 today's entries, K10 Today and All, K9 Counts |
| `update_stock_entry` | PUT | `entry_id`, `warehouse`, `barcode`, `shelf`, `date`, `item_code`, `uom`, `qty` | `{ status, entry_id, ..., message }` | K11 correct an entry |
| `delete_stock_entry` | DELETE | `entry_id` | `{ status, message }` | not used by the design |

A shelf is a free text field of an entry. The sibling app has no shelf list.

## What the screens still need

1. **Shelves of a warehouse** (K7). Suggested `list_shelves(warehouse)` returning `[{ name, item_count, last_used }]`. `last_used` is per person. Without it K7 can only offer a typed or scanned name. Shelf labels are assumed to carry the shelf name as text; confirm what is printed.
2. **Previous count and its time** (K2, K4). `get_items` gives `shelf_qty` but not who counted it last and when. Suggested: add `last_count: { qty, date, by }` for the item on that shelf.
3. **Quantity before** (H2, K10 "was 116", the +2 and -6 figures). Entries carry only the new `qty`. Suggested: `previous_qty` on each entry returned by `list_stock_entries`, or let the phone work it out from the entries of the same item and shelf (fragile when the list is a page).
4. **Who counted** (K9 "by you"). Entries have no employee in the list. Add `employee` to the list answer, or filter `list_stock_entries` to the signed-in person.
5. **Total entries** (K10 "All 148"). Paging with a total, `list_stock_entries(start, page_length)` returning `{ total, rows }`.
6. **Item unit name per language** (K2, K9 "pieces"). The screens show the server's UOM text as it is.
7. **Two people counting the same shelf** (K13). The design says counting needs a connection so people do not overwrite each other. The server should refuse a count whose `base_qty` is older than the latest one for that item and shelf, with a plain error the app can map to a sentence.
8. **Which modules a person has** (all). `employee_app.modules.get_my_modules`, see `API_REQUESTS.md`.

Counts are never queued: the app only sends them while connected and never shows "sent" before the server answers.
