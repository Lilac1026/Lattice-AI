import { useState, useEffect, useCallback, useRef } from 'react'

// Browser Web Speech API type shims
type SpeechRecognitionInstance = any

export function useVoice() {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [hasRecognitionSupport, setHasRecognitionSupport] = useState(false)
  const [hasSynthesisSupport, setHasSynthesisSupport] = useState(false)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  useEffect(() => {
    // Check speech recognition support
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      setHasRecognitionSupport(true)
      const instance = new SpeechRecognition()
      instance.continuous = false
      instance.interimResults = true
      instance.lang = 'en-US'

      instance.onresult = (event: any) => {
        let currentTranscript = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript
        }
        setTranscript(currentTranscript)
      }

      instance.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error)
        setIsListening(false)
      }

      instance.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = instance
    }

    // Check speech synthesis support
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setHasSynthesisSupport(true)
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {}
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const startListening = useCallback(() => {
    if (!recognitionRef.current || isListening) return
    setTranscript('')
    try {
      recognitionRef.current.start()
      setIsListening(true)
    } catch (e) {
      console.warn('Could not start recognition:', e)
    }
  }, [isListening])

  const stopListening = useCallback(() => {
    if (!recognitionRef.current || !isListening) return
    try {
      recognitionRef.current.stop()
      setIsListening(false)
    } catch (e) {
      console.warn('Could not stop recognition:', e)
    }
  }, [isListening])

  const speak = useCallback(
    (text: string) => {
      if (!hasSynthesisSupport || !voiceEnabled || !text) return

      // Clean markdown tags from spoken text
      const cleanText = text
        .replace(/[*_#`~\[\]]/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .trim()

      if (!cleanText) return

      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.rate = 1.05
      utterance.pitch = 1.0

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      window.speechSynthesis.speak(utterance)
    },
    [hasSynthesisSupport, voiceEnabled],
  )

  const stopSpeaking = useCallback(() => {
    if (!hasSynthesisSupport) return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [hasSynthesisSupport])

  return {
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
  }
}

