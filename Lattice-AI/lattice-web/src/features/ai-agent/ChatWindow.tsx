import { useState, useRef, useEffect } from 'react'
import { useAgentChat } from './useAgentChat'
import { useVoice } from './useVoice'
import { SuggestionChips } from './SuggestionChips'
import { Button } from '@/components/ui/button'
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Trash2,
  Bot,
  User,
  Sparkles,
  Square,
  AlertCircle,
} from 'lucide-react'

interface ChatWindowProps {
  onClose: () => void
  context?: Record<string, unknown>
}

export function ChatWindow({ onClose, context }: ChatWindowProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    isListening,
    transcript,
    isSpeaking,
    voiceEnabled,
    setVoiceEnabled,
    hasRecognitionSupport,
    hasSynthesisSupport,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    setTranscript,
  } = useVoice()

  const { messages, sendMessage, isLoading, errorMessage, clearConversation } =
    useAgentChat(context)

  // Sync speech recognition transcript into the text input
  useEffect(() => {
    if (transcript) {
      setInput(transcript)
    }
  }, [transcript])

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const handleSend = () => {
    const textToSend = input.trim()
    if (!textToSend || isLoading) return

    if (isListening) {
      stopListening()
    }
    setTranscript('')
    setInput('')

    sendMessage(textToSend, (reply) => {
      if (voiceEnabled) {
        speak(reply)
      }
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSuggestionClick = (question: string) => {
    setInput('')
    sendMessage(question, (reply) => {
      if (voiceEnabled) {
        speak(reply)
      }
    })
  }

  return (
    <div className="fixed bottom-20 right-4 z-50 flex h-[580px] w-[95vw] max-w-[420px] flex-col rounded-2xl border border-line bg-surface shadow-2xl backdrop-blur-md animate-fade-in sm:right-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3 bg-surface-2/60 rounded-t-2xl">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-text">LatticeAI Assistant</span>
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            </div>
            <span className="text-[10px] text-muted">Engineering Copilot & Guide</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* TTS Spoken Output Toggle */}
          {hasSynthesisSupport && (
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeaking()
                setVoiceEnabled(!voiceEnabled)
              }}
              title={voiceEnabled ? 'Mute spoken responses' : 'Enable voice responses'}
              className={`rounded-md p-1.5 transition-colors cursor-pointer ${voiceEnabled
                ? 'bg-accent/15 text-accent'
                : 'text-muted hover:bg-surface hover:text-text'
                }`}
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}

          {/* Clear conversation */}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearConversation}
              title="Clear conversation"
              className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-text transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}

          {/* Close Window */}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-text transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Voice active speaking bar */}
      {isSpeaking && (
        <div className="flex items-center justify-between bg-accent/10 px-4 py-1.5 text-[11px] text-accent border-b border-accent/20">
          <span className="flex items-center gap-1.5">
            <Volume2 className="h-3 w-3 animate-pulse" /> Reading response aloud...
          </span>
          <button
            onClick={stopSpeaking}
            className="flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
          >
            <Square className="h-2.5 w-2.5 fill-current" /> Stop
          </button>
        </div>
      )}

      {/* Message History Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
        {messages.length === 0 ? (
          <div className="space-y-4 pt-2">
            <div className="rounded-xl border border-line bg-surface-2/50 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-text font-medium text-xs">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Welcome to LatticeAI</span>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                I can assist you with inverse lattice generation, interpreting predicted material properties (stiffness, yield and buckling strength), running multi-round Dig Deeper refinements, and exploring the Bone Implant Studio.
              </p>
            </div>

            <SuggestionChips onSelect={handleSuggestionClick} disabled={isLoading} />
          </div>
        ) : (
          messages.map((m, idx) => {
            const isUser = m.role === 'user'
            return (
              <div
                key={idx}
                className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
              >
                {!isUser && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent mt-0.5">
                    <Bot className="h-3 w-3" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 leading-relaxed text-xs ${isUser
                    ? 'bg-accent text-accent-fg font-medium rounded-tr-none'
                    : 'bg-surface-2 text-text border border-line rounded-tl-none whitespace-pre-wrap'
                    }`}
                >
                  {m.content}
                </div>

                {isUser && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted mt-0.5 border border-line">
                    <User className="h-3 w-3" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 text-muted text-xs pt-1 animate-pulse">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Bot className="h-3 w-3" />
            </div>
            <div className="rounded-xl bg-surface-2 px-3 py-2 border border-line flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.2s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] text-muted ml-1">Analyzing platform models...</span>
            </div>
          </div>
        )}

        {/* Error State */}
        {errorMessage && (
          <div className="flex items-start gap-2 rounded-xl bg-danger/10 p-2.5 text-[11px] text-danger border border-danger/20">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Listening status banner */}
      {isListening && (
        <div className="bg-accent/10 px-4 py-1 text-[11px] text-accent flex items-center justify-between border-t border-accent/20">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-danger animate-ping" />
            Listening... Speak now
          </span>
          <button
            onClick={stopListening}
            className="text-[10px] text-muted hover:text-text font-medium cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Input Form */}
      <div className="p-3 border-t border-line bg-surface rounded-b-2xl">
        <div className="relative flex items-center gap-1.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? 'Listening to speech...' : 'Ask about lattices, Dig Deeper, or implants...'}
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-text placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-accent max-h-24 min-h-[38px]"
          />

          {/* Voice Input Microphone Button */}
          {hasRecognitionSupport && (
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={isLoading}
              title={isListening ? 'Stop listening' : 'Start speech recognition'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${isListening
                ? 'border-danger bg-danger/15 text-danger animate-pulse'
                : 'border-line bg-surface-2 text-muted hover:bg-surface hover:text-accent'
                }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          )}

          {/* Send Button */}
          <Button
            size="sm"
            variant="primary"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="h-9 w-9 p-0 shrink-0 rounded-xl"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
