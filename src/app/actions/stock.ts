"use server";

import { revalidatePath } from "next/cache";
import { getSession, hasPermission } from "@/lib/auth";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import type { StockSubmission } from "@/types";

function stockBody(formData: FormData) {
  return {
    product_id: formData.get("product_id"),
    batch_no: formData.get("batch_no") || "",
    barcode: formData.get("barcode") || "",
    registration_no: formData.get("registration_no") || "",
    quantity: formData.get("quantity"),
    unit_price: formData.get("unit_price"),
    origin: formData.get("origin") || "IMPORTED",
    expiry_date: formData.get("expiry_date") || "",
    manufacture_date: formData.get("manufacture_date") || "",
    branch_no: formData.get("branch_no") || "",
  };
}

async function editorGuard() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, "editor")) {
    return "Эрх хүрэлцэхгүй байна";
  }
  return null;
}

export async function createStockAction(formData: FormData) {
  const denied = await editorGuard();
  if (denied) return { error: denied };

  try {
    await apiPost("/stock", stockBody(formData));
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Алдаа гарлаа" };
  }

  revalidatePath("/stock");
  return { ok: true };
}

export async function updateStockAction(id: number, formData: FormData) {
  const denied = await editorGuard();
  if (denied) return { error: denied };

  try {
    await apiPut(`/stock/${id}`, stockBody(formData));
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Алдаа гарлаа" };
  }

  revalidatePath("/stock");
  return { ok: true };
}

export async function deleteStockAction(id: number) {
  const denied = await editorGuard();
  if (denied) return { error: denied };

  try {
    await apiDelete(`/stock/${id}`);
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Алдаа гарлаа" };
  }

  revalidatePath("/stock");
  return { ok: true };
}

export async function sendStockAction() {
  const denied = await editorGuard();
  if (denied) return { error: denied };

  try {
    const data = await apiPost<{ submissions: StockSubmission[]; error?: string }>("/stock/send", {});
    revalidatePath("/stock");
    return { submissions: data.submissions };
  } catch (err: unknown) {
    revalidatePath("/stock");
    return { error: err instanceof Error ? err.message : "Алдаа гарлаа" };
  }
}

export async function refreshStockStatusAction(id: number) {
  const session = await getSession();
  if (!session) return { error: "Нэвтрэх шаардлагатай" };

  try {
    const data = await apiPost<{ submission: StockSubmission }>(`/stock/submissions/${id}/refresh`, {});
    revalidatePath("/stock");
    return { submission: data.submission };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Алдаа гарлаа" };
  }
}
