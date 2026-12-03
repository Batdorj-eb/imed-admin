import { getSession, hasPermission } from "@/lib/auth";
import { apiGet } from "@/lib/api";
import StockManager from "@/components/stock/StockManager";
import type { Product, StockOrgType, StockRow, StockSubmission } from "@/types";

export default async function StockPage() {
  const session = await getSession();
  const canEdit = session ? hasPermission(session.role, "editor") : false;

  let rows: StockRow[] = [];
  let submissions: StockSubmission[] = [];
  let products: Product[] = [];
  let orgType: StockOrgType = "SUPPLIER";
  let pmdReady = false;
  let loadError = "";

  try {
    const [stock, catalog] = await Promise.all([
      apiGet<{
        rows: StockRow[];
        submissions: StockSubmission[];
        orgType: StockOrgType;
        pmdReady: boolean;
      }>("/stock"),
      apiGet<{ products: Product[] }>("/products"),
    ]);
    rows = stock.rows;
    submissions = stock.submissions;
    orgType = stock.orgType;
    pmdReady = stock.pmdReady;
    products = catalog.products;
  } catch (err: unknown) {
    loadError = err instanceof Error ? err.message : "Үлдэгдэл ачааллахад алдаа гарлаа";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Үлдэгдэл</h1>
        <p className="text-muted-foreground">
          Барааны цуврал, үлдэгдэл, үнийг бүртгээд цахим санд илгээнэ ({rows.length} мөр)
        </p>
      </div>

      {loadError ? (
        <p className="text-sm text-destructive">{loadError}</p>
      ) : (
        <StockManager
          rows={rows}
          products={products}
          submissions={submissions}
          orgType={orgType}
          pmdReady={pmdReady}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}
