"use client"

import { memo, useEffect, useRef, useState } from "react"
import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

interface ProgressBarProps {
    streaks: any[];
}

export const ProgressBar = memo(function ProgressBar({ streaks }: ProgressBarProps) {

    const total = streaks.length
    
    const completed = streaks.filter((streak: any) => streak.isSolved).length
    const completedToday = streaks.filter((streak: any) => streak.isSolved && (new Date(streak.updatedAt).getDate() === new Date().getDate() && new Date(streak.updatedAt).getMonth() === new Date().getMonth() && new Date(streak.updatedAt).getFullYear() === new Date().getFullYear())).length

    const completedSegmentRef = useRef<HTMLDivElement>(null)
    const completedTodaySegmentRef = useRef<HTMLDivElement>(null)
    const [completedFits, setCompletedFits] = useState<boolean | null>(null)
    const [completedTodayFits, setCompletedTodayFits] = useState<boolean | null>(null)

    useEffect(() => {
        const completedSegment = completedSegmentRef.current
        const completedTodaySegment = completedTodaySegmentRef.current
        if (!completedSegment || !completedTodaySegment) return

        const observer = new ResizeObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.target === completedSegment) {
                    setCompletedFits(entry.contentRect.width >= String(completed).length * 9 + 2)
                } else if (entry.target === completedTodaySegment) {
                    setCompletedTodayFits(entry.contentRect.width >= String(completedToday).length * 9 + 2)
                }
            })
        })

        observer.observe(completedSegment)
        observer.observe(completedTodaySegment)
        return () => observer.disconnect()
    }, [completed, completedToday])

    return (
        <div className="flex flex-col bg-zinc-800 w-full rounded-2xl justify-between px-5 py-2 select-none hover:bg-zinc-700/40 hover:brightness-120 transition-all shadow-inner shadow-zinc-200/30">
            <div className="flex justify-between w-full">
                <p className="text-sm text-zinc-300 uppercase tracking-wider">Progress To Completion</p>
                {!completed && !total || false ? (
                    <Skeleton width={50} height={10} baseColor="#27272a" highlightColor="#3c3e3e" borderRadius={"0.5rem"} />
                ) : (
                    <p className="text-sm text-zinc-300 uppercase h-6"><span className="text-green-600">{completed + completedToday}</span> / {total}</p>
                )}
            </div>
            <div className="flex w-full h-4 bg-zinc-600 rounded-full mt-2 overflow-hidden shadow-inner shadow-zinc-200/30">
                <div ref={completedSegmentRef} className="flex h-full shrink-0 bg-green-600 text-center items-center justify-center shadow-inner shadow-green-400/50" style={{ width: `${(completed / total * 100).toFixed(2)}%` }}>
                    {completedFits && (
                        <span className="text-sm text-zinc-200">{completed}</span>
                    )}
                </div>
                <div ref={completedTodaySegmentRef} className="flex h-full shrink-0 bg-green-800 text-center items-center justify-center shadow-inner shadow-green-600/50" style={{ width: `${(completedToday / total * 100).toFixed(2)}%` }}>
                    {completedTodayFits && (
                        <span className="text-sm text-zinc-200">{completedToday}</span>
                    )}
                </div>

            </div>
            <div className="flex gap-x-6">
                <div className="flex items-center gap-x-2 mt-3 text-xs text-zinc-300">
                    <div className=" w-2 h-2 bg-green-600 rounded-xs"></div>
                    <p className="text-zinc-400">Completed</p>
                    {completedFits === false && completed > 0 && (
                        <span className="text-zinc-400">({completed})</span>
                    )}
                </div>
                <div className="flex items-center gap-x-2 mt-3 text-xs text-zinc-300">
                    <div className=" w-2 h-2 bg-green-800 rounded-xs"></div>
                    <p className="text-zinc-400">Completed Today</p>
                    {completedTodayFits === false && completedToday > 0 && (
                        <span className="text-zinc-400">({completedToday})</span>
                    )}
                </div>
            </div>
        </div>
    )
})