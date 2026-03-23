import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Circle,
  Play,
  Pause,
  StopCircle,
  SkipBack,
  SkipForward,
  Film,
  Sun,
  Moon,
  Trash2,
  Search,
  ChevronDown,
  Copy,
  Download,
  BarChart3,
  AlertCircle,
  Globe,
  Zap,
  RefreshCw,
  Clock,
  Check,
  X,
  Activity,
} from 'lucide-react';

interface Event {
  id: string;
  type: 'error' | 'api' | 'state' | 'async' | 'function';
  label: string;
  payload: any;
  timestamp: number;
}

interface PremiumTimelineDebuggerProps {
  events: Event[];
  onClear: () => void;
}

const eventColors = {
  error: '#EF4444',
  api: '#3B82F6',
  state: '#10B981',
  async: '#8B5CF6',
  function: '#F59E0B',
};

const eventIcons = {
  error: AlertCircle,
  api: Globe,
  state: RefreshCw,
  async: Activity,
  function: Zap,
};

export function PremiumTimelineDebugger({ events, onClear }: PremiumTimelineDebuggerProps) {
  const [isRecording, setIsRecording] = useState(true);
  const [isDark, setIsDark] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentEventIndex, setCurrentEventIndex] = useState(-1);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'payload' | 'diff' | 'context' | 'analysis'>('payload');
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (events.length > 0) {
      setSelectedEvent(events[events.length - 1]);
      setCurrentEventIndex(events.length - 1);
    }
  }, [events]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && currentEventIndex < events.length - 1) {
      interval = setInterval(() => {
        setCurrentEventIndex((prev) => {
          const next = prev + 1;
          if (next >= events.length) {
            setIsPlaying(false);
            return prev;
          }
          setSelectedEvent(events[next]);
          return next;
        });
      }, 1000 / speed);
    } else if (currentEventIndex >= events.length - 1) {
      setIsPlaying(false);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentEventIndex, events, speed]);

  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.label.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filter === 'all' || event.type === filter;
    return matchesSearch && matchesFilter;
  });

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  const getRelativeTime = (timestamp: number) => {
    if (events.length === 0) return '0ms';
    const firstTime = events[0].timestamp;
    return `+${timestamp - firstTime}ms`;
  };

  const copyJSON = () => {
    if (selectedEvent) {
      const textToCopy = JSON.stringify(selectedEvent.payload, null, 2);
      const textArea = document.createElement('textarea');
      textArea.value = textToCopy;
      textArea.style.position = 'fixed';
      textArea.style.top = '0';
      textArea.style.left = '0';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      try {
        document.execCommand('copy');
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (err) {
        console.error('Failed to copy:', err);
      }
      
      document.body.removeChild(textArea);
    }
  };

  const downloadEvent = () => {
    if (selectedEvent) {
      const dataStr = JSON.stringify(selectedEvent, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const exportFileDefaultName = `event-${selectedEvent.id}.json`;
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    }
  };

  const getEventStats = () => {
    const stats = {
      total: events.length,
      error: events.filter((e) => e.type === 'error').length,
      api: events.filter((e) => e.type === 'api').length,
      state: events.filter((e) => e.type === 'state').length,
      async: events.filter((e) => e.type === 'async').length,
      function: events.filter((e) => e.type === 'function').length,
    };
    return stats;
  };

  const renderAnalysis = () => {
    if (!selectedEvent) return null;

    if (selectedEvent.type === 'error') {
      const relatedEvents = events.slice(Math.max(0, currentEventIndex - 3), currentEventIndex);
      return (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border" 
            style={{ 
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)',
              borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : 'rgba(239, 68, 68, 0.2)',
              boxShadow: '0 0 20px rgba(239, 68, 68, 0.15)'
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-5 h-5 text-[#EF4444]" />
              <h4 style={{ color: '#EF4444' }}>Error Detected</h4>
            </div>
            <p className="text-sm" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
              {selectedEvent.payload.message || 'An error occurred'}
            </p>
          </div>

          {relatedEvents.length > 0 && (
            <div>
              <h4 className="mb-3" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                💡 Event Chain
              </h4>
              <div className="space-y-2">
                {relatedEvents.map((event, idx) => {
                  const Icon = eventIcons[event.type];
                  return (
                    <div key={event.id} className="flex items-center gap-3">
                      <div
                        className="flex items-center gap-3 flex-1 p-3 rounded-lg border"
                        style={{
                          backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                          borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
                        }}
                      >
                        <Icon className="w-4 h-4" style={{ color: eventColors[event.type] }} />
                        <div className="flex-1">
                          <p className="text-sm" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                            {event.label}
                          </p>
                          <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                            {formatTimestamp(event.timestamp)}
                          </p>
                        </div>
                      </div>
                      {idx < relatedEvents.length - 1 && (
                        <div className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                          →
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-3 flex-1 p-3 rounded-lg border"
                    style={{
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)',
                      borderColor: 'rgba(239, 68, 68, 0.3)',
                    }}
                  >
                    <AlertCircle className="w-4 h-4 text-[#EF4444]" />
                    <div className="flex-1">
                      <p className="text-sm" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                        {selectedEvent.label}
                      </p>
                      <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                        {formatTimestamp(selectedEvent.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div
          className="p-4 rounded-xl border"
          style={{
            backgroundColor: isDark ? '#11161C' : '#F5F5F5',
            borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
          }}
        >
          <h4 className="mb-2" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
            Event Summary
          </h4>
          <div className="flex items-center gap-2 mb-2">
            {(() => {
              const Icon = eventIcons[selectedEvent.type];
              return <Icon className="w-4 h-4" style={{ color: eventColors[selectedEvent.type] }} />;
            })()}
            <span className="text-sm" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
              {selectedEvent.label}
            </span>
          </div>
          <p className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
            Type: {selectedEvent.type.toUpperCase()} • {formatTimestamp(selectedEvent.timestamp)}
          </p>
        </div>
      </div>
    );
  };

  const stats = getEventStats();

  return (
    <div
      className="h-full flex flex-col overflow-hidden"
      style={{ backgroundColor: isDark ? '#0B0F14' : '#FFFFFF' }}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b backdrop-blur-sm"
        style={{
          backgroundColor: isDark ? 'rgba(17, 22, 28, 0.8)' : 'rgba(255, 255, 255, 0.8)',
          borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
        }}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5" style={{ color: isDark ? '#3B82F6' : '#3B82F6' }} />
            <h2 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>Debug Timeline</h2>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ backgroundColor: isDark ? '#11161C' : '#F5F5F5' }}>
            <motion.div
              animate={{ scale: isRecording ? [1, 1.3, 1] : 1 }}
              transition={{ repeat: isRecording ? Infinity : 0, duration: 1.5 }}
            >
              <Circle
                className="w-2 h-2"
                fill={isRecording ? '#EF4444' : '#9DA7B3'}
                stroke="none"
              />
            </motion.div>
            <span className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
              {isRecording ? 'Recording' : 'Paused'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRecording(!isRecording)}
            className="px-3 py-1.5 rounded-lg transition-all text-sm"
            style={{
              backgroundColor: isDark ? '#11161C' : '#F5F5F5',
              color: isDark ? '#E6EDF3' : '#000000',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
            }}
          >
            {isRecording ? '⏸ Pause' : '⏺ Record'}
          </button>

          <button
            onClick={() => setShowStats(!showStats)}
            className="p-2 rounded-lg transition-all"
            style={{
              backgroundColor: isDark ? '#11161C' : '#F5F5F5',
              color: isDark ? '#E6EDF3' : '#000000',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
            }}
            title="Stats"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg transition-all"
            style={{
              backgroundColor: isDark ? '#11161C' : '#F5F5F5',
              color: isDark ? '#E6EDF3' : '#000000',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
            }}
            title="Toggle Theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onClear}
            className="p-2 rounded-lg transition-all"
            style={{
              backgroundColor: isDark ? '#11161C' : '#F5F5F5',
              color: isDark ? '#E6EDF3' : '#000000',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
            }}
            title="Clear"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Modal */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowStats(false)}
          >
            <motion.div
              className="p-6 rounded-xl border backdrop-blur-md"
              style={{
                backgroundColor: isDark ? 'rgba(17, 22, 28, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                minWidth: '400px',
              }}
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>📊 Statistics</h3>
                <button onClick={() => setShowStats(false)}>
                  <X className="w-5 h-5" style={{ color: isDark ? '#9DA7B3' : '#717182' }} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                    Total Events
                  </span>
                  <span className="font-semibold" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                    {stats.total}
                  </span>
                </div>

                {(['api', 'error', 'state', 'async', 'function'] as const).map((type) => (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: eventColors[type] }}
                        />
                        <span className="text-sm capitalize" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                          {type}
                        </span>
                      </div>
                      <span className="text-sm font-medium" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                        {stats[type]}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: isDark ? '#11161C' : '#F5F5F5' }}>
                      <div
                        className="h-full transition-all"
                        style={{
                          width: stats.total > 0 ? `${(stats[type] / stats.total) * 100}%` : '0%',
                          backgroundColor: eventColors[type],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Timeline */}
        <div className="flex-1 flex flex-col border-r" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
          {/* Timeline */}
          <div className="p-6 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>Timeline</h3>
                <span className="text-sm px-2 py-1 rounded" style={{ backgroundColor: isDark ? '#11161C' : '#F5F5F5', color: isDark ? '#9DA7B3' : '#717182' }}>
                  {events.length} events
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                  Zoom:
                </span>
                <input
                  type="range"
                  min="0.5"
                  max="8"
                  step="0.5"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm w-12" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                  {zoom.toFixed(1)}x
                </span>
              </div>
            </div>

            <div
              ref={timelineRef}
              className="relative h-20 rounded-xl overflow-hidden border"
              style={{
                backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
              }}
            >
              {/* Progress bar */}
              <div className="absolute top-1/2 left-0 right-0 h-0.5" style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} />

              {/* Event markers */}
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
                      whileHover={{ scale: 1.4 }}
                    >
                      <button
                        onClick={() => {
                          setCurrentEventIndex(index);
                          setSelectedEvent(event);
                          setIsPlaying(false);
                        }}
                        className="relative group"
                      >
                        <div
                          className="w-3 h-3 rounded-full transition-all"
                          style={{
                            backgroundColor: eventColors[event.type],
                            boxShadow: isActive
                              ? `0 0 16px ${eventColors[event.type]}, 0 0 8px ${eventColors[event.type]}`
                              : 'none',
                            transform: isActive ? 'scale(1.3)' : 'scale(1)',
                          }}
                        />
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          <div
                            className="rounded-lg px-3 py-2 whitespace-nowrap backdrop-blur-md border"
                            style={{
                              backgroundColor: isDark ? 'rgba(17, 22, 28, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                            }}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <Icon className="w-3.5 h-3.5" style={{ color: eventColors[event.type] }} />
                              <span className="text-sm" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                                {event.label}
                              </span>
                            </div>
                            <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                              {formatTimestamp(event.timestamp)}
                            </p>
                            <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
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
                  className="absolute top-0 bottom-0 w-0.5"
                  style={{
                    left: `${events.length > 1 ? (currentEventIndex / (events.length - 1)) * 100 : 50}%`,
                    backgroundColor: '#3B82F6',
                    boxShadow: '0 0 8px #3B82F6',
                  }}
                  initial={false}
                  animate={{
                    left: `${events.length > 1 ? (currentEventIndex / (events.length - 1)) * 100 : 50}%`,
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </div>
          </div>

          {/* Playback Controls */}
          <div className="p-6 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  if (currentEventIndex > 0) {
                    const newIndex = currentEventIndex - 1;
                    setCurrentEventIndex(newIndex);
                    setSelectedEvent(events[newIndex]);
                    setIsPlaying(false);
                  }
                }}
                disabled={currentEventIndex <= 0}
                className="p-2.5 rounded-lg transition-all disabled:opacity-30"
                style={{
                  backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                  color: isDark ? '#E6EDF3' : '#000000',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                }}
                title="Previous Event"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={events.length === 0}
                className="p-3 rounded-lg transition-all disabled:opacity-30"
                style={{
                  backgroundColor: '#3B82F6',
                  color: '#FFFFFF',
                  boxShadow: isPlaying ? '0 0 20px rgba(59, 130, 246, 0.4)' : 'none',
                }}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>

              <button
                onClick={() => {
                  if (currentEventIndex < events.length - 1) {
                    const newIndex = currentEventIndex + 1;
                    setCurrentEventIndex(newIndex);
                    setSelectedEvent(events[newIndex]);
                    setIsPlaying(false);
                  }
                }}
                disabled={currentEventIndex >= events.length - 1}
                className="p-2.5 rounded-lg transition-all disabled:opacity-30"
                style={{
                  backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                  color: isDark ? '#E6EDF3' : '#000000',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                }}
                title="Next Event"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentEventIndex(-1);
                  setSelectedEvent(null);
                }}
                className="p-2.5 rounded-lg transition-all"
                style={{
                  backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                  color: isDark ? '#E6EDF3' : '#000000',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                }}
                title="Stop"
              >
                <StopCircle className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
                  style={{
                    backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                    color: isDark ? '#E6EDF3' : '#000000',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                  }}
                >
                  <span className="text-sm">{speed}x</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {showSpeedMenu && (
                  <div
                    className="absolute top-full mt-1 right-0 py-1 rounded-lg border backdrop-blur-md shadow-xl z-10"
                    style={{
                      backgroundColor: isDark ? 'rgba(17, 22, 28, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                      borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                    }}
                  >
                    {[0.5, 1, 2, 4].map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setSpeed(s);
                          setShowSpeedMenu(false);
                        }}
                        className="block w-full px-4 py-2 text-sm text-left transition-colors"
                        style={{
                          color: isDark ? '#E6EDF3' : '#000000',
                          backgroundColor: speed === s ? (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)') : 'transparent',
                        }}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {currentEventIndex >= 0 && events.length > 0 && (
              <div className="mt-4 text-center">
                <p className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                  Event {currentEventIndex + 1} of {events.length}
                </p>
              </div>
            )}
          </div>

          {/* Current Event Display */}
          {selectedEvent && (
            <div className="flex-1 overflow-auto p-6">
              <div
                className="p-4 rounded-xl border"
                style={{
                  backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                  borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const Icon = eventIcons[selectedEvent.type];
                      return <Icon className="w-5 h-5" style={{ color: eventColors[selectedEvent.type] }} />;
                    })()}
                    <div>
                      <h3 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                        {selectedEvent.label}
                      </h3>
                      <p className="text-sm" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                        {formatTimestamp(selectedEvent.timestamp)} • {getRelativeTime(selectedEvent.timestamp)}
                      </p>
                    </div>
                  </div>
                  <span
                    className="px-2 py-1 rounded text-xs uppercase"
                    style={{
                      backgroundColor: `${eventColors[selectedEvent.type]}20`,
                      color: eventColors[selectedEvent.type],
                    }}
                  >
                    {selectedEvent.type}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="w-96 flex flex-col">
          {/* Event List */}
          <div className="h-1/2 border-b flex flex-col" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
            <div className="p-4 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <h3 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>Events</h3>
                <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: isDark ? '#11161C' : '#F5F5F5', color: isDark ? '#9DA7B3' : '#717182' }}>
                  {filteredEvents.length}
                </span>
              </div>

              <div className="relative mb-2">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                  style={{ color: isDark ? '#9DA7B3' : '#717182' }}
                />
                <input
                  type="text"
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border outline-none transition-colors text-sm"
                  style={{
                    backgroundColor: isDark ? '#11161C' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
                    color: isDark ? '#E6EDF3' : '#000000',
                  }}
                />
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowFilterMenu(!showFilterMenu)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-colors text-sm"
                  style={{
                    backgroundColor: isDark ? '#11161C' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)',
                    color: isDark ? '#E6EDF3' : '#000000',
                  }}
                >
                  <span className="capitalize">{filter === 'all' ? 'All Types' : filter}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showFilterMenu && (
                  <div
                    className="absolute top-full mt-1 left-0 right-0 py-1 rounded-lg border backdrop-blur-md shadow-xl z-10"
                    style={{
                      backgroundColor: isDark ? 'rgba(17, 22, 28, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                      borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                    }}
                  >
                    {['all', 'error', 'api', 'state', 'async', 'function'].map((f) => (
                      <button
                        key={f}
                        onClick={() => {
                          setFilter(f);
                          setShowFilterMenu(false);
                        }}
                        className="block w-full px-3 py-2 text-sm text-left capitalize transition-colors"
                        style={{
                          color: isDark ? '#E6EDF3' : '#000000',
                          backgroundColor: filter === f ? (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)') : 'transparent',
                        }}
                      >
                        {f === 'all' ? 'All Types' : f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
              <AnimatePresence>
                {filteredEvents.length === 0 ? (
                  <div className="py-12 text-center" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No events yet</p>
                    <p className="text-xs mt-1">Interact with the app to generate events</p>
                  </div>
                ) : (
                  filteredEvents.map((event, idx) => {
                    const Icon = eventIcons[event.type];
                    const isSelected = selectedEvent?.id === event.id;

                    return (
                      <motion.button
                        key={event.id}
                        onClick={() => {
                          setSelectedEvent(event);
                          setCurrentEventIndex(events.findIndex((e) => e.id === event.id));
                        }}
                        className="w-full flex items-start gap-2 p-2.5 rounded-lg transition-all text-left"
                        style={{
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(59, 130, 246, 0.15)'
                              : 'rgba(59, 130, 246, 0.1)'
                            : 'transparent',
                          borderLeft: isSelected ? `2px solid ${eventColors[event.type]}` : '2px solid transparent',
                          boxShadow: isSelected ? `0 0 12px ${eventColors[event.type]}40` : 'none',
                        }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        whileHover={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }}
                      >
                        <span className="text-xs mt-0.5" style={{ color: isDark ? '#9DA7B3' : '#717182', minWidth: '20px' }}>
                          {idx + 1}
                        </span>
                        <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: eventColors[event.type] }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                            {event.label}
                          </p>
                          <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                            {formatTimestamp(event.timestamp)}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Event Details */}
          <div className="h-1/2 flex flex-col">
            {selectedEvent ? (
              <>
                <div className="p-4 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)' }}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 style={{ color: isDark ? '#E6EDF3' : '#000000' }}>Details</h3>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={copyJSON}
                        className="p-1.5 rounded transition-colors relative"
                        style={{
                          backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                          color: isDark ? '#E6EDF3' : '#000000',
                        }}
                        title="Copy JSON"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copySuccess && (
                          <motion.div
                            className="absolute -top-1 -right-1"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                          >
                            <Check className="w-3 h-3 text-green-500" />
                          </motion.div>
                        )}
                      </button>
                      <button
                        onClick={downloadEvent}
                        className="p-1.5 rounded transition-colors"
                        style={{
                          backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                          color: isDark ? '#E6EDF3' : '#000000',
                        }}
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-1" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}` }}>
                    {(['payload', 'diff', 'context', 'analysis'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className="px-3 py-2 text-xs capitalize transition-colors relative"
                        style={{
                          color: activeTab === tab
                            ? isDark ? '#E6EDF3' : '#000000'
                            : isDark ? '#9DA7B3' : '#717182',
                        }}
                      >
                        {tab}
                        {activeTab === tab && (
                          <motion.div
                            className="absolute bottom-0 left-0 right-0 h-0.5"
                            style={{ backgroundColor: eventColors[selectedEvent.type] }}
                            layoutId="activeDetailsTab"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {activeTab === 'payload' && (
                    <pre
                      className="text-xs p-3 rounded-lg overflow-x-auto"
                      style={{
                        backgroundColor: isDark ? '#0B0F14' : '#FFFFFF',
                        color: isDark ? '#E6EDF3' : '#000000',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                      }}
                    >
                      {JSON.stringify(selectedEvent.payload, null, 2)}
                    </pre>
                  )}

                  {activeTab === 'diff' && (
                    <div>
                      {selectedEvent.type === 'state' && selectedEvent.payload.before && selectedEvent.payload.after ? (
                        <div className="space-y-3">
                          <div>
                            <h4 className="text-sm mb-2 flex items-center gap-2" style={{ color: '#EF4444' }}>
                              <span>Before</span>
                            </h4>
                            <pre
                              className="text-xs p-3 rounded-lg overflow-x-auto"
                              style={{
                                backgroundColor: isDark ? '#0B0F14' : '#FFFFFF',
                                color: isDark ? '#E6EDF3' : '#000000',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                              }}
                            >
                              {JSON.stringify(selectedEvent.payload.before, null, 2)}
                            </pre>
                          </div>
                          <div>
                            <h4 className="text-sm mb-2 flex items-center gap-2" style={{ color: '#10B981' }}>
                              <span>After</span>
                            </h4>
                            <pre
                              className="text-xs p-3 rounded-lg overflow-x-auto"
                              style={{
                                backgroundColor: isDark ? '#0B0F14' : '#FFFFFF',
                                color: isDark ? '#E6EDF3' : '#000000',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                              }}
                            >
                              {JSON.stringify(selectedEvent.payload.after, null, 2)}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-center py-8" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                          No diff available
                        </p>
                      )}
                    </div>
                  )}

                  {activeTab === 'context' && (
                    <div className="space-y-2">
                      {events
                        .slice(Math.max(0, currentEventIndex - 10), currentEventIndex)
                        .map((event) => {
                          const Icon = eventIcons[event.type];
                          return (
                            <div
                              key={event.id}
                              className="flex items-center gap-2 p-2 rounded-lg"
                              style={{
                                backgroundColor: isDark ? '#11161C' : '#F5F5F5',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
                              }}
                            >
                              <Icon className="w-3.5 h-3.5" style={{ color: eventColors[event.type] }} />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs truncate" style={{ color: isDark ? '#E6EDF3' : '#000000' }}>
                                  {event.label}
                                </p>
                                <p className="text-xs" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                                  {formatTimestamp(event.timestamp)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      {currentEventIndex === 0 && (
                        <p className="text-sm text-center py-8" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                          This is the first event
                        </p>
                      )}
                    </div>
                  )}

                  {activeTab === 'analysis' && renderAnalysis()}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center" style={{ color: isDark ? '#9DA7B3' : '#717182' }}>
                <div className="text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No event selected</p>
                  <p className="text-xs mt-1">Click an event to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
