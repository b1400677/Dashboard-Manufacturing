# 🏭 PMI · Manufacturing OEE Dashboard

Bộ công cụ phân tích hiệu quả sản xuất theo chuẩn **OEE (Overall Equipment Effectiveness)** cho công ty giả lập **Phú Mỹ Industries (PMI)** — Electronics Manufacturing.

> ⚠️ **Dữ liệu giả lập**. Công ty fictional. Cấu trúc schema áp dụng được cho bất kỳ nhà máy nào có MES (Manufacturing Execution System).

---

## 📦 Files

| File | Vai trò |
|------|---------|
| `dashboard_manufacturing.html` | Dashboard với OEE hero + 4 mini KPI + 6 charts + line scorecard |
| `google_apps_script_manufacturing.gs` | API đọc từ Google Sheets |
| `manufacturing_data.xlsx` | 6 sheets star schema |
| `README_MANUFACTURING.md` | File này |

---

## 🏢 Phú Mỹ Industries (PMI)

| Thông tin | Giá trị |
|-----------|---------|
| Ngành | Electronics Manufacturing (PCB Assembly + Plastic Injection) |
| Factories | 2 (KCN Phú Mỹ + KCN Amata) |
| **Production lines** | **8** (SMT, Injection, Final Assembly) |
| **Avg OEE** | **69.9%** (Typical zone) |
| **Availability** | **85.3%** |
| **Performance** | **85.8%** |
| **Quality** | **95.5%** |
| Total output | 3.42M units good |
| Defect PPM | 43,672 (Acceptable) |

---

## 🎯 OEE — Metric Signature của Manufacturing

**OEE (Overall Equipment Effectiveness)** = Chỉ số tổng hợp đo lường hiệu quả thiết bị sản xuất. Đây là **"king metric"** của ngành Manufacturing.

### Công thức

```
OEE = Availability × Performance × Quality
```

| Thành phần | Định nghĩa | Loss type |
|-----------|-----------|-----------|
| **Availability** | Run Time / Planned Production Time | Mất thời gian do dừng máy (breakdown, changeover, thiếu NVL) |
| **Performance** | (Ideal Cycle × Total Output) / Run Time | Mất tốc độ (chạy chậm, stoppages ngắn) |
| **Quality** | Good Count / Total Count | Mất chất lượng (defect, rework) |

### Benchmarks (theo Lean Manufacturing)

| OEE | Đánh giá |
|-----|----------|
| **≥ 85%** | **World-class** (nhà máy Nhật Bản, Toyota) |
| 75-85% | Good |
| 60-75% | **Typical** (PMI hiện tại) |
| < 60% | Needs improvement |

---

## 🗄️ Database Schema (Star Schema · 6 sheets)

```
dim_lines (8 lines: SMT A/B/C/D + Injection 1/2 + Assembly 1/2)
dim_products (12 products: PCB boards, plastic housings, finished units)
                 ↓
fact_daily_production (3,062 rows) ← main fact
  - date × line × shift × product
  - planned_minutes, downtime_minutes, good_units, defect_units
  - availability_pct, performance_pct, quality_pct
  - oee_pct (auto-computed from A×P×Q)
  - revenue_vnd
                 ↓
fact_downtime_agg (1,113 rows)
  - month × line × downtime_category
  - duration_minutes, events count
  - downtime_type: Planned / Unplanned
                 ↓
fact_defects_agg (1,050 rows)
  - month × line × defect_category
  - total_defect_units
                 ↓
summary_by_line (7 rows) — pre-aggregated per line
```

### Downtime Categories (điển hình manufacturing VN)
1. **Changeover / Setup** (Planned) — thay khuôn, setup dây chuyền
2. **Planned Maintenance** (Planned) — bảo trì định kỳ PM
3. **Breakdown** (Unplanned) — hỏng máy
4. **Material shortage** (Unplanned) — hết NVL, chờ nhập kho
5. **Quality hold** (Unplanned) — dừng để check QC
6. **Labor shortage** (Unplanned) — thiếu nhân sự ca
7. **Utility failure** (Unplanned) — mất điện, mất khí nén

### Defect Categories (theo line type)
- **PCB Assembly**: Solder bridge, Cold joint, Component misalignment, ICT failure...
- **Plastic Injection**: Surface defect, Bavia, Dimensional error, Warping...
- **Final Assembly**: Assembly error, Function test fail, Cosmetic defect...

---

## 🚀 Cách dùng

**Option 1 (standalone)**: Mở `dashboard_manufacturing.html` → chạy ngay.

**Option 2 (Google Sheets sync)**:
1. Upload `manufacturing_data.xlsx` → Google Sheets → Save as Google Sheets
2. Extensions → Apps Script → paste `google_apps_script_manufacturing.gs`
3. Deploy → Web app → Access "Anyone"
4. Dán URL vào dashboard

### 🌟 Apps Script đặc biệt
- **Auto-compute OEE** = Availability × Performance × Quality (khi user update A/P/Q)
- **Auto-derive month** từ date
- Hàm `auditUnderperformingLines()` — flag lines dưới target OEE kèm breakdown A/P/Q → xác định root cause
- Hàm `computeOEEMetrics()` — quick OEE check

---

## 📊 Dashboard — đặc trưng Manufacturing

### 🎯 OEE Hero Section (lớn nhất, ngay đầu dashboard)
- **OEE giá trị lớn (72px font)** ở center
- **3 pillars xung quanh**: Availability · Performance · Quality
- **Formula hiển thị**: `OEE = Availability × Performance × Quality`
- **Status badge**: ✓ WORLD-CLASS / ○ GOOD / ⚠ TYPICAL / ✗ NEEDS IMPROVEMENT

### 4 Mini KPIs
1. Tổng sản lượng good (Yield %)
2. Defect PPM (Parts Per Million)
3. Downtime hours (với % planned time)
4. Doanh thu sản xuất

### 6 Charts

1. **Xu hướng OEE theo tháng** — 4 lines: A, P, Q, OEE + target line 85%
2. **OEE theo line** (horizontal bar + target line) — màu đỏ/vàng/xanh theo variance
3. **Downtime Pareto** (bar + cumulative line) — 80/20 rule, thấy 2-3 categories gây 80% downtime
4. **Defect Pareto** (bar + cumulative line) — 2-3 defect types gây hầu hết lỗi
5. **Output trend** (stacked bar: Good + Defect) — production volume theo tháng
6. **Planned vs Unplanned downtime** — planned ok, unplanned là vấn đề cần giải quyết

### 📋 Line Performance Scorecard
Table với tất cả metrics per line:
- OEE (color-coded theo zone)
- vs Target với variance badge
- Availability / Performance / Quality với progress bars
- Output good, Defect PPM

### Filters
Production line · Product category · Period (Toàn bộ / YTD 2025 / 2024 / 6 tháng / 3 tháng)

---

## 🎯 Use cases thực tế cho nhà máy

### 1. Daily Shop Floor Meeting
- Xem OEE hôm qua → compare với target → discuss lý do drop
- Downtime Pareto → focus top 2 categories để action
- Defect Pareto → check quality dashboard immediately

### 2. Weekly Production Review
- Trend chart OEE — xu hướng cải thiện hay xấu đi?
- Line nào dưới target → hỏi rep team
- Planned vs Unplanned: nếu unplanned tăng → maintenance issue

### 3. Monthly Kaizen Events
- `auditUnderperformingLines()` → target lines
- Nếu **Availability thấp** → Kaizen về changeover (SMED method)
- Nếu **Performance thấp** → Kaizen về speed/minor stoppages
- Nếu **Quality thấp** → 5 Whys, Fishbone diagram

### 4. Capacity Planning
- OEE × Theoretical capacity = Actual throughput
- Nếu cần tăng output 20%, option 1 (tăng OEE 65→78%) rẻ hơn option 2 (mua thêm máy)

### 5. Six Sigma / TPM Programs
- Defect PPM < 3,400 = Six Sigma 4-sigma level
- Defect PPM < 233 = 5-sigma level
- PMI hiện 43,672 PPM → 3-sigma (still room to improve)

---

## 📈 Benchmarks chuẩn Electronics Manufacturing

| Metric | World-class | Typical VN | PMI |
|--------|-------------|------------|-----|
| OEE | ≥85% | 55-70% | **69.9%** ✓ |
| Availability | ≥90% | 80-88% | **85.3%** ✓ |
| Performance | ≥95% | 85-92% | **85.8%** ✓ |
| Quality | ≥99.9% | 96-98% | **95.5%** ○ (cần cải thiện) |
| Unplanned Downtime | <5% | 8-15% | — |
| Defect PPM (PCB) | <1,000 | 5,000-30,000 | ~25,000 |

---

## ⚠️ Tích hợp thực tế với MES/SCADA

Với nhà máy thật, data flow:
1. **PLC/Sensor** → SCADA collect uptime, cycle time, output count
2. **MES system** (Siemens, Rockwell, PTC) aggregate theo shift/day
3. **QMS** (Quality Management) gửi defect data
4. Export to Google Sheets qua: OPC UA → Python scraper → Sheets, hoặc MES report → scheduled CSV export → Google Drive → Sheets
5. Dashboard đọc Sheets qua Apps Script

**Hoặc đơn giản hơn**: operator input OEE daily vào Google Sheets qua form → dashboard refresh.

---

**Tóm lại**: Dashboard Manufacturing với OEE làm metric trung tâm (hero section), 3 pillars A/P/Q, Pareto analysis cho downtime & defects (80/20 rule), Planned vs Unplanned downtime classification, Line scorecard với target comparison. Data theo benchmark manufacturing thật (Avail 85%, Perf 86%, Quality 96%, OEE 70% → "Typical zone"). Apps Script có audit function cho underperforming lines → directly actionable cho Kaizen team.
