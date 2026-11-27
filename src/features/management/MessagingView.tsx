import { AlertTriangle, Inbox, MessageSquare, Plus, Send, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { DemoUser } from '../../types/auth'
import type { Commit, Workspace } from '../../types/workspace'
import { dateKey, formatDate } from '../../utils/date'
import { createId } from '../../utils/id'
export function MessagingView({ user, workspace, commit }: { user: DemoUser; workspace: Workspace; commit: Commit }) {
  const [composing, setComposing] = useState(false)
  const [urgentOnly, setUrgentOnly] = useState(false)
  const messages = workspace.notices.filter((notice) => !urgentOnly || notice.title.startsWith('[URGENTE]'))
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget); const subject = String(data.get('subject') ?? '').trim(); const body = String(data.get('body') ?? '').trim(); const audience = String(data.get('audience') ?? 'Coordinación')
    if (!subject || !body) return
    commit(`Envió mensaje a ${audience}: «${subject}»`, (current) => ({ ...current, notices: [{ id: createId(), title: subject, content: `${body}\n\nDestinatarios: ${audience}`, author: user.name, date: dateKey() }, ...current.notices] }))
    setComposing(false)
  }
  return <section><header className="p-section-heading"><div><h1>Mensajería</h1><p>Envía reportes y mensajes urgentes con persistencia en el historial de avisos.</p></div><div className="p-heading-actions"><button className={`p-button ${urgentOnly ? 'tone-soft-accent' : ''}`} onClick={() => setUrgentOnly(!urgentOnly)}><AlertTriangle size={16} /> Solo urgentes</button><button className="p-button p-button-primary" onClick={() => setComposing(!composing)}>{composing ? 'Cancelar' : 'Nuevo mensaje'} {composing ? <X size={16} /> : <Plus size={16} />}</button></div></header>
    {composing && <form className="p-card p-form" onSubmit={send}><h2>Redactar mensaje</h2><label>Asunto<input name="subject" required placeholder="[URGENTE] Reporte de asistencia" /></label><label>Destinatarios<select name="audience"><option>Coordinación</option><option>Todos los docentes</option><option>Administración</option><option>Comunidad completa</option></select></label><label>Mensaje<textarea name="body" required rows={5} placeholder="Escribe el reporte o la instrucción urgente…" /></label><button className="p-button p-button-primary"><Send size={16} /> Enviar y dejar registro</button></form>}
    <div className="p-card p-notices">{messages.length ? messages.map((notice) => <article key={notice.id}><span className={`p-kind-icon ${notice.title.startsWith('[URGENTE]') ? 'p-gold' : 'p-teal'}`}>{notice.title.startsWith('[URGENTE]') ? <AlertTriangle size={20} /> : <MessageSquare size={20} />}</span><div><h2>{notice.title}</h2><p className="p-long-text">{notice.content}</p><p className="p-meta"><Inbox size={14} /> {notice.author} · {formatDate(notice.date)}</p></div></article>) : <div className="p-empty"><MessageSquare size={25} /><p>No hay mensajes con este filtro.</p></div>}</div>
  </section>
}
