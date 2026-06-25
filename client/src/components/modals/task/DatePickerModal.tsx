import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import { getDateString } from '../../../utils/dateHelpers';

interface DatePickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (dateString: string) => void;
    initialDate?: string;
}

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export const DatePickerModal = ({
    isOpen,
    onClose,
    onSelect,
    initialDate,
}: DatePickerModalProps) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(initialDate || null);

    useEffect(() => {
        if (isOpen) {
            setCurrentDate(new Date());
            setSelectedDate(initialDate || null);
        }
    }, [isOpen, initialDate]);

    const todayDateString = getDateString(new Date());

    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const firstDayWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = lastDayOfMonth.getDate();

    const lastDayPreviousMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        0
    ).getDate();

    const calendarDays: Array<{
        day: number;
        isCurrentMonth: boolean;
        dateString: string;
    }> = [];

    for (let i = firstDayWeekday - 1; i >= 0; i--) {
        const day = lastDayPreviousMonth - i;
        const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, day);
        calendarDays.push({
            day,
            isCurrentMonth: false,
            dateString: getDateString(prevMonth),
        });
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        calendarDays.push({
            day,
            isCurrentMonth: true,
            dateString: getDateString(date),
        });
    }

    const remainingDays = 42 - calendarDays.length;
    for (let day = 1; day <= remainingDays; day++) {
        const nextMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, day);
        calendarDays.push({
            day,
            isCurrentMonth: false,
            dateString: getDateString(nextMonth),
        });
    }

    const handlePreviousMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const handleDateSelect = (dateString: string) => {
        setSelectedDate(dateString);
    };

    const handleDone = () => {
        if (selectedDate) {
            onSelect(selectedDate);
            onClose();
        }
    };

    const monthYearLabel = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        year: 'numeric',
    }).format(currentDate);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/35">
            <div
                className="w-full max-w-sm rounded-xl bg-white shadow-xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-6 pt-6 pb-1.5">
                    <button
                        type="button"
                        onClick={handlePreviousMonth}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-600 hover:bg-gray-100 hover:cursor-pointer transition-colors"
                        aria-label="Previous month"
                    >
                        <ChevronLeft size={15} />
                    </button>

                    <h2 className="text-[15px] font-semibold text-gray-900">{monthYearLabel}</h2>

                    <button
                        type="button"
                        onClick={handleNextMonth}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-600 hover:bg-gray-100 hover:cursor-pointer transition-colors"
                        aria-label="Next month"
                    >
                        <ChevronRight size={15} />
                    </button>
                </div>

                <div className="px-6 pb-4">
                    <div className="grid grid-cols-7 gap-1 mb-2 border-b border-gray-200">
                        {DAY_NAMES.map((day) => (
                            <div
                                key={day}
                                className="text-center text-xs font-semibold text-gray-500 py-2"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 mb-2">
                        {calendarDays.map(({ day, isCurrentMonth, dateString }, index) => {
                            const isToday = dateString === todayDateString;
                            const isSelected = dateString === selectedDate;

                            return (
                                <button
                                    key={`${dateString}-${index}`}
                                    type="button"
                                    onClick={() => handleDateSelect(dateString)}
                                    className={`aspect-square flex items-center justify-center text-sm font-medium
                                                rounded-xl transition-colors hover:cursor-pointer
                                                ${
                                                    isSelected
                                                        ? 'bg-black text-white'
                                                        : isToday
                                                          ? 'bg-gray-200 text-gray-900'
                                                          : isCurrentMonth
                                                            ? 'text-gray-900 hover:bg-gray-100'
                                                            : 'text-gray-400 hover:bg-gray-100'
                                                }`}
                                >
                                    {day}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex justify-end gap-2 px-6 mb-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleDone}
                        disabled={!selectedDate}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-black hover:opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};
