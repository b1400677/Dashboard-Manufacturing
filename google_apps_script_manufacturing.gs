/**
 * ============================================================
 *  PMI · MANUFACTURING OEE DASHBOARD – Apps Script Web API
 * ============================================================
 *
 *  SHEETS MONG ĐỢI (đúng 6 sheet):
 *   1. dim_lines
 *   2. dim_products
 *   3. fact_daily_production
 *   4. fact_downtime_agg
 *   5. fact_defects_agg
 *   6. summary_by_line
 *
 *  Xem README_MANUFACTURING.md
 *  ============================================================
 */

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const payload = {
      dim_lines:            readSheet(ss, 'dim_lines'),
      dim_products:         readSheet(ss, 'dim_products'),
      fact_daily_production:readSheet(ss, 'fact_daily_production'),
      fact_downtime_agg:    readSheet(ss, 'fact_downtime_agg'),
      fact_defects_agg:     readSheet(ss, 'fact_defects_agg'),
      summary_by_line:      readSheet(ss, 'summary_by_line'),
      meta: {
        source: 'google_sheets_live',
        spreadsheet_name: ss.getName(),
        company: 'Phú Mỹ Industries',
        last_updated: new Date().toISOString(),
        total_records: 0
      }
    };

    payload.meta.total_records = payload.fact_daily_production.length;

    // Auto-compute OEE = Availability × Performance × Quality
    payload.fact_daily_production.forEach(r => {
      const avail = Number(r.availability_pct || 0) / 100;
      const perf = Number(r.performance_pct || 0) / 100;
      const qual = Number(r.quality_pct || 0) / 100;
      const oee = avail * perf * qual * 100;
      if (!isNaN(oee)) r.oee_pct = Math.round(oee * 100) / 100;

      // Auto-derive month from date
      if (r.date && typeof r.date === 'string' && r.date.length >= 7) {
        r.month = r.date.substring(0, 7);
      }
    });

    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      error: true, message: err.message, stack: err.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function readSheet(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy sheet: "' + sheetName + '"');
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) v = Utilities.formatDate(v, 'UTC', 'yyyy-MM-dd');
      if (v === null || v === undefined) v = '';
      obj[key] = v;
    });
    return obj;
  });
}

function testReadData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ['dim_lines', 'dim_products', 'fact_daily_production', 'fact_downtime_agg', 'fact_defects_agg', 'summary_by_line'];
  sheets.forEach(name => {
    try {
      const data = readSheet(ss, name);
      Logger.log('✓ ' + name + ': ' + data.length + ' rows');
    } catch (err) { Logger.log('✗ ' + name + ': ' + err.message); }
  });
}

function computeOEEMetrics() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const prod = readSheet(ss, 'fact_daily_production');
  const avg = (arr, key) => arr.length ? arr.reduce((s,r) => s + Number(r[key] || 0), 0) / arr.length : 0;

  Logger.log('=== OEE METRICS ===');
  Logger.log('Records: ' + prod.length);
  Logger.log('Avg Availability: ' + avg(prod, 'availability_pct').toFixed(1) + '%');
  Logger.log('Avg Performance: ' + avg(prod, 'performance_pct').toFixed(1) + '%');
  Logger.log('Avg Quality: ' + avg(prod, 'quality_pct').toFixed(1) + '%');
  Logger.log('Avg OEE: ' + avg(prod, 'oee_pct').toFixed(1) + '%');
  Logger.log('Benchmark: World-class 85% · Typical 60%');
}

/**
 * Flag lines below target OEE - focus of Kaizen improvement
 */
function auditUnderperformingLines() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const summary = readSheet(ss, 'summary_by_line');
  Logger.log('=== LINES BELOW TARGET OEE ===');
  summary
    .filter(r => Number(r.oee_vs_target_pct) < 0)
    .sort((a,b) => Number(a.oee_vs_target_pct) - Number(b.oee_vs_target_pct))
    .forEach(r => {
      Logger.log(r.line_name + ' · OEE ' + Number(r.actual_oee_pct).toFixed(1) + '% vs target ' + r.target_oee_pct + '% (gap ' + Number(r.oee_vs_target_pct).toFixed(1) + '%) · A=' + Number(r.availability_pct).toFixed(0) + '% P=' + Number(r.performance_pct).toFixed(0) + '% Q=' + Number(r.quality_pct).toFixed(0) + '%');
    });
}
