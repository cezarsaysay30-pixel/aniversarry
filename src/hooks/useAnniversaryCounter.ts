import { useEffect, useState } from 'react';

export interface ElapsedTime {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isFuture: boolean;
}

function calculateElapsed(startDate: Date, now: Date): ElapsedTime {
  const isFuture = now.getTime() < startDate.getTime();
  const from = isFuture ? now : startDate;
  const to = isFuture ? startDate : now;

  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();
  let hours = to.getHours() - from.getHours();
  let minutes = to.getMinutes() - from.getMinutes();
  let seconds = to.getSeconds() - from.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    // Days in the month preceding `to`
    const prevMonthLastDay = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours: Math.max(0, hours),
    minutes: Math.max(0, minutes),
    seconds: Math.max(0, seconds),
    isFuture,
  };
}

function parseLocalStartDate(isoDate: string): Date {
  // Parse YYYY-MM-DD explicitly in local time to prevent UTC timezone off-by-one errors
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0);
  }
  return new Date(isoDate);
}

export function useAnniversaryCounter(isoStartDate: string): ElapsedTime {
  const [elapsed, setElapsed] = useState<ElapsedTime>(() =>
    calculateElapsed(parseLocalStartDate(isoStartDate), new Date())
  );

  useEffect(() => {
    const start = parseLocalStartDate(isoStartDate);
    const tick = () => {
      setElapsed(calculateElapsed(start, new Date()));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [isoStartDate]);

  return elapsed;
}
