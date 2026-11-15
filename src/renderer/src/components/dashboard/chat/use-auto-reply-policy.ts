import { useCallback, useState } from 'react'
import type {
  AutoReplyPersona,
  AutoReplyPolicy,
  ProjectSource,
  ProjectSourceChannel
} from '../../../../../shared/dashboard-contract'

export function useAutoReplyPolicy({
  mode,
  projectId,
  sources,
  socialSource,
  activeChannel,
  setNotice
}: {
  mode: string
  projectId: string
  sources?: ProjectSource[]
  socialSource?: ProjectSource | null
  activeChannel: ProjectSourceChannel | null
  setNotice: (notice: string | null) => void
}) {
  const [masterPolicy, setMasterPolicy] = useState<AutoReplyPolicy>('mention_dm')
  const [masterPersona, setMasterPersona] = useState<AutoReplyPersona>('professional')

  const handleUpdatePolicy = useCallback(
    async (policy: AutoReplyPolicy) => {
      if (mode === 'project') {
        setMasterPolicy(policy)
        const srcList = sources || (socialSource ? [socialSource] : [])
        try {
          for (const src of srcList) {
            await window.api.dashboard.updateSource({
              projectId,
              sourceId: src.id,
              patch: {
                channels: ((src.channels || []) as ProjectSourceChannel[]).map((c) => ({
                  ...c,
                  autoReplyPolicy: policy,
                  autoReply: policy !== 'disabled'
                }))
              }
            })
          }
          setNotice(`Auto-reply policy set to "${policy}"`)
          setTimeout(() => setNotice(null), 3000)
        } catch (err) {
          setNotice(err instanceof Error ? err.message : 'Failed to update policy')
        }
        return
      }

      if (!socialSource) return
      try {
        await window.api.dashboard.updateSource({
          projectId,
          sourceId: socialSource.id,
          patch: {
            channels: ((socialSource.channels || []) as ProjectSourceChannel[]).map((c) =>
              !activeChannel || c.id === activeChannel.id
                ? {
                    ...c,
                    autoReplyPolicy: policy,
                    autoReply: policy !== 'disabled'
                  }
                : c
            )
          }
        })
        setNotice(`Auto-reply policy set to "${policy}"`)
        setTimeout(() => setNotice(null), 3000)
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Failed to update policy')
      }
    },
    [mode, sources, socialSource, activeChannel, projectId, setNotice]
  )

  const handleUpdatePersona = useCallback(
    async (persona: AutoReplyPersona) => {
      if (mode === 'project') {
        setMasterPersona(persona)
        const srcList = sources || (socialSource ? [socialSource] : [])
        try {
          for (const src of srcList) {
            await window.api.dashboard.updateSource({
              projectId,
              sourceId: src.id,
              patch: {
                channels: ((src.channels || []) as ProjectSourceChannel[]).map((c) => ({
                  ...c,
                  autoReplyPersona: persona
                }))
              }
            })
          }
          setNotice(`AI persona set to "${persona}"`)
          setTimeout(() => setNotice(null), 3000)
        } catch (err) {
          setNotice(err instanceof Error ? err.message : 'Failed to update persona')
        }
        return
      }

      if (!socialSource) return
      try {
        await window.api.dashboard.updateSource({
          projectId,
          sourceId: socialSource.id,
          patch: {
            channels: ((socialSource.channels || []) as ProjectSourceChannel[]).map((c) =>
              !activeChannel || c.id === activeChannel.id
                ? { ...c, autoReplyPersona: persona }
                : c
            )
          }
        })
        setNotice(`AI persona set to "${persona}"`)
        setTimeout(() => setNotice(null), 3000)
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Failed to update persona')
      }
    },
    [mode, sources, socialSource, activeChannel, projectId, setNotice]
  )

  return {
    masterPolicy,
    masterPersona,
    handleUpdatePolicy,
    handleUpdatePersona
  }
}
