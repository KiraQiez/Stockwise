import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const monthFormat = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
});
const fullDateFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeZone: 'UTC',
});
const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function readDate(value: string) {
    return new Date(`${value}T00:00:00Z`);
}

function dateValue(date: Date) {
    return date.toISOString().slice(0, 10);
}

function today() {
    const now = new Date();
    return dateValue(
        new Date(now.getTime() - now.getTimezoneOffset() * 60_000),
    );
}

function moveMonth(date: Date, offset: number) {
    const month = new Date(date);
    month.setUTCDate(1);
    month.setUTCMonth(month.getUTCMonth() + offset + 1, 0);
    month.setUTCDate(Math.min(date.getUTCDate(), month.getUTCDate()));
    return month;
}

export function DatePicker({
    label,
    name,
    value,
    onChange,
    invalid,
}: {
    label: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    invalid?: boolean;
}) {
    const labelId = useId();
    const triggerId = useId();
    const [active, setActive] = useState(() => value || today());
    const activeButton = useRef<HTMLButtonElement>(null);
    const focusDay = useRef(false);
    const activeDate = readDate(active);
    const monthStart = new Date(activeDate);
    monthStart.setUTCDate(1);
    const weekOffset = (monthStart.getUTCDay() + 6) % 7;
    const monthEnd = new Date(monthStart);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
    const currentDate = today();

    useEffect(() => {
        if (focusDay.current) {
            focusDay.current = false;
            activeButton.current?.focus();
        }
    }, [active]);

    function showDate(date: Date, focus = false) {
        const year = date.getUTCFullYear();
        if (year < 1 || year > 9999) {
            return;
        }

        const next = dateValue(date);
        if (next !== active) {
            focusDay.current = focus;
            setActive(next);
        }
    }

    function navigate(event: KeyboardEvent<HTMLButtonElement>) {
        const offsets: Record<string, number> = {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -7,
            ArrowDown: 7,
            Home: -((activeDate.getUTCDay() + 6) % 7),
            End: 6 - ((activeDate.getUTCDay() + 6) % 7),
        };
        if (event.key === 'PageUp' || event.key === 'PageDown') {
            event.preventDefault();
            const direction = event.key === 'PageUp' ? -1 : 1;
            showDate(
                moveMonth(activeDate, direction * (event.shiftKey ? 12 : 1)),
                true,
            );
        } else if (Object.hasOwn(offsets, event.key)) {
            event.preventDefault();
            const next = new Date(activeDate);
            next.setUTCDate(next.getUTCDate() + offsets[event.key]);
            showDate(next, true);
        }
    }

    return (
        <div className="grid min-w-0 gap-2">
            <Label id={labelId} htmlFor={triggerId}>
                {label}
            </Label>
            <input type="hidden" name={name} value={value} />
            <Dialog
                onOpenChange={(open) => {
                    if (open) setActive(value || today());
                }}
            >
                <DialogTrigger asChild>
                    <Button
                        id={triggerId}
                        type="button"
                        variant="outline"
                        aria-labelledby={`${labelId} ${triggerId}`}
                        aria-invalid={invalid}
                        className={cn(
                            'h-10 w-full justify-between gap-2 px-3 font-normal has-[>svg]:px-3',
                            !value && 'text-muted-foreground',
                        )}
                    >
                        {value
                            ? dateFormat.format(readDate(value))
                            : 'Select date'}
                        <CalendarDays
                            aria-hidden="true"
                            className="text-muted-foreground"
                        />
                    </Button>
                </DialogTrigger>
                <DialogContent
                    aria-describedby={undefined}
                    className="max-h-[calc(100dvh-2rem)] max-w-[min(calc(100%-2rem),22rem)] overflow-y-auto p-5 sm:max-w-[22rem]"
                    onOpenAutoFocus={(event) => {
                        event.preventDefault();
                        activeButton.current?.focus();
                    }}
                >
                    <DialogTitle className="pr-6">{label}</DialogTitle>
                    <div className="flex items-center justify-between gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Previous month"
                            onClick={() => showDate(moveMonth(activeDate, -1))}
                        >
                            <ChevronLeft aria-hidden="true" />
                        </Button>
                        <p aria-live="polite" className="text-sm font-semibold">
                            {monthFormat.format(monthStart)}
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Next month"
                            onClick={() => showDate(moveMonth(activeDate, 1))}
                        >
                            <ChevronRight aria-hidden="true" />
                        </Button>
                    </div>
                    <div
                        role="group"
                        aria-label={monthFormat.format(monthStart)}
                        className="grid grid-cols-7 gap-1"
                    >
                        {weekdays.map((day) => (
                            <span
                                key={day}
                                aria-hidden="true"
                                className="py-1 text-center text-xs font-medium text-muted-foreground"
                            >
                                {day}
                            </span>
                        ))}
                        {Array.from({ length: weekOffset }, (_, index) => (
                            <span key={index} aria-hidden="true" />
                        ))}
                        {Array.from(
                            { length: monthEnd.getUTCDate() },
                            (_, index) => {
                                const date = new Date(monthStart);
                                date.setUTCDate(index + 1);
                                const day = dateValue(date);
                                const isActive = day === active;

                                return (
                                    <DialogClose asChild key={day}>
                                        <Button
                                            ref={
                                                isActive
                                                    ? activeButton
                                                    : undefined
                                            }
                                            type="button"
                                            variant={
                                                day === value
                                                    ? 'default'
                                                    : 'ghost'
                                            }
                                            size="icon"
                                            tabIndex={isActive ? 0 : -1}
                                            aria-label={fullDateFormat.format(
                                                date,
                                            )}
                                            aria-pressed={day === value}
                                            aria-current={
                                                day === currentDate
                                                    ? 'date'
                                                    : undefined
                                            }
                                            className="w-full tabular-nums aria-[current=date]:ring-1 aria-[current=date]:ring-ring aria-[current=date]:ring-inset"
                                            onKeyDown={navigate}
                                            onClick={() => onChange(day)}
                                        >
                                            {index + 1}
                                        </Button>
                                    </DialogClose>
                                );
                            },
                        )}
                    </div>
                    {value && (
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onChange('')}
                            >
                                Remove date
                            </Button>
                        </DialogClose>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
