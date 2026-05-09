import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Lamina, Capture, Detection } from '../api/client';

const GENUS_COLORS: Record<string, string> = {
  aedes: '#e53e3e', culex: '#3182ce', anopheles: '#d69e2e', culiseta: '#805ad5',
};
const GENUS_LABELS: Record<string, string> = {
  aedes: 'Aedes', culex: 'Culex', anopheles: 'Anopheles', culiseta: 'Culiseta',
};

function fmtDate(ts: string) {
  return new Date(ts).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' });
}
function fmtFull(ts: string) {
  const d = new Date(ts);
  return d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
}

function buildStats(captures: Capture[]) {
  const bySpecies: Record<string, number> = {};
  const byGenus:   Record<string, number> = {};
  for (const cap of captures) {
    for (const d of (cap.detections ?? []) as Detection[]) {
      const sp = d.species || 'desconocida';
      bySpecies[sp]          = (bySpecies[sp] ?? 0) + 1;
      byGenus[sp.split('_')[0]] = (byGenus[sp.split('_')[0]] ?? 0) + 1;
    }
  }
  const total = Object.values(bySpecies).reduce((a, b) => a + b, 0);
  return { bySpecies, byGenus, total };
}

export async function generateAndSharePDF(lamina: Lamina, captures: Capture[]) {
  const stats    = buildStats(captures);
  const fill     = parseFloat(String(lamina.fill_percent ?? 0)).toFixed(1);
  const firstCap = captures.length ? captures[captures.length - 1] : null;
  const lastCap  = captures.length ? captures[0] : null;

  // ── Tabla de especies ──────────────────────────────────────────────────────
  const speciesRows = Object.entries(stats.bySpecies)
    .sort((a, b) => b[1] - a[1])
    .map(([sp, n]) => {
      const genus = sp.split('_')[0];
      const color = GENUS_COLORS[genus] ?? '#718096';
      const pct   = stats.total > 0 ? ((n / stats.total) * 100).toFixed(1) : '0.0';
      return `
        <tr>
          <td style="padding:7px 10px; border-bottom:1px solid #f0f4f8;">
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:6px;vertical-align:middle;"></span>
            <span style="text-transform:capitalize">${sp.replace(/_/g, ' ')}</span>
          </td>
          <td style="padding:7px 10px; border-bottom:1px solid #f0f4f8; text-align:center; font-weight:600; color:${color}">${n}</td>
          <td style="padding:7px 10px; border-bottom:1px solid #f0f4f8; text-align:center; color:#718096">${pct}%</td>
        </tr>`;
    }).join('');

  // ── Resumen por género ─────────────────────────────────────────────────────
  const genusRows = Object.entries(stats.byGenus)
    .sort((a, b) => b[1] - a[1])
    .map(([genus, n]) => {
      const color = GENUS_COLORS[genus] ?? '#718096';
      const label = GENUS_LABELS[genus] ?? genus;
      const pct   = stats.total > 0 ? ((n / stats.total) * 100).toFixed(1) : '0.0';
      const bar   = stats.total > 0 ? (n / stats.total) * 100 : 0;
      return `
        <tr>
          <td style="padding:8px 10px; border-bottom:1px solid #f0f4f8; font-weight:600; color:${color}">${label}</td>
          <td style="padding:8px 10px; border-bottom:1px solid #f0f4f8;">
            <div style="background:#e2e8f0;border-radius:4px;height:8px;overflow:hidden">
              <div style="background:${color};width:${bar}%;height:100%;border-radius:4px"></div>
            </div>
          </td>
          <td style="padding:8px 10px; border-bottom:1px solid #f0f4f8; text-align:center; font-weight:700">${n}</td>
          <td style="padding:8px 10px; border-bottom:1px solid #f0f4f8; text-align:center; color:#718096">${pct}%</td>
        </tr>`;
    }).join('');

  // ── Historial de capturas ──────────────────────────────────────────────────
  const captureRows = captures.map((cap, i) => {
    const bg = i % 2 === 0 ? '#ffffff' : '#f7fafc';
    return `
      <tr style="background:${bg}">
        <td style="padding:6px 10px; font-size:12px">${fmtFull(cap.timestamp)}</td>
        <td style="padding:6px 10px; font-size:12px; text-align:center; font-weight:600; color:#2d6a4f">${cap.new_count ?? 0}</td>
        <td style="padding:6px 10px; font-size:12px; text-align:center">${(cap.detections ?? []).length}</td>
      </tr>`;
  }).join('');

  // ── Barra de llenado ──────────────────────────────────────────────────────
  const fillNum  = parseFloat(fill);
  const fillColor = fillNum >= 70 ? '#e53e3e' : '#52b788';

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a202c; font-size: 13px; padding: 32px 40px; }
  h1   { color: #2d6a4f; font-size: 22px; margin-bottom: 2px; }
  h2   { color: #2d6a4f; font-size: 14px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; margin: 24px 0 10px; text-transform: uppercase; letter-spacing: 0.05em; }
  .meta { color: #718096; font-size: 11px; margin-top: 4px; }
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
  .stat { background: #f7fafc; border-radius: 8px; padding: 12px; text-align: center; }
  .stat .val { font-size: 26px; font-weight: 700; color: #2d6a4f; }
  .stat .val.danger { color: #e53e3e; }
  .stat .lbl { font-size: 10px; color: #718096; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.05em; }
  .fill-bar { height: 8px; background: #e2e8f0; border-radius: 4px; margin-top: 12px; overflow: hidden; }
  .fill-inner { height: 100%; border-radius: 4px; }
  .alert { background: #fff5f5; border: 1px solid #fed7d7; border-radius: 6px; padding: 8px 12px; color: #c53030; font-size: 12px; margin-top: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #2d6a4f; color: white; padding: 8px 10px; font-size: 11px; text-align: left; text-transform: uppercase; letter-spacing: 0.05em; }
  .footer { margin-top: 40px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #a0aec0; display: flex; justify-content: space-between; }
</style>
</head>
<body>

  <h1>MosquitoTrack — Reporte de Lámina</h1>
  <div class="meta">
    Lámina: <strong>${lamina.lamina_id}</strong>
    ${lamina.nombre ? `&nbsp;·&nbsp; ${lamina.nombre}` : ''}
    &nbsp;·&nbsp; Generado: ${fmtFull(new Date().toISOString())}
  </div>
  ${firstCap && lastCap ? `<div class="meta" style="margin-top:2px">Período: ${fmtDate(firstCap.timestamp)} — ${fmtDate(lastCap.timestamp)}</div>` : ''}

  <h2>Resumen</h2>
  <div class="stats-grid">
    <div class="stat"><div class="val">${captures.length}</div><div class="lbl">Capturas</div></div>
    <div class="stat"><div class="val ${fillNum >= 70 ? 'danger' : ''}">${fill}%</div><div class="lbl">Llenado</div></div>
    <div class="stat"><div class="val">${Object.keys(stats.bySpecies).length}</div><div class="lbl">Especies</div></div>
  </div>
  <div class="fill-bar"><div class="fill-inner" style="width:${Math.min(fillNum,100)}%;background:${fillColor}"></div></div>
  ${fillNum >= 70 ? '<div class="alert">⚠️ Lámina llena — se recomienda cambiarla</div>' : ''}

  ${stats.total > 0 ? `
  <h2>Distribución por género</h2>
  <table>
    <thead><tr><th>Género</th><th>Proporción</th><th>Conteo</th><th>%</th></tr></thead>
    <tbody>${genusRows}</tbody>
  </table>

  <h2>Distribución por especie</h2>
  <table>
    <thead><tr><th>Especie</th><th style="text-align:center">Conteo</th><th style="text-align:center">%</th></tr></thead>
    <tbody>${speciesRows}</tbody>
  </table>` : ''}

  ${captures.length > 0 ? `
  <h2>Historial de capturas (${captures.length})</h2>
  <table>
    <thead><tr><th>Fecha y hora</th><th style="text-align:center">Nuevos</th><th style="text-align:center">Total detectados</th></tr></thead>
    <tbody>${captureRows}</tbody>
  </table>` : ''}

  <div class="footer">
    <span>MosquitoTrack · Sistema de monitoreo de mosquitos</span>
    <span>Tesis: Dayanna · ${new Date().getFullYear()}</span>
  </div>

</body>
</html>`;

  const { uri } = await Print.printToFileAsync({ html, base64: false });
  await Sharing.shareAsync(uri, {
    mimeType:    'application/pdf',
    dialogTitle: `Reporte ${lamina.lamina_id}`,
    UTI:         'com.adobe.pdf',
  });
}
