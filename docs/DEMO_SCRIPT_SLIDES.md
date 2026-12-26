# 5-Slide Presentation Outline & 5-Minute Demo Script

## Slide Outline (Max 5 Slides)
1. **Title & Problem:** *StockFlow — Shop Stock & Inventory Management.* Retailers lose money from late stockout detection and untraceable manual edits.
2. **Users & Role-Based Workflow:** Admin, Storekeeper, Purchase Staff, Cashier — end-to-end flow from Purchase → Sale → Alert → Report.
3. **Live Demo Highlights:** Dashboard KPIs, transactional stock ledger, negative-stock blocking, CSV/PDF reports, and mobile responsiveness.
4. **AI Inventory Helper:** Grounded in live DB stock & 7-day sales velocity; Gemini API + deterministic rule-based fallback.
5. **Architecture, Security & Next Steps:** React + Express + Prisma/PostgreSQL, JWT + bcrypt + RBAC, transactional reconciliation; future: camera barcode scan & multi-branch support.

---

## 5-Minute Demo Script

### 0:00 – 0:30 | Problem & Users (30s)
- "Retailers often discover stockouts only when a customer asks for an item, and spreadsheets don't show *who* changed stock or *why*."
- "We built **StockFlow** for 4 shop roles: Admin, Storekeeper, Purchase Staff, and Cashier."

### 0:30 – 3:30 | Full End-to-End Workflow (3 min)
1. **Login:** Show `/login` with one-click demo role selector; log in as **Admin**.
2. **Create Product:** Go to **Products** → add a new item (e.g., `BEV-209`, reorder level `10`, opening stock `5`). Show it appears as **LOW STOCK**.
3. **Receive Purchase:** Go to **Purchases** → create/receive a PO for `+20` units → stock jumps to `25`, status becomes **OK**.
4. **Record Sale & Negative Stock Guard:** Go to **Sales / POS** → try selling `100` units → show the clear server/UI block preventing negative stock. Then sell `18` units → stock drops to `7`.
5. **Low-Stock Alert:** Open **Low-Stock Alerts** → `BEV-209` immediately appears with suggested reorder quantity.
6. **Movements & Reports:** Open **Movements** (show `OPENING +5`, `PURCHASE +20`, `SALE -18` and **100% Ledger Reconciled** badge), then **Reports** → export **CSV** and **PDF**.

### 3:30 – 4:15 | AI Helper, Dashboard & Mobile (45s)
- Open **AI Helper** → ask *"Which products are low on stock?"* and *"Suggest reorder quantities"* — highlight the live DB context and rule-based/Gemini mode badge.
- Open **Dashboard** and resize browser to **375px mobile width** → show responsive drawer + bottom nav + Recharts.

### 4:15 – 5:00 | Architecture, Security & Next Steps (45s)
- Summarize: React + Tailwind + Recharts → Express + Zod + JWT/bcrypt/RBAC → Prisma transactional ledger.
- Next steps: Deploy on Render + Vercel, add camera barcode scanning and supplier email notifications.
