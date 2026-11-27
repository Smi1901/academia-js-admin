import { CheckCircle2, Download, FileClock, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { completedLessonCount, courseLessons } from '../../services'
import type { Workspace } from '../../types/workspace'
import { downloadCsv } from '../../utils/csv'
import { formatDate } from '../../utils/date'
export function ReportsView({ workspace }: { workspace: Workspace }) {
  const [format, setFormat] = useState<'csv' | 'json'>('csv')
  const [includeAudit, setIncludeAudit] = useState(true)
  const [includeCourses, setIncludeCourses] = useState(true)
  const [includeStudents, setIncludeStudents] = useState(true)
  const enrollments = Object.values(workspace.progress).filter((entry) => entry.enrolled)
  const graded = workspace.submissions.filter((item) => typeof item.score === 'number')
  const average = graded.length ? graded.reduce((sum, item) => sum + (item.score ?? 0), 0) / graded.length : undefined
  const summaryRows: [string, string | number][] = [['Cursos disponibles', workspace.courses.length], ['Matrículas de la demo', enrollments.length], ['Estudiantes registrados', workspace.students.length], ['Certificados emitidos', enrollments.filter((entry) => entry.certifiedAt).length], ['Entregas sin calificar', workspace.submissions.filter((item) => item.score === undefined).length], ['Promedio sobre 20', average === undefined ? 'Sin notas' : average.toFixed(1)]]
  const exportReport = () => {
    const payload = { generado: new Date().toISOString(), resumen: Object.fromEntries(summaryRows), ...(includeCourses ? { cursos: workspace.courses } : {}), ...(includeStudents ? { estudiantes: workspace.students } : {}), ...(includeAudit ? { auditoria: workspace.audit } : {}) }
    if (format === 'json') {
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'junior-sparks-reporte.json'; anchor.click(); URL.revokeObjectURL(url); return
    }
    const rows: (string | number)[][] = [['Indicador', 'Valor'], ...summaryRows]
    if (includeCourses) rows.push([], ['CURSOS', '']); rows.push(...(includeCourses ? workspace.courses.map((course) => [course.name, `${course.group} · ${course.period ?? 'Sin periodo'}`]) : []))
    if (includeStudents) { rows.push([], ['ESTUDIANTES', '']); rows.push(...workspace.students.map((student) => [student.name, student.group])) }
    if (includeAudit) { rows.push([], ['AUDITORÍA', '']); rows.push(...workspace.audit.map((item) => [item.date, `${item.actor}: ${item.action}`])) }
    downloadCsv('junior-sparks-reporte.csv', rows)
  }
  const progress = useMemo(() => workspace.courses.map((course) => { const total = courseLessons(course.id).length; return { course, total, count: completedLessonCount(course.id, workspace.progress[course.id]) } }), [workspace])
  return <section>
    <header className="p-section-heading"><div><h1>Reportes</h1><p>Selecciona exactamente qué información exportar y en qué formato.</p></div><button className="p-button p-button-primary" onClick={exportReport}><Download size={17} /> Exportar {format.toUpperCase()}</button></header>
    <section className="p-card p-report p-export-controls"><div className="p-card-head"><h2><SlidersHorizontal size={17} /> Personalizar reporte</h2><span className="p-badge tone-soft-accent">{summaryRows.length} indicadores</span></div><div className="p-form-row"><label>Formato<select value={format} onChange={(event) => setFormat(event.target.value as 'csv' | 'json')}><option value="csv">CSV para hojas de cálculo</option><option value="json">JSON para integraciones</option></select></label><label className="p-check"><input type="checkbox" checked={includeCourses} onChange={(event) => setIncludeCourses(event.target.checked)} /> Incluir cursos</label><label className="p-check"><input type="checkbox" checked={includeStudents} onChange={(event) => setIncludeStudents(event.target.checked)} /> Incluir estudiantes</label><label className="p-check"><input type="checkbox" checked={includeAudit} onChange={(event) => setIncludeAudit(event.target.checked)} /> Incluir auditoría</label></div></section>
    <div className="p-dashboard-grid"><div className="p-card p-report"><h2>Resumen académico</h2><dl>{summaryRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div><div className="p-card p-report"><h2>Avance por curso</h2>{progress.map(({ course, total, count }) => <div key={course.id} className="p-report-progress"><span>{course.name}<strong>{count}/{total}</strong></span><progress aria-label={`Avance en ${course.name}`} max={total || 1} value={count} /></div>)}</div></div>
    <div className="p-card p-report p-audit"><div className="p-card-head"><h2>Historial de actividad</h2>{workspace.audit.length > 0 && <button className="p-button p-button-short" onClick={() => downloadCsv('junior-sparks-actividad.csv', [['Fecha', 'Cuenta', 'Acción'], ...workspace.audit.map((item) => [item.date, item.actor, item.action])])}><Download size={16} /> Exportar auditoría</button>}</div>{workspace.audit.length ? workspace.audit.slice(0, 24).map((item) => <div className="p-audit-row" key={item.id}><CheckCircle2 size={17} /><div className="p-list-copy"><strong>{item.action}</strong><small>{item.actor}</small></div><time dateTime={item.date}>{formatDate(item.date)}</time></div>) : <div className="p-empty"><FileClock size={25} /><p>Las acciones que realices quedarán registradas aquí.</p></div>}</div>
  </section>
}
