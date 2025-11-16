import React, { useState, useEffect } from 'react';
import { formatDuration } from '../../utils/formatters';

const LiveTimer = ({ startTime, pausedDuration = 0, status, className = '' }) => {
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    // Only update timer for running activities
    if (status !== 'running') {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, [status]);

  const calculateCurrentDuration = () => {
    if (!startTime) return 0;
    
    const start = new Date(startTime).getTime();
    const elapsed = currentTime - start;
    
    // Subtract paused time from total elapsed time
    return Math.max(0, elapsed - pausedDuration);
  };

  const duration = calculateCurrentDuration();

  return (
    <span className={`font-mono text-sm ${className}`}>
      {formatDuration(duration)}
      {status === 'running' && (
        <span className="ml-1 text-green-500 animate-pulse">●</span>
      )}
    </span>
  );
};

export default LiveTimer;
