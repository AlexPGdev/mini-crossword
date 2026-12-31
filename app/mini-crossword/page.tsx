"use client";

import { Footer } from "./components/Footer";
import { useEffect, useState } from "react";
import { Stats } from "./components/Stats";
import { ProgressBar } from "./components/ProgressBar";
import { MiniCrossword } from "./components/MiniCrossword";
import { Header } from "./components/Header";
import { Calendar } from "./components/Calendar";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Suspense } from "react";
import { SettingsProvider } from "./hooks/useSettings";
import { usePuzzles } from "./hooks/usePuzzles";
import { isFuturePuzzleId } from "@/app/lib/puzzleDate";
import { PuzzlesProvider } from "./hooks/usePuzzles";

interface HomeProps {
  streaks: any[];
}

interface HomeContentProps extends HomeProps {
  authToken?: string | null;
}

function HomeContent({ streaks, authToken }: HomeContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [allPuzzleIds, setAllPuzzleIds] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const crosswordParam = searchParams.get("crossword")
  const isPuzzleActive = !!crosswordParam && !isFuturePuzzleId(crosswordParam);

  if(searchParams.get("daily")) {
    console.log('daily param detected, redirecting to daily puzzle')
  }

  useEffect(() => {
    fetch("/api/user", {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      cache: "no-store",
    })
      .then(res => res.json())
      .then(user => {
        setUserId(user.id);
      });

    fetch("/api/puzzles/ids")
        .then(res => res.json())
        .then((ids: string[]) => setAllPuzzleIds(ids));
  }, [authToken]);

  useEffect(() => {
    if (crosswordParam && isFuturePuzzleId(crosswordParam)) {
      router.replace("/mini-crossword");
    }
  }, [crosswordParam, router]);

  const handleHomeClick = () => {
    // Navigation is handled by the caller.
  }

  return (
    <SettingsProvider>
      <AnimatePresence mode="wait">
        {isPuzzleActive ? (
          <motion.div
            key="crossword"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <MiniCrossword onHomeClick={handleHomeClick} allPuzzleIds={allPuzzleIds} userId={userId} discord={authToken ? true : false} />
          </motion.div>
        ) : (
          <motion.div
            key="calendar"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <Calendar onTileClick={handleHomeClick} streaks={streaks} discord={authToken ? true : false} />
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsProvider>
  )
}


function HomeInner({ authToken }: { authToken?: string | null }) {
  const { loadPuzzles, puzzles, stats } = usePuzzles();

  const handleLogin = (token: string) => {
    fetch("/api/user", {
      method: "POST",
      body: JSON.stringify({ token }),
      headers: {
        "Content-Type": "application/json",
      },
    }).finally(() => {
      window.location.reload();
    });
  };

  useEffect(() => {
    document.title = "Mini Crossword";
    console.log('wwwwwww')
    loadPuzzles();
  }, []);

  return (
    <div className="flex min-h-screen bg-[#111413] font-sans py-4 sm:py-5 flex-col gap-y-4 px-4 sm:px-6 md:px-10 lg:px-10 xl:px-[10%] 2xl:px-[15%] justify-between">
      <div className="flex flex-col ml-auto mr-auto w-full h-full gap-y-2 pb-20 max-w-[1400px]">
        <Header onLogin={handleLogin} discord={authToken ? true : false} />
        <Stats stats={stats} discord={authToken ? true : false} />
        <ProgressBar streaks={puzzles} />

        <Suspense
          fallback={
            <div className="flex min-h-screen bg-zinc-900 font-sans py-5 flex-col gap-y-4" />
          }
        >
          <HomeContent streaks={puzzles} authToken={authToken} />
        </Suspense>
      </div>

      <Footer />
    </div>
  );
}

export default function Home({ authToken = null }: { authToken?: string | null }) {
  return (
    <PuzzlesProvider authToken={authToken}>
      <HomeInner authToken={authToken} />
    </PuzzlesProvider>
  );
}
