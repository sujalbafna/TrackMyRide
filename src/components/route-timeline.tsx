
'use client';

import { Stop, WithId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { CheckCircle2, MapPin, User } from 'lucide-react';
import { useMemo } from 'react';

interface RouteTimelineProps {
  stops: WithId<Stop>[];
  currentStopId?: string;
  userStopId?: string;
}

export function RouteTimeline({ stops, currentStopId, userStopId }: RouteTimelineProps) {
  const sortedStops = useMemo(() => {
    return [...stops].sort((a, b) => (a.stopOrder || 0) - (b.stopOrder || 0));
  }, [stops]);

  if (sortedStops.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
        No stops defined for this route.
      </div>
    );
  }

  return (
    <div className="relative space-y-0 py-2">
      {/* Vertical line connecting stops */}
      <div className="absolute left-[19px] top-4 bottom-10 w-0.5 bg-border z-0" />

      {sortedStops.map((stop, index) => {
        const isLast = index === sortedStops.length - 1;
        const isCurrent = stop.id === currentStopId;
        const isUserStop = stop.id === userStopId;

        return (
          <div key={stop.id} className="relative flex items-start gap-4 pb-8 group">
            {/* Step Node */}
            <div className={cn(
              "relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-2 bg-background transition-colors duration-300",
              isCurrent ? "border-primary scale-110 shadow-md" : "border-muted-foreground/30",
              isUserStop && !isCurrent && "border-accent"
            )}>
              {isCurrent ? (
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
              ) : (
                <span className="text-xs font-bold text-muted-foreground">{index + 1}</span>
              )}
            </div>

            {/* Content */}
            <div className="flex-grow pt-1">
              <div className="flex items-center justify-between">
                <h4 className={cn(
                  "font-bold text-sm md:text-base",
                  isCurrent ? "text-primary" : "text-foreground"
                )}>
                  {stop.name}
                </h4>
                {isUserStop && (
                  <span className="bg-accent/10 text-accent text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 border border-accent/20">
                    <User className="w-2.5 h-2.5" /> MY STOP
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">
                {stop.address || 'Pickup Point'}
              </p>
              
              {/* Distance info would go here if available */}
            </div>
          </div>
        );
      })}
    </div>
  );
}
