import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Circle,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Film,
  Sun,
  Moon,
  Trash2,
  Search,
  BarChart3,
  AlertCircle,
  Globe,
  Zap,
  RefreshCw,
  Activity,
  Copy,
  Download,
  X,
  ChevronRight,
  Clock,
  Layers,
  ZapOff,
  Keyboard,
  Filter,
  Eye,
  EyeOff,
  Bookmark,
  Share2,
  Terminal,
  Cpu,
  Database,
  Network,
  PauseCircle,
  PlayCircle,
  StepBack,
  StepForward,
  Maximize2,
  Minimize2,
  Settings,
  Info,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Timer,
  Code2,
  Bug,
  Lightbulb,
  Calendar,
  Hash,
  ChevronDown,
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Input, SearchInput } from './components/ui/input';
import { Badge } from './components/ui/badge';
import { ToastProvider, toast } from './components/ui/toast';
import { cn } from './lib/utils';
import autoTracker, { Tracker, RuntimeEvent } from './core';

type EventType = 'error' | 'api' | 'state' | 'async' | 'function';

interface Event {
  id: string;
  type: EventType;
  label: string;
  payload: any;
  timestamp: number;
}

const eventColors: Record<EventType, string> = {
  error: '#ef4444',
  api: '#3b82f6',
  state: '#10b981',
  async: '#8b5cf6',
  function: '#f59e0b',
};

const eventIcons: Record<EventType, any> = {
  error: AlertCircle,
  api: Globe,
  state: RefreshCw,
  async: Activity,
  function: Zap,
};

const eventLabels: Record<EventType, string> = {
  error: 'Errors',
  api: 'API Calls',
  state: 'State Changes',
  async: 'Async Ops',
  function: 'Functions',
};

export default function App() {
  const [isRecording, setIsRecording] = useState(true);
  const [isDark, setIsDark] = useState(true);
  const [events, setEvents] = useState<Event[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentEventIndex, setCurrentEventIndex] = useState(-1);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'payload' | 'analysis'>('payload');
  const [showStats, setShowStats] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [eventListCollapsed, setEventListCollapsed] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [bookmarkedEvents, setBookmarkedEvents] = useState<Set<string>>(new Set());
  const [visibleEventTypes, setVisibleEventTypes] = useState<Record<EventType, boolean>>({
    error: true,
    api: true,
    state: true,
    async: true,
    function: true,
  });
  const [showExportImport, setShowExportImport] = useState(false);
  const [eventsPerSecond, setEventsPerSecond] = useState(0);
  const [lastEventTime, setLastEventTime] = useState(Date.now());
  const timelineRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const playbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const tracker: Tracker = autoTracker.getTracker();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          setIsPlaying(p => !p);
          break;
        case 'arrowleft':
          e.preventDefault();
          if (currentEventIndex > 0) {
            setCurrentEventIndex(currentEventIndex - 1);
            setSelectedEvent(events[currentEventIndex - 1]);
          }
          break;
        case 'arrowright':
          e.preventDefault();
          if (currentEventIndex < events.length - 1) {
            setCurrentEventIndex(currentEventIndex + 1);
            setSelectedEvent(events[currentEventIndex + 1]);
          }
          break;
        case 'r':
          setIsRecording(r => !r);
          break;
        case 'c':
          handleClear();
          break;
        case 's':
          setShowStats(s => !s);
          break;
        case 'd':
          setIsDark(d => !d);
          break;
        case 'b':
          if (selectedEvent) {
            toggleBookmark(selectedEvent.id);
          }
          break;
        case 'e':
          setShowExportImport(e => !e);
          break;
        case 'h':
          setShowShortcuts(h => !h);
          break;
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
          const typeMap: Record<string, EventType> = {
            '1': 'error',
            '2': 'api',
            '3': 'state',
            '4': 'async',
            '5': 'function',
          };
          const type = typeMap[e.key];
          if (type) {
            setVisibleEventTypes(prev => ({ ...prev, [type]: !prev[type] }));
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentEventIndex, events, selectedEvent]);

  // Calculate events per second
  useEffect(() => {
    if (events.length > 0) {
      const now = Date.now();
      const timeDiff = (now - lastEventTime) / 1000;
      if (timeDiff > 0) {
        setEventsPerSecond(Math.round(events.length / timeDiff));
      }
      setLastEventTime(now);
    }
  }, [events.length]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = tracker.subscribe((runtimeEvent: RuntimeEvent) => {
      const event: Event = {
        id: runtimeEvent.id,
        type: runtimeEvent.type as EventType,
        label: runtimeEvent.payload.name ||
               runtimeEvent.payload.url ||
               runtimeEvent.payload.operation ||
               runtimeEvent.type,
        payload: runtimeEvent.payload,
        timestamp: runtimeEvent.timestamp,
      };
      setEvents((prev) => [...prev, event]);
      // Don't auto-select or change current index - let playback continue naturally
    });

    return unsubscribe;
  }, [tracker]);

  // Auto-select latest event ONLY when not playing
  useEffect(() => {
    if (!isPlaying && events.length > 0) {
      setSelectedEvent(events[events.length - 1]);
      setCurrentEventIndex(events.length - 1);
    }
  }, [events.length, isPlaying]);

  // Use refs to avoid stale closures
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const eventsRef = useRef(events);
  const currentEventIndexRef = useRef(currentEventIndex);
  
  // Keep refs updated
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);
  
  useEffect(() => {
    currentEventIndexRef.current = currentEventIndex;
  }, [currentEventIndex]);

  // Playback logic - runs only when isPlaying or speed changes
  useEffect(() => {
    console.log('[Playback] Effect triggered | isPlaying:', isPlayingRef.current, '| speed:', speedRef.current, '| currentIndex:', currentEventIndexRef.current);
    
    if (!isPlayingRef.current) {
      console.log('[Playback] Not playing, clearing interval');
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
        playbackIntervalRef.current = null;
      }
      return;
    }
    
    // Clear any existing interval
    if (playbackIntervalRef.current) {
      console.log('[Playback] Clearing existing interval');
      clearInterval(playbackIntervalRef.current);
    }
    
    // Calculate interval: 1000ms (1 second) per event at 1x speed
    const intervalMs = Math.round(1000 / speedRef.current);
    
    console.log(`[Playback] Creating interval: ${intervalMs}ms (${speedRef.current}x), starting from index: ${currentEventIndexRef.current}`);
    
    // Create interval using refs to avoid stale closures
    const intervalId = setInterval(() => {
      const currentIndex = currentEventIndexRef.current;
      const events = eventsRef.current;
      
      // Check if we're at the end
      if (currentIndex >= events.length - 1) {
        console.log('[Playback] At end of events, waiting for more...');
        return;
      }
      
      // Move to NEXT event (current + 1)
      const nextIndex = currentIndex + 1;
      console.log(`[Playback] Moving to event ${nextIndex} of ${events.length - 1}`);
      setCurrentEventIndex(nextIndex);
    }, intervalMs);
    
    // Store interval ID
    playbackIntervalRef.current = intervalId;
    
    // Cleanup ONLY when isPlaying changes to false
    return () => {
      console.log('[Playback] Cleanup');
      if (!isPlayingRef.current) {
        if (playbackIntervalRef.current) {
          clearInterval(playbackIntervalRef.current);
          playbackIntervalRef.current = null;
        }
      }
    };
  }, [isPlaying, speed]); // ✅ Only isPlaying and speed
  
  // Update selected event when index changes
  useEffect(() => {
    if (currentEventIndex >= 0 && currentEventIndex < events.length) {
      setSelectedEvent(events[currentEventIndex]);
    }
  }, [currentEventIndex, events]);

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  const getRelativeTime = (timestamp: number) => {
    if (events.length === 0) return '0ms';
    return `+${timestamp - events[0].timestamp}ms`;
  };

  const copyJSON = () => {
    if (selectedEvent) {
      navigator.clipboard.writeText(JSON.stringify(selectedEvent.payload, null, 2));
      toast.success({
        title: 'Copied to clipboard!',
        description: 'Event payload copied successfully',
      });
    }
  };

  const downloadEvent = () => {
    if (selectedEvent) {
      const dataStr = JSON.stringify(selectedEvent, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', `event-${selectedEvent.id}.json`);
      linkElement.click();
    }
  };

  const getEventStats = () => {
    return {
      total: events.length,
      error: events.filter((e) => e.type === 'error').length,
      api: events.filter((e) => e.type === 'api').length,
      state: events.filter((e) => e.type === 'state').length,
      async: events.filter((e) => e.type === 'async').length,
      function: events.filter((e) => e.type === 'function').length,
    };
  };

  const stats = getEventStats();

  const toggleBookmark = (eventId: string) => {
    setBookmarkedEvents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(eventId)) {
        newSet.delete(eventId);
      } else {
        newSet.add(eventId);
      }
      return newSet;
    });
  };

  const exportTimeline = () => {
    if (events.length === 0) {
      toast.warning({
        title: 'No events to export',
        description: 'Record some events first',
      });
      return;
    }

    const json = JSON.stringify({
      events,
      bookmarkedEvents: Array.from(bookmarkedEvents),
      exportedAt: new Date().toISOString(),
      version: '2.0',
    }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timeline-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success({
      title: 'Timeline exported!',
      description: `${events.length} events saved to JSON file`,
    });
  };

  const importTimeline = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const loadingToast = toast.loading({
        title: 'Importing timeline...',
        description: 'Reading file',
      });

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          
          // Validate the imported data
          if (!data.events || !Array.isArray(data.events)) {
            throw new Error('Invalid file format: missing events array');
          }
          
          const eventCount = data.events.length;
          const bookmarkCount = data.bookmarkedEvents?.length || 0;
          const exportDate = data.exportedAt ? new Date(data.exportedAt).toLocaleString() : 'Unknown';
          const version = data.version || '1.0';
          
          // Import events
          setEvents(data.events);
          
          // Import bookmarks if available
          if (data.bookmarkedEvents) {
            setBookmarkedEvents(new Set(data.bookmarkedEvents));
          }
          
          toast.dismiss(loadingToast);
          
          // Show detailed success message
          toast.success({
            title: '✅ Import Successful!',
            description: `${eventCount} events, ${bookmarkCount} bookmarks from ${exportDate}`,
            duration: 5000,
          });
          
          // Show additional info toast
          setTimeout(() => {
            toast.info({
              title: '📋 Imported Data',
              description: `Version: ${version} | File: ${file.name} | Size: ${(file.size / 1024).toFixed(1)} KB`,
              duration: 4000,
            });
          }, 1000);
          
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown error';
          toast.dismiss(loadingToast);
          toast.error({
            title: '❌ Import Failed',
            description: errorMessage,
            duration: 5000,
          });
        }
      };
      reader.onerror = () => {
        toast.dismiss(loadingToast);
        toast.error({
          title: '❌ Read Error',
          description: 'Could not read the file',
          duration: 5000,
        });
      };
      reader.readAsText(file);
    }
    // Reset input
    event.target.value = '';
  };

  const toggleEventType = (type: EventType) => {
    setVisibleEventTypes(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const handleClear = () => {
    if (events.length === 0) return;
    
    const count = events.length;
    tracker.clear();
    setEvents([]);
    setCurrentEventIndex(-1);
    setSelectedEvent(null);
    setIsPlaying(false);
    setBookmarkedEvents(new Set());
    setEventsPerSecond(0);
    
    toast.info({
      title: 'Timeline cleared',
      description: `${count} events removed`,
    });
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.label.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filter === 'all' || event.type === filter;
    const matchesTypeVisibility = visibleEventTypes[event.type];
    return matchesSearch && matchesFilter && matchesTypeVisibility;
  });

  return (
    <div className="h-screen flex overflow-hidden bg-gradient-to-br from-background to-background/80">
      {/* Main Container */}
      <div className="h-full w-full flex flex-col">
        
        {/* ===== TOP BAR ===== */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-border/50 backdrop-blur-xl bg-card/60 shadow-lg shadow-black/5">
          <div className="flex items-center gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-primary/10">
                <Film className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground tracking-tight">Debug Timeline</h2>
                <p className="text-xs text-muted-foreground">Runtime Event Recorder</p>
              </div>
            </div>

            {/* Status Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border border-border/50">
              <motion.div
                animate={{ scale: isRecording ? [1, 1.3, 1] : 1 }}
                transition={{ repeat: isRecording ? Infinity : 0, duration: 1.5 }}
              >
                <Circle className="w-2 h-2" fill={isRecording ? '#ef4444' : '#71717a'} />
              </motion.div>
              <span className={cn(
                "text-xs font-medium",
                isRecording ? "text-red-500" : "text-muted-foreground"
              )}>
                {isRecording ? 'Recording' : 'Paused'}
              </span>
            </div>

            {/* Event Counter */}
            {events.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
                <Layers className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold text-primary">{events.length} events</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsRecording(!isRecording)}
              variant={isRecording ? "destructive" : "default"}
              size="sm"
              className="gap-2"
            >
              {isRecording ? <Pause className="w-4 h-4" /> : <Circle className="w-3 h-3 fill-current" />}
              {isRecording ? 'Stop' : 'Record'}
            </Button>

            <Button
              onClick={() => setShowStats(!showStats)}
              variant="outline"
              size="icon"
              className="relative"
            >
              <BarChart3 className="w-4 h-4" />
              {events.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center">
                  {stats.total}
                </span>
              )}
            </Button>

            <Button
              onClick={exportTimeline}
              variant="outline"
              size="sm"
              className="gap-2"
              disabled={events.length === 0}
            >
              <Download className="w-4 h-4" />
              <span className="hidden lg:inline">Export</span>
            </Button>

            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden lg:inline">Import</span>
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={importTimeline}
              className="hidden"
            />

            <Button
              onClick={() => setIsDark(!isDark)}
              variant="outline"
              size="icon"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            <Button
              onClick={() => setShowShortcuts(!showShortcuts)}
              variant="outline"
              size="icon"
              title="Keyboard Shortcuts"
            >
              <Keyboard className="w-4 h-4" />
            </Button>

            <Button
              onClick={handleClear}
              variant="outline"
              size="icon"
              disabled={events.length === 0}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* ===== STATS MODAL ===== */}
        <AnimatePresence>
          {showStats && (
            <motion.div
              className="fixed inset-0 flex items-center justify-center z-50 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowStats(false)}
            >
              <motion.div
                className="p-6 rounded-2xl border bg-card/95 backdrop-blur-md min-w-[450px] shadow-2xl"
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <BarChart3 className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground">Statistics</h3>
                  </div>
                  <Button onClick={() => setShowStats(false)} variant="ghost" size="icon">
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                    <p className="text-xs text-muted-foreground mb-1">Total Events</p>
                    <p className="text-3xl font-bold text-primary">{stats.total}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-destructive/10 to-destructive/5 border border-destructive/20">
                    <p className="text-xs text-muted-foreground mb-1">Errors</p>
                    <p className="text-3xl font-bold text-destructive">{stats.error}</p>
                  </div>
                </div>

                {/* Breakdown */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Event Breakdown</h4>
                  {(['api', 'error', 'state', 'async', 'function'] as const).map((type) => {
                    const Icon = eventIcons[type];
                    const percentage = stats.total > 0 ? (stats[type] / stats.total) * 100 : 0;
                    
                    return (
                      <div key={type} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: eventColors[type] }} />
                            <Icon className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm capitalize text-muted-foreground">{eventLabels[type]}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-foreground w-8 text-right">{stats[type]}</span>
                            <span className="text-xs text-muted-foreground w-10 text-right">{percentage.toFixed(0)}%</span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: eventColors[type] }}
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===== KEYBOARD SHORTCUTS MODAL ===== */}
        <AnimatePresence>
          {showShortcuts && (
            <motion.div
              className="fixed inset-0 flex items-center justify-center z-50 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowShortcuts(false)}
            >
              <motion.div
                className="p-6 rounded-2xl border bg-card/95 backdrop-blur-md min-w-[500px] shadow-2xl"
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Keyboard className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground">Keyboard Shortcuts</h3>
                  </div>
                  <Button onClick={() => setShowShortcuts(false)} variant="ghost" size="icon">
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { keys: ['Space'], action: 'Play/Pause' },
                    { keys: ['←'], action: 'Previous Event' },
                    { keys: ['→'], action: 'Next Event' },
                    { keys: ['R'], action: 'Toggle Recording' },
                    { keys: ['C'], action: 'Clear All' },
                    { keys: ['S'], action: 'Toggle Stats' },
                    { keys: ['D'], action: 'Toggle Theme' },
                    { keys: ['B'], action: 'Bookmark Event' },
                    { keys: ['E'], action: 'Export/Import' },
                    { keys: ['H'], action: 'Show Shortcuts' },
                    { keys: ['1-5'], action: 'Toggle Event Types' },
                  ].map((shortcut, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                      <span className="text-sm text-foreground">{shortcut.action}</span>
                      <div className="flex items-center gap-1.5">
                        {shortcut.keys.map((key, i) => (
                          <kbd key={i} className="px-2 py-1 rounded-md bg-background border border-border text-xs font-mono font-medium">
                            {key}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ===== EVENT TYPE VISIBILITY ===== */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* LEFT PANEL - Timeline & Events */}
          <div className="flex-1 flex flex-col border-r border-border/50 overflow-hidden">
            
            {/* Event Type Visibility Toggles */}
            <div className="px-6 py-3 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mr-2">Visible:</span>
                {(['error', 'api', 'state', 'async', 'function'] as const).map((type) => {
                  const Icon = eventIcons[type];
                  const isVisible = visibleEventTypes[type];
                  return (
                    <Button
                      key={type}
                      onClick={() => toggleEventType(type)}
                      variant={isVisible ? "outline" : "ghost"}
                      size="sm"
                      className={cn(
                        "h-7 px-2 gap-1.5 text-xs",
                        isVisible ? "border-border/50" : "opacity-50"
                      )}
                      style={isVisible ? { borderColor: eventColors[type], color: eventColors[type] } : {}}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {isVisible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                    </Button>
                  );
                })}
                <div className="flex-1" />
                {bookmarkedEvents.size > 0 && (
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary/10">
                    <Bookmark className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-medium text-primary">{bookmarkedEvents.size}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline Section */}
            <div className="p-6 border-b border-border/50">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">Timeline</h3>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                    {events.length} events
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Zoom:</span>
                  <input
                    type="range"
                    min="0.5"
                    max="8"
                    step="0.5"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-24 accent-primary"
                  />
                  <span className="text-xs font-mono text-muted-foreground w-12">{zoom.toFixed(1)}x</span>
                </div>
              </div>

              {/* Timeline Track */}
              <div
                ref={timelineRef}
                className="relative h-24 rounded-xl overflow-hidden border border-border/50 bg-gradient-to-b from-muted/30 to-muted/50 shadow-inner"
              >
                {/* Center Line */}
                <div className="absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

                {/* Event Markers */}
                <div className="absolute inset-0 flex items-center px-4">
                  {events.map((event, index) => {
                    const position = events.length > 1 ? (index / (events.length - 1)) * 100 : 50;
                    const Icon = eventIcons[event.type];
                    const isActive = index === currentEventIndex;

                    return (
                      <motion.div
                        key={event.id}
                        className="absolute"
                        style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        whileHover={{ scale: 1.5 }}
                      >
                        <button
                          onClick={() => {
                            setCurrentEventIndex(index);
                            setSelectedEvent(event);
                            setIsPlaying(false);
                          }}
                          className="relative group"
                        >
                          {/* Glow Effect */}
                          {isActive && (
                            <motion.div
                              className="absolute inset-0 rounded-full"
                              style={{ 
                                backgroundColor: eventColors[event.type],
                                boxShadow: `0 0 20px ${eventColors[event.type]}`
                              }}
                              animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                              transition={{ duration: 1.5, repeat: Infinity }}
                            />
                          )}
                          
                          {/* Marker Dot */}
                          <div
                            className="w-3 h-3 rounded-full transition-all relative z-10"
                            style={{
                              backgroundColor: isActive ? '#ffffff' : eventColors[event.type],
                              boxShadow: isActive ? `0 0 16px ${eventColors[event.type]}` : 'none',
                              transform: isActive ? 'scale(1.3)' : 'scale(1)',
                            }}
                          />
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                            <div className="rounded-lg px-3 py-2 whitespace-nowrap bg-card/95 backdrop-blur-md border shadow-xl">
                              <div className="flex items-center gap-2 mb-1">
                                <Icon className="w-3.5 h-3.5" style={{ color: eventColors[event.type] }} />
                                <span className="text-sm font-medium text-foreground">{event.label}</span>
                              </div>
                              <p className="text-xs text-muted-foreground font-mono">
                                {formatTimestamp(event.timestamp)}
                              </p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {getRelativeTime(event.timestamp)}
                              </p>
                            </div>
                          </div>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Playhead */}
                {currentEventIndex >= 0 && events.length > 0 && (
                  <motion.div
                    className="absolute top-0 bottom-0 w-0.5 bg-primary z-30"
                    style={{ boxShadow: '0 0 12px rgba(99, 102, 241, 0.6)' }}
                    initial={false}
                    animate={{
                      left: `${events.length > 1 ? (currentEventIndex / (events.length - 1)) * 100 : 50}%`,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  >
                    {/* Playhead Handle */}
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-lg" />
                  </motion.div>
                )}
              </div>
            </div>

            {/* Playback Controls */}
            <div className="px-6 py-4 border-b border-border/50 bg-muted/20">
              <div className="flex items-center justify-between">
                {/* Center Controls */}
                <div className="flex items-center gap-3 flex-1 justify-center">
                  <Button
                    onClick={() => {
                      if (currentEventIndex > 0) {
                        const newIndex = currentEventIndex - 1;
                        setCurrentEventIndex(newIndex);
                        setSelectedEvent(events[newIndex]);
                        setIsPlaying(false);
                      }
                    }}
                    disabled={currentEventIndex <= 0}
                    variant="outline"
                    size="icon"
                    className="rounded-full"
                  >
                    <SkipBack className="w-4 h-4" />
                  </Button>

                  <Button
                    onClick={() => setIsPlaying(!isPlaying)}
                    disabled={events.length === 0}
                    className="h-14 w-14 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/30"
                  >
                    {isPlaying ? (
                      <Pause className="w-6 h-6" />
                    ) : (
                      <Play className="w-6 h-6 ml-0.5" />
                    )}
                  </Button>

                  <Button
                    onClick={() => {
                      if (currentEventIndex < events.length - 1) {
                        const newIndex = currentEventIndex + 1;
                        setCurrentEventIndex(newIndex);
                        setSelectedEvent(events[newIndex]);
                        setIsPlaying(false);
                      }
                    }}
                    disabled={currentEventIndex >= events.length - 1}
                    variant="outline"
                    size="icon"
                    className="rounded-full"
                  >
                    <SkipForward className="w-4 h-4" />
                  </Button>
                </div>

                {/* Performance Metrics */}
                <div className="flex items-center gap-3">
                  {/* Speed Control */}
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border-2 border-border/50 shadow-sm relative group">
                    <Zap className={cn(
                      "w-4 h-4 transition-colors",
                      speed >= 2 ? "text-amber-500" : 
                      speed >= 1 ? "text-primary" : "text-emerald-500"
                    )} />
                    <select
                      value={speed}
                      onChange={(e) => {
                        const newSpeed = parseFloat(e.target.value);
                        setSpeed(newSpeed);
                      }}
                      className="bg-transparent text-sm font-bold text-foreground border-none focus:outline-none cursor-pointer appearance-none pr-6 min-w-[70px]"
                    >
                      <option value={0.25} className="bg-background text-foreground">0.25x</option>
                      <option value={0.5} className="bg-background text-foreground">0.5x</option>
                      <option value={0.75} className="bg-background text-foreground">0.75x</option>
                      <option value={1} className="bg-background text-foreground">1x</option>
                      <option value={1.25} className="bg-background text-foreground">1.25x</option>
                      <option value={1.5} className="bg-background text-foreground">1.5x</option>
                      <option value={2} className="bg-background text-foreground">2x</option>
                      <option value={3} className="bg-background text-foreground">3x</option>
                      <option value={4} className="bg-background text-foreground">4x</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                      <ChevronDown className="w-3 h-3" />
                    </div>
                  </div>
                  
                  {/* Events/sec */}
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card border-2 border-border/50 shadow-sm">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[9px] text-muted-foreground uppercase font-bold">Events/s</span>
                      <span className="text-sm font-bold text-primary">{eventsPerSecond}</span>
                    </div>
                  </div>
                  
                  {/* Total */}
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card border-2 border-border/50 shadow-sm">
                    <Layers className="w-4 h-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[9px] text-muted-foreground uppercase font-bold">Total</span>
                      <span className="text-sm font-bold text-primary">{events.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Event List */}
            <div className="flex-1 overflow-auto p-4">
              {/* Search & Filter */}
              <div className="flex items-center gap-2 mb-4">
                <SearchInput
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1"
                />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="px-4 py-2.5 h-12 rounded-xl border-2 border-border/60 bg-background text-foreground text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary focus-visible:border-primary transition-all duration-200 hover:border-border/80"
                >
                  <option value="all">All Types</option>
                  <option value="api">🌐 API</option>
                  <option value="error">❌ Error</option>
                  <option value="state">🔄 State</option>
                  <option value="async">⏱ Async</option>
                  <option value="function">⚡ Function</option>
                </select>
              </div>

              {/* Events */}
              <div className="space-y-1.5">
                <AnimatePresence>
                  {filteredEvents.map((event, index) => {
                    const Icon = eventIcons[event.type];
                    const isSelected = selectedEvent?.id === event.id;

                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className={cn(
                          "group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200",
                          isSelected 
                            ? "bg-primary/10 border-primary/50 shadow-md shadow-primary/10" 
                            : "bg-card/50 border-border/50 hover:bg-muted/50 hover:border-border"
                        )}
                        onClick={() => {
                          setCurrentEventIndex(index);
                          setSelectedEvent(event);
                          setIsPlaying(false);
                        }}
                      >
                        {/* Icon */}
                        <div className="p-2 rounded-md" style={{ backgroundColor: `${eventColors[event.type]}20` }}>
                          <Icon className="w-4 h-4" style={{ color: eventColors[event.type] }} />
                        </div>
                        
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{event.label}</p>
                          <p className="text-xs text-muted-foreground font-mono">{formatTimestamp(event.timestamp)}</p>
                        </div>
                        
                        {/* Type Badge */}
                        <span className={cn(
                          "px-2 py-1 rounded-md text-xs font-semibold uppercase tracking-wide",
                          isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                        )}>
                          {event.type}
                        </span>

                        {/* Chevron */}
                        <ChevronRight className={cn(
                          "w-4 h-4 text-muted-foreground transition-opacity",
                          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        )} />
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {filteredEvents.length === 0 && (
                  <div className="text-center py-12">
                    <Film className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                    <p className="text-sm text-muted-foreground">No events found</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL - Event Details */}
          <div className="w-[450px] flex flex-col overflow-hidden bg-card/30">
            {selectedEvent ? (
              <>
                {/* Header */}
                <div className="p-5 border-b border-border/50">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${eventColors[selectedEvent.type]}15` }}>
                      {(() => {
                        const Icon = eventIcons[selectedEvent.type];
                        return <Icon className="w-5 h-5" style={{ color: eventColors[selectedEvent.type] }} />;
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-foreground truncate mb-1">{selectedEvent.label}</h3>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                        <span className="px-2 py-0.5 rounded bg-muted font-semibold uppercase">{selectedEvent.type}</span>
                        <span>•</span>
                        <span>{formatTimestamp(selectedEvent.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Event ID: <code className="px-1.5 py-0.5 rounded bg-muted font-mono">{selectedEvent.id.slice(0, 12)}...</code>
                  </p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-border/50">
                  {(['payload', 'analysis'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={cn(
                        "flex-1 px-4 py-3 text-sm font-medium transition-all relative",
                        activeTab === tab
                          ? "text-primary bg-primary/5"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                      )}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      {activeTab === tab && (
                        <motion.div
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                          layoutId="activeTab"
                        />
                      )}
                    </button>
                  ))}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto p-5">
                  {activeTab === 'payload' && (
                    <div className="space-y-4">
                      <div className="rounded-lg border border-border/50 overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-muted/30 border-b border-border/50">
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">JSON Payload</span>
                          <div className="flex items-center gap-1">
                            <Button onClick={copyJSON} variant="ghost" size="sm" className="h-7 px-2 text-xs">
                              <Copy className="w-3.5 h-3.5 mr-1.5" />
                              {copySuccess ? 'Copied!' : 'Copy'}
                            </Button>
                            <Button onClick={downloadEvent} variant="ghost" size="sm" className="h-7 px-2 text-xs">
                              <Download className="w-3.5 h-3.5 mr-1.5" />
                              Save
                            </Button>
                          </div>
                        </div>
                        <pre className="p-4 bg-muted/20 text-foreground text-xs overflow-auto max-h-[400px] font-mono leading-relaxed">
                          {JSON.stringify(selectedEvent.payload, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {activeTab === 'analysis' && (
                    <div className="space-y-4">
                      {/* Event Details Card */}
                      <div className="p-5 rounded-xl border bg-card/50 shadow-lg">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${eventColors[selectedEvent.type]}20` }}>
                            {(() => {
                              const Icon = eventIcons[selectedEvent.type];
                              return <Icon className="w-5 h-5" style={{ color: eventColors[selectedEvent.type] }} />;
                            })()}
                          </div>
                          <div>
                            <h4 className="text-lg font-bold text-foreground">Event Analysis</h4>
                            <p className="text-xs text-muted-foreground">Detailed information about this event</p>
                          </div>
                        </div>

                        {/* Event Info Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="p-3 rounded-lg bg-background border border-border/50">
                            <div className="flex items-center gap-2 mb-1">
                              <Layers className="w-4 h-4 text-primary" />
                              <span className="text-xs text-muted-foreground">Type</span>
                            </div>
                            <p className="text-sm font-semibold text-foreground uppercase">{selectedEvent.type}</p>
                          </div>
                          
                          <div className="p-3 rounded-lg bg-background border border-border/50">
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="w-4 h-4 text-primary" />
                              <span className="text-xs text-muted-foreground">Time</span>
                            </div>
                            <p className="text-sm font-semibold text-foreground font-mono">{formatTimestamp(selectedEvent.timestamp)}</p>
                          </div>
                          
                          <div className="p-3 rounded-lg bg-background border border-border/50">
                            <div className="flex items-center gap-2 mb-1">
                              <Calendar className="w-4 h-4 text-primary" />
                              <span className="text-xs text-muted-foreground">Date</span>
                            </div>
                            <p className="text-sm font-semibold text-foreground">{new Date(selectedEvent.timestamp).toLocaleDateString()}</p>
                          </div>
                          
                          <div className="p-3 rounded-lg bg-background border border-border/50">
                            <div className="flex items-center gap-2 mb-1">
                              <Hash className="w-4 h-4 text-primary" />
                              <span className="text-xs text-muted-foreground">Event ID</span>
                            </div>
                            <p className="text-xs font-semibold text-foreground font-mono break-all">{selectedEvent.id}</p>
                          </div>
                        </div>

                        {/* Relative Time */}
                        <div className="p-3 rounded-lg bg-muted/30 border border-border/50 mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Timer className="w-4 h-4 text-primary" />
                            <span className="text-xs font-semibold text-muted-foreground uppercase">Relative Time</span>
                          </div>
                          <p className="text-sm font-mono text-foreground">
                            {getRelativeTime(selectedEvent.timestamp)} from start
                          </p>
                          {currentEventIndex > 0 && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Event #{currentEventIndex + 1} of {events.length}
                            </p>
                          )}
                        </div>

                        {/* Payload Preview */}
                        {selectedEvent.payload && Object.keys(selectedEvent.payload).length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Code2 className="w-4 h-4 text-primary" />
                              <span className="text-xs font-semibold text-muted-foreground uppercase">Payload Preview</span>
                            </div>
                            <div className="p-3 rounded-lg bg-background border border-border/50 overflow-auto max-h-48">
                              <pre className="text-xs font-mono text-foreground leading-relaxed">
                                {JSON.stringify(selectedEvent.payload, null, 2).slice(0, 500)}
                                {JSON.stringify(selectedEvent.payload, null, 2).length > 500 && '...'}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Error-Specific Analysis */}
                      {selectedEvent.type === 'error' && (
                        <>
                          {/* Error Card */}
                          <div className="p-4 rounded-xl border bg-destructive/10 border-destructive/30 shadow-lg shadow-destructive/10">
                            <div className="flex items-center gap-2.5 mb-3">
                              <AlertCircle className="w-5 h-5 text-destructive" />
                              <h4 className="text-destructive font-bold">Error Details</h4>
                            </div>
                            <div className="space-y-3">
                              <div>
                                <span className="text-xs text-muted-foreground uppercase font-semibold">Message</span>
                                <p className="text-sm text-foreground leading-relaxed mt-1">
                                  {selectedEvent.payload.message || 'An error occurred'}
                                </p>
                              </div>
                              {selectedEvent.payload.stack && (
                                <div>
                                  <span className="text-xs text-muted-foreground uppercase font-semibold">Stack Trace</span>
                                  <div className="p-3 rounded-lg bg-background border border-border/50 mt-1 overflow-auto max-h-32">
                                    <pre className="text-xs font-mono text-destructive leading-relaxed whitespace-pre-wrap">
                                      {selectedEvent.payload.stack}
                                    </pre>
                                  </div>
                                </div>
                              )}
                              {selectedEvent.payload.source && (
                                <div className="flex items-center gap-2 mt-2">
                                  <Badge variant="destructive">Source: {selectedEvent.payload.source}</Badge>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Event Chain */}
                          {events.slice(Math.max(0, currentEventIndex - 5), currentEventIndex).length > 0 && (
                            <div className="p-4 rounded-xl border bg-card/50 shadow-lg">
                              <div className="flex items-center gap-2 mb-4">
                                <Layers className="w-5 h-5 text-primary" />
                                <h4 className="text-lg font-bold text-foreground">Event Chain (Last 5)</h4>
                              </div>
                              <div className="space-y-2">
                                {events.slice(Math.max(0, currentEventIndex - 5), currentEventIndex).map((event, idx, arr) => {
                                  const Icon = eventIcons[event.type];
                                  return (
                                    <div key={event.id} className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${eventColors[event.type]}20` }}>
                                        <Icon className="w-4 h-4" style={{ color: eventColors[event.type] }} />
                                      </div>
                                      <div className="flex-1 min-w-0 p-3 rounded-lg border bg-card/50 hover:bg-muted/30 transition-all">
                                        <p className="text-sm font-medium text-foreground truncate">{event.label}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Badge variant="outline" className="text-xs">{event.type}</Badge>
                                          <span className="text-xs text-muted-foreground font-mono">{formatTimestamp(event.timestamp)}</span>
                                        </div>
                                      </div>
                                      {idx < arr.length - 1 && (
                                        <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                                      )}
                                    </div>
                                  );
                                })}
                                {/* Current Error */}
                                <div className="flex items-center gap-2.5 mt-3">
                                  <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-destructive/20">
                                    <AlertCircle className="w-4 h-4 text-destructive" />
                                  </div>
                                  <div className="flex-1 min-w-0 p-3 rounded-lg border-2 border-destructive bg-destructive/10">
                                    <p className="text-sm font-bold text-destructive">Current Error</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="destructive" className="text-xs">Error</Badge>
                                      <span className="text-xs text-muted-foreground font-mono">{formatTimestamp(selectedEvent.timestamp)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Recommendations */}
                          <div className="p-4 rounded-xl border bg-amber-500/10 border-amber-500/30 shadow-lg">
                            <div className="flex items-center gap-2.5 mb-3">
                              <Lightbulb className="w-5 h-5 text-amber-500" />
                              <h4 className="text-amber-500 font-bold">Debugging Tips</h4>
                            </div>
                            <ul className="space-y-2 text-sm text-foreground">
                              <li className="flex items-start gap-2">
                                <span className="text-amber-500 mt-1">•</span>
                                Check the event chain above for potential causes
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="text-amber-500 mt-1">•</span>
                                Look for failed API calls or state changes before the error
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="text-amber-500 mt-1">•</span>
                                Use the timeline to replay events leading to this error
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="text-amber-500 mt-1">•</span>
                                Export this session to share with your team
                              </li>
                            </ul>
                          </div>
                        </>
                      )}

                      {/* Non-Error Event Analysis */}
                      {selectedEvent.type !== 'error' && (
                        <div className="p-4 rounded-xl border bg-card/50 shadow-lg">
                          <div className="flex items-center gap-2 mb-4">
                            <TrendingUp className="w-5 h-5 text-primary" />
                            <h4 className="text-lg font-bold text-foreground">Event Context</h4>
                          </div>
                          
                          {/* Surrounding Events */}
                          <div className="space-y-3">
                            <div className="text-sm text-muted-foreground">
                              This <span className="font-semibold text-foreground">{selectedEvent.type}</span> event occurred at position{' '}
                              <span className="font-mono text-primary">#{currentEventIndex + 1}</span> in the timeline.
                            </div>
                            
                            {currentEventIndex > 0 && (
                              <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                                <div className="text-xs text-muted-foreground mb-1">Previous Event</div>
                                <div className="flex items-center gap-2">
                                  {(() => {
                                    const prevEvent = events[currentEventIndex - 1];
                                    const PrevIcon = eventIcons[prevEvent.type];
                                    return (
                                      <>
                                        <div className="w-6 h-6 rounded flex items-center justify-center" style={{ backgroundColor: `${eventColors[prevEvent.type]}20` }}>
                                          <PrevIcon className="w-3.5 h-3.5" style={{ color: eventColors[prevEvent.type] }} />
                                        </div>
                                        <span className="text-sm font-medium text-foreground truncate">{prevEvent.label}</span>
                                        <Badge variant="outline" className="text-xs">{prevEvent.type}</Badge>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                            
                            {currentEventIndex < events.length - 1 && (
                              <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                                <div className="text-xs text-muted-foreground mb-1">Next Event</div>
                                <div className="flex items-center gap-2">
                                  {(() => {
                                    const nextEvent = events[currentEventIndex + 1];
                                    const NextIcon = eventIcons[nextEvent.type];
                                    return (
                                      <>
                                        <div className="w-6 h-6 rounded flex items-center justify-center" style={{ backgroundColor: `${eventColors[nextEvent.type]}20` }}>
                                          <NextIcon className="w-3.5 h-3.5" style={{ color: eventColors[nextEvent.type] }} />
                                        </div>
                                        <span className="text-sm font-medium text-foreground truncate">{nextEvent.label}</span>
                                        <Badge variant="outline" className="text-xs">{nextEvent.type}</Badge>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center p-8">
                <div>
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-muted/30 flex items-center justify-center">
                    <Film className="w-10 h-10 text-muted-foreground opacity-40" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Event Selected</h3>
                  <p className="text-sm text-muted-foreground max-w-[250px] mx-auto">
                    Select an event from the timeline or event list to view its details
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
