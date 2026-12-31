
"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DiscordSDK } from "@discord/embedded-app-sdk";

// import { MiniCrossword } from "@/app/mini-crossword/components/MiniCrossword";
import { SettingsProvider } from "@/app/mini-crossword/hooks/useSettings";
import Home from "../mini-crossword/page";
// import Home from "../page";
// import { MiniCrossword } from "../mini-crossword/components/MiniCrossword";


interface DiscordUser {
    id: string;
    username: string;
    global_name?: string | null;
    avatar?: string | null;
}

interface AppUser {
    id: string;
    name: string | null;
}

interface SessionResponse {
    status: "linked" | "created" | "unlinked";
    appSessionToken?: string;
    user?: AppUser;
    discordUser?: DiscordUser;
    error?: string;
}

function DiscordActivity() {
    // const router = useRouter();
    const searchParams = useSearchParams();

    const initialized = useRef(false);

    const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);
    const [discordAccessToken, setDiscordAccessToken] = useState<string | null>(null);

    const [appUser, setAppUser] = useState<AppUser | null>(null);
    const [appSessionToken, setAppSessionToken] = useState<string | null>(null);

    const [allPuzzleIds, setAllPuzzleIds] = useState<string[]>([]);

    const [accountToken, setAccountToken] = useState("");
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const activateSession = async (data: SessionResponse) => {
        if (!data.appSessionToken || !data.user) {
            throw new Error("Invalid session response from server");
        }

        setAppSessionToken(data.appSessionToken);
        setAppUser(data.user);

        const response = await fetch("/api/puzzles/ids", {
            cache: "no-store",
        });

        if (!response.ok) {
            throw new Error("Could not load puzzle IDs");
        }

        const ids: string[] = await response.json();

        setAllPuzzleIds(ids);

        if (ids.length > 0 && !searchParams.get("crossword")) {
            // router.replace(`/discord?crossword=${ids[0]}`);
        }
    };

    useEffect(() => {

        console.log("Initializing DiscordActivity...");

        if (initialized.current) return;
        initialized.current = true;

        async function initializeDiscord() {
            try {
                const clientId = process.env['NEXT_PUBLIC_DISCORD_CLIENT_ID'];

                console.log('AWA NEXT_PUBLIC_DISCORD_CLIENT_ID:', clientId);

                if (!clientId) {
                    throw new Error("Missing Discord Client ID");
                }

                const discordSdk = new DiscordSDK(clientId, {
                        disableConsoleLogOverride: true,
                });

                await discordSdk.ready();

                console.log("Debug 1")

                const { code } = await discordSdk.commands.authorize({
                    client_id: clientId,
                    response_type: "code",
                    state: crypto.randomUUID(),
                    prompt: "none",
                    scope: ["identify"],
                });

                const tokenResponse = await fetch("/api/discord/token", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ code }),
                    cache: "no-store",
                });

                if (!tokenResponse.ok) {
                    throw new Error("Discord token exchange failed");
                }

                console.log("Debug 2")

                const { access_token } = await tokenResponse.json();

                const auth = await discordSdk.commands.authenticate({
                    access_token,
                });

                if (!auth) {
                    throw new Error("Discord authentication failed");
                }

                console.log("Debug 3")

                setDiscordUser(auth.user);
                setDiscordAccessToken(access_token);

                await fetch("/api/discord/send-message", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        discordUserId: auth.user.id,
                        content: "🧩 I just started today's Mini Crossword!",
                    }),
                });

                // Check whether this Discord account is already linked.
                const sessionResponse = await fetch("/api/discord/session", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        discordAccessToken: access_token,
                    }),
                    cache: "no-store",
                });

                const sessionData: SessionResponse =
                    await sessionResponse.json();

                if (!sessionResponse.ok) {
                    throw new Error(
                        sessionData.error || "Could not create session"
                    );
                }

                console.log("Debug 4")

                console.log("Session data:", sessionData);

                if (
                    sessionData.status === "linked" ||
                    sessionData.status === "created"
                ) {
                    console.log({ sessionData });
                    await activateSession(sessionData);
                }
            } catch (err) {
                console.error("Discord initialization error:", err);

                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong"
                );
            } finally {
                setLoading(false);
            }
        }

        initializeDiscord();
    }, []);

    const linkExistingAccount = async () => {
        if (!discordAccessToken || !accountToken.trim()) return;

        setWorking(true);
        setError(null);

        try {
            const response = await fetch("/api/discord/session", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    discordAccessToken,
                    appToken: accountToken.trim(),
                }),
                cache: "no-store",
            });

            const data: SessionResponse = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not link account");
            }

            await activateSession(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not link account"
            );
        } finally {
            setWorking(false);
        }
    };

    const createAccount = async () => {
        if (!discordAccessToken) return;

        setWorking(true);
        setError(null);

        try {
            const response = await fetch("/api/discord/session", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    discordAccessToken,
                    createAccount: true,
                }),
                cache: "no-store",
            });

            const data: SessionResponse = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not create account");
            }

            await activateSession(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not create account"
            );
        } finally {
            setWorking(false);
        }
    };

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-900 text-white">
                <p>Connecting to Discord...</p>
            </main>
        );
    }

    if (error && !discordUser) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-900 p-6 text-white">
                <p>{error}</p>
            </main>
        );
    }

    // Discord authenticated, but no crossword account is linked.
    if (!appSessionToken) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-900 p-6 text-white">
                <div className="w-full max-w-md rounded-xl bg-zinc-800 p-6">
                    <h1 className="mb-2 text-xl font-bold">
                        Welcome to Mini Crossword!
                    </h1>

                    <p className="mb-6 text-sm text-zinc-300">
                        Playing as{" "}
                        <strong>
                            {discordUser?.global_name ||
                                discordUser?.username}
                        </strong>
                    </p>

                    <h2 className="mb-2 font-semibold">
                        Link an existing account
                    </h2>

                    <p className="mb-3 text-sm text-zinc-400">
                        Enter your existing Mini Crossword account token
                        to access your saved progress.
                    </p>

                    <input
                        type="password"
                        value={accountToken}
                        onChange={(e) => setAccountToken(e.target.value)}
                        placeholder="Your account token"
                        className="mb-3 w-full rounded-lg border border-zinc-600 bg-zinc-900 p-3 text-white outline-none"
                    />

                    <button
                        onClick={linkExistingAccount}
                        disabled={working || !accountToken.trim()}
                        className="mb-4 w-full rounded-lg bg-cyan-600 p-3 font-semibold text-white disabled:opacity-50"
                    >
                        {working ? "Linking..." : "Link existing account"}
                    </button>

                    <div className="my-4 border-t border-zinc-700" />

                    <h2 className="mb-2 font-semibold">
                        Or create a new account
                    </h2>

                    <p className="mb-3 text-sm text-zinc-400">
                        Start fresh with an account connected to Discord.
                    </p>

                    <button
                        onClick={createAccount}
                        disabled={working}
                        className="w-full rounded-lg bg-zinc-700 p-3 font-semibold text-white disabled:opacity-50"
                    >
                        {working ? "Please wait..." : "Create new account"}
                    </button>

                    {error && (
                        <p className="mt-4 text-sm text-red-400">
                            {error}
                        </p>
                    )}
                </div>
            </main>
        );
    }

    if (allPuzzleIds.length === 0) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-900 text-white">
                <p>No crossword puzzles available.</p>
            </main>
        );
    }

    // router.push(`?daily=true`)

    return (
        <SettingsProvider>
            <main className="min-h-screen bg-zinc-900 text-white">
                <div className="px-3 py-2 text-sm text-zinc-400">
                    Playing as{" "}
                    <strong className="text-white">
                        {appUser?.name ||
                            discordUser?.global_name ||
                            discordUser?.username}
                    </strong>
                </div>

                {/* <MiniCrossword
                    onHomeClick={() => {}}
                    allPuzzleIds={allPuzzleIds}
                    userId={appUser?.id ?? null}
                /> */}
                <Home authToken={appSessionToken} />
            </main>
        </SettingsProvider>
    );
}

export default function DiscordPage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-zinc-900 text-white">
                    Connecting...
                </main>
            }
        >
            <DiscordActivity />
        </Suspense>
    );
}
