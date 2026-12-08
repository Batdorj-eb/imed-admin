"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, RefreshCw, Send, SquarePen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createStockAction,
  deleteStockAction,
  refreshStockStatusAction,
  sendStockAction,
  updateStockAction,
} from "@/app/actions/stock";
import type { Product, StockOrgType, StockOrigin, StockRow, StockSubmission } from "@/types";

const fieldClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Илгээж байна",
  RECEIVED: "Хүлээн авсан",
  PROCESSING: "Боловсруулж байна",
  PROCESSED: "Амжилттай",
  PARTIAL: "Зарим мөр алдаатай",
  FAILED: "Амжилтгүй",
};

interface StockManagerProps {
  rows: StockRow[];
  products: Product[];
  submissions: StockSubmission[];
  orgType: StockOrgType;
  pmdReady: boolean;
  canEdit: boolean;
}

function needsBranch(orgType: StockOrgType) {
  return orgType === "PHARMACY" || orgType === "FACTORY";
}

export default function StockManager({ rows, products, submissions, orgType, pmdReady, canEdit }: StockManagerProps) {
  const [editing, setEditing] = useState<StockRow | null>(null);
  const [origin, setOrigin] = useState<StockOrigin>("IMPORTED");
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);

  const showDates = origin === "DOMESTIC" || orgType === "FACTORY";
  const latest = submissions[0];

  const resetForm = () => {
    setEditing(null);
    setOrigin("IMPORTED");
    setFormKey((key) => key + 1);
  };

  const startEdit = (row: StockRow) => {
    setEditing(row);
    setOrigin(row.origin);
    setFormKey((key) => key + 1);
  };

  const onSubmit = async (formData: FormData) => {
    setSaving(true);
    const result = editing ? await updateStockAction(editing.id, formData) : await createStockAction(formData);
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(editing ? "Үлдэгдэл шинэчлэгдлээ" : "Үлдэгдэл нэмэгдлээ");
    resetForm();
  };

  const onDelete = async () => {
    if (!deleteId) return;
    const id = deleteId;
    const result = await deleteStockAction(id);
    if (result?.error) toast.error(result.error);
    else {
      toast.success("Үлдэгдэл устгагдлаа");
      if (editing?.id === id) resetForm();
    }
    setDeleteId(null);
  };

  const onSend = async () => {
    setConfirmSend(false);
    setSending(true);
    const result = await sendStockAction();
    setSending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    const sent = result.submissions?.[0];
    toast.success(sent ? `${sent.row_total} мөр илгээгдлээ. Төлөв: ${STATUS_LABEL[sent.status] || sent.status}` : "Илгээгдлээ");
  };

  const onRefresh = async () => {
    if (!latest) return;
    setRefreshing(true);
    const result = await refreshStockStatusAction(latest.id);
    setRefreshing(false);
    if (result.error) toast.error(result.error);
    else if (result.submission) toast.success(STATUS_LABEL[result.submission.status] || result.submission.status);
  };

  return (
    <div className="space-y-6">
      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? "Үлдэгдэл засах" : "Үлдэгдэл нэмэх"}</CardTitle>
            <CardDescription>Каталогт байгаа бараагаа сонгоод үлдэгдлийг оруулна. Цувралын дугаар заавал биш.</CardDescription>
          </CardHeader>
          <CardContent>
            <form key={`${formKey}-${editing?.id ?? "new"}`} action={onSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                <Label htmlFor="product_id">Бараа</Label>
                <select
                  id="product_id"
                  name="product_id"
                  required
                  defaultValue={editing ? String(editing.product_id) : ""}
                  className={fieldClass}
                  disabled={products.length === 0}
                >
                  <option value="" disabled>
                    {products.length === 0 ? "Эхлээд бараа нэмнэ" : "Сонгох"}
                  </option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}{product.brand ? ` · ${product.brand}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="batch_no">Цувралын дугаар</Label>
                <Input id="batch_no" name="batch_no" defaultValue={editing?.batch_no ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantity">Үлдэгдэл</Label>
                <Input id="quantity" name="quantity" type="number" min="0" step="any" required defaultValue={editing?.quantity ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit_price">Үнэ</Label>
                <Input id="unit_price" name="unit_price" type="number" min="0" step="any" required defaultValue={editing?.unit_price ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="barcode">Бар код</Label>
                <Input id="barcode" name="barcode" required defaultValue={editing?.barcode ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="registration_no">Бүртгэлийн дугаар</Label>
                <Input id="registration_no" name="registration_no" required defaultValue={editing?.registration_no ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="origin">Гарал үүсэл</Label>
                <select
                  id="origin"
                  name="origin"
                  className={fieldClass}
                  value={origin}
                  onChange={(event) => setOrigin(event.target.value as StockOrigin)}
                >
                  <option value="IMPORTED">Импорт</option>
                  <option value="DOMESTIC">Дотоод</option>
                </select>
              </div>

              {needsBranch(orgType) && (
                <div className="space-y-2">
                  <Label htmlFor="branch_no">Салбарын дугаар</Label>
                  <Input id="branch_no" name="branch_no" required defaultValue={editing?.branch_no ?? ""} />
                </div>
              )}

              {showDates && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="manufacture_date">Үйлдвэрлэсэн огноо</Label>
                    <Input id="manufacture_date" name="manufacture_date" type="date" required defaultValue={editing?.manufacture_date ?? ""} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expiry_date">Дуусах хугацаа</Label>
                    <Input id="expiry_date" name="expiry_date" type="date" required defaultValue={editing?.expiry_date ?? ""} />
                  </div>
                </>
              )}

              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
                <Button type="submit" disabled={saving || products.length === 0}>
                  {saving && <Loader2 className="size-4 animate-spin" />}
                  {editing ? "Хадгалах" : "Нэмэх"}
                </Button>
                {editing && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Болих
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">№</TableHead>
              <TableHead>Бараа</TableHead>
              <TableHead>Цуврал</TableHead>
              <TableHead className="text-right">Үлдэгдэл</TableHead>
              <TableHead className="text-right">Үнэ</TableHead>
              <TableHead>Бар код</TableHead>
              <TableHead>Бүртгэл</TableHead>
              <TableHead>Гарал</TableHead>
              {canEdit && <TableHead className="text-right">Үйлдэл</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 9 : 8} className="h-24 text-center text-muted-foreground">
                  Үлдэгдэл бүртгэгдээгүй байна.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => (
                <TableRow key={row.id}>
                  <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                  <TableCell>
                    <p className="font-medium text-sm">{row.product_name}</p>
                    {row.brand && <p className="text-xs text-muted-foreground">{row.brand}</p>}
                  </TableCell>
                  <TableCell className="text-sm">{row.batch_no || "—"}</TableCell>
                  <TableCell className="text-right text-sm">{row.quantity}</TableCell>
                  <TableCell className="text-right text-sm">{row.unit_price}</TableCell>
                  <TableCell className="text-sm">{row.barcode}</TableCell>
                  <TableCell className="text-sm">{row.registration_no}</TableCell>
                  <TableCell className="text-sm">{row.origin === "DOMESTIC" ? "Дотоод" : "Импорт"}</TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="size-8" aria-label="Засах" onClick={() => startEdit(row)}>
                          <SquarePen className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8 text-destructive" aria-label="Устгах" onClick={() => setDeleteId(row.id)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Цахим санд илгээх</CardTitle>
          <CardDescription>
            Өнөөдрийн бүх мөрийг нэг удаа илгээнэ. 0 үлдэгдэлтэй мөрийг үлдээнэ, эс тэгвээс өмнөх үлдэгдэл хэвээр үлдэнэ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!pmdReady && (
            <p className="text-sm text-muted-foreground">
              Илгээхийн тулд сервер дээр PMD_API_KEY болон PMD_ORG_REG_NO тохируулна.
            </p>
          )}
          {latest && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={latest.status === "FAILED" || latest.status === "PARTIAL" ? "destructive" : "secondary"}>
                {STATUS_LABEL[latest.status] || latest.status}
              </Badge>
              <span>{latest.balance_date}</span>
              <span className="text-muted-foreground">{latest.row_total} мөр</span>
              {latest.remote_batch_id && <span className="text-muted-foreground">№ {latest.remote_batch_id}</span>}
              {latest.message && <span className="text-muted-foreground">{latest.message}</span>}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <Button onClick={() => setConfirmSend(true)} disabled={sending || rows.length === 0 || !pmdReady}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Илгээх
              </Button>
            )}
            {latest?.remote_batch_id && (
              <Button variant="outline" onClick={onRefresh} disabled={refreshing || !pmdReady}>
                {refreshing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                Төлөв шалгах
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmSend} onOpenChange={setConfirmSend}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Үлдэгдэл илгээх үү?</AlertDialogTitle>
            <AlertDialogDescription>
              {rows.length} мөрийг өнөөдрийн байдлаар цахим санд илгээнэ.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Болих</AlertDialogCancel>
            <AlertDialogAction onClick={onSend}>Илгээх</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Үлдэгдэл устгах уу?</AlertDialogTitle>
            <AlertDialogDescription>Энэ цувралын мөр жагсаалтаас хасагдана.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Болих</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Устгах</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
