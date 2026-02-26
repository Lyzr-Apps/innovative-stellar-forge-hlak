'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Clock,
  Activity,
  PhoneIncoming,
  Settings,
  LayoutDashboard,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Bot,
  User,
  ArrowUpDown,
  PhoneCall,
  Timer,
  TrendingUp,
  MapPin,
  Briefcase
} from 'lucide-react'

// ==================== CONSTANTS ====================

const VOICE_AGENT_ID = '69a00a713d3b41ca6c05e8ad'
const VOICE_SESSION_URL = 'https://voice-sip.studio.lyzr.ai/session/start'

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// ==================== TYPES ====================

interface CallLogEntry {
  id: string
  dateTime: string
  duration: string
  durationSeconds: number
  summary: string
  status: 'answered' | 'missed'
}

interface TranscriptEntry {
  role: 'user' | 'agent'
  text: string
  timestamp: string
}

interface BusinessHoursEntry {
  day: string
  open: string
  close: string
  closed: boolean
}

interface SettingsData {
  businessName: string
  businessHours: BusinessHoursEntry[]
  location: string
  directions: string
  services: string[]
  customGreeting: string
}

// ==================== SAMPLE DATA ====================

const SAMPLE_CALL_LOG: CallLogEntry[] = [
  { id: '1', dateTime: '2026-02-26 09:15 AM', duration: '2:34', durationSeconds: 154, summary: 'Asked about business hours and weekend availability', status: 'answered' },
  { id: '2', dateTime: '2026-02-26 09:42 AM', duration: '1:12', durationSeconds: 72, summary: 'Inquired about pricing for premium services', status: 'answered' },
  { id: '3', dateTime: '2026-02-26 10:05 AM', duration: '0:00', durationSeconds: 0, summary: 'Caller disconnected before connection', status: 'missed' },
  { id: '4', dateTime: '2026-02-26 10:30 AM', duration: '3:45', durationSeconds: 225, summary: 'Detailed questions about location, parking, and directions', status: 'answered' },
  { id: '5', dateTime: '2026-02-26 11:00 AM', duration: '1:58', durationSeconds: 118, summary: 'Requested appointment scheduling information', status: 'answered' },
  { id: '6', dateTime: '2026-02-26 11:22 AM', duration: '0:00', durationSeconds: 0, summary: 'No answer — caller reached voicemail', status: 'missed' },
  { id: '7', dateTime: '2026-02-26 12:15 PM', duration: '4:12', durationSeconds: 252, summary: 'New customer asking about all available services and pricing', status: 'answered' },
  { id: '8', dateTime: '2026-02-26 01:30 PM', duration: '2:08', durationSeconds: 128, summary: 'Follow-up about previous consultation booking', status: 'answered' },
  { id: '9', dateTime: '2026-02-25 03:45 PM', duration: '1:33', durationSeconds: 93, summary: 'Asking about holiday hours for next week', status: 'answered' },
  { id: '10', dateTime: '2026-02-25 04:10 PM', duration: '0:00', durationSeconds: 0, summary: 'Missed call during after-hours', status: 'missed' },
  { id: '11', dateTime: '2026-02-25 10:00 AM', duration: '2:50', durationSeconds: 170, summary: 'Inquired about accessibility and wheelchair access', status: 'answered' },
  { id: '12', dateTime: '2026-02-25 11:30 AM', duration: '1:45', durationSeconds: 105, summary: 'Asked about cancellation policy details', status: 'answered' },
]

const DEFAULT_SETTINGS: SettingsData = {
  businessName: '',
  businessHours: DAYS_OF_WEEK.map(day => ({
    day,
    open: '09:00',
    close: '17:00',
    closed: day === 'Sunday',
  })),
  location: '',
  directions: '',
  services: [],
  customGreeting: '',
}

const SAMPLE_SETTINGS: SettingsData = {
  businessName: 'Heritage & Associates',
  businessHours: DAYS_OF_WEEK.map(day => ({
    day,
    open: day === 'Saturday' ? '10:00' : '09:00',
    close: day === 'Saturday' ? '14:00' : '17:00',
    closed: day === 'Sunday',
  })),
  location: '1250 Heritage Boulevard, Suite 400, San Francisco, CA 94102',
  directions: 'Located on the 4th floor of the Heritage Tower. Visitor parking is available in the underground garage (enter from Oak Street). Take elevator B to the 4th floor.',
  services: ['Business Consulting', 'Financial Advisory', 'Estate Planning', 'Tax Preparation', 'Investment Management'],
  customGreeting: 'Thank you for calling Heritage & Associates. How may I assist you today?',
}

// ==================== ERROR BOUNDARY ====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== HELPER FUNCTIONS ====================

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

// ==================== STAT CARD COMPONENT ====================

function StatCard({ icon, title, value, subtitle }: { icon: React.ReactNode; title: string; value: string | React.ReactNode; subtitle?: string }) {
  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardContent className="pt-6 pb-4 px-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground tracking-wide">{title}</p>
            <div className="text-2xl font-semibold tracking-tight">{value}</div>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}

// ==================== VOICE CALL MODAL ====================

function VoiceCallModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'connected' | 'ended' | 'error'>('idle')
  const [callDuration, setCallDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [audioLevel, setAudioLevel] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const sampleRateRef = useRef(24000)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationRef = useRef<number | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcript])

  const addTranscript = useCallback((role: 'user' | 'agent', text: string) => {
    const now = new Date()
    const ts = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setTranscript(prev => [...prev, { role, text, timestamp: ts }])
  }, [])

  const playAudioChunk = useCallback((base64Audio: string) => {
    if (!audioContextRef.current) return
    try {
      const binary = atob(base64Audio)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      const int16 = new Int16Array(bytes.buffer)
      const float32 = new Float32Array(int16.length)
      for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768

      const buffer = audioContextRef.current.createBuffer(1, float32.length, sampleRateRef.current)
      buffer.getChannelData(0).set(float32)

      const sourceNode = audioContextRef.current.createBufferSource()
      sourceNode.buffer = buffer
      sourceNode.connect(audioContextRef.current.destination)

      const now = audioContextRef.current.currentTime
      const startTime = Math.max(now, nextPlayTimeRef.current)
      sourceNode.start(startTime)
      nextPlayTimeRef.current = startTime + buffer.duration
    } catch (err) {
      // Silently handle audio decode errors
    }
  }, [])

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteTimeDomainData(dataArray)
    let sum = 0
    for (let i = 0; i < dataArray.length; i++) {
      const v = (dataArray[i] - 128) / 128
      sum += v * v
    }
    const rms = Math.sqrt(sum / dataArray.length)
    setAudioLevel(Math.min(1, rms * 3))
    animationRef.current = requestAnimationFrame(updateAudioLevel)
  }, [])

  const startCall = useCallback(async () => {
    setCallStatus('connecting')
    setErrorMessage('')
    setTranscript([])
    setCallDuration(0)
    nextPlayTimeRef.current = 0

    try {
      const res = await fetch(VOICE_SESSION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = sampleRate

      if (!wsUrl) {
        throw new Error('No WebSocket URL received from server')
      }

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallStatus('connected')
        timerRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1)
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          switch (msg.type) {
            case 'audio':
              if (msg.audio) {
                playAudioChunk(msg.audio)
              }
              break
            case 'transcript':
              setIsThinking(false)
              if (msg.text) {
                addTranscript(msg.role === 'user' ? 'user' : 'agent', msg.text)
              }
              break
            case 'thinking':
              setIsThinking(true)
              break
            case 'clear':
              nextPlayTimeRef.current = 0
              break
            case 'error':
              setErrorMessage(msg.message || 'Voice agent error')
              break
            default:
              break
          }
        } catch {
          // Non-JSON message, ignore
        }
      }

      ws.onerror = () => {
        setCallStatus('error')
        setErrorMessage('WebSocket connection error')
      }

      ws.onclose = () => {
        if (callStatus !== 'ended' && callStatus !== 'error') {
          setCallStatus('ended')
        }
        cleanupTimer()
      }

      // Get microphone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext

      const source = audioContext.createMediaStreamSource(stream)

      // Analyser for visualizing audio level
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      analyserRef.current = analyser
      animationRef.current = requestAnimationFrame(updateAudioLevel)

      // ScriptProcessor for capturing audio to send
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      source.connect(processor)

      // Silent gain to avoid mic echo
      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)
      processor.connect(silentGain)
      processorRef.current = processor

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        if (ws.readyState !== WebSocket.OPEN) return

        const pcm = e.inputBuffer.getChannelData(0)
        const int16 = new Int16Array(pcm.length)
        for (let i = 0; i < pcm.length; i++) {
          int16[i] = Math.max(-32768, Math.min(32767, Math.floor(pcm[i] * 32768)))
        }
        const uint8 = new Uint8Array(int16.buffer)
        let binaryStr = ''
        for (let i = 0; i < uint8.length; i++) {
          binaryStr += String.fromCharCode(uint8[i])
        }
        const base64 = btoa(binaryStr)
        ws.send(JSON.stringify({
          type: 'audio',
          audio: base64,
          sampleRate: sampleRate,
        }))
      }

    } catch (err) {
      setCallStatus('error')
      setErrorMessage(err instanceof Error ? err.message : 'Failed to start voice call')
    }
  }, [addTranscript, playAudioChunk, updateAudioLevel, callStatus])

  const cleanupTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const endCall = useCallback(() => {
    setCallStatus('ended')
    cleanupTimer()
    nextPlayTimeRef.current = 0

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }

    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }

    analyserRef.current = null
    setAudioLevel(0)
  }, [cleanupTimer])

  const handleClose = useCallback(() => {
    if (callStatus === 'connected' || callStatus === 'connecting') {
      endCall()
    }
    setCallStatus('idle')
    setCallDuration(0)
    setTranscript([])
    setIsThinking(false)
    setErrorMessage('')
    setIsMuted(false)
    setAudioLevel(0)
    onClose()
  }, [callStatus, endCall, onClose])

  useEffect(() => {
    if (open && callStatus === 'idle') {
      startCall()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    return () => {
      cleanupTimer()
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (wsRef.current) wsRef.current.close()
      if (processorRef.current) processorRef.current.disconnect()
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const levelBars = 12
  const activeBarCount = Math.round(audioLevel * levelBars)

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg tracking-wide">
            <Phone className="h-5 w-5 text-primary" />
            Voice Call — AI Receptionist
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Call Status */}
          <div className="flex items-center justify-center">
            {callStatus === 'connecting' && (
              <Badge variant="secondary" className="gap-1.5 px-4 py-1.5 text-sm">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Connecting...
              </Badge>
            )}
            {callStatus === 'connected' && (
              <Badge className="gap-1.5 px-4 py-1.5 text-sm bg-green-600 text-white border-green-600">
                <Activity className="h-3.5 w-3.5" />
                Connected — {formatDuration(callDuration)}
              </Badge>
            )}
            {callStatus === 'ended' && (
              <Badge variant="secondary" className="gap-1.5 px-4 py-1.5 text-sm">
                <PhoneOff className="h-3.5 w-3.5" />
                Call Ended — {formatDuration(callDuration)}
              </Badge>
            )}
            {callStatus === 'error' && (
              <Badge variant="destructive" className="gap-1.5 px-4 py-1.5 text-sm">
                <AlertCircle className="h-3.5 w-3.5" />
                Error
              </Badge>
            )}
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm text-destructive text-center">
              {errorMessage}
            </div>
          )}

          {/* Audio Level Indicator */}
          {callStatus === 'connected' && (
            <div className="flex items-center justify-center gap-1 h-10">
              {Array.from({ length: levelBars }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 rounded-full transition-all duration-75 ${i < activeBarCount ? 'bg-primary' : 'bg-muted'}`}
                  style={{ height: `${Math.max(8, (i < activeBarCount ? (20 + (i * 2)) : 8))}px` }}
                />
              ))}
            </div>
          )}

          {/* Transcript */}
          <Card className="shadow-sm">
            <CardContent className="p-0">
              <ScrollArea className="h-56">
                <div className="p-4 space-y-3">
                  {transcript.length === 0 && callStatus !== 'error' && (
                    <div className="text-center text-sm text-muted-foreground py-8">
                      {callStatus === 'connecting' ? 'Establishing connection...' : callStatus === 'connected' ? 'Start speaking — your conversation will appear here.' : 'Conversation transcript will appear here.'}
                    </div>
                  )}
                  {transcript.map((entry, idx) => (
                    <div key={idx} className={`flex gap-2 ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {entry.role === 'agent' && (
                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
                          <Bot className="h-3.5 w-3.5 text-primary" />
                        </div>
                      )}
                      <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${entry.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                        <p>{entry.text}</p>
                        <span className={`text-[10px] block mt-1 ${entry.role === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{entry.timestamp}</span>
                      </div>
                      {entry.role === 'user' && (
                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-secondary flex items-center justify-center mt-0.5">
                          <User className="h-3.5 w-3.5 text-secondary-foreground" />
                        </div>
                      )}
                    </div>
                  ))}
                  {isThinking && (
                    <div className="flex gap-2 justify-start">
                      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
                        <Bot className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <div className="bg-muted rounded-lg px-3 py-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Loader2 className="h-3 w-3 animate-spin" /> Thinking...
                        </span>
                      </div>
                    </div>
                  )}
                  <div ref={transcriptEndRef} />
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            {callStatus === 'connected' && (
              <>
                <Button variant={isMuted ? 'destructive' : 'secondary'} size="lg" className="rounded-full w-14 h-14" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </Button>
                <Button variant="destructive" size="lg" className="rounded-full w-14 h-14" onClick={endCall}>
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </>
            )}
            {callStatus === 'ended' && (
              <>
                <Button variant="outline" size="lg" onClick={handleClose}>
                  Close
                </Button>
                <Button size="lg" onClick={() => { setCallStatus('idle'); startCall() }} className="gap-2">
                  <Phone className="h-4 w-4" /> Call Again
                </Button>
              </>
            )}
            {callStatus === 'error' && (
              <>
                <Button variant="outline" size="lg" onClick={handleClose}>
                  Close
                </Button>
                <Button size="lg" onClick={() => { setCallStatus('idle'); startCall() }} className="gap-2">
                  <Phone className="h-4 w-4" /> Retry
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ==================== DASHBOARD VIEW ====================

function DashboardView({ showSampleData, agentActive, setAgentActive }: { showSampleData: boolean; agentActive: boolean; setAgentActive: (v: boolean) => void }) {
  const [callModalOpen, setCallModalOpen] = useState(false)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 6

  const callLog = showSampleData ? SAMPLE_CALL_LOG : []
  const sortedLog = [...callLog].sort((a, b) => {
    const dateA = new Date(a.dateTime).getTime()
    const dateB = new Date(b.dateTime).getTime()
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB
  })

  const totalPages = Math.max(1, Math.ceil(sortedLog.length / itemsPerPage))
  const paginatedLog = sortedLog.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const totalCalls = showSampleData ? 12 : 0
  const avgDuration = showSampleData ? '2:15' : '0:00'
  const topTopic = showSampleData ? 'Business Hours' : '--'

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<PhoneCall className="h-5 w-5" />}
          title="Total Calls Today"
          value={String(totalCalls)}
          subtitle={showSampleData ? '3 missed' : undefined}
        />
        <StatCard
          icon={<Timer className="h-5 w-5" />}
          title="Average Duration"
          value={avgDuration}
          subtitle={showSampleData ? 'across answered calls' : undefined}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          title="Most Asked Topic"
          value={<span className="text-xl">{topTopic}</span>}
          subtitle={showSampleData ? '4 inquiries today' : undefined}
        />
        <StatCard
          icon={<Activity className="h-5 w-5" />}
          title="Agent Status"
          value={
            <Badge className={`text-xs ${agentActive ? 'bg-green-600 text-white border-green-600 hover:bg-green-700' : 'bg-muted text-muted-foreground hover:bg-muted'}`}>
              {agentActive ? 'Active' : 'Inactive'}
            </Badge>
          }
          subtitle="Voice receptionist"
        />
      </div>

      {/* Agent Status Toggle + Call Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Switch checked={agentActive} onCheckedChange={setAgentActive} />
          <Label className="text-sm font-medium tracking-wide">
            {agentActive ? 'Voice Receptionist Active' : 'Voice Receptionist Inactive'}
          </Label>
        </div>
        <Button size="lg" onClick={() => setCallModalOpen(true)} className="gap-2 shadow-md">
          <Phone className="h-4 w-4" />
          Test Voice Call
        </Button>
      </div>

      {/* Call Log Table */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg tracking-wide">Call Log</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')} className="gap-1 text-xs text-muted-foreground">
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {callLog.length === 0 ? (
            <div className="text-center py-16 px-6">
              <PhoneIncoming className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-1">Your AI receptionist is ready</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">Calls will appear here once your voice receptionist starts handling incoming calls. Use the test call button above to try it out.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Date / Time</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead className="min-w-[250px]">Caller Summary</TableHead>
                      <TableHead className="pr-6 text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedLog.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="pl-6 text-sm whitespace-nowrap">{entry.dateTime}</TableCell>
                        <TableCell className="text-sm font-mono">{entry.duration}</TableCell>
                        <TableCell className="text-sm">{entry.summary}</TableCell>
                        <TableCell className="pr-6 text-right">
                          <Badge variant={entry.status === 'answered' ? 'default' : 'destructive'} className={`text-xs ${entry.status === 'answered' ? 'bg-green-600 text-white border-green-600 hover:bg-green-700' : ''}`}>
                            {entry.status === 'answered' ? 'Answered' : 'Missed'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {/* Pagination */}
              <div className="flex items-center justify-between px-6 pt-4 pb-2">
                <p className="text-xs text-muted-foreground">
                  Showing {((currentPage - 1) * itemsPerPage) + 1}–{Math.min(currentPage * itemsPerPage, sortedLog.length)} of {sortedLog.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium px-2">{currentPage} / {totalPages}</span>
                  <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Voice Call Modal */}
      <VoiceCallModal open={callModalOpen} onClose={() => setCallModalOpen(false)} />
    </div>
  )
}

// ==================== SETTINGS VIEW ====================

function SettingsView({ showSampleData }: { showSampleData: boolean }) {
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [newService, setNewService] = useState('')
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('voicedesk_settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        setSettings(parsed)
      }
    } catch {
      // Ignore parse errors
    }
  }, [])

  // Apply sample data
  useEffect(() => {
    if (showSampleData) {
      setSettings(SAMPLE_SETTINGS)
    } else {
      try {
        const saved = localStorage.getItem('voicedesk_settings')
        if (saved) {
          setSettings(JSON.parse(saved))
        } else {
          setSettings(DEFAULT_SETTINGS)
        }
      } catch {
        setSettings(DEFAULT_SETTINGS)
      }
    }
  }, [showSampleData])

  const updateHours = (index: number, field: keyof BusinessHoursEntry, value: string | boolean) => {
    setSettings(prev => {
      const updated = [...prev.businessHours]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, businessHours: updated }
    })
  }

  const addService = () => {
    const trimmed = newService.trim()
    if (!trimmed) return
    if (settings.services.includes(trimmed)) return
    setSettings(prev => ({ ...prev, services: [...prev.services, trimmed] }))
    setNewService('')
  }

  const removeService = (index: number) => {
    setSettings(prev => ({ ...prev, services: prev.services.filter((_, i) => i !== index) }))
  }

  const validate = (): boolean => {
    const errors: string[] = []
    if (!settings.businessName.trim()) {
      errors.push('Business name is required.')
    }
    const hasAtLeastOneOpen = settings.businessHours.some(h => !h.closed)
    if (!hasAtLeastOneOpen) {
      errors.push('At least one day must have business hours set.')
    }
    setValidationErrors(errors)
    return errors.length === 0
  }

  const handleSave = () => {
    if (!validate()) return
    setSaveStatus('saving')
    // Simulate save with localStorage
    setTimeout(() => {
      try {
        localStorage.setItem('voicedesk_settings', JSON.stringify(settings))
        setSaveStatus('success')
        setTimeout(() => setSaveStatus('idle'), 3000)
      } catch {
        setSaveStatus('error')
      }
    }, 600)
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 space-y-1">
          {validationErrors.map((err, i) => (
            <p key={i} className="text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {err}
            </p>
          ))}
        </div>
      )}

      {/* Business Name */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base tracking-wide flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            Business Name
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Enter your business name"
            value={settings.businessName}
            onChange={(e) => setSettings(prev => ({ ...prev, businessName: e.target.value }))}
          />
        </CardContent>
      </Card>

      {/* Business Hours */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base tracking-wide flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Business Hours
          </CardTitle>
          <CardDescription className="text-xs">Set open and close times for each day.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {settings.businessHours.map((entry, idx) => (
              <div key={entry.day} className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                <span className="w-24 text-sm font-medium flex-shrink-0">{entry.day}</span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Switch
                    checked={!entry.closed}
                    onCheckedChange={(v) => updateHours(idx, 'closed', !v)}
                  />
                  <span className="text-xs text-muted-foreground w-12">{entry.closed ? 'Closed' : 'Open'}</span>
                </div>
                {!entry.closed && (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={entry.open}
                      onChange={(e) => updateHours(idx, 'open', e.target.value)}
                      className="w-32 text-sm"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={entry.close}
                      onChange={(e) => updateHours(idx, 'close', e.target.value)}
                      className="w-32 text-sm"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Location */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base tracking-wide flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Location
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-sm mb-1.5 block">Address</Label>
            <Input
              placeholder="123 Main Street, Suite 100, City, State ZIP"
              value={settings.location}
              onChange={(e) => setSettings(prev => ({ ...prev, location: e.target.value }))}
            />
          </div>
          <div>
            <Label className="text-sm mb-1.5 block">Directions / Parking Notes (optional)</Label>
            <Textarea
              placeholder="Enter any special directions, parking instructions, or landmark references..."
              value={settings.directions}
              onChange={(e) => setSettings(prev => ({ ...prev, directions: e.target.value }))}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Services */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base tracking-wide flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            Services
          </CardTitle>
          <CardDescription className="text-xs">Add the services your business offers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              placeholder="Add a service..."
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addService() } }}
              className="flex-1"
            />
            <Button variant="outline" size="sm" onClick={addService} disabled={!newService.trim()} className="gap-1">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {settings.services.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {settings.services.map((service, idx) => (
                <Badge key={idx} variant="secondary" className="gap-1 pl-3 pr-1.5 py-1 text-sm">
                  {service}
                  <button onClick={() => removeService(idx)} className="ml-1 rounded-full hover:bg-foreground/10 p-0.5 transition-colors">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          {settings.services.length === 0 && (
            <p className="text-xs text-muted-foreground">No services added yet. Type a service name and click Add.</p>
          )}
        </CardContent>
      </Card>

      {/* Custom Greeting */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base tracking-wide flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Custom Greeting (optional)
          </CardTitle>
          <CardDescription className="text-xs">Customize the greeting your AI receptionist uses when answering calls.</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="e.g., Thank you for calling [Business Name]. How may I help you today?"
            value={settings.customGreeting}
            onChange={(e) => setSettings(prev => ({ ...prev, customGreeting: e.target.value }))}
            rows={3}
          />
        </CardContent>
      </Card>

      {/* Save Status Messages */}
      {saveStatus === 'success' && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          Settings saved successfully.
        </div>
      )}
      {saveStatus === 'error' && (
        <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          Failed to save settings. Please try again.
        </div>
      )}

      {/* Save Button */}
      <div className="flex justify-end">
        <Button size="lg" onClick={handleSave} disabled={saveStatus === 'saving'} className="gap-2 shadow-md min-w-[180px]">
          {saveStatus === 'saving' ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
          ) : (
            <><Save className="h-4 w-4" /> Save Settings</>
          )}
        </Button>
      </div>
    </div>
  )
}

// ==================== MAIN PAGE ====================

export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showSampleData, setShowSampleData] = useState(false)
  const [agentActive, setAgentActive] = useState(true)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-40 border-b bg-card/80 backdrop-blur-md shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Logo + Title */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                  <Phone className="h-4.5 w-4.5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-wide leading-tight">VoiceDesk AI</h1>
                  <p className="text-[11px] text-muted-foreground tracking-wider uppercase leading-none">Voice Receptionist</p>
                </div>
              </div>

              {/* Nav Tabs */}
              <nav className="hidden sm:flex items-center gap-1">
                <Button
                  variant={activeTab === 'dashboard' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveTab('dashboard')}
                  className="gap-1.5"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Button>
                <Button
                  variant={activeTab === 'settings' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveTab('settings')}
                  className="gap-1.5"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </Button>
              </nav>

              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
            </div>

            {/* Mobile Nav */}
            <div className="sm:hidden pb-3 flex gap-2">
              <Button
                variant={activeTab === 'dashboard' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTab('dashboard')}
                className="flex-1 gap-1.5"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Button>
              <Button
                variant={activeTab === 'settings' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTab('settings')}
                className="flex-1 gap-1.5"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              showSampleData={showSampleData}
              agentActive={agentActive}
              setAgentActive={setAgentActive}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView showSampleData={showSampleData} />
          )}
        </main>

        {/* Agent Info Footer */}
        <footer className="border-t bg-card/50 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <Card className="shadow-sm">
              <CardContent className="py-3 px-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium tracking-wide">Voice Receptionist Agent</p>
                      <p className="text-xs text-muted-foreground">Handles inbound voice calls, answers questions about business hours, location, and services.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant={agentActive ? 'default' : 'secondary'} className={`text-xs ${agentActive ? 'bg-green-600 text-white border-green-600 hover:bg-green-700' : ''}`}>
                      {agentActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground font-mono">{VOICE_AGENT_ID}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  )
}
