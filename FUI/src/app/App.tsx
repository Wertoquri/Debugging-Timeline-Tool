import { useState } from 'react';
import { DemoApp } from './components/DemoApp';
import { PremiumTimelineDebugger } from './components/PremiumTimelineDebugger';

interface Event {
  id: string;
  type: 'error' | 'api' | 'state' | 'async' | 'function';
  label: string;
  payload: any;
  timestamp: number;
}

export default function App() {
  const [events, setEvents] = useState<Event[]>([]);

  const handleEvent = (event: Omit<Event, 'id'>) => {
    setEvents((prev) => [...prev, { ...event, id: `${Date.now()}-${Math.random()}` }]);
  };

  const handleClear = () => {
    setEvents([]);
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Left Side - Demo App (40%) */}
      <div className="w-[40%] border-r" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <DemoApp onEvent={handleEvent} />
      </div>

      {/* Right Side - Premium Timeline Debugger (60%) */}
      <div className="w-[60%]">
        <PremiumTimelineDebugger events={events} onClear={handleClear} />
      </div>
    </div>
  );
}