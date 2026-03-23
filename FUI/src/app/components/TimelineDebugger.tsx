import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Circle,
  StopCircle,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
  Search,
  Sun,
  Moon,
  Trash2,
  Copy,
  Download,
  AlertCircle,
  Globe,
  Zap,
  RefreshCw,
  ChevronDown,
  Check,
} from 'lucide-react';

interface Event {
  id: string;
  type: 'error' | 'api' | 'state' | 'function';
  label: string;
  payload: any;
  timestamp: number;
}

interface TimelineDebuggerProps {
  events: Event[];
  onClear: () => void;
}

const eventColors = {
  error: '#FF5D5D',
  api: '#4DA3FF',
  state: '#FFD166',
  function: '#B388FF',
};

const eventIcons = {
  error: AlertCircle,
  api: Globe,
  state: RefreshCw,
  function: Zap,
};

export function TimelineDebugger({ events, onClear }: TimelineDebuggerProps) {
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
      
      // Try modern clipboard API first, fall back to textarea method
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy)
          .then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
          })
          .catch(() => {
            // Fallback to textarea method
            fallbackCopyTextToClipboard(textToCopy);
          });
      } else {
        // Fallback for browsers that don't support clipboard API
        fallbackCopyTextToClipboard(textToCopy);
      }
    }
  };

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      }
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
    
    document.body.removeChild(textArea);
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

  const renderAnalysis = () => {
    if (!selectedEvent) return null;

    if (selectedEvent.type === 'error') {
      const relatedEvents = events.slice(Math.max(0, currentEventIndex - 3), currentEventIndex);
      return (
        <div className="space-y-4">
          <div>
            <h4 className="text-white mb-2">Root Cause Analysis</h4>
            <div className="p-4 bg-[#FF5D5D]/10 border border-[#FF5D5D]/20 rounded-lg">
              <p className="text-[#FF5D5D] mb-2">❌ Error detected</p>
              <p className="text-[#A0A4AB] text-sm">{selectedEvent.payload.message}</p>
            </div>
          </div>

          {relatedEvents.length > 0 && (
            <div>
              <h4 className="text-white mb-2">Event Chain</h4>
              <div className="space-y-2">
                {relatedEvents.map((event, idx) => {
                  const Icon = eventIcons[event.type];
                  return (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-3 bg-[#1A1D23] border border-[#2A2D33] rounded-lg"
                    >
                      <Icon className="w-4 h-4" style={{ color: eventColors[event.type] }} />
                      <div className="flex-1">
                        <p className="text-white text-sm">{event.label}</p>
                        <p className="text-[#A0A4AB] text-xs">{formatTimestamp(event.timestamp)}</p>
                      </div>
                      {idx < relatedEvents.length - 1 && (
                        <div className="text-[#A0A4AB]">→</div>
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center gap-3 p-3 bg-[#FF5D5D]/10 border border-[#FF5D5D]/20 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-[#FF5D5D]" />
                  <div className="flex-1">
                    <p className="text-white text-sm">{selectedEvent.label}</p>
                    <p className="text-[#A0A4AB] text-xs">
                      {formatTimestamp(selectedEvent.timestamp)}
                    </p>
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
        <div>
          <h4 className="text-white mb-2">Event Summary</h4>
          <div
            className="p-4 rounded-lg"
            style={{
              backgroundColor: `${eventColors[selectedEvent.type]}10`,
              border: `1px solid ${eventColors[selectedEvent.type]}20`,
            }}
          >
            <p className="text-white mb-1">{selectedEvent.label}</p>
            <p className="text-[#A0A4AB] text-sm">
              Type: {selectedEvent.type.toUpperCase()} • {formatTimestamp(selectedEvent.timestamp)}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="h-full flex flex-col overflow-hidden"
      style={{ backgroundColor: isDark ? '#0F1115' : '#FFFFFF' }}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{
          backgroundColor: isDark ? '#1A1D23' : '#F5F5F5',
          borderColor: isDark ? '#2A2D33' : '#E5E5E5',
        }}
      >
        <div className="flex items-center gap-3">
          <h2 className={isDark ? 'text-white' : 'text-black'}>Timeline Debugger</h2>
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ scale: isRecording ? [1, 1.2, 1] : 1 }}
              transition={{ repeat: isRecording ? Infinity : 0, duration: 1.5 }}
            >
              <Circle
                className="w-3 h-3"
                fill={isRecording ? '#FF5D5D' : '#4A4D55'}
                stroke="none"
              />
            </motion.div>
            <span className="text-sm" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
              {isRecording ? 'Recording' : 'Idle'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRecording(!isRecording)}
            className="p-2 rounded-lg transition-colors"
            style={{
              backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
              color: isDark ? '#FFFFFF' : '#000000',
            }}
            title={isRecording ? 'Stop Recording' : 'Start Recording'}
          >
            {isRecording ? <StopCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg transition-colors"
            style={{
              backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
              color: isDark ? '#FFFFFF' : '#000000',
            }}
            title="Toggle Theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onClear}
            className="p-2 rounded-lg transition-colors"
            style={{
              backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
              color: isDark ? '#FFFFFF' : '#000000',
            }}
            title="Clear Events"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div
        className="px-6 py-4 border-b"
        style={{
          backgroundColor: isDark ? '#1A1D23' : '#F5F5F5',
          borderColor: isDark ? '#2A2D33' : '#E5E5E5',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
            Timeline
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
              className="p-1.5 rounded transition-colors"
              style={{
                backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
                color: isDark ? '#FFFFFF' : '#000000',
              }}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs px-2" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
              {(zoom * 100).toFixed(0)}%
            </span>
            <button
              onClick={() => setZoom(Math.min(3, zoom + 0.25))}
              className="p-1.5 rounded transition-colors"
              style={{
                backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
                color: isDark ? '#FFFFFF' : '#000000',
              }}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div ref={timelineRef} className="relative h-16 rounded-lg overflow-hidden" style={{ backgroundColor: isDark ? '#0F1115' : '#FFFFFF' }}>
          {/* Progress bar */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-[#2A2D33]" />

          {/* Event markers */}
          <div className="absolute inset-0 flex items-center">
            {events.map((event, index) => {
              const position = events.length > 1 ? (index / (events.length - 1)) * 100 : 50;
              const Icon = eventIcons[event.type];
              const isActive = index === currentEventIndex;

              return (
                <motion.div
                  key={event.id}
                  className="absolute"
                  style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileHover={{ scale: 1.3 }}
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
                          ? `0 0 12px ${eventColors[event.type]}`
                          : 'none',
                      }}
                    />
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      <div className="bg-[#1A1D23] border border-[#2A2D33] rounded-lg px-3 py-2 whitespace-nowrap shadow-xl">
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className="w-3.5 h-3.5" style={{ color: eventColors[event.type] }} />
                          <span className="text-white text-sm">{event.label}</span>
                        </div>
                        <p className="text-[#A0A4AB] text-xs">{formatTimestamp(event.timestamp)}</p>
                        <p className="text-[#A0A4AB] text-xs">{getRelativeTime(event.timestamp)}</p>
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
              className="absolute top-0 bottom-0 w-0.5 bg-white"
              style={{
                left: `${events.length > 1 ? (currentEventIndex / (events.length - 1)) * 100 : 50}%`,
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
      <div
        className="px-6 py-4 border-b"
        style={{
          backgroundColor: isDark ? '#1A1D23' : '#F5F5F5',
          borderColor: isDark ? '#2A2D33' : '#E5E5E5',
        }}
      >
        <div className="flex items-center justify-center gap-4">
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
            className="p-2 rounded-lg transition-colors disabled:opacity-30"
            style={{
              backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
              color: isDark ? '#FFFFFF' : '#000000',
            }}
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={events.length === 0}
            className="p-3 rounded-lg transition-colors disabled:opacity-30"
            style={{
              backgroundColor: isDark ? '#4DA3FF' : '#4DA3FF',
              color: '#FFFFFF',
            }}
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
            className="p-2 rounded-lg transition-colors disabled:opacity-30"
            style={{
              backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
              color: isDark ? '#FFFFFF' : '#000000',
            }}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg transition-colors"
              style={{
                backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
                color: isDark ? '#FFFFFF' : '#000000',
              }}
            >
              <span className="text-sm">{speed}x</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {showSpeedMenu && (
              <div
                className="absolute top-full mt-1 right-0 py-1 rounded-lg border shadow-lg z-10"
                style={{
                  backgroundColor: isDark ? '#1A1D23' : '#FFFFFF',
                  borderColor: isDark ? '#2A2D33' : '#E5E5E5',
                }}
              >
                {[0.5, 1, 2, 5].map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSpeed(s);
                      setShowSpeedMenu(false);
                    }}
                    className="block w-full px-4 py-2 text-sm text-left hover:bg-[#2A2D33] transition-colors"
                    style={{ color: isDark ? '#FFFFFF' : '#000000' }}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Event List */}
        <div
          className="w-80 border-r flex flex-col"
          style={{
            backgroundColor: isDark ? '#1A1D23' : '#F5F5F5',
            borderColor: isDark ? '#2A2D33' : '#E5E5E5',
          }}
        >
          <div className="p-4 space-y-3">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: isDark ? '#A0A4AB' : '#717182' }}
              />
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border outline-none transition-colors"
                style={{
                  backgroundColor: isDark ? '#0F1115' : '#FFFFFF',
                  borderColor: isDark ? '#2A2D33' : '#E5E5E5',
                  color: isDark ? '#FFFFFF' : '#000000',
                }}
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setShowFilterMenu(!showFilterMenu)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-colors"
                style={{
                  backgroundColor: isDark ? '#0F1115' : '#FFFFFF',
                  borderColor: isDark ? '#2A2D33' : '#E5E5E5',
                  color: isDark ? '#FFFFFF' : '#000000',
                }}
              >
                <span className="text-sm capitalize">{filter === 'all' ? 'All Events' : filter}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {showFilterMenu && (
                <div
                  className="absolute top-full mt-1 left-0 right-0 py-1 rounded-lg border shadow-lg z-10"
                  style={{
                    backgroundColor: isDark ? '#1A1D23' : '#FFFFFF',
                    borderColor: isDark ? '#2A2D33' : '#E5E5E5',
                  }}
                >
                  {['all', 'error', 'api', 'state', 'function'].map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        setFilter(f);
                        setShowFilterMenu(false);
                      }}
                      className="block w-full px-3 py-2 text-sm text-left capitalize hover:bg-[#2A2D33] transition-colors"
                      style={{ color: isDark ? '#FFFFFF' : '#000000' }}
                    >
                      {f === 'all' ? 'All Events' : f}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
            <AnimatePresence>
              {filteredEvents.length === 0 ? (
                <div className="py-8 text-center" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
                  <p className="text-sm">No events yet</p>
                  <p className="text-xs mt-1">Interact with the demo app</p>
                </div>
              ) : (
                filteredEvents.map((event) => {
                  const Icon = eventIcons[event.type];
                  const isSelected = selectedEvent?.id === event.id;

                  return (
                    <motion.button
                      key={event.id}
                      onClick={() => {
                        setSelectedEvent(event);
                        setCurrentEventIndex(events.findIndex((e) => e.id === event.id));
                      }}
                      className="w-full flex items-start gap-3 p-3 rounded-lg transition-all"
                      style={{
                        backgroundColor: isSelected
                          ? isDark
                            ? '#2A2D33'
                            : '#E5E5E5'
                          : isDark
                          ? '#1A1D23'
                          : '#F5F5F5',
                        borderLeft: isSelected ? `3px solid ${eventColors[event.type]}` : '3px solid transparent',
                      }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: eventColors[event.type] }} />
                      <div className="flex-1 text-left min-w-0">
                        <p
                          className="text-sm truncate"
                          style={{ color: isDark ? '#FFFFFF' : '#000000' }}
                        >
                          {event.label}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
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

        {/* Event Details Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedEvent ? (
            <>
              <div
                className="border-b"
                style={{
                  backgroundColor: isDark ? '#1A1D23' : '#F5F5F5',
                  borderColor: isDark ? '#2A2D33' : '#E5E5E5',
                }}
              >
                <div className="flex items-center justify-between px-6 py-4">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const Icon = eventIcons[selectedEvent.type];
                      return <Icon className="w-5 h-5" style={{ color: eventColors[selectedEvent.type] }} />;
                    })()}
                    <div>
                      <h3 className={isDark ? 'text-white' : 'text-black'}>
                        {selectedEvent.label}
                      </h3>
                      <p className="text-sm" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
                        {formatTimestamp(selectedEvent.timestamp)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={copyJSON}
                      className="p-2 rounded-lg transition-colors"
                      style={{
                        backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
                        color: isDark ? '#FFFFFF' : '#000000',
                      }}
                      title="Copy JSON"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    {copySuccess && (
                      <div className="absolute top-0 right-0 mt-2 mr-2">
                        <Check className="w-4 h-4 text-green-500" />
                      </div>
                    )}
                    <button
                      onClick={downloadEvent}
                      className="p-2 rounded-lg transition-colors"
                      style={{
                        backgroundColor: isDark ? '#2A2D33' : '#E5E5E5',
                        color: isDark ? '#FFFFFF' : '#000000',
                      }}
                      title="Download Event"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex border-t" style={{ borderColor: isDark ? '#2A2D33' : '#E5E5E5' }}>
                  {(['payload', 'diff', 'context', 'analysis'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className="px-6 py-3 text-sm capitalize transition-colors relative"
                      style={{
                        color: activeTab === tab
                          ? isDark ? '#FFFFFF' : '#000000'
                          : isDark ? '#A0A4AB' : '#717182',
                      }}
                    >
                      {tab}
                      {activeTab === tab && (
                        <motion.div
                          className="absolute bottom-0 left-0 right-0 h-0.5"
                          style={{ backgroundColor: eventColors[selectedEvent.type] }}
                          layoutId="activeTab"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {activeTab === 'payload' && (
                  <pre
                    className="text-sm p-4 rounded-lg overflow-x-auto"
                    style={{
                      backgroundColor: isDark ? '#0F1115' : '#F5F5F5',
                      color: isDark ? '#FFFFFF' : '#000000',
                    }}
                  >
                    {JSON.stringify(selectedEvent.payload, null, 2)}
                  </pre>
                )}

                {activeTab === 'diff' && (
                  <div>
                    {selectedEvent.type === 'state' && selectedEvent.payload.before && selectedEvent.payload.after ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h4 className="mb-2" style={{ color: isDark ? '#FF5D5D' : '#000000' }}>
                            Before
                          </h4>
                          <pre
                            className="text-sm p-4 rounded-lg overflow-x-auto"
                            style={{
                              backgroundColor: isDark ? '#0F1115' : '#F5F5F5',
                              color: isDark ? '#FFFFFF' : '#000000',
                            }}
                          >
                            {JSON.stringify(selectedEvent.payload.before, null, 2)}
                          </pre>
                        </div>
                        <div>
                          <h4 className="mb-2" style={{ color: isDark ? '#4DA3FF' : '#000000' }}>
                            After
                          </h4>
                          <pre
                            className="text-sm p-4 rounded-lg overflow-x-auto"
                            style={{
                              backgroundColor: isDark ? '#0F1115' : '#F5F5F5',
                              color: isDark ? '#FFFFFF' : '#000000',
                            }}
                          >
                            {JSON.stringify(selectedEvent.payload.after, null, 2)}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
                        No diff available for this event type
                      </p>
                    )}
                  </div>
                )}

                {activeTab === 'context' && (
                  <div className="space-y-2">
                    <h4 className={isDark ? 'text-white' : 'text-black'}>
                      Previous 10 Events
                    </h4>
                    {events
                      .slice(Math.max(0, currentEventIndex - 10), currentEventIndex)
                      .map((event) => {
                        const Icon = eventIcons[event.type];
                        return (
                          <div
                            key={event.id}
                            className="flex items-center gap-3 p-3 rounded-lg"
                            style={{ backgroundColor: isDark ? '#1A1D23' : '#F5F5F5' }}
                          >
                            <Icon className="w-4 h-4" style={{ color: eventColors[event.type] }} />
                            <div className="flex-1">
                              <p className="text-sm" style={{ color: isDark ? '#FFFFFF' : '#000000' }}>
                                {event.label}
                              </p>
                              <p className="text-xs" style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
                                {formatTimestamp(event.timestamp)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    {currentEventIndex === 0 && (
                      <p style={{ color: isDark ? '#A0A4AB' : '#717182' }}>
                        This is the first event
                      </p>
                    )}
                  </div>
                )}

                {activeTab === 'analysis' && renderAnalysis()}
              </div>
            </>
          ) : (
            <div
              className="flex-1 flex items-center justify-center"
              style={{ color: isDark ? '#A0A4AB' : '#717182' }}
            >
              <div className="text-center">
                <p>No event selected</p>
                <p className="text-sm mt-1">Click on an event to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}