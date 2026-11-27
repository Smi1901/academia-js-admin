import { BookOpen, Check, Clock3, KeyRound, Plus, Search, Trash2, UserCheck, UsersRound, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import type { DemoUser } from '../../types/auth'
import { courseCategories, type AccessRequest, type Commit, type Course, type CourseCategoryId, type Workspace } from '../../types/workspace'
import { createId } from '../../utils/id'
import { dateKey, formatDate } from '../../utils/date'
import { initials } from '../../utils/text'
interface ManageViewProps { user: DemoUser; workspace: Workspace; commit: Commit }
type ManagementTab = 'courses' | 'students' | 'periods' | 'requests'
const tabs = [
  { value: 'courses', label: 'Cursos', icon: <BookOpen size={16} /> },
  { value: 'students', label: 'Estudiantes por bloque', icon: <UsersRound size={16} /> },
  { value: 'periods', label: 'Periodos', icon: <Clock3 size={16} /> },
  { value: 'requests', label: 'Solicitudes', icon: <UserCheck size={16} /> },
] as const
export function ManageView({ user, workspace, commit }: ManageViewProps) {
  const [tab, setTab] = useState<ManagementTab>('courses')
  const [editing, setEditing] = useState<string>()
  const [query, setQuery] = useState('')
  const [block, setBlock] = useState('Todos')
  const [addingPeriod, setAddingPeriod] = useState(false)
  const isAdmin = user.role === 'admin'
  const course = workspace.courses.find((item) => item.id === editing)
  const requests = workspace.accessRequests ?? []
  const periods = workspace.periods ?? []
  const blocks = ['Todos', ...new Set(workspace.students.map((student) => student.group))]
  const matches = (value: string) => value.toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es'))
  const courses = workspace.courses.filter((item) => (isAdmin || item.teacher === user.name) && matches(`${item.name} ${item.group} ${item.period ?? ''}`))
  const students = workspace.students.filter((item) => (block === 'Todos' || item.group === block) && matches(`${item.name} ${item.group}`))
  function createOrUpdateCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim(); const group = String(data.get('group') ?? '').trim(); const description = String(data.get('description') ?? '').trim()
    if (!name || !group || !description) return
    const next: Course = { id: course?.id ?? createId(), category: String(data.get('category') ?? 'frameworks') as CourseCategoryId, teacher: course?.teacher ?? (isAdmin ? 'Mateo Salazar' : user.name), color: course?.color ?? 'teal', name, group, description, period: String(data.get('period') ?? '2026-II'), startDate: String(data.get('startDate') ?? dateKey()), endDate: String(data.get('endDate') ?? dateKey()) }
    commit(`${course ? 'Actualizó' : 'Creó'} el curso «${name}»`, (current) => ({ ...current, courses: course ? current.courses.map((item) => item.id === next.id ? next : item) : [...current.courses, next] }))
    setEditing(undefined)
  }
  function deleteCourse(item: Course) {
    if (!window.confirm(`¿Eliminar «${item.name}» del catálogo?`)) return
    commit(`Eliminó el curso «${item.name}»`, (current) => ({ ...current, courses: current.courses.filter((courseItem) => courseItem.id !== item.id), activities: current.activities.filter((activity) => activity.courseId !== item.id) }))
  }
  function createPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget); const name = String(data.get('name') ?? '').trim(); const startDate = String(data.get('startDate') ?? ''); const endDate = String(data.get('endDate') ?? '')
    if (!name || !startDate || !endDate) return
    commit(`Creó el periodo «${name}»`, (current) => ({ ...current, periods: [{ id: createId(), name, startDate, endDate, status: 'active' }, ...(current.periods ?? [])] }))
    setAddingPeriod(false)
  }
  function updateRequest(request: AccessRequest, status: AccessRequest['status']) {
    commit(`${status === 'approved' ? 'Aprobó' : 'Rechazó'} la solicitud de ${request.name}`, (current) => ({ ...current, accessRequests: (current.accessRequests ?? []).map((item) => item.id === request.id ? { ...item, status, credentialsIssued: status === 'approved' } : item), students: status === 'approved' && request.requestedRole === 'student' ? [...current.students, { id: createId(), name: request.name, group: request.group }] : current.students }))
  }
  return <section>
    <header className="p-section-heading"><div><h1>{isAdmin ? 'Centro de administración' : 'Gestión de cursos'}</h1><p>Controla catálogo, periodos, bloques académicos y acceso institucional desde un solo lugar.</p></div><span className="p-badge tone-soft-accent">{requests.filter((r) => r.status === 'pending').length} solicitudes pendientes</span></header>
    {isAdmin && <SegmentedControl className="p-tabs" label="Módulos de administración" options={tabs} value={tab} onChange={(value) => { setTab(value); setEditing(undefined); setQuery('') }} />}
    <div className="p-manage-bar"><label className="p-search"><Search size={16} /><span className="p-sr-only">Buscar</span><input type="search" placeholder="Buscar por nombre, curso o bloque" value={query} onChange={(event) => setQuery(event.target.value)} /></label>{tab === 'courses' && <button className="p-button p-button-primary" onClick={() => setEditing(editing ? undefined : 'new')}>{editing ? 'Cancelar' : 'Crear curso'} {!editing && <Plus size={16} />}</button>}{tab === 'periods' && <button className="p-button p-button-primary" onClick={() => setAddingPeriod(!addingPeriod)}>{addingPeriod ? 'Cancelar' : 'Nuevo periodo'} <Plus size={16} /></button>}</div>
    {tab === 'courses' && editing && <form className="p-card p-form" key={editing} onSubmit={createOrUpdateCourse}><h2>{course ? 'Modificar curso y fechas' : 'Crear curso'}</h2><label>Nombre<input required name="name" defaultValue={course?.name} /></label><div className="p-form-row"><label>Categoría<select name="category" defaultValue={course?.category ?? 'frameworks'}>{courseCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}</select></label><label>Bloque<input required name="group" defaultValue={course?.group ?? 'Ing. de Sistemas · Ciclo III'} /></label></div><div className="p-form-row"><label>Inicio<input type="date" name="startDate" defaultValue={course?.startDate ?? dateKey()} /></label><label>Cierre<input type="date" name="endDate" defaultValue={course?.endDate ?? dateKey()} /></label></div><label>Periodo<input name="period" defaultValue={course?.period ?? '2026-II'} /></label><label>Descripción<textarea required name="description" rows={3} defaultValue={course?.description} /></label><button type="submit" className="p-button p-button-primary">Guardar curso</button></form>}
    {tab === 'students' && <div className="p-filter-row"><label className="p-heading-control">Bloque<select value={block} onChange={(event) => setBlock(event.target.value)}>{blocks.map((item) => <option key={item}>{item}</option>)}</select></label><span className="p-badge">{students.length} estudiantes</span></div>}
    {tab === 'periods' && addingPeriod && <form className="p-card p-form" onSubmit={createPeriod}><h2>Crear periodo académico</h2><label>Nombre<input name="name" required placeholder="Periodo académico 2027-I" /></label><div className="p-form-row"><label>Inicio<input type="date" name="startDate" required defaultValue={dateKey()} /></label><label>Cierre<input type="date" name="endDate" required defaultValue={dateKey()} /></label></div><button className="p-button p-button-primary">Guardar periodo</button></form>}
    {tab === 'requests' && <div className="p-card p-roster">{requests.map((request) => <div className="p-person" key={request.id}><span className="p-avatar">{initials(request.name)}</span><div className="p-list-copy"><strong>{request.name} <span className="p-badge">{request.roleLabel}</span></strong><small>{request.email} · {request.group} · {formatDate(request.requestedAt)}</small></div>{request.status === 'pending' ? <><button className="p-button p-button-primary p-button-short" onClick={() => updateRequest(request, 'approved')}><Check size={14} /> Aprobar y entregar credenciales</button><button className="p-button p-button-short tone-danger" onClick={() => updateRequest(request, 'rejected')}><X size={14} /></button></> : <span className="p-badge tone-soft-accent">{request.status === 'approved' ? <><KeyRound size={13} /> Credenciales entregadas</> : 'Rechazada'}</span>}</div>)}{!requests.length && <div className="p-empty"><UserCheck size={24} /><p>No hay solicitudes registradas.</p></div>}</div>}
    {tab === 'periods' && <div className="p-card p-roster">{periods.map((period) => <div className="p-person" key={period.id}><span className="p-kind-icon p-teal"><Clock3 size={19} /></span><div className="p-list-copy"><strong>{period.name}</strong><small>{formatDate(period.startDate)} → {formatDate(period.endDate)}</small></div><span className="p-badge tone-soft-accent">{period.status === 'active' ? 'Activo' : 'Cerrado'}</span><button className="p-button p-button-short" disabled={period.status === 'closed'} onClick={() => commit(`Cerró el periodo «${period.name}»`, (current) => ({ ...current, periods: (current.periods ?? []).map((item) => item.id === period.id ? { ...item, status: 'closed' } : item) }))}>Cerrar</button></div>)}</div>}
    {tab === 'courses' && <div className="p-card p-roster">{courses.map((item) => <div className="p-person" key={item.id}><span className="p-kind-icon p-teal"><BookOpen size={19} /></span><div className="p-list-copy"><strong>{item.name} <span className="p-badge tone-soft-accent">{item.period ?? 'Sin periodo'}</span></strong><small>{item.group} · {item.teacher} · {item.startDate ? `${formatDate(item.startDate)} → ${formatDate(item.endDate ?? item.startDate)}` : 'Fechas por definir'}</small></div><button className="p-button p-button-short" onClick={() => setEditing(item.id)}>Editar</button><button className="p-button p-button-short tone-danger" aria-label={`Eliminar ${item.name}`} onClick={() => deleteCourse(item)}><Trash2 size={15} /></button></div>)}{!courses.length && <div className="p-empty"><BookOpen size={24} /><p>No encontramos resultados.</p></div>}</div>}
    {tab === 'students' && <div className="p-card p-roster">{students.map((item) => <div className="p-person" key={item.id}><span className="p-avatar">{initials(item.name)}</span><div className="p-list-copy"><strong>{item.name}</strong><small>{item.group}</small></div><span className="p-badge">Bloque asignado</span></div>)}{!students.length && <div className="p-empty"><UsersRound size={24} /><p>No encontramos estudiantes.</p></div>}</div>}
  </section>
}
