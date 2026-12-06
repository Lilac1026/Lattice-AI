import { useState, useCallback } from 'react'
import { postAgentChat } from '@/api/endpoints'
import type { AgentChatMessage } from '@/api/types'

export function useAgentChat(initialContext?: Record<string, unknown>) {
  const [messages, setMessages] = useState<AgentChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const sendMessage = useCallback(
    async (text: string, onAssistantReply?: (reply: string) => void) => {
      const trimmed = text.trim()
      if (!trimmed || isLoading) return

      const userMsg: AgentChatMessage = { role: 'user', content: trimmed }
      const newHistory = [...messages, userMsg]
      setMessages(newHistory)
      setIsLoading(true)
      setErrorMessage(null)

      try {
        const res = await postAgentChat({
          messages: newHistory,
          context: initialContext,
        })

        const assistantMsg: AgentChatMessage = {
          role: 'assistant',
          content: res.reply,
        }

        setMessages((prev) => [...prev, assistantMsg])
        if (onAssistantReply) {
          onAssistantReply(res.reply)
        }
      } catch (err: any) {
        const errorText =
          err?.response?.data?.detail ||
          err?.message ||
          'Failed to reach the AI Assistant backend. Please check network connection.'
        setErrorMessage(errorText)
      } finally {
        setIsLoading(false)
      }
    },
    [messages, isLoading, initialContext],
  )

  const clearConversation = useCallback(() => {
    setMessages([])
    setErrorMessage(null)
  }, [])

  return {
    messages,
    sendMessage,
    isLoading,
    errorMessage,
    clearConversation,
  }
}

