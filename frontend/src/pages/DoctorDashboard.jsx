import { useState }            from 'react'
import { useAuth }             from '@/context/AuthContext'
import { screeningService }    from '@/services/screening.service'
import { addNotification }     from '@/lib/notifications'
import RiskBadge               from '@/components/results/RiskBadge'

export default function DoctorDashboard() {
  const { user }     = useAuth()
  const [history, setHistory] = useState(() => screeningService.getHistoryLocal())
  const [selected, setSelected] = useState(null)
  const [notes,    setNotes]    = useState('')

  const pending = history.filter(
    h => h.adhd?.level === 'high' && !h.medicalConfirmation
  )
  const reviewed = history.filter(h => h.medicalConfirmation)

  function handleDecision(record, confirmed) {
    const conf = {
      confirmed,
      notes:      notes.trim(),
      reviewedAt: new Date().toISOString(),
      doctor:     user?.name ?? 'Dr.',
    }

    // Persist to localStorage
    const updated = history.map(h =>
      h.id === record.id ? { ...h, medicalConfirmation: conf } : h
    )
    setHistory(updated)
    try { localStorage.setItem('educare_history', JSON.stringify(updated)) } catch {}

    // Also update last result if it matches
    const last = localStorage.getItem('educare_last_result')
    if (last) {
      let r
      try { r = JSON.parse(last) } catch { r = null }
      if (r && r.id === record.id) {
        try {
          localStorage.setItem('educare_last_result',
            JSON.stringify({ ...r, medicalConfirmation: conf }))
        } catch {}
      }
    }

    // Fire notification
    addNotification({
      type:  'confirmation',
      title: `${confirmed ? 'TDAH confirmé' : 'TDAH non confirmé'} — ${record.childName}`,
      body:  confirmed
        ? 'Programme TDAH activé. Intervention en cours.'
        : `Non confirmé par ${conf.doctor}.`,
      level: confirmed ? 'warn' : 'info',
    })

    setSelected(null)
    setNotes('')
  }

  return (
    <div className="max-w-xl mx-auto animate-fade-in">
      <h1 className="page-title mb-2">Portail médecin</h1>
      <p className="text-gray-500 mb-6">
        {user?.name} · {new Date().toLocaleDateString('fr-FR')}
      </p>

      {/* Pending */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="section-title">En attente de confirmation</h2>
          {pending.length > 0 && (
            <span className="bg-red-100 text-red-700 text-xs font-bold
                             px-2.5 py-1 rounded-full">
              {pending.length}
            </span>
          )}
        </div>

        {pending.length === 0 ? (
          <div className="card text-center py-10">
            
            <p className="text-gray-500">Aucune confirmation en attente.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map(record => (
              <div key={record.id}
                   className="card border-2 border-yellow-200">

                {/* Header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100
                                  flex items-center justify-center
                                  font-bold text-blue-700 shrink-0">
                    {(record.childName?.[0] ?? '?').toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-blue-900">{record.childName}</p>
                    <p className="text-xs text-gray-400">
                      {record.grade} · {new Date(record.date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <RiskBadge level={record.adhd?.level}     size="sm"/>
                    <RiskBadge level={record.dyslexia?.level} size="sm"/>
                  </div>
                </div>

                {/* Behavioral data */}
                <div className="bg-gray-50 rounded-xl p-3 mb-3 text-sm space-y-1">
                  {[
                    ['Score TDAH',     `${Math.round((record.adhd?.score??0)*100)}%`],
                    ['Score Dyslexie', `${Math.round((record.dyslexia?.score??0)*100)}%`],
                    ['Fausses alarmes', record.adhd?.breakdown?.gonogo?.false_alarms ?? '—'],
                    ['Temps réaction',  `${record.adhd?.breakdown?.gonogo?.avg_rt_ms ?? '—'} ms`],
                    ['Séquence mémoire',record.adhd?.breakdown?.memory?.max_sequence ?? '—'],
                    ['Flexibilité',     `${Math.round((record.adhd?.breakdown?.taskswitch?.task_switch_accuracy??1)*100)}%`],
                  ].map(([lbl, val]) => (
                    <div key={lbl} className="flex justify-between">
                      <span className="text-gray-500">{lbl}</span>
                      <span className="font-bold">{val}</span>
                    </div>
                  ))}
                </div>

                {/* Decision UI */}
                {selected?.id === record.id ? (
                  <div className="animate-slide-up">
                    <textarea
                      className="w-full border-2 border-gray-200 rounded-xl p-3
                                 text-sm resize-none focus:outline-none
                                 focus:border-blue-400 mb-3"
                      rows={3}
                      placeholder="Notes cliniques (optionnel)…"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDecision(record, true)}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white
                                   font-bold rounded-xl py-2.5 text-sm transition-colors
                                   active:scale-95">
                        Confirmer TDAH
                      </button>
                      <button
                        onClick={() => handleDecision(record, false)}
                        className="flex-1 bg-red-500 hover:bg-red-600 text-white
                                   font-bold rounded-xl py-2.5 text-sm transition-colors
                                   active:scale-95">
                        Infirmer
                      </button>
                      <button
                        onClick={() => { setSelected(null); setNotes('') }}
                        className="px-3 bg-gray-100 text-gray-600 font-bold
                                   rounded-xl text-sm hover:bg-gray-200">
                        ×
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setSelected(record)}
                    className="w-full bg-yellow-100 hover:bg-yellow-200 text-yellow-800
                               font-bold rounded-xl py-2.5 text-sm transition-colors
                               active:scale-95">
                    Examiner et décider
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reviewed */}
      {reviewed.length > 0 && (
        <div>
          <h2 className="section-title mb-3">Dossiers examinés</h2>
          <div className="space-y-3">
            {reviewed.map(record => {
              const conf = record.medicalConfirmation
              return (
                <div key={record.id}
                     className={`card border-2 ${
                       conf.confirmed
                         ? 'border-green-200 bg-green-50'
                         : 'border-red-100 bg-red-50'
                     }`}>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold ${
                        conf.confirmed ? 'text-green-800' : 'text-red-700'
                      }`}>
                        {record.childName} —{' '}
                        TDAH {conf.confirmed ? 'CONFIRMÉ' : 'INFIRMÉ'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {conf.doctor} ·{' '}
                        {new Date(conf.reviewedAt).toLocaleString('fr-FR')}
                      </p>
                      {conf.notes && (
                        <p className="text-sm text-gray-600 mt-1 italic">
                          "{conf.notes}"
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      <RiskBadge level={record.adhd?.level} size="sm"/>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {history.length === 0 && (
        <div className="card text-center py-12">
          
          <p className="text-gray-500">
            Aucune séance enregistrée.
            <br/>Lancez une séance depuis le compte enfant.
          </p>
        </div>
      )}
    </div>
  )
}
