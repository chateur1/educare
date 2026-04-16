import { useState }            from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from 'recharts'
import { useAuth }             from '@/context/AuthContext'
import { screeningService }    from '@/services/screening.service'
import { generateDemoHistory } from '@/lib/scoring'
import RiskBadge               from '@/components/results/RiskBadge'

const RISK_PIE = ['#22C55E','#F59E0B','#EF4444']

export default function TeacherDashboard() {
  const { user }        = useAuth()
  const real            = screeningService.getHistoryLocal()
  const [demo, setDemo] = useState(!real.length)
  const history         = demo ? generateDemoHistory(14) : real

  const total    = history.length
  const highRisk = history.filter(h => h.adhd?.level==='high' || h.dyslexia?.level==='high').length
  const modRisk  = history.filter(h => h.adhd?.level==='moderate').length
  const avgScore = total ? Math.round(history.reduce((s,h)=>s+(h.score??0),0)/total) : 0

  const riskPie = [
    { name:'Faible',  value: history.filter(h=>h.adhd?.level==='low').length      },
    { name:'Modéré',  value: history.filter(h=>h.adhd?.level==='moderate').length },
    { name:'Élevé',   value: history.filter(h=>h.adhd?.level==='high').length     },
  ]

  const trend = history.slice(0,10).reverse().map((h,i) => ({
    name: `S${i+1}`, score: h.score??0,
  }))

  const radarData = [
    { subject:'Impulsivité', value: Math.round(history.reduce((s,h) => {
        const fa = h.adhd?.breakdown?.gonogo?.false_alarms??0
        return s + (fa>3?80:fa>1?40:10)
      },0) / Math.max(total,1)) },
    { subject:'Mémoire',     value: Math.round(history.reduce((s,h) => {
        const ms = h.adhd?.breakdown?.memory?.max_sequence??4
        return s + (ms<3?80:ms<5?40:10)
      },0) / Math.max(total,1)) },
    { subject:'Flexibilité', value: Math.round(history.reduce((s,h) => {
        const sw = h.adhd?.breakdown?.taskswitch?.task_switch_accuracy??1
        return s + (sw<0.6?80:sw<0.8?40:10)
      },0) / Math.max(total,1)) },
    { subject:'Lecture',     value: Math.round(history.reduce((s,h) =>
        s + (h.dyslexia?.score??0)*100, 0) / Math.max(total,1)) },
  ]

  const highRiskKids = history.filter(
    h => h.adhd?.level==='high' || h.dyslexia?.level==='high'
  ).slice(0,6)

  return (
    <div className="animate-fade-in">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="text-gray-500 mt-1">{user?.name} · {new Date().toLocaleDateString('fr-FR')}</p>
        </div>

      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label:'Séances',       val:total,    cls:'text-blue-700'   },
          { label:'Risque élevé',  val:highRisk, cls:'text-red-600'    },
          { label:'Risque modéré', val:modRisk,  cls:'text-yellow-600' },
          { label:'Score moyen',   val:avgScore, cls:'text-green-700'  },
        ].map(c=>(
          <div key={c.label} className="card p-4 text-center">
            <div className={`font-extrabold text-3xl ${c.cls}`}
                 style={{fontFamily:"'Baloo 2',cursive"}}>{c.val}</div>
            <div className="text-xs text-gray-400 mt-0.5">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card md:col-span-2">
          <h2 className="section-title mb-4">Scores récents</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={trend} margin={{top:0,right:0,left:-20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFF6FF"/>
              <XAxis dataKey="name" tick={{fontSize:11}}/>
              <YAxis tick={{fontSize:11}}/>
              <Tooltip/>
              <Bar dataKey="score" fill="#2563EB" radius={[4,4,0,0]} name="Score"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h2 className="section-title mb-4">Risque TDAH</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={riskPie} cx="50%" cy="50%" outerRadius={65}
                   dataKey="value"
                   label={({name,value})=>value>0?`${name}: ${value}`:''}
                   labelLine={false}>
                {riskPie.map((_,i)=><Cell key={i} fill={RISK_PIE[i]}/>)}
              </Pie>
              <Legend/><Tooltip/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="card">
          <h2 className="section-title mb-1">Profil moyen de la classe</h2>
          <p className="text-xs text-gray-400 mb-2">Score de risque moyen par domaine</p>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#BFDBFE"/>
              <PolarAngleAxis dataKey="subject" tick={{fontSize:11,fill:'#1D4ED8'}}/>
              <Radar name="Classe" dataKey="value"
                     stroke="#2563EB" fill="#2563EB" fillOpacity={0.2}/>
              <Tooltip formatter={v=>`${v}%`}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h2 className="section-title mb-3">Enfants à surveiller</h2>
          {highRiskKids.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">Aucun enfant à risque élevé</p>
          ) : highRiskKids.map((h,i)=>(
            <div key={i} className="flex items-center gap-3 py-2
                                    border-b border-gray-50 last:border-0">
              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center
                              justify-center text-sm font-bold text-red-600 shrink-0">
                {(h.childName?.[0]??'?').toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{h.childName}</p>
                <p className="text-xs text-gray-400">{h.grade??'—'}</p>
              </div>
              <RiskBadge level={h.adhd?.level} size="sm"/>
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden mb-4">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">Historique complet</h2>
          <span className="text-sm text-gray-400">{total} séances</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-50 text-blue-700 text-left">
                {['Enfant','Classe','Date','Score','TDAH','Dyslexie','Score'].map(h=>(
                  <th key={h} className="px-4 py-3 font-bold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((h,i)=>(
                <tr key={h.id??i}
                    className="border-t border-gray-50 hover:bg-blue-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-blue-900">{h.childName}</td>
                  <td className="px-4 py-3 text-gray-500">{h.grade??'—'}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(h.date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-4 py-3 font-bold text-blue-700">{h.score??0}</td>
                  <td className="px-4 py-3"><RiskBadge level={h.adhd?.level}     size="sm"/></td>
                  <td className="px-4 py-3"><RiskBadge level={h.dyslexia?.level} size="sm"/></td>
                  <td className="px-4 py-3">
                    {[1,2,3].map(s=>(
                      <span key={s}
                            className={`w-2 h-2 rounded-full inline-block mx-0.5 ${s<=(h.stars??0)?"bg-blue-500":"bg-gray-200"}`}/>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
