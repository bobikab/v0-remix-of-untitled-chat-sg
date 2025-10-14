"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { float32ToWavBlob } from "@/lib/audio-utils"
import type { MicVAD } from "@ricky0123/vad-web"

interface UseVoiceChatOptions {
  openaiApiKey: string
}

type Vad = MicVAD

export function useVoiceChat({ openaiApiKey }: UseVoiceChatOptions) {
  const [isVadActive, setIsVadActive] = useState(false)
  const [isListening, setIsListening] = useState(false) // User is actively speaking
  const [isSpeaking, setIsSpeaking] = useState(false) // AI is speaking
  const isSpeakingRef = useRef(isSpeaking)
  useEffect(() => {
    isSpeakingRef.current = isSpeaking
  }, [isSpeaking])
  const [isThinking, setIsThinking] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [aiResponse, setAiResponse] = useState("")

  const vadRef = useRef<Vad | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const processAudio = useCallback(
    async (audio: Float32Array) => {
      if (!openaiApiKey) {
        console.error("OpenAI API key is not set.")
        setAiResponse("API key is missing. Please configure it.")
        return
      }

      const audioBlob = float32ToWavBlob(audio)
      setIsThinking(true)
      setAiResponse("")

      const formData = new FormData()
      formData.append("file", audioBlob, "recording.wav")
      formData.append("model", "whisper-1")

      let transcribedText = ""
      let aiTextResponse = ""

      try {
        // 1. Transcribe with Whisper
        const transcriptionResponse = await fetch("https://api.openai.com/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${openaiApiKey}` },
          body: formData,
        })
        const transcriptionData = await transcriptionResponse.json()
        if (transcriptionResponse.status !== 200) throw new Error(`Whisper error: ${transcriptionData.error.message}`)
        transcribedText = transcriptionData.text
        setTranscript(transcribedText)
        if (!transcribedText.trim()) {
          setIsThinking(false)
          return
        }

        // 2. Get chat response
        const chatResponse = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiApiKey}` },
          body: JSON.stringify({ model: "gpt-4o", messages: [{ role: "user", content: transcribedText }] }),
        })
        const chatData = await chatResponse.json()
        if (chatResponse.status !== 200) throw new Error(`Chat error: ${chatData.error.message}`)
        aiTextResponse = chatData.choices[0].message.content
        setAiResponse(aiTextResponse)

        // 3. Get TTS audio
        const ttsResponse = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiApiKey}` },
          body: JSON.stringify({ model: "tts-1", input: aiTextResponse, voice: "onyx" }),
        })
        if (!ttsResponse.ok) throw new Error("TTS request failed")
        const ttsBlob = await ttsResponse.blob()
        const ttsUrl = URL.createObjectURL(ttsBlob)

        if (audioRef.current) {
          audioRef.current.src = ttsUrl
          await audioRef.current.play()
          setIsSpeaking(true)
        }
      } catch (error) {
        console.error("Error in voice chat flow:", error)
        setAiResponse("Sorry, I had trouble responding.")
        setIsSpeaking(false)
      } finally {
        setIsThinking(false)
      }
    },
    [openaiApiKey],
  )

  const toggleVAD = useCallback(async () => {
    if (isVadActive) {
      vadRef.current?.destroy()
      vadRef.current = null
      setIsVadActive(false)
      setIsListening(false)
    } else {
      try {
        // Dynamically import the VAD package and use the correct factory
        const { MicVAD } = await import("@ricky0123/vad-web")
        const newVad = await MicVAD.new({
          // Explicitly provide URLs to the model and worklet from a CDN
          modelURL: "https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@0.0.13/dist/silero_vad.onnx",
          workletURL: "https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@0.0.13/dist/vad.worklet.js",
          onSpeechStart: () => {
            setIsListening(true)
            // Barge-in logic: if AI is speaking, interrupt it.
            // Use ref to get the latest state and avoid stale closure.
            if (isSpeakingRef.current && audioRef.current) {
              audioRef.current.pause()
              setIsSpeaking(false)
            }
          },
          onSpeechEnd: (audio) => {
            setIsListening(false)
            processAudio(audio)
          },
        })
        vadRef.current = newVad
        newVad.start()
        setIsVadActive(true)
      } catch (error) {
        console.error("Failed to initialize VAD:", error)
        setAiResponse("Voice detection failed to start. Please check permissions and refresh.")
      }
    }
  }, [isVadActive, processAudio])

  useEffect(() => {
    const audio = new Audio()
    audioRef.current = audio
    const handleAudioEnd = () => {
      setIsSpeaking(false)
      setTranscript("")
      setAiResponse("")
    }
    audio.addEventListener("ended", handleAudioEnd)
    return () => {
      audio.removeEventListener("ended", handleAudioEnd)
      if (audio.src) URL.revokeObjectURL(audio.src)
      vadRef.current?.destroy()
    }
  }, [])

  return { isVadActive, isListening, isSpeaking, isThinking, transcript, aiResponse, toggleVAD }
}
