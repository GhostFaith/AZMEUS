export interface TauriCoreApi {
    invoke<T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T>;
}

export interface TauriEvent<T = unknown> {
    event: string;
    payload: T;
}

export type UnlistenFn = () => void;

export interface TauriEventApi {
    listen<T = unknown>(
        event: string,
        handler: (event: TauriEvent<T>) => void
    ): Promise<UnlistenFn>;
}

export interface TauriGlobal {
    core?: TauriCoreApi;
    event?: TauriEventApi;
}

declare global {
    interface Window {
        __TAURI__?: TauriGlobal;
        apiFetch?: (endpoint: string, options?: ApiFetchOptions) => Promise<IpcResponse>;
        azmeusIpc?: typeof import('../api/ipc');
        TauriBridge?: Record<string, unknown>;
    }
}

export interface ApiFetchOptions {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
}

export interface IpcResponse {
    ok: boolean;
    status: number;
    statusText: string;
    json: <T = unknown>() => Promise<T>;
    text: () => Promise<string>;
}

export interface PublicConfigView {
    steamgridApiKeyMasked: string;
    hasSteamgridApiKey: boolean;
    language: string;
    theme: string;
    companionEnabled: boolean;
    downloadDir: string;
    recompRomDir: string;
    discordRichPresence: boolean;
    hardwareAcceleration: boolean;
    startupLaunch: boolean;
}

export interface LibraryInstallation {
    id: string;
    game_id?: string | null;
    title: string;
    platform: string;
    executable_path: string;
    working_dir: string;
    launch_arguments?: string | null;
    target_file_path?: string | null;
    cover_url?: string | null;
    banner_url?: string | null;
    logo_url?: string | null;
    icon_url?: string | null;
    playtime_seconds?: number;
    last_played?: string | null;
    category?: string | null;
    favorite?: boolean;
    notes?: string | null;
    installed?: boolean;
    size_bytes?: number | null;
    added_at?: string | null;
}

export interface CatalogSource {
    id: string;
    name: string;
    url: string;
    enabled: boolean;
    last_synced?: string | null;
    game_count: number;
    is_local?: boolean;
}

export interface DownloadTask {
    id: string;
    title: string;
    url: string;
    dest_path: string;
    status: string;
    bytes_downloaded: number;
    total_bytes?: number | null;
    speed_bps: number;
    error?: string | null;
}

export interface DetectedSavePath {
    path: string;
    source: string;
    exists: boolean;
    fileCount: number;
    totalBytes: number;
}

export interface SaveSnapshotInfo {
    filename: string;
    path: string;
    sizeBytes: number;
    createdAt: string;
    pinned: boolean;
}

export interface AchievementEntry {
    id: string;
    name: string;
    title: string;
    displayName: string;
    description: string;
    icon?: string | null;
    icongray?: string | null;
    points: number;
    xp: number;
    globalUnlockPercentage?: number | null;
    rarity: string;
    hidden: boolean;
    unlocked: boolean;
    unlockTime?: number | null;
    unlockDate?: string | null;
    source?: string | null;
}

export interface GameAchievementsResponse {
    success: boolean;
    appId?: string | null;
    total: number;
    unlockedCount: number;
    achievements: AchievementEntry[];
}

export interface ProfileRecord {
    id: string;
    name: string;
    avatar?: string | null;
    avatarUrl?: string | null;
    createdAt?: string | null;
    level: number;
    xp: number;
    totalPlaytimeSeconds: number;
    gamesPlayedCount: number;
    favorites: string[];
    achievements: string[];
    gameAchievements: unknown;
}

export interface PublicAccount {
    id: string;
    username: string;
    name: string;
    email: string;
    avatar: string;
    profileId: string;
    provider: string;
    isGoogle: boolean;
    cloudAccountId?: string | null;
    useForSaves: boolean;
    createdAt?: string | null;
}
