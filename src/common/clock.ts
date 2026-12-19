export const SERVICE_TIME_ZONE = 'Europe/Kyiv';

export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

export function minuteOfDay(
  date: Date,
  timeZone: string = SERVICE_TIME_ZONE,
): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type: 'hour' | 'minute') =>
    Number(parts.find((part) => part.type === type)?.value);
  return read('hour') * 60 + read('minute');
}
