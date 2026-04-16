function riskLabel(l) { return { low:'Faible', moderate:'Modéré', high:'Élevé' }[l] ?? '—' }
function riskColor(l) { return { low:'#16a34a', moderate:'#d97706', high:'#dc2626' }[l] ?? '#2563eb' }
function bar(score=0, color) {
  const pct = Math.round(score*100)
  return `<div style="margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px">
      <span></span><span style="font-weight:700;color:${color}">${pct}%</span>
    </div>
    <div style="height:10px;background:#e5e7eb;border-radius:5px;overflow:hidden">
      <div style="height:100%;width:${pct}%;background:${color};border-radius:5px"></div>
    </div>
  </div>`
}

export function exportReportPDF({ result, childName, childGrade, date }) {
  if (!result) return
  const { adhd, dyslexia, score=0, stars=0, medicalConfirmation } = result
  const b   = adhd?.breakdown ?? {}
  const starsHtml = [1,2,3].map(i =>
    `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${i<=stars?'#2563eb':'#e5e7eb'};margin:0 2px"></span>`
  ).join('')

  const confHtml = medicalConfirmation
    ? `<div style="margin-top:16px;padding:12px 16px;border-radius:10px;
        background:${medicalConfirmation.confirmed?'#f0fdf4':'#fef2f2'};
        border:2px solid ${medicalConfirmation.confirmed?'#16a34a':'#dc2626'}">
        <p style="font-weight:700;color:${medicalConfirmation.confirmed?'#15803d':'#b91c1c'}">
          ${medicalConfirmation.confirmed?'TDAH CONFIRME':'NON CONFIRME'} — ${medicalConfirmation.doctor??''}
        </p>
        ${medicalConfirmation.notes?`<p style="font-size:13px;margin-top:6px">${medicalConfirmation.notes}</p>`:''}
      </div>` : ''

  const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"/>
<title>Rapport Educare — ${childName}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',Arial,sans-serif;color:#1e3a8a;background:white;padding:40px;max-width:700px;margin:0 auto}
  h1{font-size:28px;font-weight:800;color:#1e3a8a;margin-bottom:4px}
  h2{font-size:18px;font-weight:700;margin-bottom:12px}
  .header{display:flex;align-items:center;gap:16px;margin-bottom:32px;border-bottom:3px solid #2563eb;padding-bottom:16px}
  .logo{font-size:48px}
  .card{background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:20px;border:1px solid #e2e8f0}
  .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f1f5f9}
  .row:last-child{border-bottom:none}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700;color:white}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px}
  .stat{background:#eff6ff;border-radius:10px;padding:14px 18px;text-align:center}
  .stat-val{font-size:32px;font-weight:800;color:#1d4ed8}
  .stat-lbl{font-size:12px;color:#6b7280;margin-top:2px}
  .disclaimer{font-size:11px;color:#9ca3af;margin-top:32px;text-align:center;border-top:1px solid #f3f4f6;padding-top:16px}
  @media print{body{padding:20px}@page{margin:15mm}}
</style></head>
<body>
<div class="header">
  <div class="logo"></div>
  <div>
    <h1>Rapport Educare</h1>
    <p style="color:#6b7280;font-size:14px">
      ${childName}${childGrade?' · '+childGrade:''} · ${date?new Date(date).toLocaleDateString('fr-FR'):new Date().toLocaleDateString('fr-FR')}
    </p>
  </div>
</div>

<div class="grid2">
  <div class="stat"><div class="stat-val">${score}</div><div class="stat-lbl">Points gagnés</div></div>
  <div class="stat"><div class="stat-val">${starsHtml}</div><div class="stat-lbl">Étoiles</div></div>
</div>

<div class="card">
  <h2> TDAH
    <span class="badge" style="background:${riskColor(adhd?.level)};margin-left:8px">${riskLabel(adhd?.level)}</span>
  </h2>
  ${bar(adhd?.score??0, riskColor(adhd?.level))}
  ${b.gonogo?`
  <p style="font-weight:700;margin:12px 0 6px;font-size:14px"> Touche / Stop</p>
  <div class="row"><span>Fausses alarmes</span><span style="font-weight:700;color:${(b.gonogo.false_alarms??0)>3?'#dc2626':'#16a34a'}">${b.gonogo.false_alarms??0}</span></div>
  <div class="row"><span>Ratés</span><span style="font-weight:700;color:${(b.gonogo.misses??0)>3?'#dc2626':'#16a34a'}">${b.gonogo.misses??0}</span></div>
  <div class="row"><span>Temps réaction moy.</span><span style="font-weight:700">${b.gonogo.avg_rt_ms??0} ms</span></div>`:''}
  ${confHtml}
</div>

<div class="card">
  <h2> Dyslexie
    <span class="badge" style="background:${riskColor(dyslexia?.level)};margin-left:8px">${riskLabel(dyslexia?.level)}</span>
  </h2>
  ${bar(dyslexia?.score??0, riskColor(dyslexia?.level))}
  <p style="font-size:12px;color:#9ca3af;margin-top:8px">
    Basé sur le taux d'erreur, le temps moyen et les hésitations de la tâche de lecture.
  </p>
</div>

<div class="disclaimer">
  Rapport de depistage — pas un diagnostic médical.<br/>
  Tout résultat doit être confirmé par un professionnel de santé qualifié.<br/>
  Educare · Code2Cure × IEEE SIGHT Day Congress 4.0 · 2026
</div>
<script>window.onload=()=>window.print()</script>
</body></html>`

  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
  } else {
    // FIX: popup was blocked — fallback to blob download
    const blob = new Blob([html], { type: 'text/html' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `Educare_Rapport_${Date.now()}.html`
    a.click()
    URL.revokeObjectURL(url)
  }
}
