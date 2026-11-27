import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2, Users } from 'lucide-react'
import { LoadingMark } from '../../components/ui/LoadingMark'
import { createInitialCommunityState } from '../../data/communitySeed'
import { communityService } from '../../services'
import type { DemoUser } from '../../types/auth'
import type { CommunityMessage, CommunityState } from '../../types/community'
import type { Commit } from '../../types/workspace'
import { createId } from '../../utils/id'
import { useState as useLocalState, type FormEvent } from 'react'
import type { CommunitySectionId } from '../campus/navigation'
import { DiscoverCommunitiesSubmodule } from './DiscoverCommunitiesSubmodule'
import { MyCommunitiesSubmodule } from './MyCommunitiesSubmodule'
import '../../styles/community.css'

interface CommunityViewProps {
  user: DemoUser
  section: CommunitySectionId
  onNavigateSection: (next: CommunitySectionId) => void
  commit: Commit
  notify: (message: string) => void
}

const sectionMeta: Record<CommunitySectionId, { title: string; subtitle: string }> = {
  'community-discover': {
    title: 'Buscar comunidad',
    subtitle: 'Explora canales de ingeniería por especialidad y únete al chat de estudio en vivo.',
  },
  'community-mine': {
    title: 'Mi comunidad',
    subtitle: 'Conversa con compañeros y mentores en los grupos de chat donde ya participas.',
  },
}

export function CommunityView({ user, section, onNavigateSection, commit, notify }: CommunityViewProps) {
  const [state, setState] = useState<CommunityState>(createInitialCommunityState)
  const [loaded, setLoaded] = useState(false)
  const [sending, setSending] = useState(false)
  const [creatingGroup, setCreatingGroup] = useLocalState(false)
  const shouldPersistRef = useRef(false)

  useEffect(() => {
    let active = true
    communityService
      .load()
      .then((saved) => {
        if (!active) return
        shouldPersistRef.current = false
        setState(saved)
        setLoaded(true)
      })
      .catch(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!loaded || !shouldPersistRef.current) return
    void communityService.save(state)
  }, [state, loaded])

  function updateState(updater: (current: CommunityState) => CommunityState) {
    shouldPersistRef.current = true
    setState(updater)
  }

  function handleJoinGroup(groupId: string) {
    const target = state.groups.find((g) => g.id === groupId)
    if (!target || target.joined) return
    updateState((current) => ({
      ...current,
      activeGroupId: groupId,
      groups: current.groups.map((g) =>
        g.id === groupId ? { ...g, joined: true, memberCount: g.memberCount + 1 } : g,
      ),
    }))
    commit(`Se unió al grupo «${target.name}»`, (ws) => ws)
    notify(`Te uniste a «${target.name}». Ya puedes chatear en Mi comunidad.`)
  }

  function handleLeaveGroup(groupId: string) {
    const target = state.groups.find((g) => g.id === groupId)
    if (!target || !target.joined) return
    updateState((current) => {
      const nextGroups = current.groups.map((g) =>
        g.id === groupId ? { ...g, joined: false, memberCount: Math.max(1, g.memberCount - 1) } : g,
      )
      const fallbackActive = nextGroups.find((g) => g.joined)?.id ?? current.activeGroupId
      return {
        ...current,
        activeGroupId: current.activeGroupId === groupId ? fallbackActive : current.activeGroupId,
        groups: nextGroups,
      }
    })
    commit(`Salió del grupo «${target.name}»`, (ws) => ws)
    notify(`Saliste de «${target.name}».`)
  }

  function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const description = String(data.get('description') ?? '').trim()
    if (!name || !description) return
    updateState((current) => ({ ...current, groups: [...current.groups, { id: createId(), name, category: 'frameworks', categoryLabel: 'Frameworks y Arquitectura', description, tags: ['Nuevo'], memberCount: 0, onlineCount: 0, mentorName: user.name, pinnedNote: 'Grupo creado por administración', joined: true, messages: [] }] }))
    setCreatingGroup(false)
    notify(`Comunidad «${name}» creada y asignada a ${user.name}.`)
  }
  function deleteGroup(groupId: string) {
    const target = state.groups.find((group) => group.id === groupId)
    if (!target || !window.confirm(`¿Eliminar «${target.name}»?`)) return
    updateState((current) => ({ ...current, groups: current.groups.filter((group) => group.id !== groupId), activeGroupId: current.activeGroupId === groupId ? (current.groups.find((group) => group.id !== groupId)?.id ?? '') : current.activeGroupId }))
    notify(`Comunidad «${target.name}» eliminada.`)
  }

  function handleOpenChat(groupId: string) {
    updateState((current) => ({ ...current, activeGroupId: groupId }))
    onNavigateSection('community-mine')
  }

  async function handleSendMessage(groupId: string, text: string) {
    const target = state.groups.find((g) => g.id === groupId)
    if (!target) return
    const now = new Date()
    const sentAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const ownMsg: CommunityMessage = {
      id: createId(),
      author: user.name,
      authorRole: user.role === 'teacher' ? 'Docente' : 'Estudiante',
      initials: user.initials,
      text,
      sentAt,
      isOwn: true,
    }

    updateState((current) => ({
      ...current,
      groups: current.groups.map((g) => (g.id === groupId ? { ...g, messages: [...g.messages, ownMsg] } : g)),
    }))

    setSending(true)
    try {
      const autoReply = await communityService.buildAutoReply(target.name, target.mentorName, text)
      updateState((current) => ({
        ...current,
        groups: current.groups.map((g) =>
          g.id === groupId ? { ...g, messages: [...g.messages, autoReply] } : g,
        ),
      }))
    } finally {
      setSending(false)
    }
  }

  if (!loaded) {
    return (
      <div className="campus-loading">
        <LoadingMark label="Cargando comunidades" />
      </div>
    )
  }

  const joinedCount = state.groups.filter((g) => g.joined).length
  const meta = sectionMeta[section]

  return (
    <section className="comm-root" aria-labelledby="comm-page-heading">
      <header className="p-section-heading">
        <div>
          <h1 id="comm-page-heading">{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
        <div className="p-heading-actions">
          <span className="p-badge tone-soft-accent">
            <Users size={14} aria-hidden="true" /> {joinedCount} grupos unidos · {state.groups.length} totales
          </span>
        </div>
      </header>

      {user.role === 'admin' && <section className="p-card p-report p-community-admin">
        <div className="p-card-head"><div><h2>Administrar comunidades</h2><p className="p-meta">Crea espacios, asigna un mentor y retira grupos que ya no estén activos.</p></div><button className="p-button p-button-primary" onClick={() => setCreatingGroup(!creatingGroup)}>{creatingGroup ? 'Cancelar' : 'Nueva comunidad'} <Plus size={15} /></button></div>
        {creatingGroup && <form className="p-form" onSubmit={createGroup}><label>Nombre<input name="name" required placeholder="Club de análisis estadístico" /></label><label>Descripción<textarea name="description" required rows={2} /></label><button className="p-button p-button-primary">Crear y asignar</button></form>}
        <div className="p-community-admin-list">{state.groups.map((group) => <div className="p-audit-row" key={group.id}><div className="p-list-copy"><strong>{group.name}</strong><small>{group.mentorName} · {group.memberCount} miembros</small></div><button className="p-button p-button-short tone-danger" onClick={() => deleteGroup(group.id)}><Trash2 size={14} /> Eliminar</button></div>)}</div>
      </section>}
      {section === 'community-discover' && (
        <DiscoverCommunitiesSubmodule
          groups={state.groups}
          onJoinGroup={handleJoinGroup}
          onLeaveGroup={handleLeaveGroup}
          onOpenChat={handleOpenChat}
        />
      )}

      {section === 'community-mine' && (
        <MyCommunitiesSubmodule
          groups={state.groups}
          activeGroupId={state.activeGroupId}
          sending={sending}
          onSelectGroup={(id) => updateState((current) => ({ ...current, activeGroupId: id }))}
          onSendMessage={handleSendMessage}
          onLeaveGroup={handleLeaveGroup}
          onOpenDiscover={() => onNavigateSection('community-discover')}
        />
      )}
    </section>
  )
}
