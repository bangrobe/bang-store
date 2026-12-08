-- 20260828000000_add_bpower_bp269.sql
-- Thêm cáp BPOWER BP269 từ ảnh hộp (đọc 2 mặt), theo chỉ thị Boss.
-- Ghi trực tiếp khi có service-role key (vượt RLS) hoặc chạy qua `supabase db push`.
-- Các giá trị có comment [ASSUME] là em suy ra từ ảnh / chưa rõ, Boss sửa trước khi apply.

-- 1) Nhà cung cấp TSG SG (chưa có trong bảng suppliers -> tạo mới)
INSERT INTO public.suppliers (id, name, phone, note) VALUES
  ('6144876d-0001-4000-a000-000000000006', 'TSG SG', '', 'Nhà cung cấp phụ kiện (SG). [ASSUME] tên đầy đủ/chưa rõ, Boss bổ sung.')
ON CONFLICT (id) DO NOTHING;

-- 2) Sản phẩm cáp BPOWER BP269
INSERT INTO public.products (
  id, name, category, sku, barcode, brand, compatible_devices, color,
  images, date_import, price_in, price_out, stock_qty, min_stock,
  status, vat, note, supplier_id
) VALUES (
  '6144876d-0003-4000-a000-000000000021',
  'Cáp BPOWER BP269 USB-C to USB-C 60W',
  'Cáp',
  'CBL-BP269-001',
  '893026900001',   -- [ASSUME] barcode không đọc rõ từ ảnh, Boss thay số thật
  'BPOWER',
  ARRAY['Universal USB-C'],
  'Xám',            -- [ASSUME] màu kim loại xám, box không ghi rõ
  '[]'::jsonb,
  CURRENT_DATE,
  39000,            -- 39K giá nhập
  80000,            -- 80K giá bán
  4,                -- tồn kho
  0,                -- [ASSUME] min_stock mặc định, Boss đặt ngưỡng nếu cần
  'active',
  true,             -- có VAT
  'BPOWER BP269 Metal Cable USB-C to USB-C 60W. Truyền 480Mbps, PD 60W (chip nhận diện), cáp bện bền 10000+ lần gập, bảo hành 12 tháng. NSX: Shenzhen Xiaodoumi (TQ). Phân phối VN: Huy Khang Electronics (Hà Nội). NCC: TSG SG.',
  '6144876d-0001-4000-a000-000000000006'
)
ON CONFLICT (sku) DO NOTHING;
