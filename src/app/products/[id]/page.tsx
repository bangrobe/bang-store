"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatVND, formatDateVN, formatDateTimeVN } from "@/lib/utils";
import { createClient } from "@/lib/supabase";

type SalesLine = {
  id: string;
  qty: number;
  unit_price: number;
  line_total: number;
  orders: {
    id: string;
    order_number: number;
    order_time: string;
    payment_method: "cash" | "transfer" | "both";
    total: number;
    actual_total: number | null;
  };
};

const paymentLabel = (method: string) =>
  method === "cash" ? "Tiền mặt" : method === "transfer" ? "Chuyển khoản" : "Cả hai";

const paymentVariant = (method: string) =>
  method === "cash" ? ("default" as const) : method === "transfer" ? ("success" as const) : ("accent" as const);

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = React.use(params);
  const [product, setProduct] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [sales, setSales] = React.useState<SalesLine[]>([]);
  const [salesLoading, setSalesLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [productRes, salesRes] = await Promise.all([
        supabase
          .from("products")
          .select("*, suppliers(name)")
          .eq("id", id)
          .single(),
        (supabase as any)
          .from("order_lines")
          .select(
            "id, qty, unit_price, line_total, orders!inner(id, order_number, order_time, payment_method, total, actual_total)"
          )
          .eq("product_id", id)
          .order("order_time", { referencedTable: "orders", ascending: false })
          .limit(500),
      ]);
      if (productRes.error) {
        console.error("fetch product detail:", productRes.error);
      }
      if (salesRes.error) {
        console.error("fetch product sales:", salesRes.error);
      }
      setProduct(productRes.data);
      setSales((salesRes.data as SalesLine[]) || []);
      setLoading(false);
      setSalesLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-sm text-slate-400">Đang tải...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Không tìm thấy sản phẩm</h1>
        <p className="text-sm text-slate-500">ID: {id}</p>
        <Button onClick={() => router.back()}>Quay lại</Button>
      </div>
    );
  }

  const images: { url: string; alt: string }[] = Array.isArray(product.images)
    ? product.images
    : typeof product.images === "string"
    ? JSON.parse(product.images)
    : [];

  const soldQty = sales.reduce((sum, l) => sum + Number(l.qty || 0), 0);
  const soldRevenue = sales.reduce((sum, l) => sum + Number(l.line_total || 0), 0);
  const soldProfit = sales.reduce(
    (sum, l) => sum + (Number(l.unit_price) - Number(product.price_in)) * Number(l.qty),
    0
  );
  const soldOrderCount = new Set(sales.map((l) => l.orders?.id)).size;
  const lastSoldAt = sales[0]?.orders?.order_time;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.back()}>
          ← Quay lại
        </Button>
        <h1 className="text-2xl font-bold text-slate-900">Chi tiết sản phẩm</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Images */}
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3">
            {images.map((img: any, i: number) => (
              <img
                key={i}
                src={img.url}
                alt={img.alt}
                className="w-full rounded-xl border border-slate-100 object-cover"
                style={{ aspectRatio: "1/1" }}
              />
            ))}
            {images.length === 0 && (
              <p className="text-slate-400 text-center py-8">Không có ảnh</p>
            )}
          </div>
        </Card>

        {/* Info */}
        <Card className="p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            {product.name}
          </h2>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">SKU</p>
              <p className="font-medium tabular-nums">{product.sku}</p>
            </div>
            <div>
              <p className="text-slate-500">Mã vạch</p>
              <p className="font-medium tabular-nums">{product.barcode}</p>
            </div>
            <div>
              <p className="text-slate-500">Danh mục</p>
              <p>{product.category}</p>
            </div>
            <div>
              <p className="text-slate-500">Thương hiệu</p>
              <p>{product.brand}</p>
            </div>
            <div>
              <p className="text-slate-500">Nhà cung cấp</p>
              <p>{product.suppliers?.name || "—"}</p>
            </div>
            <div>
              <p className="text-slate-500">Màu sắc</p>
              <p>{product.color || "—"}</p>
            </div>
            <div>
              <p className="text-slate-500">Ngày nhập</p>
              <p>{formatDateVN(product.date_import)}</p>
            </div>
            <div>
              <p className="text-slate-500">Giá nhập</p>
              <p className="font-medium tabular-nums">{formatVND(product.price_in, { unit: false })}</p>
            </div>
            <div>
              <p className="text-slate-500">Giá bán</p>
              <p className="font-medium tabular-nums text-indigo-600">
                {formatVND(product.price_out, { unit: false })}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Tồn kho</p>
              <Badge variant={product.stock_qty < product.min_stock ? "critical" : "success"}>
                {product.stock_qty}
              </Badge>
            </div>
            <div>
              <p className="text-slate-500">Tồn kho tối thiểu</p>
              <p>{product.min_stock}</p>
            </div>
            <div>
              <p className="text-slate-500">VAT</p>
              <Badge variant={product.vat ? "accent" : "default"}>
                  {product.vat ? "Nhập có VAT" : "Không VAT"}
                </Badge>
            </div>
            <div>
              <p className="text-slate-500">Trạng thái</p>
              <Badge variant={product.status === "active" ? "success" : "default"}>
                {product.status === "active" ? "Hoạt động" : "Ngừng bán"}
              </Badge>
            </div>
          </div>

          {product.compatible_devices && product.compatible_devices.length > 0 && (
            <div>
              <p className="text-slate-500 text-sm">Thiết bị tương thích</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {product.compatible_devices.map((d: string) => (
                  <Badge key={d} variant="accent">
                    {d}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {product.note && (
            <div>
              <p className="text-slate-500 text-sm">Ghi chú</p>
              <p className="text-sm">{product.note}</p>
            </div>
          )}
        </Card>
      </div>

      {/* Sales history */}
      <Card className="overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-700">Lịch sử bán hàng</h2>
          {lastSoldAt && (
            <span className="text-xs text-slate-400">
              Lần bán gần nhất: {formatDateTimeVN(lastSoldAt)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100 border-b border-slate-100">
          {[
            { label: "Đã bán", value: `${soldQty} sản phẩm` },
            { label: "Doanh thu", value: formatVND(soldRevenue) },
            { label: "Lợi nhuận (ước tính)", value: formatVND(soldProfit) },
            { label: "Số đơn", value: soldOrderCount.toString() },
          ].map((stat) => (
            <div key={stat.label} className="bg-white p-4">
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 font-medium text-slate-500">Thời gian</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Mã đơn</th>
                <th className="text-right px-4 py-3 font-medium text-slate-500">SL</th>
                <th className="text-right px-4 py-3 font-medium text-slate-500">Đơn giá</th>
                <th className="text-right px-4 py-3 font-medium text-slate-500">Thành tiền</th>
                <th className="text-center px-4 py-3 font-medium text-slate-500">Thanh toán</th>
              </tr>
            </thead>
            <tbody>
              {salesLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                    Đang tải...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                    Sản phẩm này chưa có đơn hàng nào.
                  </td>
                </tr>
              ) : (
                sales.map((line) => (
                  <tr
                    key={line.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {formatDateTimeVN(line.orders.order_time)}
                    </td>
                    <td className="px-4 py-3 font-medium text-indigo-600 tabular-nums">
                      #ORD-{String(line.orders.order_number).padStart(4, "0")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{line.qty}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {formatVND(Number(line.unit_price), { unit: false })}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                      {formatVND(Number(line.line_total), { unit: false })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={paymentVariant(line.orders.payment_method)}>
                        {paymentLabel(line.orders.payment_method)}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-xs text-slate-400 border-t border-slate-100">
          Lợi nhuận ước tính theo giá nhập hiện tại của sản phẩm.
        </p>
      </Card>
    </div>
  );
}
