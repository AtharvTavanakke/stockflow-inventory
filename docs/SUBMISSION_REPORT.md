# Vibeathon E2E 2026 — Submission Report & Checklist

## 1. Problem & Users
Small retail shops frequently discover stockouts too late, lose track of manual stock changes, and lack an audit trail linking purchases, sales, and adjustments.

**Target Users:**
- **Admin / Shop Owner:** Full visibility, user & shop settings, valuation reports.
- **Storekeeper:** Manages catalogue, receives stock, records adjustments/returns, monitors alerts.
- **Purchase Staff:** Manages suppliers and creates/receives purchase orders.
- **Cashier:** Records customer sales with real-time stock checks.

## 2. Demo Credentials (Synthetic Data Only)
All seeded demo accounts use the password: `DemoUser@2026`

| Role | Email | Password |
|---|---|---|
| Admin | `admin@stockflow.demo` | `DemoUser@2026` |
| Storekeeper | `storekeeper@stockflow.demo` | `DemoUser@2026` |
| Purchase Staff | `purchase@stockflow.demo` | `DemoUser@2026` |
| Cashier | `cashier@stockflow.demo` | `DemoUser@2026` |

## 3. Implemented Features & Data Model
- **Core Entities:** `User`, `Category`, `Unit`, `Supplier`, `Product`, `Purchase`, `PurchaseItem`, `Sale`, `SaleItem`, `StockAdjustment`, `StockMovement`, `ShopSettings`.
- **Transactional Stock Ledger:** Every stock-changing operation (`OPENING`, `PURCHASE`, `SALE`, `RETURN`, `ADJUSTMENT`) runs inside a `prisma.$transaction`, updating `Product.currentStock` and inserting a `StockMovement` row atomically.
- **AI Helper:** Server-side `aiService` queries live DB stock, 7-day sales velocity, and pending POs. Uses Google Gemini when `GEMINI_API_KEY` is configured and falls back gracefully to a clearly labelled deterministic rule-based assistant when no key is present.

## 4. Test & Acceptance Criteria Checklist
- [x] **Stock equation (`opening + receipts - issues + adjustments`):** Verified via `GET /api/movements/reconcile` and Vitest (`inventory.test.ts`).
- [x] **Traceable movement record:** Every create, purchase receive, sale, and adjustment/return writes a `StockMovement` with user, timestamp, type, quantity, and reason.
- [x] **Negative stock blocked:** Server throws `InsufficientStockError` (HTTP 400); UI warns before adding to cart.
- [x] **Low-stock alerts:** Triggers immediately at `currentStock <= reorderLevel` (`LOW_STOCK`) and `0` (`OUT_OF_STOCK`).
- [x] **Reports & Export:** Stock valuation + ledger reconciliation table exports to CSV and PDF.
- [x] **RBAC:** Enforced on Express middleware (`requireAuth`, `requireRole`) and reflected in UI navigation.

## 5. Known Limitations
- Local dev uses SQLite (`schema.prisma`) for zero-config setup; PostgreSQL (`schema.postgres.prisma`) is provided for cloud deployment.
- Barcode field supports manual/scanner text input; camera-based barcode scanning is not included in the MVP.
- Single-store scope (multi-warehouse transfers are out of scope for the 1-day MVP).

## 6. Screenshots Placeholders
- `[Screenshot 1: Login & Demo Role Quick-Fill]`
- `[Screenshot 2: Dashboard KPIs & Recharts]`
- `[Screenshot 3: Products & Low-Stock Alerts]`
- `[Screenshot 4: Sales POS & Stock Validation]`
- `[Screenshot 5: Reports CSV/PDF & AI Helper]`
