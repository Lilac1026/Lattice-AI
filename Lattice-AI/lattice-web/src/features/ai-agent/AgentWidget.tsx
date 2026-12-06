import { useState } from 'react'
import { ChatWindow } from './ChatWindow'
import { Bot, MessageSquare } from 'lucide-react'

export function AgentWidget() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Floating launcher trigger */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg transition-transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 cursor-pointer"
        >
          {/* Subtle pulse ring animation */}
          {!isOpen && (
            <span className="absolute -inset-0.5 rounded-full bg-accent opacity-30 group-hover:opacity-60 animate-ping pointer-events-none" />
          )}

          {isOpen ? (
            <Bot className="h-5 w-5 transition-transform" />
          ) : (
            <MessageSquare className="h-5 w-5 transition-transform" />
          )}

          {/* Assistant Badge */}
          {!isOpen && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-success text-[9px] font-bold text-white shadow-sm">
              AI
            </span>
          )}
        </button>
      </div>

      {/* Chat Window modal */}
      {isOpen && <ChatWindow onClose={() => setIsOpen(false)} />}
    </>
  )
}

