-- 20260814120000_order_lines_stock_trigger.sql
-- Fix lỗi "đơn đã tạo, SP đã bán nhưng stock không trừ" (phát hiện 14/08/2026)
-- NGUYÊN NHÂN: pos/page.tsx handleCheckout chỉ INSERT order_lines + inventory_log,
-- không UPDATE products.stock_qty → mọi đơn tạo qua app đều không trừ stock.
-- FIX: DB trigger AFTER INSERT ON order_lines trừ stock tự động (single mutation point,
-- bao phủ cả app lẫn ghi SQL thủ công).

CREATE OR REPLACE FUNCTION public.fn_order_line_stock()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.products
  SET stock_qty = stock_qty - NEW.qty
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_order_lines_stock ON public.order_lines;
CREATE TRIGGER trg_order_lines_stock
AFTER INSERT ON public.order_lines
FOR EACH ROW EXECUTE FUNCTION public.fn_order_line_stock();

-- Ghi chú: trừ thẳng (không GREATEST 0) để bán quá tồn hiện số âm, không giấu lỗi.
-- Lưu ý: trigger này KHÔNG hoàn tác khi xóa order (app xóa order không xóa order_lines ngay;
-- inventory_log/order_lines có thể được xóa riêng) — khi cần hoàn đơn/trả hàng phải tự
-- UPDATE stock_qty + qty thủ công hoặc mở rộng trigger sau này.
