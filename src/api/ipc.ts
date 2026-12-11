import type {
    ApiFetchOptions,
    IpcResponse,
    PublicConfigView,
    LibraryInstallation,
    CatalogSource,
    DownloadTask,
    GameAchievementsResponse,
    UnlistenFn,
} from '../types/models';

function getTauriCore() {
    const core = window.__TAURI__?.core;
    if (!core) {
        throw new Error('Tauri IPC runtime is unavailable');
    }
    return core;
}

export async function invokeIpc<T = unknown>(
    cmd: string,
    args?: Record<string, unknown>
): Promise<T> {
    return getTauriCore().invoke<T>(cmd, args);
}

export async function listenIpc<T = unknown>(
    eventName: string,
    handler: (payload: T) => void
): Promise<UnlistenFn> {
    const ev = window.__TAURI__?.event;
    if (!ev) {
        return () => {};
    }
    return ev.listen<T>(eventName, (event) => handler(event.payload));
}

function makeResponse(data: unknown, status = 200): IpcResponse {
    const ok = status >= 200 && status < 300;
    return {
        ok,
        status,
        statusText: ok ? 'OK' : 'Error',
        json: async <T = unknown>() => data as T,
        text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
    };
}

function parseJsonBody(body?: string): Record<string, unknown> {
    if (!body) return {};
    try {
        return JSON.parse(body) as Record<string, unknown>;
    } catch {
        return {};
    }
}

/**
 * Typed IPC domain facade for AZMEUS.
 */
export const ipc = {
    config: {
        get: () => invokeIpc<PublicConfigView>('get_config'),
        update: (patch: Record<string, unknown>) =>
            invokeIpc<PublicConfigView>('update_config', { patch }),
        testSteamgrid: (apiKey: string) =>
            invokeIpc<unknown>('test_steamgrid_key', { key: apiKey }),
    },
    library: {
        getAll: () => invokeIpc<LibraryInstallation[]>('get_library'),
        save: (item: LibraryInstallation) =>
            invokeIpc<LibraryInstallation>('save_installation', { installation: item }),
        remove: (id: string) => invokeIpc<void>('delete_installation', { id }),
        scan: (customFolder?: string) =>
            invokeIpc<unknown>('scan_installed_games', { customFolder: customFolder ?? null }),
        launch: (payload: Record<string, unknown>) =>
            invokeIpc<unknown>('launch_game', payload),
        kill: (id: string) => invokeIpc<unknown>('kill_game', { sessionId: id }),
        runningStatus: () => invokeIpc<unknown>('get_running_games'),
    },
    catalog: {
        listSources: () => invokeIpc<CatalogSource[]>('list_sources'),
        addRemote: (url: string, name?: string) =>
            invokeIpc<unknown>('add_remote_source', { url, name: name ?? url }),
        importLocal: (rawJson: string, name?: string) =>
            invokeIpc<unknown>('import_local_source', { rawJson, name: name ?? 'Local Source', urlHint: null }),
        toggle: (id: string) => invokeIpc<unknown>('toggle_source', { id }),
        sync: (id: string) => invokeIpc<unknown>('sync_source', { id }),
        refreshAll: () => invokeIpc<unknown>('refresh_all_sources'),
        remove: (id: string) => invokeIpc<void>('delete_source', { id }),
        removeAll: () => invokeIpc<void>('delete_all_sources'),
        query: (params: Record<string, unknown>) =>
            invokeIpc<unknown>('query_catalog', params),
    },
    downloads: {
        start: (payload: Record<string, unknown>) =>
            invokeIpc<DownloadTask>('start_download', payload),
        pause: (id: string) => invokeIpc<void>('pause_download', { id }),
        resume: (id: string) => invokeIpc<void>('resume_download', { id }),
        cancel: (id: string) => invokeIpc<void>('cancel_download', { id }),
        list: () => invokeIpc<DownloadTask[]>('get_active_downloads'),
    },
    achievements: {
        get: (params: Record<string, unknown>) =>
            invokeIpc<GameAchievementsResponse>('get_game_achievements', params),
        summary: () => invokeIpc<unknown>('get_achievements_summary'),
        scan: () => invokeIpc<unknown>('scan_game_achievements'),
    },
    system: {
        diskSpace: () => invokeIpc<unknown>('get_disk_space'),
        diagnostics: () => invokeIpc<unknown>('get_system_diagnostics'),
        logs: () => invokeIpc<unknown>('get_recent_logs'),
        openExternalUrl: (url: string) => invokeIpc<void>('app_open_url', { url }),
        setDiscordPresence: (payload: Record<string, unknown>) =>
            invokeIpc<void>('set_discord_presence', payload),
    },
};

/**
 * Routes legacy path-style API calls directly to native Tauri IPC commands.
 * Zero HTTP / localhost servers are used.
 */
export async function ipcFetch(
    endpoint: string,
    options: ApiFetchOptions = {}
): Promise<IpcResponse> {
    const method = (options.method || 'GET').toUpperCase();
    const body = parseJsonBody(options.body);
    const urlObj = new URL(endpoint, 'https://azmeus.ipc');
    const path = urlObj.pathname;
    const q = urlObj.searchParams;

    try {
        // Config & Companion
        if (path === '/api/config' && method === 'GET') {
            return makeResponse(await invokeIpc('get_config'));
        }
        if (path === '/api/config' && method === 'POST') {
            return makeResponse(await invokeIpc('update_config', { patch: body }));
        }
        if (path === '/api/config/test') {
            return makeResponse(
                await invokeIpc('test_steamgrid_key', {
                    key: String(body.apiKey || body.key || body.steamgridApiKey || ''),
                })
            );
        }
        if (path === '/api/companion/config') {
            if (method === 'POST') {
                await invokeIpc('set_companion_mode', { enabled: Boolean(body.enabled) });
            }
            return makeResponse(await invokeIpc('get_companion_status'));
        }

        // System, Dialogs, External URL, Discord
        if (path === '/api/open-external-url') {
            await invokeIpc('app_open_url', { url: String(body.url || '') });
            return makeResponse({ success: true });
        }
        if (path === '/api/discord/presence') {
            await invokeIpc('set_discord_presence', {
                active: body.active !== false, title: body.title ?? null, platform: body.platform ?? null,
            });
            return makeResponse({ success: true });
        }
        if (path === '/api/disk-space') {
            return makeResponse(await invokeIpc('get_disk_space'));
        }
        if (path === '/api/emulators/detect') {
            return makeResponse(await invokeIpc('detect_emulators'));
        }
        if (path === '/api/dialog/pick-file') {
            const filtersRaw = q.get('filters');
            const picked = await invokeIpc<string | null>('pick_file', {
                title: q.get('title'),
                filter: filtersRaw,
            });
            return makeResponse({ path: picked, canceled: !picked });
        }
        if (path === '/api/dialog/pick-folder') {
            const picked = await invokeIpc<string | null>('pick_directory', {
                title: q.get('title'),
            });
            return makeResponse({ path: picked, canceled: !picked });
        }
        if (path === '/api/dialog/save-file') {
            const picked = await invokeIpc<string | null>('save_file_dialog', {
                defaultName: q.get('defaultName'),
                title: q.get('title'),
            });
            return makeResponse({ path: picked, canceled: !picked });
        }
        if (path === '/api/backup/export-to-path') {
            await invokeIpc('export_json_to_path', {
                filePath: String(body.path || body.filePath || ''), content: body.data ?? body.content ?? body,
            });
            return makeResponse({ success: true });
        }

        // Library & Launching
        if (path === '/api/library' && method === 'GET') {
            return makeResponse(await invokeIpc('get_library'));
        }
        if (path === '/api/library/save') {
            return makeResponse(await invokeIpc('save_installation', { installation: body }));
        }
        if (path.startsWith('/api/library/') && method === 'DELETE') {
            const id = decodeURIComponent(path.slice('/api/library/'.length));
            await invokeIpc('delete_installation', { id });
            return makeResponse({ success: true });
        }
        if (path === '/api/library/launch') {
            return makeResponse(
                await invokeIpc('launch_game', {
                    id: String(body.id || ''),
                    emulatorPath: body.emulatorPath ?? body.emulator_path ?? null, emulatorArgs: body.emulatorArgs ?? body.emulator_args ?? null,
                })
            );
        }
        if (path === '/api/library/kill') {
            return makeResponse(
                await invokeIpc('kill_game', { sessionId: String(body.sessionId || body.id || '') })
            );
        }
        if (path === '/api/library/running-status') {
            const running = await invokeIpc<unknown[]>('get_running_games');
            return makeResponse({ success: true, running: Array.isArray(running) ? running : [] });
        }
        if (path === '/api/games/scan') {
            const games = await invokeIpc<unknown[]>('scan_installed_games', {
                customFolder: q.get('customFolder'),
            });
            return makeResponse({ success: true, games: Array.isArray(games) ? games : [] });
        }

        // Catalog & Sources
        if (path === '/api/sources' && method === 'GET') {
            return makeResponse(await invokeIpc('list_sources'));
        }
        if (path === '/api/sources' && method === 'POST') {
            return makeResponse(
                await invokeIpc('add_remote_source', {
                    url: String(body.url || ''), name: String(body.name || body.url || 'Source'),
                })
            );
        }
        if (path === '/api/sources' && method === 'DELETE') {
            await invokeIpc('delete_all_sources');
            return makeResponse({ success: true });
        }
        if (path === '/api/sources/import') {
            const rawJson =
                typeof body.jsonText === 'string'
                    ? body.jsonText
                    : typeof body.data === 'string'
                      ? body.data
                      : JSON.stringify(body.data ?? body);
            return makeResponse(
                await invokeIpc('import_local_source', {
                    rawJson,
                    name: String(body.name || 'Local Source'),
                    urlHint: body.url ?? null,
                })
            );
        }
        if (path === '/api/sources/detect-downloads') {
            return makeResponse(
                await invokeIpc('detect_downloaded_source', {
                    url: q.get('url') || body.url || null, name: String(q.get('name') || body.name || ''),
                })
            );
        }
        if (path.startsWith('/api/sources/') && path.endsWith('/toggle')) {
            const id = decodeURIComponent(path.slice('/api/sources/'.length, -'/toggle'.length));
            const enabled = await invokeIpc<boolean>('toggle_source', { id });
            return makeResponse({ success: true, enabled });
        }
        if (path.startsWith('/api/sources/') && path.endsWith('/sync')) {
            const id = decodeURIComponent(path.slice('/api/sources/'.length, -'/sync'.length));
            const totalGames = await invokeIpc<number>('sync_source', { id });
            return makeResponse({
                success: true,
                totalGames,
                message: `Fonte sincronizada (${totalGames} jogos).`,
            });
        }
        if (path.startsWith('/api/sources/') && method === 'DELETE') {
            const id = decodeURIComponent(path.slice('/api/sources/'.length));
            await invokeIpc('delete_source', { id });
            return makeResponse({ success: true });
        }
        if (path === '/api/refresh') {
            const totalGames = await invokeIpc<number>('refresh_all_sources');
            return makeResponse({
                success: true,
                totalGames,
                message: `Sincronização concluída (${totalGames} jogos).`,
            });
        }

        // Downloads & Post-Download
        if (path === '/api/download/start') {
            return makeResponse(
                await invokeIpc('start_download', { task: body }));
        }
        if (path === '/api/download/list') {
            const raw = await invokeIpc<Array<Record<string, unknown>>>('get_active_downloads');
            const downloads = (Array.isArray(raw) ? raw : []).map((d) => {
                const downloaded = Number(d.bytes_downloaded ?? d.downloaded_bytes ?? 0);
                const total = Number(d.total_bytes ?? 0);
                const pct = total > 0 ? Math.min(100, Math.round((downloaded / total) * 1000) / 10) : 0;
                const dest = String(d.dest_path ?? d.file_path ?? '');
                const fname = dest.split(/[\\/]/).pop() || String(d.title || 'download');
                return {
                    ...d,
                    downloaded_bytes: downloaded,
                    total_bytes: total,
                    progress_percent: pct,
                    speed_bytes_per_sec: Number(d.speed_bps ?? d.speed_bytes_per_sec ?? 0),
                    file_path: dest,
                    file_name: String(d.file_name ?? fname),
                    error_message: d.error ?? d.error_message ?? null,
                };
            });
            return makeResponse({ success: true, downloads });
        }
        if (path === '/api/download/pause') {
            await invokeIpc('pause_download', { id: String(body.id || '') });
            return makeResponse({ success: true });
        }
        if (path === '/api/download/resume') {
            await invokeIpc('resume_download', { id: String(body.id || '') });
            return makeResponse({ success: true });
        }
        if (path === '/api/download/cancel') {
            await invokeIpc('cancel_download', { id: String(body.id || '') });
            return makeResponse({ success: true });
        }
        if (path === '/api/post-download/inspect') {
            return makeResponse(
                await invokeIpc('inspect_post_download', {
                    path: String(body.path || body.targetPath || ''),
                })
            );
        }
        if (path === '/api/post-download/extract') {
            return makeResponse(
                await invokeIpc('extract_archive', {
                    archivePath: String(body.archivePath || body.path || ''),
                    destDir: String(body.destDir || ''),
                })
            );
        }
        if (path === '/api/post-download/mount-iso') {
            return makeResponse(
                await invokeIpc('mount_iso', {
                    isoPath: String(body.isoPath || body.path || ''),
                    mount: body.mount !== false,
                })
            );
        }
        if (path === '/api/post-download/run-installer') {
            return makeResponse(
                await invokeIpc('run_installer', {
                    installerPath: String(body.installerPath || body.exePath || body.path || ''), silent: body.silent ?? null,
                })
            );
        }

        // Torrents
        if (path === '/api/torrent/list') {
            return makeResponse(await invokeIpc('list_torrents'));
        }
        if (path === '/api/torrent/start') {
            return makeResponse(
                await invokeIpc('start_torrent', { magnet: String(body.magnet || '') })
            );
        }
        if (path === '/api/torrent/pause') {
            return makeResponse(
                await invokeIpc('pause_torrent', { infoHash: String(body.infoHash || '') })
            );
        }
        if (path === '/api/torrent/resume') {
            return makeResponse(
                await invokeIpc('resume_torrent', { infoHash: String(body.infoHash || '') })
            );
        }
        if (path === '/api/torrent/stop-seeding') {
            return makeResponse(
                await invokeIpc('stop_seeding', { infoHash: String(body.infoHash || '') })
            );
        }
        if (path === '/api/torrent/cancel') {
            return makeResponse(
                await invokeIpc('cancel_torrent', { infoHash: String(body.infoHash || '') })
            );
        }

        // Saves & Cloud
        if (path === '/api/saves/detect') {
            const paths = await invokeIpc<Array<{ path?: string }>>('detect_save_paths', {
                title: q.get('title') || '',
                gameId: q.get('gameId'),
                workingDir: q.get('workingDir'),
                exePath: q.get('exePath'),
            });
            const list = Array.isArray(paths) ? paths : [];
            return makeResponse({
                success: true,
                detected: list.length > 0,
                primarySavePath: list[0]?.path || '',
                paths: list,
            });
        }
        if (path === '/api/saves/backup') {
            const snapshots = await invokeIpc<unknown[]>('backup_save_snapshot', {
                id: String(body.gameId || body.id || ''),
                title: String(body.title || ''),
                savePath: String(body.savePath || ''),
            });
            return makeResponse({ success: true, snapshots: Array.isArray(snapshots) ? snapshots : [] });
        }
        if (path === '/api/saves/snapshots') {
            const snapshots = await invokeIpc<unknown[]>('list_save_snapshots', {
                id: q.get('gameId') || q.get('id') || '',
            });
            return makeResponse({ success: true, snapshots: Array.isArray(snapshots) ? snapshots : [] });
        }
        if (path === '/api/saves/pin') {
            await invokeIpc('pin_save_snapshot', {
                id: String(body.gameId || body.id || ''), backupFile: String(body.backupFile || body.filename || ''), pinned: Boolean(body.pinned),
            });
            return makeResponse({ success: true });
        }
        if (path === '/api/saves/restore') {
            return makeResponse(
                await invokeIpc('restore_save_snapshot', {
                    id: String(body.gameId || body.id || ''), backupFile: String(body.backupFile || body.filename || ''), targetPath: String(body.targetPath || body.targetSavePath || body.savePath || ''),
                })
            );
        }
        if (path === '/api/cloud/accounts' && method === 'GET') {
            return makeResponse(await invokeIpc('get_cloud_accounts'));
        }
        if (path === '/api/cloud/accounts/local') {
            return makeResponse(
                await invokeIpc('add_local_cloud_account', {
                    label: String(body.label || 'Local Sync'),
                    syncFolder: String(body.syncFolder || ''),
                })
            );
        }
        if (path.startsWith('/api/cloud/accounts/') && method === 'DELETE') {
            const accountId = decodeURIComponent(path.slice('/api/cloud/accounts/'.length));
            return makeResponse(await invokeIpc('delete_cloud_account', { accountId }));
        }
        if (path === '/api/cloud/oauth/config') {
            return makeResponse(
                await invokeIpc('save_cloud_oauth_config', {
                    clientId: String(body.clientId || ''),
                    clientSecret: body.clientSecret ?? null,
                })
            );
        }
        if (path === '/api/cloud/settings') {
            return makeResponse(await invokeIpc('save_cloud_settings', { settings: body }));
        }
        if (path === '/api/cloud/game-account') {
            return makeResponse(
                await invokeIpc('set_game_cloud_account', {
                    gameId: String(body.gameId || ''),
                    accountId: body.accountId ?? null,
                })
            );
        }
        if (path === '/api/cloud/gdrive/oauth/start') {
            return makeResponse(await invokeIpc('start_gdrive_oauth', { purpose: body.purpose ?? null }));
        }
        if (path === '/api/cloud/gdrive/oauth/poll') {
            return makeResponse(
                await invokeIpc('poll_gdrive_oauth', { stateToken: q.get('state') || '' })
            );
        }
        if (path === '/api/saves/cloud/sync') {
            return makeResponse(
                await invokeIpc('sync_cloud_save', {
                    id: String(body.gameId || body.id || ''), title: String(body.title || ''), savePath: body.savePath ?? null, resolution: body.resolution ?? null,
                })
            );
        }
        if (path === '/api/cloud/files') {
            return makeResponse(
                await invokeIpc('list_cloud_save_files', { gameId: q.get('gameId') || '' })
            );
        }
        if (path === '/api/cloud/status' || path === '/api/saves/cloud/status') {
            return makeResponse(await invokeIpc('get_cloud_status'));
        }
        if (path === '/api/cloud/queue/flush') {
            return makeResponse(await invokeIpc('flush_cloud_queue'));
        }

        // Achievements
        if (path === '/api/game-achievements') {
            return makeResponse(
                await invokeIpc('get_game_achievements', {
                    title: q.get('title') || '',
                    appId: q.get('appId'), workingDir: q.get('workingDir'), executablePath: q.get('exePath') || q.get('executablePath'), platform: q.get('platform'),
                })
            );
        }
        if (path === '/api/game-achievements/summary') {
            return makeResponse(await invokeIpc('get_achievements_summary'));
        }
        if (path === '/api/game-achievements/scan') {
            return makeResponse(await invokeIpc('scan_game_achievements'));
        }
        if (path === '/api/game-achievements/check-recent') {
            return makeResponse(
                await invokeIpc('check_recent_achievements', {
                    title: q.get('title') || '',
                    appId: q.get('appId'),
                    workingDir: q.get('workingDir'),
                    exePath: q.get('exePath'),
                })
            );
        }
        if (path === '/api/game-achievements/unlock') {
            return makeResponse(
                await invokeIpc('unlock_game_achievement', {
                    appId: String(body.appId || ''),
                    apiName: String(body.apiName || ''),
                })
            );
        }
        if (path === '/api/launcher-achievements' && method === 'GET') {
            return makeResponse(await invokeIpc('get_launcher_achievements'));
        }
        if (path === '/api/launcher-achievements/unlock' || path === '/api/achievements/unlock') {
            return makeResponse(
                await invokeIpc('unlock_launcher_achievement', { id: String(body.id || '') })
            );
        }

        // Profiles & Auth
        if (path === '/api/profiles' && method === 'GET') {
            return makeResponse(await invokeIpc('get_profiles'));
        }
        if (path === '/api/profiles' && method === 'POST') {
            return makeResponse(
                await invokeIpc('create_profile', {
                    name: String(body.name || 'Player'),
                    avatar: body.avatar ?? null,
                })
            );
        }
        if (path.startsWith('/api/profiles/') && path.endsWith('/activate')) {
            const profileId = decodeURIComponent(
                path.slice('/api/profiles/'.length, -'/activate'.length)
            );
            return makeResponse(await invokeIpc('set_active_profile', { profileId }));
        }
        if (path.startsWith('/api/profiles/') && method === 'PUT') {
            const profileId = decodeURIComponent(path.slice('/api/profiles/'.length));
            return makeResponse(
                await invokeIpc('update_profile', {
                    profileId,
                    name: body.name ?? null,
                    avatar: body.avatar ?? null,
                    level: body.level ?? null,
                    xp: body.xp ?? null,
                })
            );
        }
        if (path.startsWith('/api/profiles/') && method === 'DELETE') {
            const profileId = decodeURIComponent(path.slice('/api/profiles/'.length));
            return makeResponse(await invokeIpc('delete_profile', { profileId }));
        }
        if (path === '/api/auth/current') {
            return makeResponse(await invokeIpc('get_active_account'));
        }
        if (path === '/api/auth/register') {
            return makeResponse(
                await invokeIpc('register_account', {
                    username: String(body.username || ''),
                    email: String(body.email || ''),
                    password: String(body.password || ''),
                })
            );
        }
        if (path === '/api/auth/login') {
            return makeResponse(
                await invokeIpc('login_account', {
                    email: String(body.email || body.username || ''),
                    password: String(body.password || ''),
                })
            );
        }
        if (path === '/api/auth/switch') {
            return makeResponse(
                await invokeIpc('switch_account', { accountId: String(body.accountId || '') })
            );
        }
        if (path === '/api/auth/logout') {
            return makeResponse(await invokeIpc('logout_account'));
        }
        if (path === '/api/auth/accounts' && method === 'GET') {
            return makeResponse(await invokeIpc('list_accounts'));
        }
        if (path.startsWith('/api/auth/accounts/') && method === 'DELETE') {
            const accountId = decodeURIComponent(path.slice('/api/auth/accounts/'.length));
            return makeResponse(await invokeIpc('delete_account', { accountId }));
        }
        if (path === '/api/auth/google/sync') {
            return makeResponse(
                await invokeIpc('sync_google_profile', {
                    email: String(body.email || ''),
                    name: body.name ?? null,
                    avatar: body.avatar ?? null,
                })
            );
        }
        if (path === '/api/auth/google/account-data' && method === 'DELETE') {
            return makeResponse(await invokeIpc('delete_google_account_data'));
        }

        // Metadata & Art
        if (path === '/api/covers/cache') {
            const cache = await invokeIpc('get_art_cache', { kind: 'cover' });
            return makeResponse({ success: true, cache });
        }
        if (path === '/api/heroes/cache') {
            const cache = await invokeIpc('get_art_cache', { kind: 'hero' });
            return makeResponse({ success: true, cache });
        }
        if (path === '/api/logos/cache') {
            const cache = await invokeIpc('get_art_cache', { kind: 'logo' });
            return makeResponse({ success: true, cache });
        }
        if (path === '/api/cover') {
            const url = await invokeIpc<string | null>('fetch_game_cover', { title: q.get('title') || '' });
            return makeResponse({ success: Boolean(url), url });
        }
        if (path === '/api/hero') {
            const url = await invokeIpc<string | null>('fetch_game_art', {
                kind: 'hero',
                title: q.get('title') || '',
            });
            return makeResponse({ success: Boolean(url), url });
        }
        if (path === '/api/logo') {
            const url = await invokeIpc<string | null>('fetch_game_art', {
                kind: 'logo',
                title: q.get('title') || '',
            });
            return makeResponse({ success: Boolean(url), url });
        }
        if (path === '/api/game-icon') {
            const url = await invokeIpc<string | null>('fetch_game_icon', { title: q.get('title') || '' });
            return makeResponse({ success: Boolean(url), url });
        }
        if (path === '/api/steamgrid/assets') {
            return makeResponse(
                await invokeIpc('search_steamgrid_assets', { title: q.get('title') || '' })
            );
        }
        if (path === '/api/steamgrid/select') {
            await invokeIpc('select_game_art', {
                kind: String(body.kind || 'cover'),
                title: String(body.title || ''),
                url: String(body.url || ''),
            });
            return makeResponse({ success: true });
        }
        if (path === '/api/screenshots') {
            const screenshots = await invokeIpc<unknown[]>('fetch_game_screenshots', {
                title: q.get('title') || '',
            });
            return makeResponse({
                success: true,
                screenshots: Array.isArray(screenshots) ? screenshots : [],
            });
        }
        if (path === '/api/hltb') {
            const hltb = await invokeIpc<unknown | null>('fetch_hltb', {
                title: q.get('title') || '',
            });
            return makeResponse({ success: Boolean(hltb), hltb });
        }

        // PKG & Recomp
        if (path === '/api/pkg/inspect') {
            return makeResponse(
                await invokeIpc('inspect_pkg', { pkgPath: String(body.pkgPath || body.path || '') })
            );
        }
        if (path === '/api/pkg/unpack') {
            return makeResponse(
                await invokeIpc('unpack_pkg', { pkgPath: String(body.pkgPath || body.path || '') })
            );
        }
        if (path === '/api/pkg/status') {
            return makeResponse(
                await invokeIpc('get_pkg_status', { taskId: q.get('taskId') || '' })
            );
        }
        if (path === '/api/recomp/detect-rom') {
            return makeResponse(
                await invokeIpc('detect_recomp_rom', { title: q.get('title') || '' })
            );
        }
        if (path === '/api/recomp/setup') {
            return makeResponse(
                await invokeIpc('setup_recomp', {
                    gameId: String(body.gameId || ''),
                    title: String(body.title || ''),
                    installDir: body.installDir ?? null,
                })
            );
        }
        if (path === '/api/recomp/status') {
            return makeResponse(
                await invokeIpc('get_recomp_status', {
                    gameId: q.get('gameId') || '',
                    installDir: q.get('installDir'),
                })
            );
        }

        // Dynamic catalog feed from SQLite (replaces legacy /rt_ps.json endpoint)
        if (path === '/rt_ps.json') {
            const [sources, rows] = await Promise.all([
                invokeIpc<CatalogSource[]>('list_sources'),
                invokeIpc<Array<Record<string, unknown>>>('query_catalog', {
                    search: null,
                    sourceId: null,
                    platform: null,
                    limit: 50000,
                    offset: 0,
                }),
            ]);
            const downloads = (Array.isArray(rows) ? rows : []).map((r) => ({
                id: r.id,
                title: r.title,
                uris: Array.isArray(r.uris) ? r.uris : [],
                fileSize: r.fileSize ?? r.file_size ?? null,
                uploadDate: r.timestamp ? new Date(Number(r.timestamp) * 1000).toISOString() : null,
                platform: r.platform ?? 'pc',
                sourceId: r.sourceId ?? r.source_id ?? '',
                sourceName: r.sourceName ?? r.source_name ?? '',
                is_recomp: Boolean(r.isRecomp ?? r.is_recomp),
                has_recomp: Boolean(r.hasRecomp ?? r.has_recomp),
                cover_url: r.coverUrl ?? r.cover_url ?? null,
                banner_url: r.bannerUrl ?? r.banner_url ?? null,
                logo_url: r.logoUrl ?? r.logo_url ?? null,
                tags: Array.isArray(r.tags) ? r.tags : [],
                year: r.year ?? null,
                rating: r.rating ?? null,
                genre: r.genre ?? null,
            }));
            return makeResponse({
                success: true,
                sources: Array.isArray(sources) ? sources : [],
                downloads,
            });
        }

        // Static bundled data JSON fallback
        if (path.endsWith('.json')) {
            const resp = await fetch(path);
            const data = await resp.json().catch(() => ({}));
            return makeResponse(data, resp.status);
        }

        return makeResponse({ error: `Unmapped IPC route: ${method} ${path}` }, 404);
    } catch (err: unknown) {
        const msg =
            err && typeof err === 'object' && 'message' in err
                ? String((err as { message: unknown }).message)
                : String(err);
        return makeResponse({ error: msg, success: false }, 500);
    }
}
