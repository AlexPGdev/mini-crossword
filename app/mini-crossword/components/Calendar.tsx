"use client";

import { memo, useMemo } from "react"
import { useRouter } from "next/navigation";
import { isFuturePuzzleId } from "@/app/lib/puzzleDate";
import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

let weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function buildCalendar(streaks: any[]) {
    let currentMonth = -1
    let currentYear = -1
    let expectedDay: number | null = null

    const months: any[] = []

    let currentMonthObj: any = null

    const appendPlaceholder = (day: number, year: number, month: number) => {
        currentMonthObj.days.push({
            placeholder: true,
            locked: true,
            day,
            year,
            month,
        })
    }

    streaks.forEach((streak, index) => {
        const date = new Date(streak.date)
        const month = date.getMonth()
        const year = date.getFullYear()
        const day = date.getDate()

        // NEW MONTH
        if (month !== currentMonth || year !== currentYear) {
            // fill previous month
            if (expectedDay !== null && currentMonthObj) {
                const lastDay = new Date(
                    currentYear,
                    currentMonth + 1,
                    0
                ).getDate()

                while (expectedDay <= lastDay) {
                    appendPlaceholder(expectedDay, currentYear, currentMonth)
                    expectedDay++
                }
            }

            currentMonth = month
            currentYear = year

            currentMonthObj = {
                month,
                year,
                days: [],
            }

            months.push(currentMonthObj)

            // fill start gap
            const firstWeekday = (date.getDay() + 6) % 7
            for (let i = 0; i < firstWeekday; i++) {
                currentMonthObj.days.push({ placeholder: true })
            }

            expectedDay = 1
        }

        // fill missing days before current
        while (expectedDay! < day) {
            appendPlaceholder(expectedDay!, year, month)
            expectedDay!++
        }


        currentMonthObj.days.push({
            day,
            streak,
        })

        expectedDay = day + 1

        const next = streaks[index + 1]
        const nextDate = next
            ? new Date(next.date)
            : null

        const isDifferentMonth =
            !nextDate ||
            nextDate.getMonth() !== month ||
            nextDate.getFullYear() !== year

        if (isDifferentMonth) {
            if (new Date(streak.date).getTime() > Date.now()) {
                const lastDay = new Date(year, month + 1, 0).getDate()

                while (expectedDay <= lastDay) {
                    appendPlaceholder(expectedDay, year, month)
                    expectedDay++
                }
            }
        }
    })

    return {
        months
    }
}

interface CalendarProps {
    onTileClick: (streak: any) => void;
    streaks: any[];
    discord: boolean;
}

export const Calendar = memo(function Calendar ({ onTileClick, streaks, discord }: CalendarProps) {
    const router = useRouter();

    const {
        months
    } = useMemo(() => buildCalendar(streaks), [streaks])

    const handleTileClick = (streak: any) => {
        onTileClick(streak)
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 w-full select-none transition-all">
                {!months || months.length === 0 && (
                    <>
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <Skeleton key={idx} width={'100%'} height={450} className="rounded-full" baseColor="#27272a" highlightColor="#3c3c3e" borderRadius={"1rem"} />
                        ))}
                    </>
                )}

                {months.flatMap((month, idx) => {
                    const firstDate = new Date(month.year, month.month, 1)
                    const monthStreaks = month.days
                        .filter((day: any) => day.streak)
                        .map((day: any) => day.streak)
                    const solvedCount = monthStreaks.filter((streak: any) => streak.isSolved).length

                    return (
                        <div
                            key={idx}
                            className="border-1 border-zinc-800 flex min-w-0 flex-col rounded-2xl"
                        >
                            <div className=" rounded-tl-2xl rounded-tr-2xl py-2">
                                <div className="flex justify-between items-center gap-2 px-3 py-2 sm:px-4 lg:px-5">
                                    <h3 className="text-center text-lg sm:text-xl font-bold text-white" style={{ fontFamily: "Instrument Serif, Georgia, serif", fontWeight: 400, lineHeight: 1, letterSpacing: "-.01em" }}>
                                        {firstDate.toLocaleString("en-US", {
                                            month: "long",
                                        })}{" "}
                                        {month.year}
                                    </h3>

                                    <h2 className="text-right text-[10px] sm:text-xs text-zinc-500">
                                        {solvedCount} out of {monthStreaks.length} solved
                                    </h2>
                                </div>

                                <div className="grid grid-cols-7 gap-1 px-2 sm:gap-2 sm:px-3 lg:px-4 text-zinc-500 mt-2">
                                    {weekDays.map((d, index) => (
                                        <div
                                            key={index}
                                            className="text-center text-xs sm:text-sm"
                                        >
                                            {d}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* GRID */}
                            <div className="grid grid-cols-7 gap-1 px-2 pb-3 sm:gap-2 sm:px-3 sm:pb-4 lg:px-4">

                                {/* Days */}
                                {month.days.map((dayObj: any, i: number) => {

                                    // if (dayObj.placeholder && dayObj.locked) {
                                    //     const date = new Date(dayObj.year, dayObj.month, dayObj.day)

                                    //     if(date.getTime() < Date.now()) return null;

                                    //     const label = date.toLocaleDateString("en-US", {
                                    //         day: "numeric",
                                    //     })

                                    //     return (
                                    //         <div
                                    //             key={`locked-${i}`}
                                    //             className="relative h-11 w-11 flex flex-col items-center justify-center rounded-lg bg-zinc-800/60 text-zinc-300 pointer-events-none select-none"
                                    //             style={{ boxShadow: "inset 0 0 0 1px rgba(237, 234, 224, .06)" }}
                                    //         >
                                    //             <div className={`text-[14px] text-[#8E948C] font-semibold mt-1 text-center opacity-60`}>
                                    //                 {label.replace(',', '')}
                                    //             </div>

                                    //             <div className="absolute right-0.5 bottom-0.5 text-xs opacity-60">
                                    //                 🔒
                                    //             </div>
                                    //         </div>
                                    //     )
                                    // }

                                    if (dayObj.placeholder) {
                                        return (
                                            <div
                                                key={`ph-${i}`}
                                                className="aspect-square w-full bg-zinc-800/40 rounded invisible"
                                            />
                                        )
                                    }

                                    const streak = dayObj.streak
                                    const isLocked = isFuturePuzzleId(streak.puzzleId)

                                    let bg =
                                        "bg-[#303030]"

                                        //"#303030"

                                    let textColor = "text-[#8E948C]"

                                    if (streak.isSolved) {
                                        bg =
                                            "bg-[#0da74d]"

                                        textColor = "text-black"
                                    } else if (streak.hasProgress && !streak.isSolved) {
                                        bg =
                                            "bg-[#bda30f]"
                                        textColor = "text-black"
                                    }

                                    const label =
                                        new Date(`${streak.puzzleId.slice(0, 4)}/${streak.puzzleId.slice(4, 6)}/${streak.puzzleId.slice(6, 8)}`).toLocaleDateString("en-US", {
                                            day: "numeric",
                                        }).replace(',', '')

                                    if (isLocked) {
                                        return (
                                            <div
                                                key={streak.puzzleId}
                                                className="relative aspect-square w-full flex flex-col items-center justify-center rounded-lg bg-zinc-800/60 text-zinc-300 pointer-events-none select-none"
                                                style={{ boxShadow: "inset 0 0 0 1px rgba(237, 234, 224, .06)" }}
                                            >
                                                <div className={`text-xs sm:text-sm ${textColor} font-semibold mt-1 text-center opacity-60`}>
                                                    {label}
                                                </div>
                                                <div className="absolute right-0.5 bottom-0.5 text-xs opacity-60">
                                                    🔒
                                                </div>
                                            </div>
                                        )
                                    }

                                    return (
                                        <div
                                            key={
                                                streak.puzzleId
                                            }
                                            className={`aspect-square w-full min-w-0 flex items-center justify-center text-xs sm:text-sm ${textColor} text-center font-semibold rounded-lg cursor-pointer select-none ${bg} hover:scale-105 hover:brightness-110 transition-all`}
                                            style={{ boxShadow: "inset 0 0 0 1px rgba(237, 234, 224, .06)" }}
                                            onClick={() => {handleTileClick(streak); router.push(discord ? `/discord?crossword=${streak.puzzleId}` : `?crossword=${streak.puzzleId}`)}}
                                        >
                                            {label}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
})