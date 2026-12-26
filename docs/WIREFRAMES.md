# Wireframes — StockFlow Inventory Management

## 1. Login Screen (`/login`)
```
+-------------------------------------------------------+
|                   [ StockFlow Logo ]                  |
|            Shop Stock & Inventory Management          |
|                                                       |
|  Email:    [ admin@stockflow.demo                 ]   |
|  Password: [ ••••••••••                           ]   |
|            [            Sign In                   ]   |
|                                                       |
|  -- Quick Demo Role Login (for evaluation) --         |
|  [Admin]  [Storekeeper]  [Purchase Staff]  [Cashier]  |
+-------------------------------------------------------+
```

## 2. Dashboard (`/`)
```
+----------+--------------------------------------------+
| Sidebar  | Dashboard                 [+ Quick Sale]   |
|          |--------------------------------------------|
| Dashboard| [Products: 16] [Stock Value: $4,820]       |
| Products | [Low Stock: 4] [Out of Stock: 1]           |
| Purchases| [Today's Sales: $640]                      |
| Sales    |--------------------------------------------|
| Movements| [Chart: Stock Value by Category (Bar)]     |
| Alerts   | [Chart: 7-Day Sales Trend (Area)]          |
| Reports  |--------------------------------------------|
| AI Helper| Recent Stock Movements                     |
| Settings | SKU-101 | +50 | PURCHASE | Storekeeper     |
+----------+--------------------------------------------+
Mobile (<768px): Top bar + hamburger drawer + bottom quick nav.
```

## 3. Products List & Add/Edit Modal (`/products`)
```
+-------------------------------------------------------+
| Products & Catalogue            [+ Add Product]       |
| [Search SKU/Name/Barcode...] [Category v] [Status v]  |
|-------------------------------------------------------|
| SKU     | Name          | Cat      | Stock | Status   |
| GRO-101 | Basmati Rice  | Grocery  | 45 kg | OK       |
| ELE-201 | USB-C Cable   | Electron |  3 pc | LOW      |
| BEV-301 | Green Tea Box | Beverage |  0 bx | OUT      |
+-------------------------------------------------------+
Modal (Add/Edit):
[SKU*] [Barcode] [Name*] [Category*] [Unit*]
[Unit Price*] [Cost Price] [Reorder Level*] [Opening Stock*]
[Active Toggle]               [Cancel]  [Save Product]
```

## 4. Purchases & Receiving (`/purchases`)
```
+-------------------------------------------------------+
| Purchases & Receiving           [+ New Purchase]      |
|-------------------------------------------------------|
| Ref      | Supplier       | Total   | Status  | Action|
| PO-1001  | FreshMart Supp | $320.00 | PENDING |[Receive]
| PO-1000  | TechGear Dist  | $850.00 | RECEIVED| Done  |
+-------------------------------------------------------+
New Purchase Modal:
Supplier: [Select Supplier v]  Notes: [               ]
Items: [Product v] [Qty] [Unit Cost] [+ Add Line]
Total: $320.00             [Cancel] [Create Purchase]
```

## 5. Sales / Issue Screen (`/sales`)
```
+-------------------------------------------------------+
| Record Sale / Issue             [Today: $640.00]      |
|-------------------------------------------------------|
| Customer (optional): [Walk-in Customer              ] |
| Add Item: [Select Product (shows available stock) v]  |
| Qty: [ 2 ]  Price: [$12.50]  [+ Add to Cart]          |
|-------------------------------------------------------|
| Cart:                                                 |
| USB-C Cable x 2 @ $12.50 = $25.00           [Remove]  |
|-------------------------------------------------------|
| Total: $25.00            [Complete Sale]              |
| (Server & UI block if Qty > available currentStock)   |
+-------------------------------------------------------+
```

## 6. Stock Movements & Reports (`/movements`, `/reports`)
```
+-------------------------------------------------------+
| Reports & Export     [Export CSV] [Export PDF]        |
| Filters: [Start Date] [End Date] [Type v] [Category v]|
|-------------------------------------------------------|
| Summary: Total SKUs | Total Qty | Total Valuation     |
| Ledger Reconciliation: [VERIFIED: 100% Matched]       |
|-------------------------------------------------------|
| Date | Product | Type | Qty | Balance | User | Reason |
+-------------------------------------------------------+
```
