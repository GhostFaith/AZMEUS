/**
 * AZMEUS - Multi-Source Desktop Launcher
 * Compiled Modular Bundle (Built from js/ architecture)
 * Generated at: 2026-12-11T23:35:26.346Z
 */

// Module: src/main.ts (TypeScript IPC bridge)
"use strict";(()=>{function v(){let r=window.__TAURI__?.core;if(!r)throw new Error("Tauri IPC runtime is unavailable");return r}async function e(r,u){return v().invoke(r,u)}async function w(r,u){let c=window.__TAURI__?.event;return c?c.listen(r,t=>u(t.payload)):()=>{}}function n(r,u=200){let c=u>=200&&u<300;return{ok:c,status:u,statusText:c?"OK":"Error",json:async()=>r,text:async()=>typeof r=="string"?r:JSON.stringify(r)}}function y(r){if(!r)return{};try{return JSON.parse(r)}catch{return{}}}var f={config:{get:()=>e("get_config"),update:r=>e("update_config",{patch:r}),testSteamgrid:r=>e("test_steamgrid_key",{key:r})},library:{getAll:()=>e("get_library"),save:r=>e("save_installation",{installation:r}),remove:r=>e("delete_installation",{id:r}),scan:r=>e("scan_installed_games",{customFolder:r??null}),launch:r=>e("launch_game",r),kill:r=>e("kill_game",{sessionId:r}),runningStatus:()=>e("get_running_games")},catalog:{listSources:()=>e("list_sources"),addRemote:(r,u)=>e("add_remote_source",{url:r,name:u??r}),importLocal:(r,u)=>e("import_local_source",{rawJson:r,name:u??"Local Source",urlHint:null}),toggle:r=>e("toggle_source",{id:r}),sync:r=>e("sync_source",{id:r}),refreshAll:()=>e("refresh_all_sources"),remove:r=>e("delete_source",{id:r}),removeAll:()=>e("delete_all_sources"),query:r=>e("query_catalog",r)},downloads:{start:r=>e("start_download",r),pause:r=>e("pause_download",{id:r}),resume:r=>e("resume_download",{id:r}),cancel:r=>e("cancel_download",{id:r}),list:()=>e("get_active_downloads")},achievements:{get:r=>e("get_game_achievements",r),summary:()=>e("get_achievements_summary"),scan:()=>e("scan_game_achievements")},system:{diskSpace:()=>e("get_disk_space"),diagnostics:()=>e("get_system_diagnostics"),logs:()=>e("get_recent_logs"),openExternalUrl:r=>e("app_open_url",{url:r}),setDiscordPresence:r=>e("set_discord_presence",r)}};async function d(r,u={}){let c=(u.method||"GET").toUpperCase(),t=y(u.body),_=new URL(r,"https://azmeus.ipc"),a=_.pathname,s=_.searchParams;try{if(a==="/api/config"&&c==="GET")return n(await e("get_config"));if(a==="/api/config"&&c==="POST")return n(await e("update_config",{patch:t}));if(a==="/api/config/test")return n(await e("test_steamgrid_key",{key:String(t.apiKey||t.key||t.steamgridApiKey||"")}));if(a==="/api/companion/config")return c==="POST"&&await e("set_companion_mode",{enabled:!!t.enabled}),n(await e("get_companion_status"));if(a==="/api/open-external-url")return await e("app_open_url",{url:String(t.url||"")}),n({success:!0});if(a==="/api/discord/presence")return await e("set_discord_presence",{active:t.active!==!1,title:t.title??null,platform:t.platform??null}),n({success:!0});if(a==="/api/disk-space")return n(await e("get_disk_space"));if(a==="/api/emulators/detect")return n(await e("detect_emulators"));if(a==="/api/dialog/pick-file"){let i=s.get("filters"),l=await e("pick_file",{title:s.get("title"),filter:i});return n({path:l,canceled:!l})}if(a==="/api/dialog/pick-folder"){let i=await e("pick_directory",{title:s.get("title")});return n({path:i,canceled:!i})}if(a==="/api/dialog/save-file"){let i=await e("save_file_dialog",{defaultName:s.get("defaultName"),title:s.get("title")});return n({path:i,canceled:!i})}if(a==="/api/backup/export-to-path")return await e("export_json_to_path",{filePath:String(t.path||t.filePath||""),content:t.data??t.content??t}),n({success:!0});if(a==="/api/library"&&c==="GET")return n(await e("get_library"));if(a==="/api/library/save")return n(await e("save_installation",{installation:t}));if(a.startsWith("/api/library/")&&c==="DELETE"){let i=decodeURIComponent(a.slice(13));return await e("delete_installation",{id:i}),n({success:!0})}if(a==="/api/library/launch")return n(await e("launch_game",{id:String(t.id||""),emulatorPath:t.emulatorPath??t.emulator_path??null,emulatorArgs:t.emulatorArgs??t.emulator_args??null}));if(a==="/api/library/kill")return n(await e("kill_game",{sessionId:String(t.sessionId||t.id||"")}));if(a==="/api/library/running-status"){let i=await e("get_running_games");return n({success:!0,running:Array.isArray(i)?i:[]})}if(a==="/api/games/scan"){let i=await e("scan_installed_games",{customFolder:s.get("customFolder")});return n({success:!0,games:Array.isArray(i)?i:[]})}if(a==="/api/sources"&&c==="GET")return n(await e("list_sources"));if(a==="/api/sources"&&c==="POST")return n(await e("add_remote_source",{url:String(t.url||""),name:String(t.name||t.url||"Source")}));if(a==="/api/sources"&&c==="DELETE")return await e("delete_all_sources"),n({success:!0});if(a==="/api/sources/import"){let i=typeof t.jsonText=="string"?t.jsonText:typeof t.data=="string"?t.data:JSON.stringify(t.data??t);return n(await e("import_local_source",{rawJson:i,name:String(t.name||"Local Source"),urlHint:t.url??null}))}if(a==="/api/sources/detect-downloads")return n(await e("detect_downloaded_source",{url:s.get("url")||t.url||null,name:String(s.get("name")||t.name||"")}));if(a.startsWith("/api/sources/")&&a.endsWith("/toggle")){let i=decodeURIComponent(a.slice(13,-7)),l=await e("toggle_source",{id:i});return n({success:!0,enabled:l})}if(a.startsWith("/api/sources/")&&a.endsWith("/sync")){let i=decodeURIComponent(a.slice(13,-5)),l=await e("sync_source",{id:i});return n({success:!0,totalGames:l,message:`Fonte sincronizada (${l} jogos).`})}if(a.startsWith("/api/sources/")&&c==="DELETE"){let i=decodeURIComponent(a.slice(13));return await e("delete_source",{id:i}),n({success:!0})}if(a==="/api/refresh"){let i=await e("refresh_all_sources");return n({success:!0,totalGames:i,message:`Sincroniza\xE7\xE3o conclu\xEDda (${i} jogos).`})}if(a==="/api/download/start")return n(await e("start_download",{task:t}));if(a==="/api/download/list"){let i=await e("get_active_downloads"),l=(Array.isArray(i)?i:[]).map(p=>{let o=Number(p.bytes_downloaded??p.downloaded_bytes??0),g=Number(p.total_bytes??0),h=g>0?Math.min(100,Math.round(o/g*1e3)/10):0,m=String(p.dest_path??p.file_path??""),k=m.split(/[\\/]/).pop()||String(p.title||"download");return{...p,downloaded_bytes:o,total_bytes:g,progress_percent:h,speed_bytes_per_sec:Number(p.speed_bps??p.speed_bytes_per_sec??0),file_path:m,file_name:String(p.file_name??k),error_message:p.error??p.error_message??null}});return n({success:!0,downloads:l})}if(a==="/api/download/pause")return await e("pause_download",{id:String(t.id||"")}),n({success:!0});if(a==="/api/download/resume")return await e("resume_download",{id:String(t.id||"")}),n({success:!0});if(a==="/api/download/cancel")return await e("cancel_download",{id:String(t.id||"")}),n({success:!0});if(a==="/api/post-download/inspect")return n(await e("inspect_post_download",{path:String(t.path||t.targetPath||"")}));if(a==="/api/post-download/extract")return n(await e("extract_archive",{archivePath:String(t.archivePath||t.path||""),destDir:String(t.destDir||"")}));if(a==="/api/post-download/mount-iso")return n(await e("mount_iso",{isoPath:String(t.isoPath||t.path||""),mount:t.mount!==!1}));if(a==="/api/post-download/run-installer")return n(await e("run_installer",{installerPath:String(t.installerPath||t.exePath||t.path||""),silent:t.silent??null}));if(a==="/api/torrent/list")return n(await e("list_torrents"));if(a==="/api/torrent/start")return n(await e("start_torrent",{magnet:String(t.magnet||"")}));if(a==="/api/torrent/pause")return n(await e("pause_torrent",{infoHash:String(t.infoHash||"")}));if(a==="/api/torrent/resume")return n(await e("resume_torrent",{infoHash:String(t.infoHash||"")}));if(a==="/api/torrent/stop-seeding")return n(await e("stop_seeding",{infoHash:String(t.infoHash||"")}));if(a==="/api/torrent/cancel")return n(await e("cancel_torrent",{infoHash:String(t.infoHash||"")}));if(a==="/api/saves/detect"){let i=await e("detect_save_paths",{title:s.get("title")||"",gameId:s.get("gameId"),workingDir:s.get("workingDir"),exePath:s.get("exePath")}),l=Array.isArray(i)?i:[];return n({success:!0,detected:l.length>0,primarySavePath:l[0]?.path||"",paths:l})}if(a==="/api/saves/backup"){let i=await e("backup_save_snapshot",{id:String(t.gameId||t.id||""),title:String(t.title||""),savePath:String(t.savePath||"")});return n({success:!0,snapshots:Array.isArray(i)?i:[]})}if(a==="/api/saves/snapshots"){let i=await e("list_save_snapshots",{id:s.get("gameId")||s.get("id")||""});return n({success:!0,snapshots:Array.isArray(i)?i:[]})}if(a==="/api/saves/pin")return await e("pin_save_snapshot",{id:String(t.gameId||t.id||""),backupFile:String(t.backupFile||t.filename||""),pinned:!!t.pinned}),n({success:!0});if(a==="/api/saves/restore")return n(await e("restore_save_snapshot",{id:String(t.gameId||t.id||""),backupFile:String(t.backupFile||t.filename||""),targetPath:String(t.targetPath||t.targetSavePath||t.savePath||"")}));if(a==="/api/cloud/accounts"&&c==="GET")return n(await e("get_cloud_accounts"));if(a==="/api/cloud/accounts/local")return n(await e("add_local_cloud_account",{label:String(t.label||"Local Sync"),syncFolder:String(t.syncFolder||"")}));if(a.startsWith("/api/cloud/accounts/")&&c==="DELETE"){let i=decodeURIComponent(a.slice(20));return n(await e("delete_cloud_account",{accountId:i}))}if(a==="/api/cloud/oauth/config")return n(await e("save_cloud_oauth_config",{clientId:String(t.clientId||""),clientSecret:t.clientSecret??null}));if(a==="/api/cloud/settings")return n(await e("save_cloud_settings",{settings:t}));if(a==="/api/cloud/game-account")return n(await e("set_game_cloud_account",{gameId:String(t.gameId||""),accountId:t.accountId??null}));if(a==="/api/cloud/gdrive/oauth/start")return n(await e("start_gdrive_oauth",{purpose:t.purpose??null}));if(a==="/api/cloud/gdrive/oauth/poll")return n(await e("poll_gdrive_oauth",{stateToken:s.get("state")||""}));if(a==="/api/saves/cloud/sync")return n(await e("sync_cloud_save",{id:String(t.gameId||t.id||""),title:String(t.title||""),savePath:t.savePath??null,resolution:t.resolution??null}));if(a==="/api/cloud/files")return n(await e("list_cloud_save_files",{gameId:s.get("gameId")||""}));if(a==="/api/cloud/status"||a==="/api/saves/cloud/status")return n(await e("get_cloud_status"));if(a==="/api/cloud/queue/flush")return n(await e("flush_cloud_queue"));if(a==="/api/game-achievements")return n(await e("get_game_achievements",{title:s.get("title")||"",appId:s.get("appId"),workingDir:s.get("workingDir"),executablePath:s.get("exePath")||s.get("executablePath"),platform:s.get("platform")}));if(a==="/api/game-achievements/summary")return n(await e("get_achievements_summary"));if(a==="/api/game-achievements/scan")return n(await e("scan_game_achievements"));if(a==="/api/game-achievements/check-recent")return n(await e("check_recent_achievements",{title:s.get("title")||"",appId:s.get("appId"),workingDir:s.get("workingDir"),exePath:s.get("exePath")}));if(a==="/api/game-achievements/unlock")return n(await e("unlock_game_achievement",{appId:String(t.appId||""),apiName:String(t.apiName||"")}));if(a==="/api/launcher-achievements"&&c==="GET")return n(await e("get_launcher_achievements"));if(a==="/api/launcher-achievements/unlock"||a==="/api/achievements/unlock")return n(await e("unlock_launcher_achievement",{id:String(t.id||"")}));if(a==="/api/profiles"&&c==="GET")return n(await e("get_profiles"));if(a==="/api/profiles"&&c==="POST")return n(await e("create_profile",{name:String(t.name||"Player"),avatar:t.avatar??null}));if(a.startsWith("/api/profiles/")&&a.endsWith("/activate")){let i=decodeURIComponent(a.slice(14,-9));return n(await e("set_active_profile",{profileId:i}))}if(a.startsWith("/api/profiles/")&&c==="PUT"){let i=decodeURIComponent(a.slice(14));return n(await e("update_profile",{profileId:i,name:t.name??null,avatar:t.avatar??null,level:t.level??null,xp:t.xp??null}))}if(a.startsWith("/api/profiles/")&&c==="DELETE"){let i=decodeURIComponent(a.slice(14));return n(await e("delete_profile",{profileId:i}))}if(a==="/api/auth/current")return n(await e("get_active_account"));if(a==="/api/auth/register")return n(await e("register_account",{username:String(t.username||""),email:String(t.email||""),password:String(t.password||"")}));if(a==="/api/auth/login")return n(await e("login_account",{email:String(t.email||t.username||""),password:String(t.password||"")}));if(a==="/api/auth/switch")return n(await e("switch_account",{accountId:String(t.accountId||"")}));if(a==="/api/auth/logout")return n(await e("logout_account"));if(a==="/api/auth/accounts"&&c==="GET")return n(await e("list_accounts"));if(a.startsWith("/api/auth/accounts/")&&c==="DELETE"){let i=decodeURIComponent(a.slice(19));return n(await e("delete_account",{accountId:i}))}if(a==="/api/auth/google/sync")return n(await e("sync_google_profile",{email:String(t.email||""),name:t.name??null,avatar:t.avatar??null}));if(a==="/api/auth/google/account-data"&&c==="DELETE")return n(await e("delete_google_account_data"));if(a==="/api/covers/cache"){let i=await e("get_art_cache",{kind:"cover"});return n({success:!0,cache:i})}if(a==="/api/heroes/cache"){let i=await e("get_art_cache",{kind:"hero"});return n({success:!0,cache:i})}if(a==="/api/logos/cache"){let i=await e("get_art_cache",{kind:"logo"});return n({success:!0,cache:i})}if(a==="/api/cover"){let i=await e("fetch_game_cover",{title:s.get("title")||""});return n({success:!!i,url:i})}if(a==="/api/hero"){let i=await e("fetch_game_art",{kind:"hero",title:s.get("title")||""});return n({success:!!i,url:i})}if(a==="/api/logo"){let i=await e("fetch_game_art",{kind:"logo",title:s.get("title")||""});return n({success:!!i,url:i})}if(a==="/api/game-icon"){let i=await e("fetch_game_icon",{title:s.get("title")||""});return n({success:!!i,url:i})}if(a==="/api/steamgrid/assets")return n(await e("search_steamgrid_assets",{title:s.get("title")||""}));if(a==="/api/steamgrid/select")return await e("select_game_art",{kind:String(t.kind||"cover"),title:String(t.title||""),url:String(t.url||"")}),n({success:!0});if(a==="/api/screenshots"){let i=await e("fetch_game_screenshots",{title:s.get("title")||""});return n({success:!0,screenshots:Array.isArray(i)?i:[]})}if(a==="/api/hltb"){let i=await e("fetch_hltb",{title:s.get("title")||""});return n({success:!!i,hltb:i})}if(a==="/api/pkg/inspect")return n(await e("inspect_pkg",{pkgPath:String(t.pkgPath||t.path||"")}));if(a==="/api/pkg/unpack")return n(await e("unpack_pkg",{pkgPath:String(t.pkgPath||t.path||"")}));if(a==="/api/pkg/status")return n(await e("get_pkg_status",{taskId:s.get("taskId")||""}));if(a==="/api/recomp/detect-rom")return n(await e("detect_recomp_rom",{title:s.get("title")||""}));if(a==="/api/recomp/setup")return n(await e("setup_recomp",{gameId:String(t.gameId||""),title:String(t.title||""),installDir:t.installDir??null}));if(a==="/api/recomp/status")return n(await e("get_recomp_status",{gameId:s.get("gameId")||"",installDir:s.get("installDir")}));if(a==="/rt_ps.json"){let[i,l]=await Promise.all([e("list_sources"),e("query_catalog",{search:null,sourceId:null,platform:null,limit:5e4,offset:0})]),p=(Array.isArray(l)?l:[]).map(o=>({id:o.id,title:o.title,uris:Array.isArray(o.uris)?o.uris:[],fileSize:o.fileSize??o.file_size??null,uploadDate:o.timestamp?new Date(Number(o.timestamp)*1e3).toISOString():null,platform:o.platform??"pc",sourceId:o.sourceId??o.source_id??"",sourceName:o.sourceName??o.source_name??"",is_recomp:!!(o.isRecomp??o.is_recomp),has_recomp:!!(o.hasRecomp??o.has_recomp),cover_url:o.coverUrl??o.cover_url??null,banner_url:o.bannerUrl??o.banner_url??null,logo_url:o.logoUrl??o.logo_url??null,tags:Array.isArray(o.tags)?o.tags:[],year:o.year??null,rating:o.rating??null,genre:o.genre??null}));return n({success:!0,sources:Array.isArray(i)?i:[],downloads:p})}if(a.endsWith(".json")){let i=await fetch(a),l=await i.json().catch(()=>({}));return n(l,i.status)}return n({error:`Unmapped IPC route: ${c} ${a}`},404)}catch(i){let l=i&&typeof i=="object"&&"message"in i?String(i.message):String(i);return n({error:l,success:!1},500)}}var S={ipc:f,invoke:e,listen:w,fetch:d};window.azmeusIpc=S;window.__azmeusIpcFetch=d;})();


// ==========================================================================
// Module: js/constants/platforms.js
// ==========================================================================
/**
 * AZMEUS - Application Core (Multi-Source, Covers & SteamGridDB Support)
 * Suporte a Capas Online (SteamGridDB / Steam Store), Multi-Mirrors e Fontes
 */

const API_BASE = '';
/** Routes all internal API calls to native Tauri IPC commands (no HTTP server). */
async function apiFetch(endpoint, options = {}) {
  if (typeof endpoint === 'string' && /^https?:\/\//i.test(endpoint)) {
    const opts = { ...(options || {}) }; delete opts.timeoutMs; delete opts.startupRetries;
    return fetch(endpoint, opts);
  }
  if (typeof window.__azmeusIpcFetch !== 'function') throw new Error('AZMEUS IPC bridge not loaded');
  return window.__azmeusIpcFetch(endpoint, options || {});
}

const PLATFORM_CONFIG = {
  ns: { name: 'Nintendo Switch', badge: 'Nintendo Switch (NS)', color: '#ff2d55', bg: 'rgba(255, 45, 85, 0.15)', icon: 'NS' },
  ns2: { name: 'Nintendo Switch 2', badge: 'Nintendo Switch 2 (NS2)', color: '#e11d48', bg: 'rgba(225, 29, 72, 0.15)', icon: 'NS2' },
  ps5: { name: 'PlayStation 5', badge: 'PlayStation 5 (PS5)', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', icon: 'PS5' },
  ps4: { name: 'PlayStation 4', badge: 'PlayStation 4 (PS4)', color: '#0072ce', bg: 'rgba(0, 114, 206, 0.15)', icon: 'PS4' },
  ps3: { name: 'PlayStation 3', badge: 'PlayStation 3 (PS3)', color: '#003791', bg: 'rgba(0, 55, 145, 0.15)', icon: 'PS3' },
  ps2: { name: 'PlayStation 2', badge: 'PlayStation 2 (PS2)', color: '#002060', bg: 'rgba(0, 32, 96, 0.2)', icon: 'PS2' },
  ps1: { name: 'PlayStation 1', badge: 'PlayStation 1 (PS1)', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)', icon: 'PS1' },
  psp: { name: 'PlayStation Portable', badge: 'PlayStation Portable (PSP)', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)', icon: 'PSP' },
  psv: { name: 'PlayStation Vita', badge: 'PlayStation Vita (PSV)', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)', icon: 'PSV' },
  psx_psp: { name: 'PSX para PSP', badge: 'PSX para PSP (PSX-PSP)', color: '#475569', bg: 'rgba(71, 85, 105, 0.15)', icon: 'PSX' },
  x360: { name: 'Xbox 360', badge: 'Xbox 360 (X360)', color: '#107c10', bg: 'rgba(16, 124, 16, 0.15)', icon: 'X360' },
  xbox: { name: 'Xbox Original', badge: 'Xbox Original (Xbox)', color: '#15803d', bg: 'rgba(21, 128, 61, 0.15)', icon: 'XBOX' },
  dc: { name: 'Sega Dreamcast', badge: 'Sega Dreamcast (DC)', color: '#f97316', bg: 'rgba(249, 115, 22, 0.15)', icon: 'DC' },
  wii: { name: 'Nintendo Wii', badge: 'Nintendo Wii (Wii)', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)', icon: 'WII' },
  wiiu: { name: 'Nintendo Wii U', badge: 'Nintendo Wii U (Wii U)', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.15)', icon: 'WIIU' },
  gc: { name: 'Nintendo GameCube', badge: 'Nintendo GameCube (GC)', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)', icon: 'GC' },
  '3ds': { name: 'Nintendo 3DS', badge: 'Nintendo 3DS (3DS)', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: '3DS' },
  nds: { name: 'Nintendo DS', badge: 'Nintendo DS (NDS)', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)', icon: 'NDS' },
  GBA: { name: 'Game Boy Advance', badge: 'Game Boy Advance (GBA)', color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.15)', icon: 'GBA' },
  N64: { name: 'Nintendo 64', badge: 'Nintendo 64 (N64)', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.15)', icon: 'N64' },
  SNES: { name: 'Super Nintendo', badge: 'Super Nintendo (SNES)', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)', icon: 'SNES' },
  NES: { name: 'Nintendo NES', badge: 'Nintendo NES (NES)', color: '#b91c1c', bg: 'rgba(185, 28, 28, 0.15)', icon: 'NES' },
  MAME: { name: 'MAME Arcade', badge: 'MAME Arcade (MAME)', color: '#d97706', bg: 'rgba(217, 119, 6, 0.15)', icon: 'ARC' },
  'Sega Saturn': { name: 'Sega Saturn', badge: 'Sega Saturn (Saturn)', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.15)', icon: 'SAT' },
  'Sega Mega Drive/Genesis': { name: 'Sega Mega Drive / Genesis', badge: 'Sega Mega Drive (MD)', color: '#0d9488', bg: 'rgba(13, 148, 136, 0.15)', icon: 'MD' },
  pc: { name: 'PC / Windows', badge: 'PC / Windows (PC)', color: '#00a4ef', bg: 'rgba(0, 164, 239, 0.15)', icon: 'PC' },
  windows: { name: 'PC / Windows', badge: 'PC / Windows (PC)', color: '#00a4ef', bg: 'rgba(0, 164, 239, 0.15)', icon: 'PC' },
  recomp: { name: 'Recomp PC Hub', badge: 'Recomp PC Hub (RECOMP)', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)', icon: 'RECOMP' }
};

const TOP_PILL_PLATFORMS = ['all', 'pc', 'recomp', 'ns', 'ps4', 'ps2', 'ps1', 'ps3', 'x360', 'ps5', 'psp', 'psv', 'dc', 'wii', 'other'];

// Fontes externas: o launcher nasce 100% limpo e sem recomendações pré-embutidas.
// Toda e qualquer fonte deve ser adicionada manualmente pelo utilizador (URL ou JSON).
const RECOMMENDED_SOURCES = [];

// ==========================================================================
// Module: js/constants/i18n.js
// ==========================================================================
const I18N_DICT = {
  'pt-BR': {
    navGroupDiscover: 'DESCOBRIR',
    navGroupCollection: 'COLEÇÃO',
    navGroupExplore: 'DESCOBRIR',
    navGroupLibrary: 'COLEÇÃO',
    navHome: 'Início',
    navCatalog: 'Catálogo',
    navFavorites: 'Favoritos',
    navLibrary: 'Biblioteca',
    navDownloads: 'Downloads',
    navSources: 'Fontes & Repositórios',
    navSettings: 'Configurações',
    navSync: 'Sincronizar Tudo',
    navQuickConsoles: 'CONSOLES POPULARES',
    tabCfgSources: 'Fontes & Repositórios',
    btnSyncAllSources: 'Sincronizar Todas as Fontes',
    homeHeroTitle: 'Descubra Sua Próxima Aventura',
    homeHeroSubtitle: 'Obras-primas recomendadas, recompilações nativas da comunidade e clássicos lendários.',
    homeSurpriseMe: 'Me Surpreenda!',
    homeHotNow: 'Em Alta Agora',
    homeHotNowSubtitle: 'Títulos mais populares e ativos da comunidade',
    homeTopWeek: 'Melhores da Semana',
    homeTopWeekSubtitle: 'Obras-primas com avaliações máximas (4.8 - 5.0)',
    homeGamesToBeat: 'Desafios Imperdíveis',
    homeGamesToBeatSubtitle: 'Campanhas lendárias e recompilações nativas para PC',
    homeViewAll: 'Ver no Catálogo →',
    searchPlaceholder: 'Pesquisar títulos, consoles, tags ou formatos (ex: Zelda, GTA, Mario, Switch, PC, ISO)...',
    showingGames: 'Mostrando {count} jogos',
    totalGamesBadge: '{count} jogos disponíveis',
    filterSource: 'Fonte:',
    filterPlatform: 'Plataforma:',
    filterType: 'Tipo:',
    filterSort: 'Ordenar:',
    filterGenre: 'Gênero:',
    filterYear: 'Lançamento:',
    itemsPerPage: 'Por pág:',
    allSources: 'Todas as Fontes',
    allPlatforms: 'Todas as Plataformas',
    allTypes: 'Todos os Tipos',
    allGenres: 'Todos os Gêneros',
    typeMagnet: 'Torrents / Magnet',
    typeDirect: 'Download Direto (DDL)',
    sortPopularityDesc: 'Popularidade: Mais Populares',
    sortPopularityAsc: 'Popularidade: Menos Populares',
    sortRatingDesc: 'Avaliação: Mais Bem Avaliados',
    sortRatingAsc: 'Avaliação: Menor Avaliação',
    resetFilters: 'Resetar Filtros',
    sortDateDesc: 'Data: Mais Recentes',
    sortDateAsc: 'Data: Mais Antigos',
    sortNameAsc: 'Nome: A → Z',
    sortNameDesc: 'Nome: Z → A',
    sortSizeDesc: 'Tamanho: Maior → Menor',
    sortSizeAsc: 'Tamanho: Menor → Maior',
    btnDownload: 'Baixar',
    btnMagnet: 'Magnet',
    btnDetails: 'Detalhes',
    btnCopyLink: 'Copiar Link',
    btnInstalled: 'Instalado',
    modalFileSize: 'TAMANHO DO ARQUIVO',
    modalUploadDate: 'DATA DE UPLOAD',
    modalPlatform: 'PLATAFORMA',
    modalForumLink: 'FÓRUM / INFO OFICIAL',
    modalLinksLabel: 'LINKS DE DOWNLOAD DISPONÍVEIS',
    modalCopyPrimary: 'Copiar Link Principal',
    modalInfoHash: 'INFO HASH (BTIH)',
    modalFavBtn: 'Favoritar',
    modalUnfavBtn: 'Desfavoritar',
    modalAddLibrary: 'Adicionar à Biblioteca',
    modalDownloadTorrent: 'Baixar Torrent no Launcher',
    modalDownloadInLauncher: 'Baixar no Launcher',
    modalPlayNow: 'Jogar Agora',
    modalPrimaryDownload: 'Download Principal',
    installRecompBtn: 'Instalar Recomp com ROM',
    recompStepRom: 'Selecione a ROM / Ficheiro Original do Jogo',
    recompStepDest: 'Pasta de Destino da Instalação',
    recompStartBtn: 'Iniciar Instalação Automatizada do Recomp',
    batchSelected: '{count} jogos selecionados',
    batchCopyLinks: 'Copiar Links Selecionados',
    batchExportTxt: 'Exportar para .txt',
    batchClear: 'Desmarcar',
    emptyTitle: 'O Teu Catálogo Está Limpo',
    emptyDesc: 'O AZMEUS opera como um organizador e navegador neutro. Não inclui conteúdos protegidos por direitos de autor por padrão. Podes adicionar repositórios externos em Definições ou ativar o Recomp Hub oficial.',
    emptyAddNow: 'Ativar Recomp Hub',
    emptyViewAllSources: 'Gerir Fontes Externas & Definições',
    browseBtn: 'Procurar...',
    toastTorrentStarted: 'Download do torrent iniciado no AZMEUS!',
    toastLinkCopied: 'Link copiado para a área de transferência!',
    toastFavAdded: 'Jogo adicionado aos favoritos!',
    toastFavRemoved: 'Jogo removido dos favoritos.',
    sourcesTitle: 'Fontes de Jogos & Repositórios',
    sourcesSubtitle: 'Adiciona URLs ou importa ficheiros JSON com catálogos externos para expandir o teu lançador.',
    tabSuggestions: 'Fontes Oficiais',
    btnDetectDownloads: 'Detetar e Importar do Downloads',
    btnOpenInBrowser: 'Abrir Link Novamente',
    btnPasteClipboard: 'Colar do Clipboard',
    cfChallengeTitle: 'Verificação Humana Necessária (Cloudflare)',
    cfChallengeSubtitle: 'Proteção Cloudflare Turnstile detetada',
    cfChallengePrompt: 'Este link está protegido pelo Cloudflare Turnstile anti-bot. Desejas aceder ao link para passar o desafio? O AZMEUS irá buscar o ficheiro descarregado e fechar tudo automaticamente assim que concluíres.',
    cfBtnConfirmOpen: 'Sim, Aceder e Passar Desafio',
    cfListeningTitle: 'A aguardar que passes pelo desafio...',
    cfListeningDesc: '1. Conclui a verificação no ecrã do navegador.\n2. Assim que o ficheiro for entregue, o AZMEUS irá detetá-lo e fechar tudo sozinho.',
    cfMonitoringDownloads: 'A monitorizar a pasta Downloads...',
    cfBtnPasteJson: 'Já Copiei o JSON (Colar)',
    cfChallengePassed: 'Desafio superado! Fonte adicionada com sucesso.',
    tabUrl: 'Adicionar por URL',
    tabUpload: 'Importar Arquivo .json',
    tabPaste: 'Colar JSON',
    tabSteamGridDB: 'Capas (SteamGridDB)',
    sourcesDescCommunity: 'Fontes oficiais de código aberto e 100% legais disponíveis por padrão:',
    cfNoticeTitle: 'Como Adicionar Fontes Externas da Comunidade',
    cfNoticeDesc: 'O AZMEUS é um leitor neutro. Podes ligar qualquer repositório JSON fornecido por terceiros ou pela comunidade colando o link público (ex: GitHub raw) na aba "Adicionar por URL" ou arrastando um ficheiro .json para a aba "Importar Arquivo .json".',
    lblSourceUrl: 'URL do Arquivo JSON:',
    lblSourceName: 'Nome da Fonte (opcional):',
    btnAddSource: 'Adicionar Fonte',
    hintSourceUrl: 'Compatível com qualquer URL direta para repositório JSON público (GitHub raw, GitLab, servidores HTTP, etc.).',
    dropTitle: 'Arraste e solte o arquivo .json aqui',
    dropSub: 'ou clique para selecionar do seu computador',
    btnChooseJson: 'Escolher Arquivo .json',
    hintDrop: 'Importa qualquer ficheiro .json de catálogo guardado no teu computador.',
    lblPasteName: 'Nome da Fonte:',
    lblPasteContent: 'Conteúdo JSON:',
    btnImportPasted: 'Importar JSON Colado',
    steamGridTitle: 'Configuração de Capas dos Jogos (SteamGridDB)',
    steamGridDesc: 'O AZMEUS utiliza a API do SteamGridDB para obter pôsteres oficiais em alta resolução para jogos de todas as plataformas e consoles.',
    apiKeyActive: 'Chave Global Ativa & Protegida',
    btnTestConnection: 'Testar Conexão',
    keySecurityNotice: 'Proteção de Chave: A chave de API padrão está protegida no servidor backend e nunca é exposta na internet.',
    lblReplaceKey: 'Substituir Chave de API (Opcional):',
    btnSaveKey: 'Salvar Nova Chave',
    btnResetDefault: 'Restaurar Padrão',
    activeSourcesTitle: 'Fontes Ativas & Cadastradas',
    btnDone: 'Concluir',
    addGameTitle: 'Adicionar Jogo Local',
    addGameSubtitle: 'Cadastre um jogo instalado no seu computador para lançar diretamente pelo AZMEUS.',
    lblGameTitle: 'Título do Jogo:',
    lblGamePlatform: 'Plataforma:',
    lblGameExe: 'Caminho do Executável (.exe / .bat):',
    btnBrowse: 'Procurar...',
    hintGameExe: 'Informe o caminho completo do executável ou arquivo principal do jogo no seu Windows.',
    lblGameWorkdir: 'Diretório de Trabalho (Working Directory):',
    lblGameArgs: 'Argumentos de Inicialização:',
    lblGameCoverUrl: 'URL da Capa (Opcional):',
    btnCancel: 'Cancelar',
    btnSaveLibrary: 'Salvar na Biblioteca',
    settingsTitle: 'Configurações do Launcher',
    settingsSubtitle: 'Preferências de diretórios, integração com emuladores, chaves de API e cópias de segurança.',
    tabCfgGeneral: 'Geral & Diretórios',
    tabCfgEmulators: 'Emuladores',
    tabCfgCovers: 'Capas & APIs',
    tabCfgBackup: 'Backup & Restauração',
    tabCfgInfo: 'Info & Status',
    lblDownloadDir: 'Diretório Padrão de Downloads:',
    hintDownloadDir: 'Pasta onde os downloads efetuados diretamente pelo launcher serão armazenados.',
    chkMinimizeOnLaunch: 'Minimizar Launcher para a bandeja ao iniciar um jogo',
    cfgLanguageLabel: 'Idioma da Interface:',
    lblVisualTheme: 'Tema Visual:',
    hintEmulators: 'Configure o caminho do executável dos seus emuladores favoritos para lançar ROMs e ISOs diretamente:',
    lblSteamGridKey: 'Chave de API SteamGridDB:',
    hintSteamGridKey: 'Insira a sua chave gratuita do SteamGridDB ou deixe em branco para usar o fallback automático da Steam Store.',
    hintBackup: 'Exporte ou restaure todos os seus dados da biblioteca, favoritos e fontes cadastradas:',
    btnExportBackup: 'Exportar Backup Completo (.json)',
    btnImportBackup: 'Importar / Restaurar Backup',
    btnSavePreferences: 'Salvar Preferências',
    filtersTitle: 'Filtros',
    back: 'Voltar',
    playNowBtn: 'Jogar Agora',
    downloadTorrentLauncher: 'Baixar Torrent no Launcher',
    downloadInLauncherBtn: 'Baixar no Launcher',
    favoriteBtn: 'Favoritos',
    addLibraryBtn: 'Adicionar à Biblioteca',
    changeDirBtn: 'Alterar...',
    btnAutoScan: 'Detetar Jogos no PC',
    scanModalTitle: 'Scanner de Jogos Instalados',
    scanModalSubtitle: 'Pesquise automaticamente jogos no seu PC e adicione-os à sua biblioteca.',
    scanProgressMsg: 'A pesquisar jogos...',
    btnAddFolderToScan: 'Adicionar Pasta',
    btnRescan: 'Pesquisar Novamente',
    btnDeselectAll: 'Desmarcar Todos',
    btnImportSelected: 'Importar Selecionados',
    addSourceTitle: 'Adicionar Nova Fonte / Repositório JSON',
    btnDeleteAllSources: 'Apagar Todas as Fontes',
    profileCentralTitle: 'Central do Jogador & Contas',
    chkWindowsStartup: 'Iniciar o AZMEUS automaticamente com o Windows',
    chkAzmeusCompanion: 'AZMEUS Companion — Monitorizar tempo de jogo, conquistas e auto-sync de saves em segundo plano mesmo com a janela fechada',
    chkAutoExtract: 'Extrair automaticamente ficheiros compactados (.zip/.rar/.7z) ao concluir download',
    chkNeverSeed: 'Nunca semear (Seeding) torrents após concluir o download',
    lblMaxDlKbps: 'Limite Máximo de Download (KB/s):',
    lblMaxUlKbps: 'Limite Máximo de Upload Torrent (KB/s):',
    lblTabOverview: 'Overview & Fontes',
    lblTabCloudSaves: 'Cloud Saves',
    lblTabAchievements: 'Conquistas',
    lblTabSettingsFolder: 'Definições & Pasta',
    lblRecompAvailBadge: 'PC RECOMP DISPONÍVEL',
    lblRecompAvailTitle: 'Versão Recompilada Nativa para PC',
    lblRecompAvailDesc: 'Execute nativamente no Windows a 60+ FPS com suporte a ecrã panorâmico Ultrawide, texturas HD e sem necessitar de emulador!',
    lblRecompAvailBtn: 'Executar PC Recomp',
    lblSourcesVersions: 'FONTES & VERSÕES DISPONÍVEIS',
    lblSourcesPickHint: 'Selecione a versão/repack desejada para download',
    lblHltbMain: 'HISTÓRIA PRINCIPAL',
    lblHltbExtra: 'HISTÓRIA + EXTRAS',
    lblHltbComp: '100% COMPLETIONIST',
    lblSavesHeader: 'GESTÃO DE SAVES & BACKUP LOCAL / GOOGLE DRIVE',
    lblSaveFolder: 'Pasta de Saves:',
    lblCloudAccount: 'Conta Google Drive / Cloud:',
    lblCreateSnapshot: 'Criar Snapshot Local',
    lblSyncGoogleDrive: 'Sincronizar Google Drive',
    lblRestoreSnapshot: 'Restaurar Último Save',
    lblRecompSetupTitle: 'Assistente de Recomp',
    lblRecompInstallTitle: 'Instalar Jogo Recomp',
    lblBrowseRom: 'Procurar ROM...',
    lblChange: 'Alterar...',
    lblPKGHaveFile: 'Tem um ficheiro .PKG? Descompactar PKG',
    lblPKGHint: 'Descompacte ficheiros .PKG de PS4 diretamente aqui sem sair da app',
    lblPKGPanelTitle: 'Descompactador Nativo PS4 (.PKG)',
    lblPKGSelectBtn: 'Selecionar .PKG',
    lblPKGDestBtn: 'Destino',
    lblPKGStartBtn: 'Descompactar .PKG Agora',
    lblPKGUseBtn: 'Usar Pasta no Recomp',
    lblPKGOpenBtn: 'Abrir Pasta',
    lblProfSubtitle: 'Estatísticas de gameplay, login de utilizador, conquistas desbloqueadas e sincronização de saves na nuvem.',
    lblTabMyProfile: 'Meu Perfil',
    lblTabAuth: 'Entrar / Criar Conta',
    lblTabGameAch: 'Conquistas dos Jogos',
    lblTabGDriveCloud: 'Google Drive Cloud',
    lblCloudTitle: 'Google Drive Cloud Saves (Multi-Contas)',
    lblCloudDesc: 'Inicie sessão com a sua conta Google através da app — o AZMEUS cria e gere automaticamente a pasta Azmeus/Saves/<Nome do jogo>/ no seu Drive. Pode adicionar várias contas e desconectar quando quiser.',
    lblCloudGoogleBtn: 'Iniciar Sessão com Google',
    lblCloudAdvanced: 'Opções avançadas (Pasta local / OAuth próprio)',
    lblCloudLocalBtn: '+ Pasta Cloud Local',
    lblCloudOAuthBtn: 'Credenciais OAuth',
    lblCloudPrefsTitle: 'Proteção & Automação de Saves',
    lblCloudAutoExit: 'Auto-Sync ao fechar o jogo',
    lblCloudExcludeTemp: 'Excluir caches & logs temporários',
    lblCloudSyncAll: 'Sincronizar Todos os Saves Agora',
    lblCloudOpenFolder: 'Abrir Pasta Local de Snapshots',
    lblClose: 'Fechar',
    lblArtGrid: 'Capa (Grid)',
    lblArtHero: 'Banner (Hero)',
    lblArtLogo: 'Logótipo (Logo)',
    lblArtIcon: 'Ícone (Icon)',
    lblConfirmTitle: 'Confirmar Ação',
    lblConfirmNo: 'Não',
    lblConfirmYes: 'Sim',
    lblFilterLibPlaceholder: 'Filtrar biblioteca...',
    lblAddGameOrSource: 'Adicionar Jogo / Fonte',
    lblInitializing: 'Inicializando AZMEUS...'
  },
  'en-US': {
    navGroupDiscover: 'DISCOVER',
    navGroupCollection: 'COLLECTION',
    navGroupExplore: 'DISCOVER',
    navGroupLibrary: 'COLLECTION',
    navHome: 'Home',
    navCatalog: 'Catalogue',
    navFavorites: 'Favorites',
    navLibrary: 'Library',
    navDownloads: 'Downloads',
    navSources: 'Sources & Repositories',
    navSettings: 'Settings',
    navSync: 'Sync All Sources',
    navQuickConsoles: 'POPULAR CONSOLES',
    tabCfgSources: 'Sources & Repositories',
    btnSyncAllSources: 'Sync All Sources',
    homeHeroTitle: 'Find Your Next Great Adventure',
    homeHeroSubtitle: 'Handpicked masterworks, native community recompilations, and timeless classics.',
    homeSurpriseMe: 'Surprise Me!',
    homeHotNow: 'Hot Now',
    homeHotNowSubtitle: 'Most active & trending titles right now',
    homeTopWeek: 'Top Games of the Week',
    homeTopWeekSubtitle: 'Critically acclaimed masterworks & highest community ratings (4.8 - 5.0)',
    homeGamesToBeat: 'Games to Beat',
    homeGamesToBeatSubtitle: 'Legendary story campaigns & community PC recompilations',
    homeViewAll: 'View in Catalogue →',
    searchPlaceholder: 'Search titles, consoles, tags or formats (e.g. Zelda, GTA, Mario, Switch, PC, ISO)...',
    showingGames: 'Showing {count} games',
    totalGamesBadge: '{count} games available',
    filterSource: 'Source:',
    filterPlatform: 'Platform:',
    filterType: 'Type:',
    filterSort: 'Sort by:',
    filterGenre: 'Genre:',
    filterYear: 'Release Year:',
    itemsPerPage: 'Per page:',
    allSources: 'All Sources',
    allPlatforms: 'All Platforms',
    allTypes: 'All Types',
    allGenres: 'All Genres',
    typeMagnet: 'Torrents / Magnet',
    typeDirect: 'Direct Download (DDL)',
    sortPopularityDesc: 'Popularity: Most Popular',
    sortPopularityAsc: 'Popularity: Least Popular',
    sortRatingDesc: 'Rating: Highest Rated',
    sortRatingAsc: 'Rating: Lowest Rated',
    resetFilters: 'Reset Filters',
    sortDateDesc: 'Date: Newest First',
    sortDateAsc: 'Date: Oldest First',
    sortNameAsc: 'Name: A → Z',
    sortNameDesc: 'Name: Z → A',
    sortSizeDesc: 'Size: Largest → Smallest',
    sortSizeAsc: 'Size: Smallest → Largest',
    btnDownload: 'Download',
    btnMagnet: 'Magnet',
    btnDetails: 'Details',
    btnCopyLink: 'Copy Link',
    btnInstalled: 'Installed',
    modalFileSize: 'FILE SIZE',
    modalUploadDate: 'UPLOAD DATE',
    modalPlatform: 'PLATFORM',
    modalForumLink: 'FORUM / OFFICIAL INFO',
    modalLinksLabel: 'AVAILABLE DOWNLOAD LINKS',
    modalCopyPrimary: 'Copy Primary Link',
    modalInfoHash: 'INFO HASH (BTIH)',
    modalFavBtn: 'Favorite',
    modalUnfavBtn: 'Unfavorite',
    modalAddLibrary: 'Add to Library',
    modalDownloadTorrent: 'Download Torrent in Launcher',
    modalDownloadInLauncher: 'Download in Launcher',
    modalPlayNow: 'Play Now',
    modalPrimaryDownload: 'Primary Download',
    installRecompBtn: 'Install Recomp with ROM',
    recompStepRom: 'Select Your Original Game ROM / File',
    recompStepDest: 'Install Destination Folder',
    recompStartBtn: 'Start Automated Recomp Installation',
    batchSelected: '{count} games selected',
    batchCopyLinks: 'Copy Selected Links',
    batchExportTxt: 'Export to .txt',
    batchClear: 'Deselect',
    emptyTitle: 'Your Catalog is Clean',
    emptyDesc: 'AZMEUS operates as a neutral organizer and launcher. It does not include pre-bundled copyrighted catalogs. Add external community repositories in Settings or enable the official Recomp Hub.',
    emptyAddNow: 'Enable Recomp Hub',
    emptyViewAllSources: 'Manage External Sources & Settings',
    browseBtn: 'Browse...',
    toastTorrentStarted: 'Torrent download started in AZMEUS!',
    toastLinkCopied: 'Link copied to clipboard!',
    toastFavAdded: 'Game added to favorites!',
    toastFavRemoved: 'Game removed from favorites.',
    sourcesTitle: 'Game Sources & Repositories',
    sourcesSubtitle: 'Add URLs or import JSON game catalogs to expand your library.',
    tabSuggestions: 'Official Sources',
    btnDetectDownloads: 'Detect & Import from Downloads',
    btnOpenInBrowser: 'Open Link Again',
    btnPasteClipboard: 'Paste from Clipboard',
    cfChallengeTitle: 'Human Verification Required (Cloudflare)',
    cfChallengeSubtitle: 'Cloudflare Turnstile protection detected',
    cfChallengePrompt: 'This link is protected by Cloudflare Turnstile anti-bot. Would you like to access the link to pass the challenge? AZMEUS will fetch the downloaded file and close everything automatically once complete.',
    cfBtnConfirmOpen: 'Yes, Access and Pass Challenge',
    cfListeningTitle: 'Waiting for you to pass the challenge...',
    cfListeningDesc: '1. Complete the verification on the browser screen.\n2. Once the file is delivered, AZMEUS will detect it and close everything automatically.',
    cfMonitoringDownloads: 'Monitoring Downloads folder...',
    cfBtnPasteJson: 'Already Copied JSON (Paste)',
    cfChallengePassed: 'Challenge passed! Source added successfully.',
    tabUrl: 'Add by URL',
    tabUpload: 'Import .json File',
    tabPaste: 'Paste JSON',
    tabSteamGridDB: 'Covers (SteamGridDB)',
    sourcesDescCommunity: 'Official 100% legal open-source repositories available by default:',
    cfNoticeTitle: 'Adding External Community Repositories',
    cfNoticeDesc: 'AZMEUS operates as a neutral client reader. You can connect any third-party or community-hosted JSON catalog by pasting the public URL (e.g. GitHub raw) in the "Add by URL" tab or importing a .json file.',
    lblSourceUrl: 'JSON File URL:',
    lblSourceName: 'Source Name (optional):',
    btnAddSource: 'Add Source',
    hintSourceUrl: 'Compatible with any direct URL to a public JSON repository (GitHub raw, GitLab, HTTP servers, etc.).',
    dropTitle: 'Drag and drop .json file here',
    dropSub: 'or click to browse from your computer',
    btnChooseJson: 'Choose .json File',
    hintDrop: 'Import any catalog .json file stored on your computer.',
    lblPasteName: 'Source Name:',
    lblPasteContent: 'JSON Content:',
    btnImportPasted: 'Import Pasted JSON',
    steamGridTitle: 'Game Covers & Artwork (SteamGridDB)',
    steamGridDesc: 'AZMEUS uses the SteamGridDB API to fetch high-resolution posters for games across all consoles (with automatic fallback to Steam Store).',
    apiKeyActive: 'Active & Protected Key',
    btnTestConnection: 'Test Connection',
    keySecurityNotice: 'Key Security: The default API key is securely protected on the local backend server and never exposed to the public internet.',
    lblReplaceKey: 'Override API Key (Optional):',
    btnSaveKey: 'Save Key',
    btnResetDefault: 'Restore Default',
    activeSourcesTitle: 'Active & Registered Sources',
    btnDone: 'Done',
    addGameTitle: 'Add Local Game',
    addGameSubtitle: 'Register an installed game on your PC to launch directly from AZMEUS.',
    lblGameTitle: 'Game Title:',
    lblGamePlatform: 'Platform:',
    lblGameExe: 'Executable Path (.exe / .bat):',
    btnBrowse: 'Browse...',
    hintGameExe: 'Provide the full path to the game executable or main file on Windows.',
    lblGameWorkdir: 'Working Directory:',
    lblGameArgs: 'Launch Arguments:',
    lblGameCoverUrl: 'Cover URL (Optional):',
    btnCancel: 'Cancel',
    btnSaveLibrary: 'Save to Library',
    settingsTitle: 'Launcher Settings',
    settingsSubtitle: 'Directory preferences, emulator integration, API keys and backups.',
    tabCfgGeneral: 'General & Paths',
    tabCfgEmulators: 'Emulators',
    tabCfgCovers: 'Covers & APIs',
    tabCfgBackup: 'Backup & Restore',
    tabCfgInfo: 'Info & Status',
    lblDownloadDir: 'Default Download Directory:',
    hintDownloadDir: 'Folder where in-launcher downloads and torrents will be stored.',
    chkMinimizeOnLaunch: 'Minimize Launcher to system tray when launching a game',
    cfgLanguageLabel: 'Interface Language:',
    lblVisualTheme: 'Visual Theme:',
    hintEmulators: 'Configure emulator executable paths to launch ROMs and ISOs directly:',
    lblSteamGridKey: 'SteamGridDB API Key:',
    hintSteamGridKey: 'Enter your free SteamGridDB API key or leave blank to use automatic Steam Store fallback.',
    hintBackup: 'Export or restore all your library data, favorites, and registered sources:',
    btnExportBackup: 'Export Full Backup (.json)',
    btnImportBackup: 'Import / Restore Backup',
    btnSavePreferences: 'Save Preferences',
    filtersTitle: 'Filters',
    back: 'Back',
    playNowBtn: 'Play Now',
    downloadTorrentLauncher: 'Download Torrent in Launcher',
    downloadInLauncherBtn: 'Download in Launcher',
    favoriteBtn: 'Save to Favorites',
    addLibraryBtn: 'Add to Library',
    changeDirBtn: 'Change...',
    btnAutoScan: 'Scan PC for Games',
    scanModalTitle: 'Installed Games Scanner',
    scanModalSubtitle: 'Automatically scan your PC for installed games and add them to your library.',
    scanProgressMsg: 'Scanning for games...',
    btnAddFolderToScan: 'Add Folder',
    btnRescan: 'Scan Again',
    btnDeselectAll: 'Deselect All',
    btnImportSelected: 'Import Selected',
    addSourceTitle: 'Add New JSON Source / Repository',
    btnDeleteAllSources: 'Delete All Sources',
    profileCentralTitle: 'Player Hub & Accounts',
    chkWindowsStartup: 'Start AZMEUS automatically with Windows',
    chkAzmeusCompanion: 'AZMEUS Companion — Track playtime, achievements & auto-sync saves in background even when window is closed',
    chkAutoExtract: 'Automatically extract compressed archives (.zip/.rar/.7z) after download',
    chkNeverSeed: 'Never seed torrents after download finishes',
    lblMaxDlKbps: 'Max Download Speed Limit (KB/s):',
    lblMaxUlKbps: 'Max Torrent Upload Speed Limit (KB/s):',
    lblTabOverview: 'Overview & Sources',
    lblTabCloudSaves: 'Cloud Saves',
    lblTabAchievements: 'Achievements',
    lblTabSettingsFolder: 'Settings & Folder',
    lblRecompAvailBadge: 'PC RECOMP AVAILABLE',
    lblRecompAvailTitle: 'Native PC Recompiled Edition',
    lblRecompAvailDesc: 'Run natively on Windows at 60+ FPS with Ultrawide support, HD textures and no emulator required!',
    lblRecompAvailBtn: 'Launch PC Recomp',
    lblSourcesVersions: 'AVAILABLE SOURCES & RELEASES',
    lblSourcesPickHint: 'Select the release/repack you want to download',
    lblHltbMain: 'MAIN STORY',
    lblHltbExtra: 'MAIN + EXTRAS',
    lblHltbComp: '100% COMPLETIONIST',
    lblSavesHeader: 'SAVE MANAGEMENT & LOCAL / GOOGLE DRIVE BACKUP',
    lblSaveFolder: 'Save Folder:',
    lblCloudAccount: 'Google Drive / Cloud Account:',
    lblCreateSnapshot: 'Create Local Snapshot',
    lblSyncGoogleDrive: 'Sync Google Drive',
    lblRestoreSnapshot: 'Restore Last Save',
    lblRecompSetupTitle: 'Recomp Setup Wizard',
    lblRecompInstallTitle: 'Install Recomp Game',
    lblBrowseRom: 'Browse ROM...',
    lblChange: 'Change...',
    lblPKGHaveFile: 'Have a .PKG file? Unpack PKG',
    lblPKGHint: 'Unpack PS4 .PKG files directly here inside the app',
    lblPKGPanelTitle: 'Native PS4 Unpacker (.PKG)',
    lblPKGSelectBtn: 'Select .PKG',
    lblPKGDestBtn: 'Destination',
    lblPKGStartBtn: 'Unpack .PKG Now',
    lblPKGUseBtn: 'Use Folder in Recomp',
    lblPKGOpenBtn: 'Open Folder',
    lblProfSubtitle: 'Gameplay stats, user login, unlocked achievements and cloud save synchronization.',
    lblTabMyProfile: 'My Profile',
    lblTabAuth: 'Sign In / Register',
    lblTabGameAch: 'Game Achievements',
    lblTabGDriveCloud: 'Google Drive Cloud',
    lblCloudTitle: 'Google Drive Cloud Saves (Multi-Account)',
    lblCloudDesc: 'Sign in with your Google account inside the app — AZMEUS automatically creates and manages Azmeus/Saves/<Game Name>/ in your Drive. Add multiple accounts and disconnect anytime.',
    lblCloudGoogleBtn: 'Sign in with Google',
    lblCloudAdvanced: 'Advanced options (Local folder / Custom OAuth)',
    lblCloudLocalBtn: '+ Local Cloud Folder',
    lblCloudOAuthBtn: 'OAuth Credentials',
    lblCloudPrefsTitle: 'Save Protection & Automation',
    lblCloudAutoExit: 'Auto-Sync on game exit',
    lblCloudExcludeTemp: 'Exclude temp caches & logs',
    lblCloudSyncAll: 'Sync All Saves Now',
    lblCloudOpenFolder: 'Open Local Snapshots Folder',
    lblClose: 'Close',
    lblArtGrid: 'Cover (Grid)',
    lblArtHero: 'Banner (Hero)',
    lblArtLogo: 'Logo',
    lblArtIcon: 'Icon',
    lblConfirmTitle: 'Confirm Action',
    lblConfirmNo: 'No',
    lblConfirmYes: 'Yes',
    lblFilterLibPlaceholder: 'Filter library...',
    lblAddGameOrSource: 'Add Game / Source',
    lblInitializing: 'Initializing AZMEUS...'
  }
};

// ==========================================================================
// Module: js/core/app-core.js
// ==========================================================================
/**
 * AZMEUS - Application Core Shell
 */

class GameLinkerApp {
  constructor() {
    this.allGames = [];
    this.filteredGames = [];
    this.sources = [];
    this.platformCounts = {};
    this.selectedGames = new Set();
    this.favorites = new Set(this.loadFavorites());
    this.clientCoverCache = new Map();
    this.clientHeroCache = new Map();
    this.clientLogoCache = new Map();
    this.coverObserver = null;

    // Estado da interface
    this.currentPage = 1;
    this.itemsPerPage = 48;
    this.currentSource = 'all';
    this.currentPlatform = 'all';
    this.currentType = 'all';
    this.currentSort = 'popularity-desc';
    this.currentGenre = 'all';
    this.minYear = 1980;
    this.maxYear = 2026;
    this.yearMin = 1980;
    this.yearMax = 2026;
    try { localStorage.removeItem('gamelinker_lang'); } catch {}
    this.currentLang = localStorage.getItem('azmeus_lang') || 'en-US';
    this.searchQuery = '';
    this.viewMode = localStorage.getItem('azmeus_viewmode') || 'grid';
    this.showOnlyFavorites = false;
    this.torrentTasks = [];
    this.torrentPollTimer = null;
    this.libraryFilter = 'all';
    this.librarySearch = '';
    this.downloadsSearchQuery = '';

    // Cache de elementos do DOM
    this.dom = {
      container: document.getElementById('games-container'),
      searchInput: document.getElementById('search-input'),
      btnClearSearch: document.getElementById('btn-clear-search'),
      btnResetFilters: document.getElementById('btn-reset-filters'),
      platformPills: document.getElementById('platform-pills'),
      sourceSelect: document.getElementById('source-select'),
      platformSelect: document.getElementById('platform-select'),
      typeSelect: document.getElementById('type-select'),
      genreSelect: document.getElementById('genre-select'),
      sortSelect: document.getElementById('sort-select'),
      itemsPerPageSelect: document.getElementById('items-per-page'),
      resultsSummary: document.getElementById('results-summary'),
      totalCountBadge: document.getElementById('total-games-count'),
      sourcesBadge: document.getElementById('sources-badge'),
      favoritesBadge: document.getElementById('favorites-badge'),
      navBtnHome: document.getElementById('nav-btn-home'),
      navBtnCatalog: document.getElementById('nav-btn-catalog'),
      navBtnLibrary: document.getElementById('nav-btn-library'),
      libraryBadge: document.getElementById('library-badge'),
      btnManageSources: document.getElementById('btn-manage-sources'),
      btnSettings: document.getElementById('btn-settings'),
      btnFavorites: document.getElementById('btn-favorites'),
      btnSync: document.getElementById('btn-sync'),
      btnViewGrid: document.getElementById('btn-view-grid'),
      btnViewList: document.getElementById('btn-view-list'),
      viewToggle: document.querySelector('.view-toggle'),
      paginationContainer: document.getElementById('pagination-container'),
      statusBar: document.getElementById('status-bar'),
      statusMessage: document.getElementById('status-message'),
      btnCloseStatus: document.getElementById('btn-close-status'),
      batchBar: document.getElementById('batch-actions-bar'),
      batchCount: document.getElementById('batch-count'),
      btnBatchCopy: document.getElementById('btn-batch-copy'),
      btnBatchExport: document.getElementById('btn-batch-export'),
      btnBatchClear: document.getElementById('btn-batch-clear'),
      toastContainer: document.getElementById('toast-container'),
      // Modal de Detalhes
      modal: document.getElementById('game-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalPlatformBadge: document.getElementById('modal-platform-badge'),
      modalSourceBadge: document.getElementById('modal-source-badge'),
      modalCoverBanner: document.getElementById('modal-cover-banner'),
      modalCoverImg: document.getElementById('modal-cover-img'),
      modalCoverPlaceholder: document.getElementById('modal-cover-placeholder'),
      modalHeroLogoContainer: document.getElementById('modal-hero-logo-container'),
      modalHeroLogoImg: document.getElementById('modal-hero-logo-img'),
      modalHeroTitleText: document.getElementById('modal-hero-title-text'),
      modalInstallDirInput: document.getElementById('modal-install-dir-input'),
      btnModalChangeInstallDir: document.getElementById('btn-modal-change-install-dir'),
      modalSize: document.getElementById('modal-size'),
      modalDate: document.getElementById('modal-date'),
      modalPlatform: document.getElementById('modal-platform'),
      modalForumLink: document.getElementById('modal-forum-link'),
      modalLinksLabel: document.getElementById('modal-links-label'),
      modalLinksContainer: document.getElementById('modal-links-container'),
      modalCopyPrimaryLink: document.getElementById('modal-copy-primary-link'),
      modalHash: document.getElementById('modal-hash'),
      modalFavBtn: document.getElementById('modal-fav-btn'),
      modalDownloadLink: document.getElementById('modal-download-link'),
      modalCloseBtn: document.getElementById('modal-close-btn'),
      // Modal de Fontes
      sourcesModal: document.getElementById('sources-modal'),
      sourcesCloseBtn: document.getElementById('sources-close-btn'),
      sourcesDoneBtn: document.getElementById('sources-done-btn'),
      sourcesListContainer: document.getElementById('sources-list-container'),
      sourcesCountLabel: document.getElementById('sources-count-label'),
      recommendedSourcesGrid: document.getElementById('recommended-sources-grid'),
      newSourceUrl: document.getElementById('new-source-url'),
      newSourceName: document.getElementById('new-source-name'),
      btnAddSource: document.getElementById('btn-add-source'),
      // Abas e upload
      dropZone: document.getElementById('drop-zone'),
      fileInput: document.getElementById('file-input'),
      btnChooseFile: document.getElementById('btn-choose-file'),
      uploadStatus: document.getElementById('upload-status'),
      uploadStatusText: document.getElementById('upload-status-text'),
      pasteSourceName: document.getElementById('paste-source-name'),
      pasteJsonText: document.getElementById('paste-json-text'),
      btnPasteImport: document.getElementById('btn-paste-import'),
      // Configurações & API Key
      steamgridApiKey: document.getElementById('steamgrid-api-key'),
      btnSaveApiKey: document.getElementById('btn-save-api-key'),
      btnResetApiKey: document.getElementById('btn-reset-api-key'),
      btnTestApiKey: document.getElementById('btn-test-api-key'),
      apiKeyMasked: document.getElementById('api-key-masked'),
      apiStatusBadge: document.getElementById('api-status-badge'),
      apiTestResult: document.getElementById('api-test-result'),
      // Modal Adicionar/Editar Jogo Local (Fase 1)
      addGameModal: document.getElementById('add-game-modal'),
      addGameCloseBtn: document.getElementById('add-game-close-btn'),
      addGameCancelBtn: document.getElementById('add-game-cancel-btn'),
      addGameSubmitBtn: document.getElementById('add-game-submit-btn'),
      addGameTitle: document.getElementById('game-local-title'),
      addGamePlatform: document.getElementById('game-local-platform'),
      addGameExecutable: document.getElementById('game-local-executable'),
      addGameWorkdir: document.getElementById('game-local-workdir'),
      addGameArgs: document.getElementById('game-local-args'),
      addGameCover: document.getElementById('game-local-cover'),
      editGameId: document.getElementById('edit-game-id'),
      // Downloads & Fila (Agente 3)
      navBtnDownloads: document.getElementById('nav-btn-downloads'),
      downloadsBadge: document.getElementById('downloads-badge'),
      modalPlayGameBtn: document.getElementById('modal-play-game-btn'),
      modalAddLibraryBtn: document.getElementById('modal-add-library-btn'),
      modalStartDownloadBtn: document.getElementById('modal-start-download-btn'),
      // Configurações Gerais (Agente 5)
      navBtnSettings: document.getElementById('nav-btn-settings'),
      settingsModal: document.getElementById('settings-modal'),
      settingsCloseBtn: document.getElementById('settings-close-btn'),
      settingsSaveBtn: document.getElementById('settings-save-btn'),
      settingsTabsNav: document.getElementById('settings-tabs-nav'),
      cfgDownloadDir: document.getElementById('cfg-download-dir'),
      btnBrowseDownloadDir: document.getElementById('btn-browse-download-dir'),
      cfgCloseOnLaunch: document.getElementById('cfg-close-on-launch'),
      cfgLanguage: document.getElementById('cfg-language'),
      cfgTheme: document.getElementById('cfg-theme'),
      cfgEmuPs1: document.getElementById('cfg-emu-ps1'),
      cfgEmuPs2: document.getElementById('cfg-emu-ps2'),
      cfgEmuPs3: document.getElementById('cfg-emu-ps3'),
      cfgEmuSwitch: document.getElementById('cfg-emu-switch'),
      cfgEmuSnes: document.getElementById('cfg-emu-snes'),
      cfgSteamgridApiKey: document.getElementById('cfg-steamgrid-api-key'),
      btnCfgSaveApiKey: document.getElementById('btn-cfg-save-api-key'),
      btnCfgTestApiKey: document.getElementById('btn-cfg-test-api-key'),
      btnExportBackup: document.getElementById('btn-export-backup'),
      btnImportBackup: document.getElementById('btn-import-backup'),
      backupFileInput: document.getElementById('backup-file-input'),
      backupStatusText: document.getElementById('backup-status-text'),
      // Novos Controles: Idioma, Filtro de Gênero, Slider de Ano e Diálogos
      // btnLangToggle removido do header - idioma apenas nas Definiu00e7u00f5es
      genreSelect: document.getElementById('genre-select'),
      yearMinRange: document.getElementById('year-min-range'),
      yearMaxRange: document.getElementById('year-max-range'),
      yearRangeDisplay: document.getElementById('year-range-display'),
      yearSliderActive: document.getElementById('year-slider-active'),
      modalBtnDownloadTorrent: document.getElementById('modal-btn-download-torrent'),
      btnBrowseLocalExe: document.getElementById('btn-browse-local-exe'),
      btnBrowseLocalWorkdir: document.getElementById('btn-browse-local-workdir'),
      cfgSourceUrlInput: document.getElementById('cfg-source-url-input'),
      btnCfgAddSourceUrl: document.getElementById('btn-cfg-add-source-url'),
      btnCfgSyncAllSources: document.getElementById('btn-cfg-sync-all-sources'),
      cfgSourcesList: document.getElementById('cfg-sources-list'),
      cfgSourcesCount: document.getElementById('cfg-sources-count')
    };

    // Estado da Biblioteca & Downloads (Fases 1, 2, 4)
    this.currentView = 'home'; // 'home' | 'catalog' | 'library' | 'downloads'
    this.library = [];
    this.runningSessions = new Map();
    this.downloads = [];
    this.settings = this.loadSettings();

    this.init();
  }
}

GameLinkerApp.prototype.init = async function() {
    this.initSplashScreen();
    this.applyTheme(this.settings?.theme || 'azmeus-v2');
    this.initTitlebar();
    this.setupCoverObserver();
    this.bindEvents();
    this.updateFavoritesBadge();
    this.updateDownloadsBadge();
    this.renderRecommendedSources();
    this.initTauriListeners();
    this.setLanguage(this.currentLang);
    this.startTorrentPolling();
    this.startDirectDownloadPolling();
    this.startGlobalLiveSpeedLoop?.();

    // Sincronizar botões de modo de visualização (Grelha vs Lista)
    if (this.viewMode === 'list') {
      if (this.dom.btnViewList) this.dom.btnViewList.classList.add('active');
      if (this.dom.btnViewGrid) this.dom.btnViewGrid.classList.remove('active');
      if (this.dom.container) {
        this.dom.container.classList.add('list-view');
        this.dom.container.classList.remove('grid-view');
      }
    } else {
      if (this.dom.btnViewGrid) this.dom.btnViewGrid.classList.add('active');
      if (this.dom.btnViewList) this.dom.btnViewList.classList.remove('active');
      if (this.dom.container) {
        this.dom.container.classList.add('grid-view');
        this.dom.container.classList.remove('list-view');
      }
    }

    try {
      await Promise.allSettled([
        this.preloadCoversCache(),
        this.loadLibrary(),
        this.loadConfig(),
        this.loadSourcesList(),
        this.loadData().catch(err => console.warn('[Boot] loadData warning:', err))
      ]);
      this.renderSidebarLibraryList?.();
      this.refreshDiskSpaceWidget?.();
      if (this.clientCoverCache.size === 0 && this.clientHeroCache.size === 0 && this.clientLogoCache.size === 0) {
        setTimeout(() => { this.preloadCoversCache().catch(() => {}); }, 1200);
      }
      await this.initProfilesEngine().catch(err => console.warn('[Boot] initProfilesEngine warning:', err));
      this.syncGoogleAccountWithDrive('startup').catch(() => {});
      this.flushPendingCloudSyncOnStartup?.().catch(() => {});
      this.startRunningSessionsMonitor();
      this.initGamepadNavigation();
      this.initBigPicture();
      if (this.settings?.companionEnabled) {
        if (window.__TAURI__?.core?.invoke) {
          window.__TAURI__.core.invoke('set_companion_mode', { enabled: true }).catch(() => {});
        }
        apiFetch('/api/companion/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: true })
        }).catch(() => {});
      }
      window.__AZMEUS_BOOTED__ = true;
    } catch (err) {
      console.error('[Boot Error]', err);
    } finally {
      this.finishSplashScreen();
    }
  }

  GameLinkerApp.prototype.openExternalUrl = async function(url) {
    if (!url) return false;
    console.log('[openExternalUrl] A abrir:', url);

    // 1. Tentar via backend local Node.js (/api/open-external-url)
    try {
      const res = await apiFetch('/api/open-external-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (data.success) return true;
    } catch (e) {
      console.warn('[openExternalUrl] Falha via /api/open-external-url:', e);
    }

    // 2. Tentar via Tauri invoke nativo
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
      try {
        await window.__TAURI__.core.invoke('app_open_url', { url });
        return true;
      } catch (e) {
        console.warn('[openExternalUrl] Falha via Tauri invoke:', e);
      }
    }

    // 3. Fallback de navegador web padrão
    try {
      const w = window.open(url, '_blank');
      if (w) return true;
    } catch (e) {}

    return false;
  }

GameLinkerApp.prototype.initTitlebar = function() {
    const minBtn = document.getElementById('titlebar-btn-minimize');
    const maxBtn = document.getElementById('titlebar-btn-maximize');
    const closeBtn = document.getElementById('titlebar-btn-close');
    const maxIcon = document.getElementById('titlebar-max-icon');

    const updateMaxIcon = (isMax) => {
      if (!maxIcon) return;
      if (isMax) {
        maxIcon.innerHTML = `<path d="M2.5,1.5 H8.5 V7.5 M1.5,3.5 H7.5 V9.5 H1.5 Z" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
      } else {
        maxIcon.innerHTML = `<rect x="1" y="1" width="8" height="8" rx="0.5" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
      }
    };

    if (minBtn) {
      minBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_minimize');
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.minimize();
          }
        }
      });
    }

    if (maxBtn) {
      maxBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_toggle_maximize');
            const isMax = await window.__TAURI__.core.invoke('app_is_maximized');
            updateMaxIcon(isMax);
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.toggleMaximize();
          }
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_close');
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.close();
          }
        }
      });
    }

    const titlebar = document.getElementById('app-titlebar');
    if (titlebar) {
      titlebar.addEventListener('mousedown', async (e) => {
        if (e.button === 0 && !e.target.closest('.titlebar-ctrl-btn') && !e.target.closest('button')) {
          if (window.__TAURI__) {
            try {
              if (window.__TAURI__.core?.invoke) {
                await window.__TAURI__.core.invoke('app_start_dragging');
              } else {
                const win = window.__TAURI__.window?.getCurrentWindow?.();
                if (win) await win.startDragging();
              }
            } catch (err) {
              console.warn('[Titlebar Drag Error]', err);
            }
          }
        }
      });

      titlebar.addEventListener('dblclick', (e) => {
        if (!e.target.closest('.titlebar-ctrl-btn') && !e.target.closest('button')) {
          if (maxBtn) maxBtn.click();
        }
      });
    }
  }

GameLinkerApp.prototype.initSplashScreen = function() {
    const splash = document.getElementById('app-splash-screen');
    if (!splash) return;
    this.splashReady = false;
    this.splashMinTimeReached = false;

    const iconBox = document.getElementById('splash-icon-box');
    const brandText = document.getElementById('splash-brand-text');
    const keyWrapper = document.getElementById('splash-key-wrapper');
    const ripple = document.getElementById('splash-ripple');
    const statusText = document.getElementById('splash-status-text');

    const isEn = this.currentLang === 'en-US';

    // 1. Ícone sobe suavemente (após 350ms)
    setTimeout(() => {
      if (iconBox) iconBox.classList.add('stage-raised');
    }, 350);

    // 2. Nome AZMEUS surge por trás / embaixo com brilho de neon (após 650ms)
    setTimeout(() => {
      if (brandText) brandText.classList.add('stage-visible');
      if (statusText) statusText.textContent = isEn ? 'Loading masterworks & covers...' : 'Carregando catálogo e capas...';
    }, 650);

    // 3. Efeito tátil de clique de tecla mecânica com pulso de choque (após 1450ms)
    setTimeout(() => {
      if (keyWrapper) keyWrapper.classList.add('pressed');
      if (ripple) {
        ripple.classList.remove('active');
        void ripple.offsetWidth; // Força reflow para disparar animação
        ripple.classList.add('active');
      }
      if (statusText) statusText.textContent = isEn ? 'Welcome to AZMEUS!' : 'Bem-vindo ao AZMEUS!';
    }, 1450);

    // 4. Retorno / recoil elástico da tecla (após 1750ms)
    setTimeout(() => {
      if (keyWrapper) keyWrapper.classList.remove('pressed');
    }, 1750);

    // Tempo mínimo da animação para visualização cinematográfica (2.1s)
    setTimeout(() => {
      this.splashMinTimeReached = true;
      if (this.splashReady) {
        this.dismissSplashScreen();
      }
    }, 2100);

    // Failsafe absoluto: nunca prender a interface na splash screen (5.5s)
    setTimeout(() => {
      this.splashMinTimeReached = true;
      this.splashReady = true;
      this.dismissSplashScreen();
    }, 5500);

    // Se o usuário clicar na tela ou pressionar qualquer botão, descarta imediatamente
    splash.addEventListener('click', () => {
      this.dismissSplashScreen();
    });
  }

GameLinkerApp.prototype.finishSplashScreen = function() {
    this.splashReady = true;
    if (this.splashMinTimeReached) {
      this.dismissSplashScreen();
    }
  }

GameLinkerApp.prototype.dismissSplashScreen = function() {
    const splash = document.getElementById('app-splash-screen');
    if (!splash || splash.classList.contains('fade-out')) return;
    splash.classList.add('fade-out');
    setTimeout(() => {
      splash.style.display = 'none';
    }, 600);
  }

GameLinkerApp.prototype.loadData = async function() {
    try {
      const resp = await apiFetch('/rt_ps.json?t=' + Date.now());
      if (resp.ok) {
        const data = await resp.json();
        this.processData(data);
        return;
      }
    } catch (e) {}

    if (window.RT_GAMES_DATA && window.RT_GAMES_DATA.downloads) {
      this.processData(window.RT_GAMES_DATA);
      try { delete window.RT_GAMES_DATA; } catch { window.RT_GAMES_DATA = null; }
      return;
    }

    this.processData({ sources: [], downloads: [] });
  }

GameLinkerApp.prototype.processData = function(data) {
    if (data.sources && Array.isArray(data.sources)) {
      this.sources = data.sources;
      this.updateSourcesUI();
    }

    const rawDownloads = data.downloads || [];

    this.gamesById = new Map();
    const canonicalMap = new Map();
    const EMPTY_TAGS = Object.freeze([]);

    for (let index = 0; index < rawDownloads.length; index++) {
      const item = rawDownloads[index];
      let uris = [];
      if (Array.isArray(item.uris)) uris = item.uris;
      else if (item.uri) uris = [item.uri];
      else if (item.magnet) uris = [item.magnet];
      else if (item.link) uris = [item.link];
      else if (item.url) uris = [item.url];
      uris = uris.filter(Boolean);

      const primaryUri = uris[0] || '';
      const hasMagnet = uris.some(u => u.startsWith('magnet:'));
      const hasDirect = uris.some(u => u.startsWith('http://') || u.startsWith('https://'));
      const isDirect = !hasMagnet && hasDirect;

      const sizeBytes = this.parseSizeInBytes(item.fileSize);
      const timestamp = item.uploadDate ? new Date(item.uploadDate).getTime() : 0;

      let platform = (item.platform || '').toLowerCase().trim();
      const lowerSrc = (item.sourceName || '').toLowerCase();
      if (!platform || platform === 'undefined' || platform === 'outros') {
        if (lowerSrc.includes('recomp')) {
          platform = 'recomp';
        } else {
          platform = 'pc';
        }
      }

      const isRecomp = !!item.is_recomp || platform === 'recomp';
      const rawTitle = item.title || 'Sem título';
      const cleanTitle = this.cleanGameTitle(rawTitle);
      let canonicalKey = this.canonicalGameKey(rawTitle);
      if (!canonicalKey) {
        canonicalKey = (rawTitle || `game_${index}`).toLowerCase().trim();
      }
      const normalizedTitle = this.normalizeText(cleanTitle || rawTitle);
      const forumUrl = this.extractForumUrl(item.descriptionHtml);
      const extractedTags = this.extractTags(rawTitle);
      const tags = extractedTags.length > 0 ? extractedTags : EMPTY_TAGS;
      const hash = this.extractInfoHash(primaryUri);
      const version = this.extractVersion(rawTitle);

      // ID determinístico e estável único por jogo
      const gameId = item.id || (hash && hash.length >= 16 ? hash : `${item.sourceId || 'src'}_${index}`);

      const year = typeof item.year === 'number' ? item.year : 2020;
      const genre = item.genre || 'Ação';
      const popularity = typeof item.popularity === 'number' ? item.popularity : 1000;
      const rating = typeof item.rating === 'number' ? item.rating : 4.5;

      const descHtml = (item.descriptionHtml && (!item.url || item.descriptionHtml !== `<a href="${item.url}">Link</a>`)) ? item.descriptionHtml : '';
      const sourceEntry = {
        id: gameId,
        numericIndex: index,
        rawTitle,
        uris,
        primaryUri,
        hasMagnet,
        hasDirect,
        isDirect,
        uploadDate: item.uploadDate,
        timestamp,
        fileSize: item.fileSize || '0 B',
        sizeBytes,
        platform,
        version,
        forumUrl,
        tags,
        hash,
        sourceId: item.sourceId || 'source_default',
        sourceName: item.sourceName || 'Fonte Local',
        is_recomp: isRecomp
      };

      if (!canonicalMap.has(canonicalKey)) {
        const cleanDisplay = cleanTitle || rawTitle;
        const canonicalGame = {
          id: gameId,
          canonicalKey,
          title: cleanDisplay,
          rawTitle,
          normalizedTitle,
          _cleanLower: cleanDisplay.toLowerCase().trim(),
          coverUrl: item.coverUrl || item.posterUrl || null,
          bannerUrl: item.bannerUrl || null,
          uris,
          primaryUri,
          hasMagnet,
          hasDirect,
          isDirect,
          uploadDate: item.uploadDate,
          timestamp,
          fileSize: item.fileSize || '0 B',
          sizeBytes,
          platform,
          platforms: [platform],
          year,
          genre,
          popularity,
          rating,
          descriptionHtml: descHtml,
          forumUrl,
          tags,
          hash,
          sourceId: item.sourceId || 'source_default',
          sourceName: item.sourceName || 'Fonte Local',
          is_recomp: isRecomp,
          hasRecomp: isRecomp,
          sources: [sourceEntry]
        };
        canonicalMap.set(canonicalKey, canonicalGame);
        this.gamesById.set(String(gameId), canonicalGame);
      } else {
        const existing = canonicalMap.get(canonicalKey);
        if (!existing.descriptionHtml && descHtml) existing.descriptionHtml = descHtml;
        existing.sources.push(sourceEntry);
        if (!existing.platforms.includes(platform)) {
          existing.platforms.push(platform);
        }
        if (isRecomp) {
          existing.is_recomp = true;
          existing.hasRecomp = true;
        }
        if (popularity > (existing.popularity || 0)) existing.popularity = popularity;
        if (rating > (existing.rating || 0)) existing.rating = rating;
        this.gamesById.set(String(gameId), existing);
      }
    }

    // Ordenar as fontes de cada jogo canônico (versão mais recente primeiro, recomp nativo, upload mais recente)
    for (const game of canonicalMap.values()) {
      if (game.sources.length > 1) {
        game.sources.sort((a, b) => {
          // Prioridade de plataforma: PC e Recomp nativos sempre antes de versões de consoles
          const platScore = (p) => {
            if (p === 'pc') return 100;
            if (p === 'recomp') return 95;
            if (p === 'switch') return 60;
            if (p === 'ps4') return 50;
            if (p === 'ps5') return 40;
            if (p === 'ps3') return 30;
            return 10;
          };
          const pa = platScore(a.platform);
          const pb = platScore(b.platform);
          if (pa !== pb) return pb - pa;

          if (a.is_recomp && !b.is_recomp) return -1;
          if (!a.is_recomp && b.is_recomp) return 1;

          const va = a.version ? a.version.replace(/^v/i, '') : '';
          const vb = b.version ? b.version.replace(/^v/i, '') : '';
          if (va && vb && va !== vb) {
            return vb.localeCompare(va, undefined, { numeric: true, sensitivity: 'base' });
          }
          if (va && !vb) return -1;
          if (!va && vb) return 1;

          if (a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
          return b.sizeBytes - a.sizeBytes;
        });

        const best = game.sources[0];
        game.primaryUri = best.primaryUri;
        game.uris = best.uris;
        game.fileSize = best.fileSize;
        game.sizeBytes = best.sizeBytes;
        game.uploadDate = best.uploadDate;
        game.timestamp = best.timestamp;
        game.hasMagnet = best.hasMagnet;
        game.hasDirect = best.hasDirect;
        game.isDirect = best.isDirect;
        game.sourceId = best.sourceId;
        game.sourceName = best.sourceName;
        game.platform = best.platform;
        if (best.hash) game.hash = best.hash;
        if (best.forumUrl) game.forumUrl = best.forumUrl;
      }
    }

    const CANONICAL_BLOCKBUSTER_RULES = [
      { regex: /\b(grand theft auto\s*(v|iv|5|4|san andreas|vice city)|gta\s*(v|iv|5|4|san andreas|vice city))\b/i, score: 99500 },
      { regex: /\b(cyberpunk\s*2077|phantom liberty)\b/i, score: 98900 },
      { regex: /\b(red dead redemption|rdr\s*2)\b/i, score: 98400 },
      { regex: /\b(elden ring|shadow of the erdtree)\b/i, score: 97800 },
      { regex: /\b(the witcher\s*3|witcher\s*3|wild hunt)\b/i, score: 97200 },
      { regex: /\b(god of war|ragnarok)\b/i, score: 96800 },
      { regex: /\b(baldur'?s gate\s*3)\b/i, score: 96400 },
      { regex: /\b(black myth\s*:\s*wukong|black myth wukong)\b/i, score: 96000 },
      { regex: /\b(marvel'?s spider-man|spider-man\s*(remastered|miles morales|2))\b/i, score: 95500 },
      { regex: /\b(the last of us\s*(part\s*(i|1|ii|2))?)\b/i, score: 95000 },
      { regex: /\b(hogwarts legacy)\b/i, score: 94500 },
      { regex: /\b(resident evil\s*(4|village|2|7|biohazard|3|remake))\b/i, score: 94000 },
      { regex: /\b(ghost of tsushima)\b/i, score: 93500 },
      { regex: /\b(horizon (forbidden west|zero dawn))\b/i, score: 93000 },
      { regex: /\b(forza horizon\s*(5|4))\b/i, score: 92500 },
      { regex: /\b(monster hunter\s*(world|wilds|rise))\b/i, score: 92000 },
      { regex: /\b(dark souls\s*(3|iii|remastered)|bloodborne|sekiro)\b/i, score: 91500 },
      { regex: /\b(fallout\s*(4|new vegas)|skyrim|starfield)\b/i, score: 91000 },
      { regex: /\b(call of duty|modern warfare|black ops|warzone)\b/i, score: 90500 },
      { regex: /\b(doom eternal|doom\s*2016)\b/i, score: 90000 },
      { regex: /\b(assassin'?s creed\s*(valhalla|odyssey|mirage|origins|black flag))\b/i, score: 89500 },
      { regex: /\b(minecraft)\b/i, score: 89000 },
      { regex: /\b(ea sports fc|fifa\s*(23|24|22|21))\b/i, score: 88500 },
      { regex: /\b(batman\s*(arkham knight|arkham city))\b/i, score: 88000 },
      { regex: /\b(need for speed\s*(unbound|heat|most wanted))\b/i, score: 87500 },
      { regex: /\b(final fantasy\s*(vii|remake|rebirth|xvi|xv))\b/i, score: 87000 },
      { regex: /\b(silent hill\s*2)\b/i, score: 86500 },
      { regex: /\b(half-life\s*(2|alyx))\b/i, score: 86000 },
      { regex: /\b(devil may cry\s*5|dmc\s*5)\b/i, score: 85500 },
      { regex: /\b(tekken\s*8|street fighter\s*6|mortal kombat\s*(1|11))\b/i, score: 85000 },
      { regex: /\b(persona\s*(5|3 reload))\b/i, score: 84500 },
      { regex: /\b(helldivers\s*2)\b/i, score: 84000 },
      { regex: /\b(palworld)\b/i, score: 83500 },
      { regex: /\b(s\.?t\.?a\.?l\.?k\.?e\.?r\.?\s*2)\b/i, score: 83000 },
      { regex: /\b(death stranding)\b/i, score: 82500 },
      { regex: /\b(alan wake\s*2)\b/i, score: 82000 },
      { regex: /\b(lies of p)\b/i, score: 81500 },
      { regex: /\b(dragon'?s dogma\s*2)\b/i, score: 81000 },
      { regex: /\b(kingdom come\s*deliverance)\b/i, score: 80500 },
      { regex: /\b(mass effect\s*(legendary|andromeda))\b/i, score: 80000 },
      { regex: /\b(halo\s*(infinite|master chief))\b/i, score: 79500 },
      { regex: /\b(uncharted\s*legacy of thieves)\b/i, score: 79000 },
      { regex: /\b(tomb raider|shadow of the tomb raider)\b/i, score: 78500 },
      { regex: /\b(far cry\s*(6|5|4|3))\b/i, score: 78000 },
      { regex: /\b(dying light\s*(2|following))\b/i, score: 77500 },
      { regex: /\b(dead space\s*remake|dead space)\b/i, score: 77000 },
      { regex: /\b(star wars jedi\s*(survivor|fallen order))\b/i, score: 76500 },
      { regex: /\b(it takes two)\b/i, score: 76000 },
      { regex: /\b(hollow knight)\b/i, score: 75500 },
      { regex: /\b(cuphead)\b/i, score: 75000 }
    ];

    for (const game of canonicalMap.values()) {
      const title = game.title || game.rawTitle || '';
      let matchedBlockbuster = false;
      for (const b of CANONICAL_BLOCKBUSTER_RULES) {
        if (b.regex.test(title)) {
          game.popularity = b.score + (game.sources.length > 1 ? (game.sources.length - 1) * 250 : 0);
          matchedBlockbuster = true;
          break;
        }
      }

      if (!matchedBlockbuster) {
        if (game.is_recomp) {
          game.popularity = Math.min(25000, Math.max(12000, game.popularity || 16000));
        } else {
          let pop = game.popularity || 1000;
          if (game.sources.length > 1) {
            pop += (game.sources.length - 1) * 3500;
          }
          if (game.sizeBytes > 40 * 1024 * 1024 * 1024) {
            pop += 12000;
          } else if (game.sizeBytes > 15 * 1024 * 1024 * 1024) {
            pop += 6000;
          }
          game.popularity = pop;
        }
      }
    }

    this.allGames = Array.from(canonicalMap.values());
    this.allGames.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    this._homeShelvesCache = null;
    this.applyClientArtOverrides();

    this.platformCounts = {};
    for (const g of this.allGames) {
      for (const p of g.platforms) {
        this.platformCounts[p] = (this.platformCounts[p] || 0) + 1;
      }
    }

    this.dom.totalCountBadge.textContent = `${this.allGames.length.toLocaleString('pt-BR')} jogos disponíveis`;

    this.renderPlatformSelectors();
    if (this.currentView === 'home') {
      this.switchView('home');
    } else if (this.currentView === 'library') {
      this.switchView('library');
    } else if (this.currentView === 'downloads') {
      this.switchView('downloads');
    } else {
      this.applyFiltersAndSort();
    }
  }

GameLinkerApp.prototype.getCachedArtUrl = function(cacheMap, title, preCleanLower, preCanonKey) {
    if (!cacheMap || !title) return '';
    const raw = String(title).trim();
    const rawLower = raw.toLowerCase();
    const clean = preCleanLower || (this.cleanGameTitle ? this.cleanGameTitle(raw).toLowerCase().trim() : rawLower);
    const canon = preCanonKey || (this.canonicalGameTitle ? this.canonicalGameTitle(raw).toLowerCase().trim() : clean);
    return cacheMap.get(rawLower) || cacheMap.get(clean) || cacheMap.get(canon) || cacheMap.get(raw) || '';
  }

GameLinkerApp.prototype.applyClientArtOverrides = function() {
    const hasCover = this.clientCoverCache && this.clientCoverCache.size > 0;
    const hasHero = this.clientHeroCache && this.clientHeroCache.size > 0;
    const hasLogo = this.clientLogoCache && this.clientLogoCache.size > 0;
    if (!hasCover && !hasHero && !hasLogo) return;

    if (Array.isArray(this.allGames)) {
      for (let i = 0; i < this.allGames.length; i++) {
        const g = this.allGames[i];
        if (!g || !g.title) continue;
        const cl = g._cleanLower || '';
        const ck = g.canonicalKey || '';
        if (hasCover) { const c = this.getCachedArtUrl(this.clientCoverCache, g.title, cl, ck); if (c) g.coverUrl = c; }
        if (hasHero) { const h = this.getCachedArtUrl(this.clientHeroCache, g.title, cl, ck); if (h) g.bannerUrl = h; }
        if (hasLogo) { const l = this.getCachedArtUrl(this.clientLogoCache, g.title, cl, ck); if (l) g.logoUrl = l; }
      }
    }
    if (Array.isArray(this.library)) {
      for (const item of this.library) {
        if (!item || !item.title) continue;
        const c = hasCover ? this.getCachedArtUrl(this.clientCoverCache, item.title) : '';
        const h = hasHero ? this.getCachedArtUrl(this.clientHeroCache, item.title) : '';
        const l = hasLogo ? this.getCachedArtUrl(this.clientLogoCache, item.title) : '';
        if (c) item.cover_url = c;
        if (h) item.banner_url = h;
        if (l) item.logo_url = l;
      }
    }
    this._homeShelvesCache = null;
  }

GameLinkerApp.prototype.getGameById = function(id) {
    if (id === null || id === undefined) return null;
    const strId = String(id).trim();
    if (!strId) return null;

    // 1. Busca direta no cache indexado ou no array do catálogo
    if (this.gamesById && this.gamesById.has(strId)) {
      return this.gamesById.get(strId);
    }
    const foundInAll = this.allGames?.find(g => String(g.id) === strId);
    if (foundInAll) return foundInAll;

    // 2. Prefixo 'fav_' de cards de favoritos
    if (strId.startsWith('fav_')) {
      const favRawId = strId.slice(4);
      const favGame = this.getGameById(favRawId);
      if (favGame) return favGame;
    }

    // 3. Fallback inteligente para itens da Biblioteca (locais, recomp, escaneados ou adicionados manualmente)
    if (this.library && this.library.length > 0) {
      const libItem = this.library.find(i => String(i.id) === strId || (i.game_id && String(i.game_id) === strId));
      if (libItem) {
        // Se possui game_id vinculado, tentar encontrar no catálogo
        if (libItem.game_id) {
          const catGame = this.gamesById?.get(String(libItem.game_id)) || this.allGames?.find(g => String(g.id) === String(libItem.game_id));
          if (catGame) return catGame;
        }

        // Tentar encontrar no catálogo pelo título exato (case-insensitive)
        const rawTitle = (libItem.title || '').trim().toLowerCase();
        if (rawTitle && this.allGames) {
          const exactMatch = this.allGames.find(g => (g.title || '').trim().toLowerCase() === rawTitle);
          if (exactMatch) return exactMatch;
        }

        // Tentar encontrar no catálogo pela chave canônica normalizada (remove pontuação como ':')
        const canonLibKey = this.canonicalGameKey ? this.canonicalGameKey(libItem.title || '') : this.cleanGameTitle(libItem.title || '').toLowerCase().trim();
        if (canonLibKey && this.allGames) {
          const canonicalMatch = this.allGames.find(g => {
            const keyG = this.canonicalGameKey ? this.canonicalGameKey(g.title || '') : this.cleanGameTitle(g.title || '').toLowerCase().trim();
            return keyG === canonLibKey;
          });
          if (canonicalMatch) return canonicalMatch;
        }

        // Se não existir no catálogo, sintetizar objeto de jogo completo para exibir o perfil
        const isEn = this.currentLang === 'en-US';
        const uris = Array.isArray(libItem.uris) ? libItem.uris : [];
        const hasMagnet = uris.some(u => u.startsWith('magnet:'));
        const hasDirect = uris.some(u => u.startsWith('http://') || u.startsWith('https://'));
        const isRecomp = libItem.platform === 'recomp' || !!libItem.is_recomp;
        const cleanKey = canonLibKey || rawTitle || 'game';

        return {
          id: libItem.id,
          title: libItem.title || (isEn ? 'Local Game' : 'Jogo Local'),
          canonicalKey: cleanKey,
          platform: libItem.platform || 'pc',
          coverUrl: libItem.cover_url || this.clientCoverCache?.get(cleanKey) || null,
          bannerUrl: libItem.banner_url || null,
          executable_path: libItem.executable_path || '',
          working_dir: libItem.working_dir || '',
          launch_arguments: libItem.launch_arguments || '',
          total_play_time_seconds: libItem.total_play_time_seconds || 0,
          is_recomp: isRecomp,
          uris,
          primaryUri: uris[0] || '',
          hasMagnet,
          hasDirect,
          isDirect: !hasMagnet && hasDirect,
          fileSize: libItem.file_size || (libItem.executable_path ? (isEn ? 'Installed Locally' : 'Instalado no PC') : '0 B'),
          genre: isRecomp ? 'Recomp Port' : (isEn ? 'Local' : 'Local'),
          year: new Date().getFullYear(),
          rating: 5.0,
          sources: [
            {
              id: libItem.id,
              rawTitle: libItem.title || (isEn ? 'Local Game' : 'Jogo Local'),
              sourceName: isRecomp ? 'PC Recomp' : (isEn ? 'Local Library' : 'Biblioteca Local'),
              platform: libItem.platform || 'pc',
              fileSize: libItem.file_size || (libItem.executable_path ? (isEn ? 'Installed Locally' : 'Instalado no PC') : '0 B'),
              uploadDate: libItem.added_at || null,
              uris,
              primaryUri: uris[0] || '',
              hasMagnet,
              hasDirect,
              isDirect: !hasMagnet && hasDirect,
              is_recomp: isRecomp
            }
          ]
        };
      }
    }

    return null;
  }

GameLinkerApp.prototype.bindEvents = function() {
    let searchDebounceTimer = null;
    this.dom.searchInput.addEventListener('input', e => {
      this.searchQuery = e.target.value.trim();
      const group = this.dom.searchInput.closest('.search-input-group');
      if (this.searchQuery) {
        this.dom.btnClearSearch.classList.remove('hidden');
        if (group) group.classList.add('has-text');
      } else {
        this.dom.btnClearSearch.classList.add('hidden');
        if (group) group.classList.remove('has-text');
      }

      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      const runSearch = () => {
        if (this.currentView === 'downloads') {
          this.downloadsSearchQuery = this.searchQuery.toLowerCase();
          this.renderDownloadsView();
        } else if (this.currentView === 'library') {
          this.librarySearch = this.searchQuery;
          this.renderLibraryView();
        } else if (this.currentView === 'home' && this.searchQuery) {
          this.switchView('catalog');
        } else {
          this.applyFiltersAndSort();
        }
      };

      if (!this.searchQuery) {
        runSearch();
      } else {
        const delay = (this.currentView === 'library' || this.currentView === 'downloads') ? 70 : 140;
        searchDebounceTimer = setTimeout(runSearch, delay);
      }
    });

    this.dom.btnClearSearch.addEventListener('click', () => {
      this.searchQuery = '';
      this.dom.searchInput.value = '';
      this.dom.btnClearSearch.classList.add('hidden');
      const group = this.dom.searchInput.closest('.search-input-group');
      if (group) group.classList.remove('has-text');
      this.dom.searchInput.focus();

      if (this.currentView === 'downloads') {
        this.downloadsSearchQuery = '';
        this.renderDownloadsView();
      } else if (this.currentView === 'library') {
        this.librarySearch = '';
        this.renderLibraryView();
      } else {
        this.applyFiltersAndSort();
      }
    });

    window.addEventListener('keydown', e => {
      const ae = document.activeElement;
      const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable);
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
        e.preventDefault();
        this.dom.searchInput?.focus();
        this.dom.searchInput?.select();
      } else if (e.key === 'Escape') {
        const isOpen = (id) => {
          const el = document.getElementById(id);
          return el && !el.classList.contains('hidden');
        };
        if (isOpen('azmeus-confirm-modal')) {
          document.getElementById('azmeus-confirm-cancel')?.click();
        } else if (isOpen('artwork-picker-modal')) {
          this.closeArtworkPickerModal?.();
        } else if (isOpen('cloudflare-challenge-modal')) {
          this.closeCloudflareChallengeModal?.();
        } else if (isOpen('recomp-setup-modal')) {
          this.closeRecompSetupModal?.();
        } else if (isOpen('scan-games-modal')) {
          this.closeScanModal?.();
        } else if (isOpen('add-game-modal')) {
          this.closeAddGameModal?.();
        } else if (isOpen('downloads-modal')) {
          this.closeDownloadsModal?.();
        } else if (this.dom.sourcesModal && !this.dom.sourcesModal.classList.contains('hidden')) {
          this.closeSourcesModal();
        } else if (this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
          this.closeModal();
        } else if (isOpen('profiles-modal')) {
          this.closeProfilesModal?.();
        } else if (this.dom.settingsModal && !this.dom.settingsModal.classList.contains('hidden')) {
          this.closeSettingsModal();
        } else if (this.searchQuery) {
          this.dom.btnClearSearch?.click();
        }
      }
    });

    if (this.dom.platformPills) {
      this.dom.platformPills.addEventListener('click', e => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        this.setPlatform(btn.dataset.platform);
      });
    }

    this.dom.sourceSelect.addEventListener('change', e => {
      this.currentSource = e.target.value;
      this.applyFiltersAndSort();
    });

    this.dom.platformSelect.addEventListener('change', e => {
      this.setPlatform(e.target.value);
    });

    this.dom.typeSelect.addEventListener('change', e => {
      this.currentType = e.target.value;
      this.applyFiltersAndSort();
    });

    this.dom.sortSelect.addEventListener('change', e => {
      this.currentSort = e.target.value;
      this.applyFiltersAndSort();
    });

    if (this.dom.btnResetFilters) {
      this.dom.btnResetFilters.addEventListener('click', () => {
        this.catalogQuickChip = 'all';
        document.querySelectorAll('.catalog-qchip').forEach(c => c.classList.toggle('active', c.dataset.qchip === 'all'));
        this.resetAllFilters();
      });
    }

    const qchipsWrap = document.getElementById('catalog-quick-chips');
    if (qchipsWrap) {
      qchipsWrap.addEventListener('click', (e) => {
        const chip = e.target.closest('.catalog-qchip');
        if (!chip) return;
        qchipsWrap.querySelectorAll('.catalog-qchip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const mode = chip.dataset.qchip || 'all';
        this.catalogQuickChip = mode;
        if (mode === 'all') {
          this.resetAllFilters();
          return;
        }
        if (mode === 'installed') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
          this.currentPlatform = 'all';
          this.applyFiltersAndSort();
        } else if (mode === 'recomp') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'recomp';
          this.currentPlatform = 'recomp';
          this.applyFiltersAndSort();
        } else if (mode === 'controller') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
          this.currentPlatform = 'all';
          this.applyFiltersAndSort();
        } else if (mode === 'recent') {
          if (this.dom.yearMinRange) this.dom.yearMinRange.value = '2024';
          if (this.dom.yearMaxRange) this.dom.yearMaxRange.value = '2026';
          this.minYear = 2024;
          this.maxYear = 2026;
          if (this.dom.yearRangeDisplay) this.dom.yearRangeDisplay.textContent = '2024 - 2026';
          this.applyFiltersAndSort();
        }
      });
    }

    if (this.dom.genreSelect) {
      this.dom.genreSelect.addEventListener('change', e => {
        this.currentGenre = e.target.value;
        this.applyFiltersAndSort();
      });
    }

    if (this.dom.yearMinRange && this.dom.yearMaxRange) {
      let yearDebounce = null;
      const updateYearSlider = () => {
        let min = parseInt(this.dom.yearMinRange.value, 10);
        let max = parseInt(this.dom.yearMaxRange.value, 10);
        if (min > max) {
          const temp = min;
          min = max;
          max = temp;
        }
        this.minYear = min;
        this.maxYear = max;
        this.yearMin = min;
        this.yearMax = max;

        const totalSpan = 2026 - 1980;
        const leftPercent = ((min - 1980) / totalSpan) * 100;
        const widthPercent = ((max - min) / totalSpan) * 100;
        if (this.dom.yearSliderActive) {
          this.dom.yearSliderActive.style.left = `${leftPercent}%`;
          this.dom.yearSliderActive.style.width = `${widthPercent}%`;
        }
        if (this.dom.yearRangeDisplay) {
          const isEn = this.currentLang === 'en-US';
          this.dom.yearRangeDisplay.textContent = `${min} ${isEn ? 'to' : 'a'} ${max}`;
        }
        if (yearDebounce) clearTimeout(yearDebounce);
        yearDebounce = setTimeout(() => this.applyFiltersAndSort(), 90);
      };

      this.dom.yearMinRange.addEventListener('input', updateYearSlider);
      this.dom.yearMaxRange.addEventListener('input', updateYearSlider);
    }

    // lang toggle removed from header - only in Settings modal
    if (this.dom.cfgLanguage) {
      this.dom.cfgLanguage.addEventListener('change', e => {
        const next = e.target.value === 'en' ? 'en-US' : 'pt-BR';
        this.setLanguage(next);
      });
    }

    this.dom.itemsPerPageSelect.addEventListener('change', e => {
      this.itemsPerPage = parseInt(e.target.value, 10);
      this.applyFiltersAndSort();
    });

    const setViewMode = (mode) => {
      this.viewMode = mode;
      localStorage.setItem('azmeus_viewmode', mode);
      if (mode === 'grid') {
        this.dom.btnViewGrid.classList.add('active');
        this.dom.btnViewList.classList.remove('active');
        if (this.dom.container) {
          this.dom.container.classList.remove('list-view');
          this.dom.container.classList.add('grid-view');
        }
      } else {
        this.dom.btnViewList.classList.add('active');
        this.dom.btnViewGrid.classList.remove('active');
        if (this.dom.container) {
          this.dom.container.classList.remove('grid-view');
          this.dom.container.classList.add('list-view');
        }
      }

      if (this.currentView === 'home') {
        this.renderHomeView();
      } else if (this.currentView === 'library') {
        this.renderLibraryView();
      } else if (this.currentView === 'downloads') {
        this.renderDownloadsView();
      } else {
        this.render();
      }
    };
    this.setViewMode = setViewMode;

    this.dom.btnViewGrid.addEventListener('click', () => setViewMode('grid'));
    this.dom.btnViewList.addEventListener('click', () => setViewMode('list'));

    this.dom.paginationContainer.addEventListener('click', e => {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.disabled) return;
      const page = parseInt(btn.dataset.page, 10);
      if (page && page !== this.currentPage) {
        this.currentPage = page;
        this.render();
        window.scrollTo({ top: this.dom.container.offsetTop - 120, behavior: 'smooth' });
      }
    });

    if (this.dom.btnManageSources) this.dom.btnManageSources.addEventListener('click', () => this.openSourcesModal('tab-url'));
    if (this.dom.btnSettings) this.dom.btnSettings.addEventListener('click', () => this.openSourcesModal('tab-settings'));
    if (this.dom.sourcesCloseBtn) this.dom.sourcesCloseBtn.addEventListener('click', () => this.closeSourcesModal());
    if (this.dom.sourcesDoneBtn) this.dom.sourcesDoneBtn.addEventListener('click', () => this.closeSourcesModal());
    if (this.dom.sourcesModal) {
      this.dom.sourcesModal.addEventListener('click', e => {
        if (e.target === this.dom.sourcesModal) this.closeSourcesModal();
      });
    }

    // Abas do Modal de Fontes
    const tabButtons = this.dom.sourcesModal.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const targetTabId = btn.dataset.tab;
        this.dom.sourcesModal.querySelectorAll('.tab-pane').forEach(pane => {
          if (pane.id === targetTabId) {
            pane.classList.remove('hidden');
            pane.classList.add('active');
          } else {
            pane.classList.add('hidden');
            pane.classList.remove('active');
          }
        });
      });
    });

    this.dom.btnAddSource.addEventListener('click', () => this.handleAddSourceByUrl());
    this.dom.newSourceUrl.addEventListener('keydown', e => {
      if (e.key === 'Enter') this.handleAddSourceByUrl();
    });

    this.dom.btnChooseFile.addEventListener('click', () => this.dom.fileInput.click());
    this.dom.fileInput.addEventListener('change', e => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length > 0) this.processUploadedFiles(files);
    });

    this.dom.dropZone.addEventListener('dragover', e => {
      e.preventDefault();
      this.dom.dropZone.classList.add('dragover');
    });

    this.dom.dropZone.addEventListener('dragleave', () => {
      this.dom.dropZone.classList.remove('dragover');
    });

    this.dom.dropZone.addEventListener('drop', e => {
      e.preventDefault();
      this.dom.dropZone.classList.remove('dragover');
      const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
      if (files.length > 0) this.processUploadedFiles(files);
    });

    this.dom.btnPasteImport.addEventListener('click', () => {
      const text = (this.dom.pasteJsonText.value || '').trim();
      const name = (this.dom.pasteSourceName.value || '').trim();
      if (!text) {
        this.showToast('Por favor, cole o conteúdo JSON no campo de texto.', 'error');
        return;
      }
      this.handleImportJsonText(text, name);
      this.dom.pasteJsonText.value = '';
      this.dom.pasteSourceName.value = '';
    });

    if (this.dom.btnSaveApiKey) {
      this.dom.btnSaveApiKey.addEventListener('click', () => this.saveConfig());
    }
    if (this.dom.btnResetApiKey) {
      this.dom.btnResetApiKey.addEventListener('click', () => this.resetConfig());
    }
    if (this.dom.btnTestApiKey) {
      this.dom.btnTestApiKey.addEventListener('click', () => this.testApiKey());
    }

    this.dom.sourcesModal.addEventListener('click', e => {
      const quickAddBtn = e.target.closest('.btn-quick-add');
      if (quickAddBtn) {
        const url = quickAddBtn.dataset.url;
        const name = quickAddBtn.dataset.name;
        const suggestedFile = quickAddBtn.dataset.suggestedFile;
        this.handleAddSourceByUrl(url, name, suggestedFile);
        return;
      }

      if (e.target.closest('#btn-cf-detect-downloads')) {
        this.handleDetectFromDownloads();
        return;
      }

      if (e.target.closest('#btn-cf-open-browser')) {
        if (this.activeCloudflareSource && this.activeCloudflareSource.url) {
          this.openExternalUrl(this.activeCloudflareSource.url);
        }
        return;
      }

      if (e.target.closest('#btn-cf-paste-clipboard')) {
        this.handlePasteFromClipboard();
        return;
      }

      if (e.target.closest('#btn-close-cf-helper')) {
        const card = document.getElementById('cloudflare-helper-card');
        if (card) card.classList.add('hidden');
        return;
      }

      const toggle = e.target.closest('[data-action="toggle-source"]');
      if (toggle) {
        this.handleToggleSource(toggle.dataset.id);
        return;
      }

      const syncBtn = e.target.closest('[data-action="sync-source"]');
      if (syncBtn) {
        this.handleSyncSingleSource(syncBtn.dataset.id);
        return;
      }

      const deleteBtn = e.target.closest('[data-action="delete-source"]');
      if (deleteBtn) {
        this.handleDeleteSource(deleteBtn.dataset.id);
        return;
      }
    });

    if (this.dom.cfgSourcesList) {
      this.dom.cfgSourcesList.addEventListener('click', async e => {
        const toggle = e.target.closest('[data-action="toggle-source"]');
        if (toggle) {
          await this.handleToggleSource(toggle.dataset.id);
          this.renderSourcesInSettings();
          return;
        }

        const syncBtn = e.target.closest('[data-action="sync-source"]');
        if (syncBtn) {
          await this.handleSyncSingleSource(syncBtn.dataset.id);
          this.renderSourcesInSettings();
          return;
        }

        const deleteBtn = e.target.closest('[data-action="delete-source"]');
        if (deleteBtn) {
          await this.handleDeleteSource(deleteBtn.dataset.id);
          this.renderSourcesInSettings();
          return;
        }
      });
    }

    const cfModal = document.getElementById('cloudflare-challenge-modal');
    if (cfModal) {
      cfModal.addEventListener('click', e => {
        if (e.target.closest('#btn-cf-confirm-open')) {
          this.startCloudflareChallengeSession();
          return;
        }
        if (e.target.closest('#btn-cf-cancel-prompt') || e.target.closest('#cf-modal-close-btn') || e.target.closest('#btn-cf-abort-listening')) {
          this.closeCloudflareChallengeModal();
          return;
        }
        if (e.target.closest('#btn-cf-reopen-browser')) {
          if (this.activeCloudflareChallenge && this.activeCloudflareChallenge.url) {
            this.openExternalUrl(this.activeCloudflareChallenge.url);
          }
          return;
        }
        if (e.target.closest('#btn-cf-paste-quick')) {
          this.handlePasteFromClipboard();
          return;
        }
        if (e.target === cfModal) {
          this.closeCloudflareChallengeModal();
        }
      });
    }

    // Interceptar globalmente qualquer link externo (a[target="_blank"] ou [data-action="open-external-url"])
    document.addEventListener('click', e => {
      const extLink = e.target.closest('a[target="_blank"], [data-action="open-external-url"]');
      if (extLink) {
        const url = extLink.dataset.url || extLink.getAttribute('href');
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
          e.preventDefault();
          this.openExternalUrl(url);
        }
      }
    });

    if (this.dom.navBtnHome) {
      this.dom.navBtnHome.addEventListener('click', () => {
        this.switchView('home');
      });
    }

    if (this.dom.navBtnCatalog) {
      this.dom.navBtnCatalog.addEventListener('click', () => {
        this.showOnlyFavorites = false;
        if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
        this.switchView('catalog');
      });
    }

    if (this.dom.navBtnLibrary) {
      this.dom.navBtnLibrary.addEventListener('click', () => {
        this.switchView('library');
      });
    }

    if (this.dom.navBtnDownloads) {
      this.dom.navBtnDownloads.addEventListener('click', () => {
        this.switchView('downloads');
      });
    }

    if (this.dom.btnCfgAddSourceUrl) {
      this.dom.btnCfgAddSourceUrl.addEventListener('click', () => {
        this.handleAddSourceFromSettings();
      });
    }

    if (this.dom.cfgSourceUrlInput) {
      this.dom.cfgSourceUrlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleAddSourceFromSettings();
        }
      });
    }

    const btnOpenSourcesHub = document.getElementById('btn-open-sources-hub');
    if (btnOpenSourcesHub) {
      btnOpenSourcesHub.addEventListener('click', () => {
        this.openSourcesModal('tab-upload');
      });
    }

    const btnCfgImportJson = document.getElementById('btn-cfg-import-json');
    if (btnCfgImportJson && this.dom.fileInput) {
      btnCfgImportJson.addEventListener('click', () => {
        this.dom.fileInput.click();
      });
    }

    if (this.dom.btnCfgSyncAllSources) {
      this.dom.btnCfgSyncAllSources.addEventListener('click', () => {
        this.handleSyncAllSources();
      });
    }

    const btnCfgDeleteAllSources = document.getElementById('btn-cfg-delete-all-sources');
    if (btnCfgDeleteAllSources) {
      btnCfgDeleteAllSources.addEventListener('click', () => {
        this.handleDeleteAllSources();
      });
    }

    if (this.dom.navBtnSettings) {
      this.dom.navBtnSettings.addEventListener('click', () => {
        this.switchView('settings');
      });
    }

    if (this.dom.settingsCloseBtn) {
      this.dom.settingsCloseBtn.addEventListener('click', () => this.closeSettingsModal());
    }

    if (this.dom.settingsSaveBtn) {
      this.dom.settingsSaveBtn.addEventListener('click', () => this.saveSettingsFromForm());
    }

    if (this.dom.settingsModal) {
      this.dom.settingsModal.addEventListener('click', (e) => {
        if (e.target === this.dom.settingsModal) this.closeSettingsModal();
      });
    }

    if (this.dom.settingsTabsNav) {
      const sBtns = this.dom.settingsTabsNav.querySelectorAll('.tab-btn');
      sBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.switchSettingsTab(btn.dataset.tab);
        });
      });
    }

    // Botões Nativos do Windows Explorer para Selecionar Diretórios e Executáveis
    if (this.dom.btnBrowseDownloadDir) {
      this.dom.btnBrowseDownloadDir.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseDownloadDir;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select download folder' : 'Selecione a pasta padrão de downloads');
          if (folder) {
            const input = document.getElementById('cfg-download-dir');
            if (input) input.value = folder;
            if (this.dom.cfgDownloadDir) this.dom.cfgDownloadDir.value = folder;
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    if (this.dom.btnBrowseLocalExe) {
      this.dom.btnBrowseLocalExe.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseLocalExe;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select game executable' : 'Selecione o executável do jogo');
          if (file) {
            const exeInput = document.getElementById('game-local-executable');
            const titleInput = document.getElementById('game-local-title');
            const workdirInput = document.getElementById('game-local-workdir');
            if (exeInput) exeInput.value = file;
            if (this.dom.addGameExecutable) this.dom.addGameExecutable.value = file;
            if (titleInput && !titleInput.value) {
              const fileName = file.split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
              titleInput.value = fileName;
              if (this.dom.addGameTitle) this.dom.addGameTitle.value = fileName;
            }
            if (workdirInput && !workdirInput.value) {
              const lastSlash = Math.max(file.lastIndexOf('\\'), file.lastIndexOf('/'));
              if (lastSlash > 0) {
                const folder = file.substring(0, lastSlash);
                workdirInput.value = folder;
                if (this.dom.addGameWorkdir) this.dom.addGameWorkdir.value = folder;
              }
            }
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    if (this.dom.btnBrowseLocalWorkdir) {
      this.dom.btnBrowseLocalWorkdir.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseLocalWorkdir;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select game working directory' : 'Selecione o diretório de trabalho do jogo');
          if (folder) {
            const workdirInput = document.getElementById('game-local-workdir');
            if (workdirInput) workdirInput.value = folder;
            if (this.dom.addGameWorkdir) this.dom.addGameWorkdir.value = folder;
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    document.querySelectorAll('[data-browse-for]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const targetId = btn.dataset.browseFor;
        const targetInput = document.getElementById(targetId);
        if (!targetInput) return;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select emulator executable' : 'Selecione o executável do emulador');
          if (file) targetInput.value = file;
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    });

    if (this.dom.btnCfgSaveApiKey) {
      this.dom.btnCfgSaveApiKey.addEventListener('click', async () => {
        const key = this.dom.cfgSteamgridApiKey ? this.dom.cfgSteamgridApiKey.value.trim() : '';
        if (this.dom.steamgridApiKey) this.dom.steamgridApiKey.value = key;
        const ok = await this.saveConfig();
        if (ok && this.dom.cfgSteamgridApiKey) this.dom.cfgSteamgridApiKey.value = '';
      });
    }

    if (this.dom.btnCfgTestApiKey) {
      this.dom.btnCfgTestApiKey.addEventListener('click', () => {
        const key = this.dom.cfgSteamgridApiKey ? this.dom.cfgSteamgridApiKey.value.trim() : '';
        const cfgResultEl = document.getElementById('cfg-api-test-result');
        this.testApiKey(key, cfgResultEl);
      });
    }

    if (this.dom.btnExportBackup) {
      this.dom.btnExportBackup.addEventListener('click', () => this.exportBackup());
    }

    if (this.dom.btnImportBackup && this.dom.backupFileInput) {
      this.dom.btnImportBackup.addEventListener('click', () => this.dom.backupFileInput.click());
      this.dom.backupFileInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) this.importBackup(f);
      });
    }

    if (this.dom.addGameCloseBtn) {
      this.dom.addGameCloseBtn.addEventListener('click', () => this.closeAddGameModal());
    }
    if (this.dom.addGameCancelBtn) {
      this.dom.addGameCancelBtn.addEventListener('click', () => this.closeAddGameModal());
    }
    if (this.dom.addGameSubmitBtn) {
      this.dom.addGameSubmitBtn.addEventListener('click', () => this.handleSaveGameForm());
    }

    const recompCloseBtn = document.getElementById('recomp-modal-close-btn');
    if (recompCloseBtn) recompCloseBtn.addEventListener('click', () => this.closeRecompSetupModal());
    const recompCancelBtn = document.getElementById('recomp-modal-cancel-btn');
    if (recompCancelBtn) recompCancelBtn.addEventListener('click', () => this.closeRecompSetupModal());

    const btnRecompBrowseRom = document.getElementById('btn-recomp-browse-rom');
    if (btnRecompBrowseRom) {
      btnRecompBrowseRom.addEventListener('click', async () => {
        const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select original game ROM or file' : 'Selecione a ROM ou ficheiro original do jogo');
        if (file) {
          const input = document.getElementById('recomp-rom-path');
          if (input) input.value = file;
        }
      });
    }

    const btnRecompBrowseDest = document.getElementById('btn-recomp-browse-dest');
    if (btnRecompBrowseDest) {
      btnRecompBrowseDest.addEventListener('click', async () => {
        const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select installation folder' : 'Selecione a pasta de instalação');
        if (folder) {
          const input = document.getElementById('recomp-install-path');
          if (input) input.value = folder;
        }
      });
    }

    const btnToggleLogs = document.getElementById('btn-toggle-recomp-logs');
    if (btnToggleLogs) {
      btnToggleLogs.addEventListener('click', () => {
        const terminalBox = document.getElementById('recomp-terminal-box');
        const chevron = document.getElementById('recomp-logs-chevron');
        if (terminalBox) {
          const isHidden = terminalBox.style.display === 'none';
          terminalBox.style.display = isHidden ? 'block' : 'none';
          if (chevron) chevron.textContent = isHidden ? '▼' : '▶';
        }
      });
    }

    const recompStartBtn = document.getElementById('recomp-modal-start-btn');
    if (recompStartBtn) {
      recompStartBtn.addEventListener('click', async () => {
        const game = this.activeRecompGame;
        if (!game) return;
        const isEn = this.currentLang === 'en-US';

        const romPath = (document.getElementById('recomp-rom-path')?.value || '').trim();
        const installPath = (document.getElementById('recomp-install-path')?.value || '').trim();

        if (!romPath) {
          this.showToast(isEn ? 'Please select your original game ROM / file first.' : 'Por favor selecione a ROM ou ficheiro original do jogo primeiro.', 'error');
          return;
        }

        recompStartBtn.disabled = true;
        recompStartBtn.innerHTML = `<span class="spinner" style="width:14px;height:14px;border-width:2px;"></span> ${isEn ? 'Installing Recomp...' : 'A Instalar Recomp...'}`;

        const progSec = document.getElementById('recomp-progress-section');
        const phaseEl = document.getElementById('recomp-status-phase');
        const detailsEl = document.getElementById('recomp-status-details');
        const pctEl = document.getElementById('recomp-status-percent');
        const fillEl = document.getElementById('recomp-progress-fill');
        const etaEl = document.getElementById('recomp-status-eta');
        const terminalEl = document.getElementById('recomp-terminal-box');
        const spinnerEl = document.getElementById('recomp-spinner');

        if (progSec) progSec.classList.remove('hidden');
        if (phaseEl) phaseEl.textContent = isEn ? 'Initializing recompilation...' : 'Iniciando recompilação...';
        if (detailsEl) detailsEl.textContent = isEn ? 'Setting up build environment...' : 'Configurando ambiente de build...';
        if (pctEl) pctEl.textContent = '10%';
        if (fillEl) fillEl.style.width = '10%';
        if (spinnerEl) {
          spinnerEl.classList.add('recomp-spinner');
          spinnerEl.innerHTML = azIcon('cpu', 20);
        }

        try {
          const builderUrl = game.builder_url || (game.uris && game.uris[0]) || '';
          const res = await apiFetch('/api/recomp/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gameId: String(game.id),
              gameTitle: game.title,
              recompZipUrl: builderUrl,
              romFilePath: romPath,
              targetDir: installPath
            })
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `HTTP ${res.status}`);
          }

          const data = await res.json();
          if (!data.success) throw new Error(data.error || 'Failed to complete recomp setup');

          if (data.ready || data.status === 'completed') {
            if (spinnerEl) {
              spinnerEl.classList.remove('recomp-spinner');
              spinnerEl.innerHTML = azIcon('check', 20);
            }
            if (phaseEl) phaseEl.textContent = isEn ? 'Recomp ready to play!' : 'Recomp pronto para jogar!';
            if (detailsEl) detailsEl.textContent = isEn ? 'Executable registered and ready.' : 'Executável configurado e pronto.';
            if (pctEl) pctEl.textContent = '100%';
            if (fillEl) fillEl.style.width = '100%';
            if (etaEl) etaEl.textContent = '';
            if (terminalEl) terminalEl.textContent = isEn ? 'Installation completed successfully!\nReady to play.' : 'Recompilação concluída com sucesso!\nExecutável configurado e pronto para jogar.';

            recompStartBtn.classList.add('hidden');
            const playBtn = document.getElementById('recomp-modal-play-btn');
            if (playBtn) {
              playBtn.classList.remove('hidden');
              playBtn.onclick = () => {
                this.closeRecompSetupModal();
                if (data.installation && data.installation.id) {
                  this.launchGame(data.installation.id);
                } else {
                  const inst = this.library.find(i => i.game_id === String(game.id) || (i.title && i.title.toLowerCase() === (game.title || '').toLowerCase()));
                  if (inst) this.launchGame(inst.id);
                }
              };
            }

            await this.loadLibrary();
            this.showToast(isEn ? `"${game.title}" installed successfully!` : `"${game.title}" instalado com sucesso!`, 'success');
          } else {
            // Compilação em andamento em segundo plano
            this.trackRecompProgress(game, installPath);
          }
        } catch (err) {
          console.error('[Recomp Setup Error]', err);
          if (phaseEl) phaseEl.textContent = isEn ? 'Installation Error' : 'Erro na Instalação';
          if (detailsEl) detailsEl.textContent = err.message;
          recompStartBtn.disabled = false;
          recompStartBtn.innerHTML = `${azIcon('zap', 14)} <span>${isEn ? 'Retry Installation' : 'Tentar Novamente'}</span>`;
          this.showToast(err.message, 'error');
        }
      });
    }

    const btnModalScan = document.getElementById('btn-modal-scan-games');
    if (btnModalScan) {
      btnModalScan.addEventListener('click', () => {
        this.closeAddGameModal();
        this.openScanModal();
      });
    }

    const scanModal = document.getElementById('scan-games-modal');
    const scanCloseBtn = document.getElementById('scan-modal-close-btn');
    const scanCancelBtn = document.getElementById('scan-modal-cancel-btn');
    const btnImportScanned = document.getElementById('btn-import-scanned-games');

    if (scanCloseBtn) scanCloseBtn.onclick = () => scanModal && scanModal.classList.add('hidden');
    if (scanCancelBtn) scanCancelBtn.onclick = () => scanModal && scanModal.classList.add('hidden');
    if (scanModal) {
      scanModal.addEventListener('click', (e) => {
        if (e.target === scanModal) scanModal.classList.add('hidden');
      });
    }
    if (btnImportScanned) {
      btnImportScanned.onclick = () => this.importSelectedScannedGames();
    }

    if (this.dom.btnFavorites) {
      this.dom.btnFavorites.addEventListener('click', () => {
        const profilesModal = document.getElementById('profiles-modal');
        if (profilesModal && !profilesModal.classList.contains('hidden')) {
          if (typeof this.closeProfilesModal === 'function') {
            this.closeProfilesModal();
          } else {
            profilesModal.classList.add('hidden');
          }
        }
        const sidebarProfileBtn = document.getElementById('sidebar-profile-btn');
        if (sidebarProfileBtn) sidebarProfileBtn.classList.remove('active');

        this.showOnlyFavorites = !this.showOnlyFavorites;
        if (this.showOnlyFavorites) {
          this.dom.btnFavorites.classList.add('active');
          if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.remove('active');
          if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.remove('active');
          this.currentView = 'catalog';
        } else {
          this.dom.btnFavorites.classList.remove('active');
          if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.add('active');
        }
        this.applyFiltersAndSort();
      });
    }

    this.dom.btnSync.addEventListener('click', () => this.syncRemoteData());

    // Atalhos de plataforma rápida na sidebar (se presentes)
    const quickPlatBtns = document.querySelectorAll('.quick-plat-btn');
    if (quickPlatBtns.length > 0) {
      quickPlatBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const plat = btn.dataset.platform;
          this.setPlatform(plat);
          quickPlatBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
    }

    this.dom.container.addEventListener('click', e => {
      // Ações da Biblioteca Local (Fase 1)
      const launchBtn = e.target.closest('[data-action="launch-installed"]');
      if (launchBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.launchGame(launchBtn.dataset.instId);
        return;
      }

      const editInstBtn = e.target.closest('[data-action="edit-installed"]');
      if (editInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        const instId = editInstBtn.dataset.instId;
        if (instId && instId.startsWith('fav_')) {
          const favGame = this.getGameById(instId.slice(4));
          this.openAddGameModal(null, favGame || { title: '' });
        } else {
          this.openAddGameModal(instId);
        }
        return;
      }

      const delInstBtn = e.target.closest('[data-action="delete-installed"]');
      if (delInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.handleDeleteInstalled(delInstBtn.dataset.instId);
        return;
      }

      const favInstBtn = e.target.closest('[data-action="toggle-fav-installed"]');
      if (favInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        const favId = favInstBtn.dataset.gameId || favInstBtn.dataset.instId;
        this.toggleFavorite(favId);
        if (this.currentView === 'library') {
          this.renderLibraryView();
        }
        return;
      }

      const openFolderBtn = e.target.closest('[data-action="open-folder"]');
      if (openFolderBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.openFolder(openFolderBtn.dataset.path);
        return;
      }

      const dlLibTorBtn = e.target.closest('[data-action="download-lib-torrent"]');
      if (dlLibTorBtn) {
        e.preventDefault();
        e.stopPropagation();
        const inst = this.library.find(i => i.id === dlLibTorBtn.dataset.instId);
        if (inst && inst.uris) {
          const mag = inst.uris.find(u => u.startsWith('magnet:'));
          if (mag) {
            const fakeGame = { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform, uris: inst.uris };
            this.startTorrentDownload(fakeGame, mag);
          }
        }
        return;
      }

      const dlLibDirBtn = e.target.closest('[data-action="download-lib-direct"]');
      if (dlLibDirBtn) {
        e.preventDefault();
        e.stopPropagation();
        const inst = this.library.find(i => i.id === dlLibDirBtn.dataset.instId);
        if (inst && inst.uris) {
          const ddl = inst.uris.find(u => !u.startsWith('magnet:'));
          if (ddl) {
            const fakeGame = { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform, uris: inst.uris };
            this.startDownload(fakeGame, ddl);
          }
        }
        return;
      }

      const emptyOpen = e.target.closest('#btn-empty-open-sources');
      if (emptyOpen) {
        e.stopPropagation();
        this.openSourcesModal('tab-upload');
        return;
      }

      const checkbox = e.target.closest('.card-checkbox');
      if (checkbox) {
        const id = checkbox.dataset.id;
        if (checkbox.checked) this.selectedGames.add(id);
        else this.selectedGames.delete(id);
        this.updateBatchBar();
        return;
      }

      const copyBtn = e.target.closest('[data-action="copy-link"]');
      if (copyBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(copyBtn.dataset.link, 'Link copiado para a área de transferência!');
        return;
      }

      const favBtn = e.target.closest('[data-action="toggle-fav"]');
      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.toggleFavorite(favBtn.dataset.id);
        return;
      }

      const dlTorrentBtn = e.target.closest('[data-action="download-torrent"]');
      if (dlTorrentBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(dlTorrentBtn.dataset.id);
        if (game) {
          const mag = game.uris.find(u => u.startsWith('magnet:'));
          if (mag) this.startTorrentDownload(game, mag);
        }
        return;
      }

      const dlDirectBtn = e.target.closest('[data-action="download-direct"]');
      if (dlDirectBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(dlDirectBtn.dataset.id);
        if (game) {
          const ddl = (game.uris || []).find(u => !u.startsWith('magnet:')) || game.primaryUri;
          if (ddl) this.startDownload(game, ddl);
        }
        return;
      }

      const setupRecompBtn = e.target.closest('[data-action="setup-recomp"]');
      if (setupRecompBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(setupRecompBtn.dataset.id);
        if (game) this.openRecompSetupModal(game);
        return;
      }

      const gotoCatTarget = e.target.closest('[data-action="goto-catalog"], #btn-empty-goto-catalog, #btn-open-catalog-from-dl');
      if (gotoCatTarget) {
        e.preventDefault();
        e.stopPropagation();
        this.switchView('catalog');
        return;
      }

      const detailsTarget = e.target.closest('[data-action="view-details"]');
      if (detailsTarget) {
        e.preventDefault();
        this.openModal(detailsTarget.dataset.id);
        return;
      }
    });

    this.dom.btnBatchClear.addEventListener('click', () => {
      this.selectedGames.clear();
      this.render();
    });

    this.dom.btnBatchCopy.addEventListener('click', () => {
      const links = Array.from(this.selectedGames).map(id => this.getGameById(id)?.primaryUri).filter(Boolean);
      if (links.length === 0) return;
      this.copyToClipboard(links.join('\n\n'), `${links.length} links copiados!`);
    });

    this.dom.btnBatchExport.addEventListener('click', () => {
      const selected = Array.from(this.selectedGames).map(id => this.getGameById(id)).filter(Boolean);
      if (selected.length === 0) return;
      const textContent = selected
        .map(g => `[${g.platform.toUpperCase()}] [${g.sourceName}] ${g.title}\nTamanho: ${g.fileSize}\nLink: ${g.primaryUri}\n----------------------------------`)
        .join('\n\n');
      this.downloadTextFile(textContent, `GameLinker-Lista-${selected.length}-jogos.txt`);
      this.showToast(`${selected.length} jogos exportados para arquivo de texto.`);
    });

    this.dom.modalCloseBtn.addEventListener('click', () => this.closeModal());
    this.dom.modal.addEventListener('click', e => {
      if (e.target === this.dom.modal) this.closeModal();
    });

    this.dom.modalCopyPrimaryLink.addEventListener('click', () => {
      const game = this.activeModalGame;
      if (game && game.primaryUri) this.copyToClipboard(game.primaryUri, 'Link copiado!');
    });

    this.dom.btnCloseStatus.addEventListener('click', () => {
      this.dom.statusBar.classList.add('hidden');
    });
  }

GameLinkerApp.prototype.initTauriListeners = async function() {
    if (window.__TAURI__ && window.__TAURI__.event) {
      try {
        await window.__TAURI__.event.listen('game://session-started', (event) => {
          const payload = event.payload || {};
          const { sessionId, installationId } = payload;
          if (!this.tauriRunningSessions) this.tauriRunningSessions = new Set();
          if (installationId) {
            this.tauriRunningSessions.add(installationId);
            this.runningSessions.set(installationId, sessionId);
          }
          this.showToast('Jogo em execução no Windows!', 'success');
          if (this.currentView === 'library') this.renderLibraryView();
        });

        await window.__TAURI__.event.listen('game://session-ended', async (event) => {
          const payload = event.payload || {};
          const { installationId, durationSeconds, totalPlayTimeSeconds } = payload;
          if (installationId) {
            this.tauriRunningSessions?.delete(installationId);
            this.runningSessions.delete(installationId);
          }
          this.stopAchievementMonitor();
          apiFetch('/api/discord/presence', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ active: false })
          }).catch(() => {});
          
          const target = this.library.find(i => i.id === installationId);
          if (target) {
            if (typeof totalPlayTimeSeconds === 'number' && totalPlayTimeSeconds > 0) {
              target.total_play_time_seconds = totalPlayTimeSeconds;
            } else {
              target.total_play_time_seconds = (target.total_play_time_seconds || 0) + (durationSeconds || 0);
            }
            target.last_played_at = new Date().toISOString();
            target.status = 'ready';
            await this.saveInstallation(target);
          }

          const mins = Math.max(1, Math.round((durationSeconds || 0) / 60));
          const playtimeLabel = target ? this.formatPlaytime(target.total_play_time_seconds) : '';
          this.showToast(`Sessão finalizada (+${mins} min jogados). ${playtimeLabel ? 'Tempo total: ' + playtimeLabel : ''}`, 'info');
          if (target) this.autoSyncGameSaveOnExit?.(target);
          if (this.settings?.closeOnLaunch && window.__TAURI__?.core) {
            window.__TAURI__.core.invoke('app_show_from_tray').catch(() => {});
          }
          await this.loadLibrary();
        });

        await window.__TAURI__.event.listen('library://updated', () => {
          this.loadLibrary();
        });

        // Eventos do Motor de Downloads Nativo (Agente 3)
        await window.__TAURI__.event.listen('download://progress', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.downloaded_bytes = p.downloadedBytes;
            task.total_bytes = p.totalBytes;
            task.speed_bytes_per_sec = p.speedBytesPerSec;
            task.progress_percent = p.progressPercent;
            // Não reverter um download pausado quando chega um evento de progresso atrasado.
            if (task.status !== 'paused') task.status = 'downloading';
            this.updateDownloadsBadge();
            this.updateLiveNetworkMetrics?.(false);
            if (this.currentView === 'downloads') this.updateDownloadCardDOM(task);
          }
        });

        await window.__TAURI__.event.listen('download://completed', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.status = 'completed';
            task.progress_percent = 100;
            task.speed_bytes_per_sec = 0;
            if (p.filePath) task.file_path = p.filePath;
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Download de "${task.title}" concluído com sucesso!`, 'success');
            this.handlePostDownloadCompleted(task);
          }
        });

        await window.__TAURI__.event.listen('download://error', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.status = 'error';
            task.error_message = p.error;
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Erro no download "${task.title}": ${p.error}`, 'error');
          }
        });

        await window.__TAURI__.event.listen('download://cancelled', (event) => {
          const p = event.payload || {};
          const idx = this.downloads.findIndex(t => t.id === p.id);
          if (idx >= 0) {
            const removed = this.downloads.splice(idx, 1)[0];
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Download de "${removed.title}" cancelado.`);
          }
        });
      } catch (err) {
        console.warn('[Tauri IPC Listen Error]', err);
      }
    }
  }

GameLinkerApp.prototype.switchView = function(viewName) {
    if (viewName !== 'settings' && this.dom.settingsModal && !this.dom.settingsModal.classList.contains('hidden')) {
      this.closeSettingsModal();
    }
    if (this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
      this.closeModal();
    }
    const profilesModal = document.getElementById('profiles-modal');
    if (profilesModal && !profilesModal.classList.contains('hidden')) {
      if (typeof this.closeProfilesModal === 'function') {
        this.closeProfilesModal();
      } else {
        profilesModal.classList.add('hidden');
      }
    }
    const sidebarProfileBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarProfileBtn) sidebarProfileBtn.classList.remove('active');

    this.currentView = viewName;
    if (this.dom.navBtnHome) this.dom.navBtnHome.classList.remove('active');
    if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.remove('active');
    if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
    if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.remove('active');
    if (this.dom.navBtnDownloads) this.dom.navBtnDownloads.classList.remove('active');
    if (this.dom.navBtnSettings) this.dom.navBtnSettings.classList.remove('active');

    if (this.dom.viewToggle) {
      if (viewName === 'downloads') {
        this.dom.viewToggle.classList.add('hidden');
      } else {
        this.dom.viewToggle.classList.remove('hidden');
      }
    }

    const filterSec = document.querySelector('.launcher-filter-section');
    const isEn = this.currentLang === 'en-US';

    if (this.dom.resultsSummary) {
      const catalogQuickBar = document.getElementById('catalog-quick-bar');
    if (catalogQuickBar) {
      catalogQuickBar.classList.toggle('hidden', viewName !== 'catalog');
    }

    if (viewName === 'home') {
        const total = (this.allGames || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} games available` : `${total.toLocaleString('pt-BR')} jogos disponíveis`;
      } else if (viewName === 'library') {
        const total = (this.library || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} items in library` : `${total.toLocaleString('pt-BR')} itens na biblioteca`;
      } else if (viewName === 'downloads') {
        const total = (this.torrentTasks || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} downloads in queue` : `${total.toLocaleString('pt-BR')} downloads na fila`;
      }
    }

    if (this.dom.searchInput) {
      if (viewName === 'downloads') {
        this.dom.searchInput.placeholder = this.currentLang === 'en-US' ? 'Search in downloads & queue...' : 'Pesquisar nos downloads em andamento ou concluídos...';
        this.dom.searchInput.value = this.downloadsSearchQuery || '';
      } else if (viewName === 'library') {
        this.dom.searchInput.placeholder = this.currentLang === 'en-US' ? 'Search in library...' : 'Pesquisar jogos na biblioteca...';
        this.dom.searchInput.value = this.librarySearch || '';
      } else {
        this.dom.searchInput.placeholder = this.t('searchPlaceholder');
        this.dom.searchInput.value = this.searchQuery || '';
      }
      const hasText = !!this.dom.searchInput.value;
      if (this.dom.btnClearSearch) {
        this.dom.btnClearSearch.classList.toggle('hidden', !hasText);
      }
      const group = this.dom.searchInput.closest('.search-input-group');
      if (group) group.classList.toggle('has-text', hasText);
    }

    const catalogQuickBar = document.getElementById('catalog-quick-bar');
    if (catalogQuickBar) {
      catalogQuickBar.classList.toggle('hidden', viewName !== 'catalog');
    }

    if (viewName === 'home') {
      if (this.dom.navBtnHome) this.dom.navBtnHome.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderHomeView();
    } else if (viewName === 'library') {
      if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderLibraryView();
    } else if (viewName === 'downloads') {
      if (this.dom.navBtnDownloads) this.dom.navBtnDownloads.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderDownloadsView();
    } else if (viewName === 'settings') {
      if (this.dom.navBtnSettings) this.dom.navBtnSettings.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.openSettingsModal();
    } else {
      if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.add('active');
      if (filterSec) filterSec.classList.remove('hidden');
      this.applyFiltersAndSort();
    }
  }

GameLinkerApp.prototype.resolveEmulatorForInstallation = function(inst) {
    if (!inst || !inst.executable_path) return null;
    const isRom = /\.(iso|bin|cue|chd|cso|nsp|xci|z64|n64|v64|sfc|smc|gba|pkg|wbfs|rvz)$/i.test(inst.executable_path);
    if (!isRom) return null;

    const plat = (inst.platform || '').toLowerCase();
    const ext = (inst.executable_path.split('.').pop() || '').toLowerCase();
    let emuKey = null;
    if (plat === 'ps1' || plat === 'psx') emuKey = 'ps1';
    else if (plat === 'ps2') emuKey = 'ps2';
    else if (plat === 'ps3') emuKey = 'ps3';
    else if (plat === 'ns' || plat === 'switch') emuKey = 'switch';
    else if (['snes', 'gba', 'n64', 'nes', 'retro'].includes(plat)) emuKey = 'snes';
    else if (['nsp', 'xci'].includes(ext)) emuKey = 'switch';
    else if (['z64', 'n64', 'v64', 'sfc', 'smc', 'gba'].includes(ext)) emuKey = 'snes';
    else if (['chd', 'cso', 'iso', 'bin', 'cue'].includes(ext)) emuKey = 'ps2';

    if (!emuKey) return null;
    const emuPath = this.settings?.emulators?.[emuKey] || '';
    const defaultArgs = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
    const emuArgs = this.settings?.emulatorArgs?.[emuKey] ?? defaultArgs[emuKey] ?? '';
    return { emuKey, emuPath, emuArgs };
  }

GameLinkerApp.prototype.launchGame = async function(installationId) {
    const inst = this.library.find(i => i.id === installationId);
    if (!inst) return;
    const isEn = this.currentLang === 'en-US';

    if (this.runningSessions.has(installationId)) {
      // Já está em execução: solicitar encerramento seguro
      return this.killGame(installationId);
    }

    const emuInfo = this.resolveEmulatorForInstallation(inst);
    if (emuInfo && !emuInfo.emuPath) {
      this.showToast(
        isEn
          ? `Configure the ${emuInfo.emuKey.toUpperCase()} emulator path in Settings to launch this ROM.`
          : `Configure o caminho do emulador (${emuInfo.emuKey.toUpperCase()}) nas Definições para iniciar esta ROM.`,
        'warning'
      );
      this.openSettingsModal('tab-cfg-emulators');
      return;
    }

    const notifyLaunchSuccess = () => {
      this.startAchievementMonitor(inst);
      this.startRunningSessionsMonitor?.();
      apiFetch('/api/discord/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: true, title: inst.title, platform: inst.platform || 'PC', startTime: Date.now() })
      }).catch(() => {});
      if (this.settings?.closeOnLaunch && window.__TAURI__?.core) {
        window.__TAURI__.core.invoke('app_hide_to_tray').catch(() => {});
      }
      if (this.currentView === 'library') this.renderLibraryView();
    };

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        this.showToast(`Iniciando ${inst.title}...`, 'info');
        await this.autoSyncGameSaveBeforeLaunch(inst);
        const session = await window.__TAURI__.core.invoke('launch_game', {
          id: installationId,
          emulatorPath: emuInfo ? emuInfo.emuPath : null,
          emulatorArgs: emuInfo ? emuInfo.emuArgs : null
        });
        if (!this.tauriRunningSessions) this.tauriRunningSessions = new Set();
        this.tauriRunningSessions.add(installationId);
        this.runningSessions.set(installationId, session.id);
        notifyLaunchSuccess();
      } catch (e) {
        this.showToast(`Falha ao iniciar jogo: ${e}`, 'error');
      }
    } else {
      try {
        this.showToast(`Iniciando ${inst.title}...`, 'info');
        await this.autoSyncGameSaveBeforeLaunch(inst);
        const res = await apiFetch('/api/library/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: installationId,
            emulatorPath: emuInfo ? emuInfo.emuPath : null,
            emulatorArgs: emuInfo ? emuInfo.emuArgs : null
          })
        });
        const data = await res.json();
        if (data.success) {
          this.runningSessions.set(installationId, `sess_${data.pid}`);
          notifyLaunchSuccess();
        } else {
          this.showToast(data.error || 'Falha ao iniciar jogo', 'error');
        }
      } catch (e) {
        this.showToast(`Falha ao iniciar processo: ${e.message}`, 'error');
      }
    }
  }

GameLinkerApp.prototype.killGame = async function(installationId) {
    const sessionId = this.runningSessions.get(installationId);
    if (!sessionId) return;
    const isEn = this.currentLang === 'en-US';
    this.stopAchievementMonitor();
    apiFetch('/api/discord/presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: false })
    }).catch(() => {});
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('kill_game', { sessionId });
        this.tauriRunningSessions?.delete(installationId);
        this.runningSessions.delete(installationId);
        this.showToast(isEn ? 'Game process ended successfully.' : 'Processo do jogo encerrado com sucesso.', 'info');
        if (this.currentView === 'library') this.renderLibraryView();
      } catch (e) {
        this.showToast(isEn ? `Failed to end process: ${e}` : `Erro ao encerrar processo: ${e}`, 'error');
      }
    } else {
      try {
        const pid = sessionId.startsWith('sess_') ? sessionId.replace('sess_', '') : null;
        const res = await apiFetch('/api/library/kill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: installationId, pid: pid })
        });
        const data = await res.json();
        if (data.success) {
          this.runningSessions.delete(installationId);
          this.showToast(isEn ? 'Game process ended successfully.' : 'Processo do jogo encerrado com sucesso.', 'info');
          if (this.currentView === 'library') this.renderLibraryView();
        } else {
          this.showToast(data.error || (isEn ? 'Error ending process' : 'Erro ao encerrar processo'), 'error');
        }
      } catch (e) {
        this.showToast(isEn ? `Error ending process: ${e.message}` : `Erro ao encerrar processo: ${e.message}`, 'error');
      }
    }
  };

  GameLinkerApp.prototype.startAchievementMonitor = function(inst) {
    this.stopAchievementMonitor(false);
    if (!inst) return;

    const poll = async () => {
      try {
        const q = new URLSearchParams({
          title: inst.title || '',
          appId: inst.steam_appid || inst.appId || '',
          executablePath: inst.executable_path || '',
          workingDir: inst.working_dir || '',
          platform: inst.platform || ''
        });
        const res = await apiFetch(`/api/game-achievements/check-recent?${q.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.hasNew && Array.isArray(data.newlyUnlocked)) {
            data.newlyUnlocked.forEach(a => {
              if (typeof this.playAchievementChime === 'function') this.playAchievementChime();
              this.showToast(`Conquista Desbloqueada: ${a.displayName || a.name}! (+${a.xp || 50} XP)`, 'success');
            });
            if (typeof this.updateProfileTopbarUI === 'function') this.updateProfileTopbarUI();
            if (this.modalAchievements && inst.title === this.activeModalGame?.title) {
              this.loadModalGameAchievements(inst);
            }
          }
        }
      } catch {}
    };

    this.achievementPollInterval = setInterval(poll, 7000);
    setTimeout(poll, 2500);
  };

  GameLinkerApp.prototype.scheduleGoogleAccountPush = function() {
    try { localStorage.setItem('azmeus_account_dirty', '1'); } catch {}
    if (this._googleAccountPushTimer) clearTimeout(this._googleAccountPushTimer);
    this._googleAccountPushTimer = setTimeout(() => {
      this.syncGoogleAccountWithDrive('push').catch(() => {});
    }, 3000);
  };

  GameLinkerApp.prototype.syncGoogleAccountWithDrive = async function(mode = 'startup') {
    try {
      const isDirty = (() => { try { return localStorage.getItem('azmeus_account_dirty') === '1'; } catch { return false; } })();
      const effectiveMode = (mode === 'startup' && isDirty) ? 'push' : mode;
      const prefs = {
        language: this.settings?.language || this.currentLang || 'pt-BR',
        theme: this.settings?.theme || 'azmeus-v2',
        closeOnLaunch: !!this.settings?.closeOnLaunch,
        autoExtract: this.settings?.autoExtract !== false,
        neverSeed: !!this.settings?.neverSeed,
        maxDownloadKBps: Number(this.settings?.maxDownloadKBps) || 0,
        maxUploadKBps: Number(this.settings?.maxUploadKBps) || 0,
        companionEnabled: !!this.settings?.companionEnabled,
        favorites: Array.isArray(this.favorites) ? this.favorites : (this.favorites instanceof Set ? Array.from(this.favorites) : [])
      };
      const res = await apiFetch('/api/auth/google/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: effectiveMode, preferences: prefs }),
        timeoutMs: 15000
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.success && data.synced) {
        try { localStorage.removeItem('azmeus_account_dirty'); } catch {}
        if (data.appliedRemotePreferences && data.preferences) {
          const rp = data.preferences;
          this.settings = { ...this.settings, ...rp };
          this.saveSettings?.(this.settings);
          if (rp.theme && this.applyTheme) this.applyTheme(rp.theme);
          if (rp.language && rp.language !== this.currentLang && this.setLanguage) this.setLanguage(rp.language);
          if (Array.isArray(rp.favorites)) {
            this.favorites = new Set(rp.favorites);
            localStorage.setItem('gamelinker_favorites', JSON.stringify(rp.favorites));
          }
        }
        if (Array.isArray(data.newSourceIds) && data.newSourceIds.length > 0) {
          Promise.all(
            data.newSourceIds.map(sid => apiFetch(`/api/sources/${encodeURIComponent(sid)}/sync`, { method: 'POST', timeoutMs: 30000 }).catch(() => {}))
          ).then(() => {
            this.loadSourcesList?.();
            this.loadData?.();
          }).catch(() => {});
        }
        if (mode === 'startup') {
          await this.loadLibrary?.();
          await this.refreshProfilesData?.();
        }
      }
      return data;
    } catch {
      return null;
    }
  };

  GameLinkerApp.prototype.flushPendingCloudSyncOnStartup = async function() {
    try {
      const res = await apiFetch('/api/cloud/queue/flush', { method: 'POST', timeoutMs: 30000 });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (data.success && data.flushed > 0) {
        const isEn = this.currentLang === 'en-US';
        this.showToast(
          isEn
            ? `${data.flushed} queued cloud save(s) synced automatically!`
            : `${data.flushed} save(s) pendente(s) sincronizado(s) na nuvem automaticamente!`,
          'success'
        );
      }
    } catch {}
  };

  GameLinkerApp.prototype.autoSyncGameSaveBeforeLaunch = async function(inst) {
    if (!inst || !inst.id) return;
    try {
      const accRes = await apiFetch('/api/cloud/accounts', { timeoutMs: 3000 });
      if (!accRes.ok) return;
      const accData = await accRes.json();
      if (accData.settings?.checkBeforeLaunch === false || !Array.isArray(accData.accounts) || accData.accounts.length === 0) return;

      let savePath = '';
      try {
        const detRes = await apiFetch(`/api/saves/detect?title=${encodeURIComponent(inst.title || '')}&gameId=${encodeURIComponent(inst.id)}&workingDir=${encodeURIComponent(inst.working_dir || '')}&exePath=${encodeURIComponent(inst.executable_path || '')}`, { timeoutMs: 3000 });
        if (detRes.ok) {
          const detData = await detRes.json();
          savePath = (typeof detData.primarySavePath === 'string' ? detData.primarySavePath : detData.primarySavePath?.path) || '';
        }
      } catch {}

      const syncRes = await apiFetch('/api/saves/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath, resolution: 'auto' }),
        timeoutMs: 45000
      });
      const syncData = await syncRes.json().catch(() => ({}));
      const isEn = this.currentLang === 'en-US';
      if (syncRes.status === 409 || syncData.conflict) {
        this.showToast(
          isEn
            ? `Save conflict for "${inst.title}" (local vs cloud). Open Cloud Saves to choose which version to keep.`
            : `Conflito de save em "${inst.title}" (local vs nuvem). Abra Cloud Saves para escolher qual versão manter.`,
          'warning'
        );
      } else if (syncData.success && syncData.pulled > 0) {
        this.showToast(isEn ? `Save for "${inst.title}" downloaded from cloud before launch!` : `Save de "${inst.title}" transferido da nuvem antes de iniciar!`, 'success');
      }
    } catch {}
  };

  GameLinkerApp.prototype.autoSyncGameSaveOnExit = async function(inst) {
    if (!inst || !inst.id) return;
    try {
      const accRes = await apiFetch('/api/cloud/accounts');
      if (!accRes.ok) return;
      const accData = await accRes.json();
      if (accData.settings?.autoSyncOnExit === false || !Array.isArray(accData.accounts) || accData.accounts.length === 0) return;

      let savePath = '';
      try {
        const detRes = await apiFetch(`/api/saves/detect?title=${encodeURIComponent(inst.title || '')}&gameId=${encodeURIComponent(inst.id)}&workingDir=${encodeURIComponent(inst.working_dir || '')}&exePath=${encodeURIComponent(inst.executable_path || '')}`);
        if (detRes.ok) {
          const detData = await detRes.json();
          savePath = (typeof detData.primarySavePath === 'string' ? detData.primarySavePath : detData.primarySavePath?.path) || '';
        }
      } catch {}

      if (savePath) {
        await apiFetch('/api/saves/backup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath })
        }).catch(() => {});
      }

      const syncRes = await apiFetch('/api/saves/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath, resolution: 'auto' }),
        timeoutMs: 45000
      });
      const syncData = await syncRes.json().catch(() => ({}));
      const isEn = this.currentLang === 'en-US';
      if (syncRes.status === 409 || syncData.conflict) {
        this.showToast(
          isEn
            ? `Save conflict on exit for "${inst.title}". Open Cloud Saves to resolve without losing progress.`
            : `Conflito de save ao fechar "${inst.title}". Abra Cloud Saves para resolver sem perder progresso.`,
          'warning'
        );
      } else if (syncData.success && syncData.pushed > 0) {
        this.showToast(isEn ? `Save for "${inst.title}" synced to cloud!` : `Save de "${inst.title}" sincronizado na nuvem!`, 'success');
      }
    } catch {}
  };

  GameLinkerApp.prototype.stopAchievementMonitor = async function(runFinalScan = true) {
    if (this.achievementPollInterval) {
      clearInterval(this.achievementPollInterval);
      this.achievementPollInterval = null;
    }
    if (!runFinalScan) return;
    try {
      const res = await apiFetch('/api/game-achievements/scan', { method: 'POST' });
      const data = await res.json();
      if (data.newlyUnlocked && data.newlyUnlocked.length > 0) {
        if (typeof this.playAchievementChime === 'function') this.playAchievementChime();
        this.showToast(`${data.newlyUnlocked.length} Conquista(s) Sincronizada(s) no encerramento do jogo!`, 'success');
        if (typeof this.updateProfileTopbarUI === 'function') this.updateProfileTopbarUI();
      }
    } catch {}
  };

GameLinkerApp.prototype.openFolder = async function(path) {
    if (!path) return;
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('open_folder', { path });
      } catch (e) {
        this.showToast(`Erro ao abrir pasta: ${e}`, 'error');
      }
    } else {
      this.showToast(`Caminho da pasta: ${path}`, 'info');
    }
  }

GameLinkerApp.prototype.startRunningSessionsMonitor = function() {
    if (this._runningMonitorTimer) clearTimeout(this._runningMonitorTimer);
    if (this._runningMonitorInterval) clearInterval(this._runningMonitorInterval);
    if (!this.runningSessions) this.runningSessions = new Map();

    const checkStatus = async () => {
      if (document.hidden && (!this.runningSessions || this.runningSessions.size === 0) && !this.activeModalGame) {
        return;
      }
      try {
        const res = await apiFetch('/api/library/running-status');
        if (!res.ok) return;
        const data = await res.json();
        const activeList = data.running || [];
        
        const tauriTracked = this.tauriRunningSessions || new Set();
        const prevNodeIds = Array.from(this.runningSessions.keys()).filter(id => !tauriTracked.has(id));
        const currentActiveIds = new Set(activeList.map(r => r.id));
        // Preserve Tauri-launched sessions (managed natively via game://session-ended)
        for (const id of prevNodeIds) {
          if (!currentActiveIds.has(id)) {
            this.runningSessions.delete(id);
            const exitedInst = this.library.find(i => i.id === id);
            if (exitedInst) this.autoSyncGameSaveOnExit?.(exitedInst);
          }
        }
        for (const item of activeList) {
          if (!tauriTracked.has(item.id)) {
            this.runningSessions.set(item.id, item);
          }
        }

        // Se o modal de detalhes estiver aberto, atualizar botões dinamicamente
        if (this.activeModalGame) {
          const gameId = this.activeModalGame.id;
          const isRunning = this.runningSessions.has(gameId);
          const playBtn = document.getElementById('modal-play-game-btn');
          const killBtn = document.getElementById('modal-kill-game-btn');
          const isEn = this.currentLang === 'en-US';

          if (playBtn) {
            if (isRunning) {
              const session = this.runningSessions.get(gameId);
              const elapsed = typeof session === 'object' && session && typeof session.elapsedSeconds === 'number' ? session.elapsedSeconds : null;
              const mins = elapsed !== null ? Math.floor(elapsed / 60) : 0;
              const secs = elapsed !== null ? elapsed % 60 : 0;
              const timeStr = elapsed !== null ? ` (${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')})` : '';
              playBtn.innerHTML = `<span class="status-dot-sm running"></span> <span>${isEn ? 'Running' : 'Em Execução'}${timeStr}</span>`;
              playBtn.classList.remove('hidden');
              playBtn.classList.add('btn-running');
            } else {
              playBtn.classList.remove('btn-running');
              if (this.isGameInstalled(this.activeModalGame)) {
                playBtn.innerHTML = `${azIcon('play', 14)} <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>`;
                playBtn.classList.remove('hidden');
              }
            }
          }

          if (killBtn) {
            if (isRunning) {
              killBtn.classList.remove('hidden');
              killBtn.onclick = () => this.killGame(gameId);
            } else {
              killBtn.classList.add('hidden');
            }
          }
        }
      } catch (err) {}
    };

    const scheduleNext = () => {
      const hasActive = (this.runningSessions && this.runningSessions.size > 0);
      if (!hasActive && !this.activeModalGame) {
        this._runningMonitorTimer = null;
        return; // Dorme sem polling quando não há jogos em execução; reativa ao lançar jogo
      }
      const delay = hasActive ? 2500 : 12000;
      this._runningMonitorTimer = setTimeout(async () => {
        await checkStatus();
        scheduleNext();
      }, delay);
    };

    checkStatus().then(() => scheduleNext());
  }

GameLinkerApp.prototype.refreshDiskSpaceWidget = async function() {
    try {
      const res = await apiFetch('/api/disk-space');
      if (!res.ok) return;
      const data = await res.json();
      const lblEl = document.getElementById('sidebar-disk-label');
      const freeEl = document.getElementById('sidebar-disk-free');
      const fillEl = document.getElementById('sidebar-disk-fill');
      if (lblEl && data.drive) lblEl.textContent = data.drive;
      if (freeEl && data.freeBytes > 0) {
        const gb = data.freeBytes / (1024 * 1024 * 1024);
        const label = gb >= 1024 ? `${(gb / 1024).toFixed(2)} TB free` : `${Math.round(gb)} GB free`;
        freeEl.textContent = label;
      }
      if (fillEl && typeof data.usedPct === 'number') {
        fillEl.style.width = `${Math.max(5, Math.min(100, data.usedPct))}%`;
      }
    } catch {}
  }

GameLinkerApp.prototype.applyTheme = function(themeName) {
    const allowed = new Set(['azmeus-v2', 'azmeus-default', 'first-design', 'obsidian', 'neon-violet']);
    // Migrate legacy 'oled' default to the new principal design ('azmeus-v2')
    const normalized = themeName === 'oled' ? 'azmeus-v2' : themeName;
    const chosen = allowed.has(normalized) ? normalized : 'azmeus-v2';
    if (chosen === 'azmeus-v2') {
      document.body.removeAttribute('data-theme');
    } else {
      document.body.setAttribute('data-theme', chosen);
    }
    if (window.__AZMEUS_BOOTED__) {
      if (this.currentView === 'home') this.renderHomeView?.();
      else if (this.currentView === 'catalog') this.render?.();
      else if (this.currentView === 'library') this.renderLibraryView?.();
      else if (this.currentView === 'downloads') this.renderDownloadsView?.();
    }
  }

GameLinkerApp.prototype.setLanguage = function(lang) {
    if (!lang) lang = 'en-US';
    this.currentLang = lang;
    localStorage.setItem('azmeus_lang', lang);
    localStorage.setItem('gamelinker_lang', lang);
    document.documentElement.lang = lang === 'en-US' ? 'en' : 'pt-BR';
    this.applyProfilesLanguage?.();

    if (this.settings) {
      this.settings.language = lang;
      this.saveSettings(this.settings);
    }

    if (this.dom.langCurrentLabel) {
      this.dom.langCurrentLabel.textContent = lang === 'en-US' ? 'EN' : 'PT';
    }
    if (this.dom.cfgLanguage) {
      this.dom.cfgLanguage.value = lang === 'en-US' ? 'en' : 'pt-BR';
    }

    const dict = I18N_DICT[lang] || I18N_DICT['en-US'];

    if (this.dom.searchInput) {
      this.dom.searchInput.placeholder = dict.searchPlaceholder;
    }

    // Traduzir elementos com data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    // Traduzir elementos com data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) {
        el.placeholder = dict[key];
      }
    });

    // Traduzir opções de ordenação
    if (this.dom.sortSelect) {
      const sortMap = {
        'popularity-desc': dict.sortPopularityDesc,
        'popularity-asc': dict.sortPopularityAsc,
        'rating-desc': dict.sortRatingDesc,
        'rating-asc': dict.sortRatingAsc,
        'date-desc': dict.sortDateDesc,
        'date-asc': dict.sortDateAsc,
        'name-asc': dict.sortNameAsc,
        'name-desc': dict.sortNameDesc,
        'size-desc': dict.sortSizeDesc,
        'size-asc': dict.sortSizeAsc
      };
      Array.from(this.dom.sortSelect.options).forEach(opt => {
        if (sortMap[opt.value]) opt.textContent = sortMap[opt.value];
      });
    }

    // Traduzir opções de tipo
    if (this.dom.typeSelect) {
      const typeMap = {
        'all': dict.allTypes,
        'magnet': dict.typeMagnet,
        'direct': dict.typeDirect
      };
      Array.from(this.dom.typeSelect.options).forEach(opt => {
        if (typeMap[opt.value]) opt.textContent = typeMap[opt.value];
      });
    }

    // Traduzir primeiro item de gênero
    if (this.dom.genreSelect && this.dom.genreSelect.options[0]) {
      this.dom.genreSelect.options[0].textContent = dict.allGenres;
    }

    // Traduzir badge de ano
    if (this.dom.yearRangeDisplay) {
      this.dom.yearRangeDisplay.textContent = `${this.minYear} ${lang === 'en-US' ? 'to' : 'a'} ${this.maxYear}`;
    }

    // Traduzir Sidebar navigation items
    const navHome = document.querySelector('#nav-btn-home .nav-label');
    if (navHome) navHome.textContent = dict.navHome;
    const navCatalog = document.querySelector('#nav-btn-catalog .nav-label');
    if (navCatalog) navCatalog.textContent = dict.navCatalog;
    const navFav = document.querySelector('#btn-favorites .nav-label');
    if (navFav) navFav.textContent = dict.navFavorites;
    const navLib = document.querySelector('#nav-btn-library .nav-label');
    if (navLib) navLib.textContent = dict.navLibrary;
    const navDl = document.querySelector('#nav-btn-downloads .nav-label');
    if (navDl) navDl.textContent = dict.navDownloads;
    const navSet = document.querySelector('#nav-btn-settings .nav-label');
    if (navSet) navSet.textContent = dict.navSettings;
    const navSync = document.querySelector('#btn-sync .nav-label');
    if (navSync) navSync.textContent = dict.navSync;

    const navTitles = document.querySelectorAll('.nav-group-title');
    if (navTitles[0]) navTitles[0].textContent = dict.navGroupDiscover;
    if (navTitles[1]) navTitles[1].textContent = dict.navGroupCollection;
    if (navTitles[2]) navTitles[2].textContent = dict.navQuickConsoles;

    // Atualizar labels dos filtros
    const lblSource = document.querySelector('label[for="source-select"]');
    if (lblSource) lblSource.textContent = dict.filterSource;
    const lblPlat = document.querySelector('label[for="platform-select"]');
    if (lblPlat) lblPlat.textContent = dict.filterPlatform;
    const lblType = document.querySelector('label[for="type-select"]');
    if (lblType) lblType.textContent = dict.filterType;
    const lblSort = document.querySelector('label[for="sort-select"]');
    if (lblSort) lblSort.textContent = dict.filterSort;
    const lblGenre = document.querySelector('label[for="genre-select"]');
    if (lblGenre) lblGenre.textContent = dict.filterGenre;
    const lblYear = document.querySelector('label[for="year-min-range"]');
    if (lblYear) lblYear.textContent = dict.filterYear;
    const spanReset = document.querySelector('#btn-reset-filters span');
    if (spanReset) spanReset.textContent = dict.resetFilters;

    // Traduzir tooltips dos botões de visualização e sliders de ano
    if (this.dom.btnViewGrid) {
      this.dom.btnViewGrid.title = lang === 'en-US' ? 'Grid View with Covers' : 'Visualização em Grelha com Capas';
    }
    if (this.dom.btnViewList) {
      this.dom.btnViewList.title = lang === 'en-US' ? 'Compact List View' : 'Visualização em Lista Compacta';
    }
    if (this.dom.yearMinRange) {
      this.dom.yearMinRange.title = lang === 'en-US' ? 'Minimum year' : 'Ano mínimo';
    }
    if (this.dom.yearMaxRange) {
      this.dom.yearMaxRange.title = lang === 'en-US' ? 'Maximum year' : 'Ano máximo';
    }

    // Traduzir contador de jogos no rodapé da sidebar
    const totalCountEl = document.getElementById('total-games-count');
    if (totalCountEl) {
      const count = (this.allGames || []).length;
      totalCountEl.textContent = lang === 'en-US' 
        ? `${count.toLocaleString('en-US')} games available`
        : `${count.toLocaleString('pt-BR')} jogos disponíveis`;
    }

    // Atualizar seletores de plataforma ordenados e opções de género
    this.renderPlatformSelectors();
    if (this.dom.genreSelect) {
      const genreMap = {
        all: lang === 'en-US' ? 'All Genres' : 'Todos os Géneros',
        Action: lang === 'en-US' ? 'Action' : 'Ação',
        Adventure: lang === 'en-US' ? 'Adventure' : 'Aventura',
        Shooter: lang === 'en-US' ? 'Shooter / FPS' : 'Tiro / FPS',
        Racing: lang === 'en-US' ? 'Racing' : 'Corridas',
        Fighting: lang === 'en-US' ? 'Fighting' : 'Luta',
        Horror: lang === 'en-US' ? 'Horror' : 'Terror',
        Strategy: lang === 'en-US' ? 'Strategy' : 'Estratégia',
        Platformer: lang === 'en-US' ? 'Platformer' : 'Plataformas',
        Sports: lang === 'en-US' ? 'Sports' : 'Desporto',
        Simulation: lang === 'en-US' ? 'Simulation' : 'Simulação',
        Puzzle: 'Puzzle'
      };
      Array.from(this.dom.genreSelect.options).forEach(opt => {
        if (genreMap[opt.value]) opt.textContent = genreMap[opt.value];
      });
    }
    this.renderSidebarLibraryList?.();

    // Atualizar resumo e view atual
    if (this.dom.resultsSummary) {
      if (this.currentView === 'home') {
        const total = (this.allGames || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} games available` : `${total.toLocaleString('pt-BR')} jogos disponíveis`;
      } else if (this.currentView === 'library') {
        const total = (this.library || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} items in library` : `${total.toLocaleString('pt-BR')} itens na biblioteca`;
      } else if (this.currentView === 'downloads') {
        const total = (this.torrentTasks || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} downloads in queue` : `${total.toLocaleString('pt-BR')} downloads na fila`;
      }
    }

    if (this.currentView === 'home') {
      this.renderHomeView();
    } else if (this.currentView === 'catalog') {
      this.updateResultsSummary();
      this.render();
    } else if (this.currentView === 'library') {
      this.renderLibraryView();
    } else if (this.currentView === 'downloads') {
      this.renderDownloadsView();
    }
  }

GameLinkerApp.prototype.t = function(key, params = {}) {
    const dict = I18N_DICT[this.currentLang] || I18N_DICT['pt-BR'];
    let str = dict[key] || key;
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    }
    return str;
  }

GameLinkerApp.prototype.updateBatchBar = function() {
    const count = this.selectedGames.size;
    const isEn = this.currentLang === 'en-US';
    if (count > 0) {
      this.dom.batchCount.textContent = isEn
        ? `${count} ${count === 1 ? 'game selected' : 'games selected'}`
        : `${count} ${count === 1 ? 'jogo selecionado' : 'jogos selecionados'}`;
      this.dom.batchBar.classList.remove('hidden');
    } else {
      this.dom.batchBar.classList.add('hidden');
    }
  }

GameLinkerApp.prototype.processUploadedFile = function(file) {
    return this.processUploadedFiles(file ? [file] : []);
  }

GameLinkerApp.prototype.processUploadedFiles = async function(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) return;

    const isEn = this.currentLang === 'en-US';
    const jsonFiles = files.filter(f => f.name.toLowerCase().endsWith('.json'));
    if (jsonFiles.length === 0) {
      this.showToast(isEn ? 'Please select at least one .json file.' : 'Por favor, selecione pelo menos um ficheiro com extensão .json.', 'error');
      if (this.dom.fileInput) this.dom.fileInput.value = '';
      return;
    }

    const skippedCount = files.length - jsonFiles.length;
    const uploadFillEl = document.getElementById('upload-progress-fill');
    const cfgStatusWrap = document.getElementById('cfg-upload-status');
    const cfgStatusText = document.getElementById('cfg-upload-status-text');
    const cfgFillEl = document.getElementById('cfg-upload-progress-fill');

    const updateUploadProgressUI = (msg, pct = 0, show = true) => {
      const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
      [
        { wrap: this.dom.uploadStatus, text: this.dom.uploadStatusText, fill: uploadFillEl },
        { wrap: cfgStatusWrap, text: cfgStatusText, fill: cfgFillEl }
      ].forEach(slot => {
        if (!slot.wrap) return;
        if (show) {
          slot.wrap.classList.remove('hidden');
          if (slot.text) slot.text.textContent = msg;
          if (slot.fill) slot.fill.style.width = `${clampedPct}%`;
        } else {
          slot.wrap.classList.add('hidden');
        }
      });
    };

    updateUploadProgressUI(
      isEn ? `Preparing ${jsonFiles.length} JSON file(s)...` : `A preparar ${jsonFiles.length} ficheiro(s) JSON...`,
      5,
      true
    );

    const readFileAsText = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => resolve(ev.target.result);
      reader.onerror = () => reject(new Error(`Falha ao ler "${file.name}".`));
      reader.readAsText(file);
    });

    let importedCount = 0;
    let totalGamesImported = 0;
    const errors = [];

    try {
      for (let i = 0; i < jsonFiles.length; i++) {
        const file = jsonFiles[i];
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        const startPct = Math.max(8, Math.round((i / jsonFiles.length) * 100));
        updateUploadProgressUI(
          isEn
            ? `Importing ${i + 1}/${jsonFiles.length}: "${file.name}" (${sizeMb} MB)...`
            : `A importar ${i + 1}/${jsonFiles.length}: "${file.name}" (${sizeMb} MB)...`,
          startPct,
          true
        );
        try {
          const text = await readFileAsText(file);
          const sourceName = file.name.replace(/\.json$/i, '');
          const result = await this.handleImportJsonText(text, sourceName, { silent: jsonFiles.length > 1 });
          if (result && result.success) {
            importedCount++;
            totalGamesImported += Number(result.totalGames || 0);
          } else {
            errors.push(`${file.name}: ${(result && result.error) || 'Erro'}`);
          }
        } catch (err) {
          errors.push(`${file.name}: ${err.message}`);
        }
        updateUploadProgressUI(
          isEn
            ? `Processed ${i + 1}/${jsonFiles.length}: "${file.name}"`
            : `Processado ${i + 1}/${jsonFiles.length}: "${file.name}"`,
          Math.round(((i + 1) / jsonFiles.length) * 100),
          true
        );
      }

      if (jsonFiles.length > 1 && importedCount > 0) {
        await this.loadSourcesList();
        await this.loadData();
        this.renderSourcesListInModal?.();
        this.renderSourcesInSettings?.();
      } else if (importedCount > 0) {
        this.renderSourcesInSettings?.();
      }

      if (importedCount > 0) {
        updateUploadProgressUI(
          isEn
            ? `Finished! ${importedCount}/${jsonFiles.length} JSON file(s) imported.`
            : `Concluído! ${importedCount}/${jsonFiles.length} ficheiro(s) JSON importado(s).`,
          100,
          true
        );
      }

      if (jsonFiles.length > 1 || errors.length > 0 || skippedCount > 0) {
        if (importedCount > 0 && errors.length === 0) {
          this.showToast(
            isEn
              ? `Imported ${importedCount} JSON files (${totalGamesImported.toLocaleString()} entries)!`
              : `${importedCount} ficheiros JSON importados (${totalGamesImported.toLocaleString()} jogos)!`,
            'success'
          );
        } else if (importedCount > 0) {
          this.showToast(
            isEn
              ? `Imported ${importedCount}/${jsonFiles.length} JSON files. Failed: ${errors[0]}`
              : `Importados ${importedCount}/${jsonFiles.length} JSONs. Falhou: ${errors[0]}`,
            'warning'
          );
        } else if (errors.length > 0) {
          this.showToast(errors[0], 'error');
        }
      }
    } finally {
      setTimeout(() => updateUploadProgressUI('', 0, false), 1600);
      if (this.dom.fileInput) this.dom.fileInput.value = '';
    }
  }

// ==========================================================================
// Module: js/utils/dom.js
// ==========================================================================
/**
 * AZMEUS - DOM Utilities & String Sanitization
 */

GameLinkerApp.prototype.escapeHtml = function(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

GameLinkerApp.prototype.highlightText = function(text, query) {
    if (!text) return '';
    if (!query) return this.escapeHtml(text);
    const terms = query.trim().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return this.escapeHtml(text);

    const regex = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const raw = String(text);
    let out = '';
    let lastIdx = 0;
    let match;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out += this.escapeHtml(raw.slice(lastIdx, match.index));
      }
      out += `<span class="highlight-match">${this.escapeHtml(match[0])}</span>`;
      lastIdx = regex.lastIndex;
      if (match[0].length === 0) regex.lastIndex++;
    }
    if (lastIdx < raw.length) {
      out += this.escapeHtml(raw.slice(lastIdx));
    }
    return out;
  }

GameLinkerApp.prototype.normalizeText = function(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

GameLinkerApp.prototype.extractDomain = function(url) {
    if (!url) return '';
    if (url.startsWith('magnet:')) return 'Torrent Magnet';
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'Link Direto';
    }
  }

GameLinkerApp.prototype.extractFileName = function(url, title) {
    try {
      const cleanUrl = url.split('?')[0];
      const part = cleanUrl.split('/').pop();
      if (part && part.length > 3 && part.includes('.')) return decodeURIComponent(part);
    } catch {}
    const safeTitle = (title || 'game_download').replace(/[^a-zA-Z0-9_\-]/g, '_');
    return `${safeTitle}.zip`;
  }

GameLinkerApp.prototype.extractInfoHash = function(uri) {
    if (!uri) return '';
    const match = uri.match(/urn:btih:([a-fA-F0-9]{32,40})/i);
    return match ? match[1].toUpperCase() : '';
  }

GameLinkerApp.prototype.extractVersion = function(title) {
    if (!title) return '';
    const m = title.match(/\bv?(\d+(\.\d+)+)\b/i);
    return m ? m[0] : '';
  }

GameLinkerApp.prototype.extractForumUrl = function(html) {
    if (!html) return null;
    const match = html.match(/href=["']([^"']+)["']/i);
    return match ? match[1] : null;
  }

GameLinkerApp.prototype.extractTags = function(title) {
    const tags = [];
    if (!title) return tags;
    const bracketMatches = String(title).match(/\[(.*?)\]/g);
    if (bracketMatches) {
      bracketMatches.forEach(b => {
        const clean = b.replace(/[\[\]]/g, '').trim();
        clean.split(/[\/,]/).forEach(t => {
          const val = t.trim();
          if (val && val.length <= 15) tags.push(val);
        });
      });
    }
    return tags.slice(0, 6);
  }

GameLinkerApp.prototype.copyToClipboard = async function(text, successMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      this.showToast(successMessage || 'Copiado para a área de transferência!', 'success');
    } catch (err) {
      this.showToast('Erro ao copiar', 'error');
    }
  }

GameLinkerApp.prototype.downloadTextFile = function(content, fileName) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

// Shared Lucide-style SVG icon library (zero-emoji UI standard, stroke-width 1.75)
const AZ_ICON_PATHS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  library: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  gamepad: '<rect x="2" y="6" width="20" height="12" rx="3"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="11" r="1"/><circle cx="18" cy="13" r="1"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  hardDrive: '<line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  package: '<path d="M16.5 9.4l-9-5.19"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>'
};

window.azIcon = function(name, size = 14, extraClass = '') {
  const paths = AZ_ICON_PATHS[name] || AZ_ICON_PATHS.gamepad;
  const cls = extraClass ? ` class="az-svg-icon ${extraClass}"` : ' class="az-svg-icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
};

// ==========================================================================
// Module: js/utils/formatters.js
// ==========================================================================
/**
 * AZMEUS - Formatters & Time/Byte Calculators
 */

GameLinkerApp.prototype.parseSizeInBytes = function(sizeStr) {
    if (!sizeStr) return 0;
    const match = sizeStr.trim().match(/^([\d.,]+)\s*([A-Za-z]+)?$/);
    if (!match) return 0;
    const num = parseFloat(match[1].replace(',', ''));
    const unit = (match[2] || '').toUpperCase();
    const multipliers = {
      B: 1,
      KB: 1024,
      MB: 1024 * 1024,
      GB: 1024 * 1024 * 1024,
      TB: 1024 * 1024 * 1024 * 1024
    };
    return num * (multipliers[unit] || 1);
  }

GameLinkerApp.prototype.formatBytes = function(bytes) {
    if (!bytes || isNaN(bytes) || bytes <= 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1024) return (mb / 1024).toFixed(2) + ' GB';
    return mb.toFixed(1) + ' MB';
  }

GameLinkerApp.prototype.formatDate = function(dateStr) {
    if (!dateStr) return '-';
    try {
      let d;
      const str = String(dateStr).trim();
      if (/^\d{9,11}$/.test(str)) {
        d = new Date(Number(str) * 1000);
      } else if (/^\d{12,14}$/.test(str)) {
        d = new Date(Number(str));
      } else {
        d = new Date(str);
      }
      if (isNaN(d.getTime())) return dateStr;
      const locale = this.currentLang === 'en-US' ? 'en-US' : 'pt-BR';
      return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }

GameLinkerApp.prototype.formatPlaytime = function(seconds) {
    if (!seconds || seconds <= 0) return this.currentLang === 'en-US' ? 'Never played' : 'Nunca jogado';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins} min`;
  }

GameLinkerApp.prototype.formatEta = function(ms) {
    const isEn = this.currentLang === 'en-US';
    if (!ms || !isFinite(ms) || ms <= 0) return isEn ? 'Calculating...' : 'Calculando...';
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${isEn ? 'left' : 'restantes'}`;
    if (mins > 0) return `${mins}m ${secs}s ${isEn ? 'left' : 'restantes'}`;
    return `${secs}s ${isEn ? 'left' : 'restantes'}`;
  }

// ==========================================================================
// Module: js/utils/titles.js
// ==========================================================================
/**
 * AZMEUS - Game Title Canonicalization & Smart Deduplication
 */

GameLinkerApp.prototype.cleanGameTitle = function(title) {
  if (!title) return '';
  let cleaned = String(title);

  // 0. Normalização de aspas tipográficas e traços
  cleaned = cleaned.replace(/[\u2018\u2019\u201A\u201B`]/g, "'");
  cleaned = cleaned.replace(/[\u2013\u2014\u2015]/g, "-");

  // 1. Remove extensões de arquivo
  cleaned = cleaned.replace(/\.(iso|bin|cue|rar|zip|7z|nsp|nsz|xci|pkg|cso|chd|wbfs|rvz|torrent|nro|cia)$/i, '');

  // 2. Se palavras estão unidas por pontos ou underscores sem espaços (ex: Marvels.Spider-Man.Miles.Morales.MULTi22.REPACK-KaOs)
  if (!cleaned.includes(' ') && (cleaned.includes('.') || cleaned.includes('_'))) {
    cleaned = cleaned.replace(/[._]/g, ' ');
  }

  // 3. Remove colchetes inteiros [FitGirl Repack], [v1.0], [RUS text / EUR] ANTES de dividir por barra
  cleaned = cleaned.replace(/\[.*?\]/g, ' ');

  // 4. Divisão de títulos bilíngues russo / inglês (preferir o segmento latino)
  if (cleaned.includes(' / ')) {
    const parts = cleaned.split(/\s+\/\s+/).map(p => p.trim()).filter(Boolean);
    const latin = parts.filter(p => !/[\u0400-\u04FF]/u.test(p));
    cleaned = (latin.length > 0 ? latin[0] : parts[parts.length - 1]) || cleaned;
  }

  // 5. Remove parênteses com metadados, anos, etc.
  cleaned = cleaned.replace(/\(.*?\)/g, ' ');

  // 6. Corta após pipe | (ex: | RePack by xatab, | Лицензия)
  cleaned = cleaned.replace(/\|.*$/g, ' ');

  // 7. Corta após + com DLCs, patches ou updates (ex: + 2 DLCs, + Update 1.5, + All DLCs)
  cleaned = cleaned.replace(/\s*\+\s*.*$/g, ' ');

  // 8. Separa palavras unidas por traços (ex: REPACK-KaOs ou MULTi22-ElAmigos)
  cleaned = cleaned.replace(/(?<=[a-zA-Z0-9])-(?=[a-zA-Z0-9])/g, ' ');

  // 9. Remove tags comuns de download e tipo
  cleaned = cleaned.replace(/\b(free download|full game|direct play|portable|multiplayer|online-?fix|co-?op)\b/gi, ' ');

  // 10. Edições unificadas (Remastered, Remaster, Deluxe, GOTY, Definitive, etc.)
  cleaned = cleaned.replace(/\b(deluxe edition|digital deluxe|deluxe|ultimate edition|gold edition|premium edition|collector'?s? edition|special edition|limited edition|launch edition|day one edition|royal edition|legacy edition|legendary edition|enhanced edition|director'?s? cut|definitive edition|anniversary edition|game of the year edition|game of the year|goty edition|goty|complete edition|complete collection|prepare to die edition|standard edition|remastered edition|remastered|remaster|edition|bundle|collection|standard)\b/gi, ' ');

  // 11. Grupos de release, repackers e tags de scene
  cleaned = cleaned.replace(/\b(repack|rip|dodi|fitgirl|xatab|kaoskrew|kaos|tinyrepack|elamigos|codex|skidrow|reloaded|cpy|empress|goldberg|rune|tenoke|decepticon|fpkg|ampr|exfat|steamrip|rexagames|paradox|golden leon|freeboot|god|backport|unlocker)\b/gi, ' ');

  // 12. Regiões, línguas e identificadores de disco
  cleaned = cleaned.replace(/\b(portugu[eê]s|pt-br|usa|eur|jpn|rus|eng|update|dlc|steam|direct|crack|multi\d*|pal|ntsc|slus|sles)\b/gi, ' ');
  cleaned = cleaned.replace(/\b(france|germany|italy|spain|japan|korea|australia|brazil|russia|world|europe)\b/gi, ' ');

  // 13. Versões e números de build
  cleaned = cleaned.replace(/\b(?:build|update|patch|hotfix|version|v\.?)\s*#?\d+(\.\d+)*\b/gi, ' ');
  cleaned = cleaned.replace(/\b\d+(\.\d+){1,4}\b/g, ' ');

  // 14. Limpeza de caracteres cirílicos remanescentes
  cleaned = cleaned.replace(/[\u0400-\u04FF]+/gu, ' ');

  // 15. Limpeza de pontuação solta e caracteres repetidos
  cleaned = cleaned.replace(/[-+._\s]{2,}/g, ' ');
  cleaned = cleaned.replace(/^[\s:\-_—–.,'\"\\\/|+[\]()]+|[\s:\-_—–.,'\"\\\/|+[\]()]+$/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned || title;
};

GameLinkerApp.prototype.canonicalGameTitle = function(title) {
  return this.cleanGameTitle(title);
};

GameLinkerApp.prototype.canonicalGameKey = function(title) {
  const clean = this.cleanGameTitle(title);
  return clean.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’]s\b/g, 's')
    .replace(/\bmarvels\b/g, 'marvels')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

// ==========================================================================
// Module: js/services/api.js
// ==========================================================================
/**
 * AZMEUS - API Client & SteamGridDB Metadata Proxy Services
 */

GameLinkerApp.prototype.testApiKey = async function(overrideKey = null, targetResultEl = null) {
    const customKey = (overrideKey !== null ? overrideKey : (this.dom.steamgridApiKey?.value || '')).trim();
    const isEn = this.currentLang === 'en-US';
    const resultBox = targetResultEl || this.dom.apiTestResult;
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.innerHTML = `<span style="color: var(--accent-cyan);"><span class="spinner" style="width: 12px; height: 12px; border-width: 2px;"></span> ${
        customKey
          ? (isEn ? 'Testing custom key on SteamGridDB...' : 'Testando chave personalizada no SteamGridDB...')
          : (isEn ? 'Testing configured SteamGridDB key...' : 'Testando chave SteamGridDB configurada...')
      }</span>`;
    }

    try {
      const resp = await apiFetch('/api/config/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: customKey })
      });
      const data = await resp.json();
      if (resultBox) {
        if (resp.ok && data.success) {
          resultBox.innerHTML = `<span style="color: #10b981; font-weight: 600; display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('check', 13)} ${this.escapeHtml(data.message)}</span>`;
          this.showToast(data.usedDefault
            ? (isEn ? 'SteamGridDB: Connected using AZMEUS default key!' : 'SteamGridDB: Ligação OK com a chave padrão do AZMEUS!')
            : (isEn ? 'SteamGridDB: Connection successful!' : 'SteamGridDB: Conexão bem-sucedida!'), 'success');
        } else {
          resultBox.innerHTML = `<span style="color: #ef4444; font-weight: 600; display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('close', 13)} ${this.escapeHtml(data.message || 'Falha ao conectar.')}</span>`;
          this.showToast(isEn ? 'Error testing SteamGridDB connection.' : 'Erro ao testar chave no SteamGridDB.', 'error');
        }
      }
    } catch (e) {
      if (resultBox) {
        resultBox.innerHTML = `<span style="color: #ef4444;">Erro ao testar chave: ${this.escapeHtml(e.message)}</span>`;
      }
    }
  }

GameLinkerApp.prototype.syncRemoteData = async function() {
    const originalText = this.dom.btnSync.innerHTML;
    this.dom.btnSync.disabled = true;
    this.dom.btnSync.innerHTML = `<span class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></span> Sincronizando...`;

    try {
      const resp = await apiFetch('/api/refresh', { method: 'POST' });
      if (resp.ok) {
        const result = await resp.json();
        this.showToast(result.message || 'Sincronização concluída!', 'success');
        await this.loadSourcesList();
        await this.loadData();
      } else {
        throw new Error('Falha no servidor ao sincronizar.');
      }
    } catch (err) {
      console.error(err);
      this.showToast('Falha na sincronização.', 'error');
    } finally {
      this.dom.btnSync.disabled = false;
      this.dom.btnSync.innerHTML = originalText;
    }
  }

GameLinkerApp.prototype.loadCoverForElement = async function(title, imgEl, wrapEl) {
    if (!title || !imgEl) return;
    const clean = title.toLowerCase().trim();
    const cleanGame = this.cleanGameTitle(title).toLowerCase().trim();
    const placeholder = wrapEl.querySelector('.card-cover-placeholder');

    const applyCover = (url) => {
      imgEl.src = url;
      imgEl.onload = () => {
        imgEl.dataset.loaded = 'true';
        imgEl.classList.add('loaded');
        wrapEl.classList.add('has-cover');
        if (placeholder) {
          placeholder.style.display = 'none';
          placeholder.classList.add('hidden');
        }
        // Se for um card da biblioteca sem capa salva, persiste no library.json
        const instId = wrapEl.dataset.instId;
        if (instId && this.library) {
          const item = this.library.find(i => i.id === instId);
          if (item && !item.cover_url) {
            item.cover_url = url;
            this.saveInstallation(item);
          }
        }
      };
      imgEl.onerror = () => {
        delete imgEl.dataset.loaded;
        imgEl.classList.remove('loaded');
        wrapEl.classList.remove('has-cover');
        if (placeholder) {
          placeholder.style.display = 'flex';
          placeholder.classList.remove('hidden');
        }
      };
    };

    if (this.clientCoverCache.has(clean)) {
      applyCover(this.clientCoverCache.get(clean));
      return;
    }
    if (this.clientCoverCache.has(cleanGame)) {
      applyCover(this.clientCoverCache.get(cleanGame));
      return;
    }

    const setBoundedCache = (map, key, val, maxEntries = 2500) => {
      if (!map || !key || !val) return;
      if (map.size >= maxEntries && !map.has(key)) {
        const oldest = map.keys().next().value;
        if (oldest !== undefined) map.delete(oldest);
      }
      map.set(key, val);
    };

    const runCoverQueued = (fn) => {
      this._coverQueue = this._coverQueue || { active: 0, pending: [] };
      const q = this._coverQueue;
      return new Promise((resolve) => {
        const exec = async () => {
          q.active++;
          try { await fn(); } finally {
            q.active--;
            if (q.pending.length > 0) q.pending.shift()();
            resolve();
          }
        };
        if (q.active < 6) exec();
        else q.pending.push(exec);
      });
    };

    await runCoverQueued(async () => {
      try {
        const resp = await apiFetch(`/api/cover?title=${encodeURIComponent(title)}`);
        if (resp.ok) {
          const json = await resp.json();
          const coverUrl = json.url || json.coverUrl || (json.data && json.data.url);
          if (json.success && coverUrl) {
            setBoundedCache(this.clientCoverCache, clean, coverUrl);
            if (cleanGame && cleanGame !== clean) setBoundedCache(this.clientCoverCache, cleanGame, coverUrl);
            applyCover(coverUrl);
            return;
          }
        }
      } catch (e) {
        // Fallback nativo Rust se o servidor auxiliar estiver offline
      }

      if (window.__TAURI__ && window.__TAURI__.core) {
        try {
          const rustCover = await window.__TAURI__.core.invoke('fetch_game_cover', {
            title,
            apiKey: this.settings?.steamgridApiKey || null
          });
          if (rustCover) {
            setBoundedCache(this.clientCoverCache, clean, rustCover);
            if (cleanGame && cleanGame !== clean) setBoundedCache(this.clientCoverCache, cleanGame, rustCover);
            applyCover(rustCover);
          }
        } catch {}
      }
    });
  }

GameLinkerApp.prototype.preloadCoversCache = async function() {
    const populateMapFromCacheObj = (targetMap, cacheObj, maxEntries = 3000) => {
      if (!targetMap || !cacheObj) return;
      for (const [k, v] of Object.entries(cacheObj)) {
        if (targetMap.size >= maxEntries) break;
        const url = typeof v === 'string' ? v : (v && v.url ? v.url : '');
        if (!url) continue;
        const rawKey = k.toLowerCase().trim();
        if (rawKey) targetMap.set(rawKey, url);
        const cleanKey = this.cleanGameTitle ? this.cleanGameTitle(k).toLowerCase().trim() : rawKey;
        if (cleanKey && cleanKey !== rawKey) targetMap.set(cleanKey, url);
        const canonKey = this.canonicalGameTitle ? this.canonicalGameTitle(k).toLowerCase().trim() : cleanKey;
        if (canonKey && canonKey !== cleanKey && canonKey !== rawKey) targetMap.set(canonKey, url);
      }
    };

    try {
      const [rC, rH, rL] = await Promise.allSettled([
        apiFetch('/api/covers/cache'),
        apiFetch('/api/heroes/cache'),
        apiFetch('/api/logos/cache')
      ]);
      if (rC.status === 'fulfilled' && rC.value.ok) {
        const j = await rC.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientCoverCache, j.cache);
      }
      if (rH.status === 'fulfilled' && rH.value.ok) {
        const j = await rH.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientHeroCache, j.cache);
      }
      if (rL.status === 'fulfilled' && rL.value.ok) {
        const j = await rL.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientLogoCache, j.cache);
      }
      this.applyClientArtOverrides?.();
    } catch {}
  }

GameLinkerApp.prototype.setupCoverObserver = function() {
    if ('IntersectionObserver' in window) {
      this.coverObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const wrap = entry.target;
            const title = wrap.dataset.title;
            const img = wrap.querySelector('.card-cover-img');
            if (title && img && !img.dataset.loaded) {
              this.loadCoverForElement(title, img, wrap);
            }
            observer.unobserve(wrap);
          }
        });
      }, { rootMargin: '300px' });
    }
  }

// ==========================================================================
// Module: js/services/downloads.js
// ==========================================================================
/**
 * AZMEUS - Direct & Torrent Download Managers
 */

GameLinkerApp.prototype.startDownload = async function(game, downloadUrl, customDir = null) {
    if (!downloadUrl) return;
    await this.autoAddToLibrary(game, downloadUrl);
    const fileName = this.extractFileName(downloadUrl, game.title);
    const destDir = customDir || this.settings.downloadDir || '';
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';
    const bannerUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';
    const taskId = `dl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const task = {
      id: taskId,
      game_id: String(game.id || ''),
      title: game.title,
      cover_url: coverUrl,
      banner_url: bannerUrl,
      url: downloadUrl,
      destination_path: destDir,
      file_name: fileName,
      target_extract_dir: '',
      auto_extract: this.settings.autoExtract !== false,
      auto_add_to_library: true,
      max_download_kbps: Number(this.settings.maxDownloadKBps) || 0,
      downloaded_bytes: 0,
      total_bytes: 0,
      progress_percent: 0,
      speed_bytes_per_sec: 0,
      time_remaining: 0,
      status: 'downloading'
    };

    this.downloads.unshift(task);
    this.updateDownloadsBadge();
    this.showToast(`Download de "${game.title}" iniciado!`, 'info');

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('start_download', { task });
      } catch (err) {
        task.status = 'error';
        task.error_message = String(err);
        this.showToast(`Falha no download nativo: ${err}`, 'error');
      }
    } else {
      try {
        const resp = await apiFetch('/api/download/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: downloadUrl,
            fileName: fileName,
            destDir: destDir,
            taskId: taskId,
            title: game.title,
            platform: game.platform || 'pc',
            cover_url: coverUrl,
            banner_url: bannerUrl,
            game_id: String(game.id || '')
          })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || data.success === false) {
          throw new Error(data.error || `HTTP ${resp.status}`);
        }
      } catch (e) {
        task.status = 'error';
        task.error_message = String(e && e.message ? e.message : e);
        this.showToast(`Falha ao iniciar download: ${task.error_message}`, 'error');
        console.warn('[Direct Download Request Failed]', e);
      }
      this.startDirectDownloadPolling();
    }

    this.closeModal();
    this.switchView('downloads');
    this.renderDownloadsView();
  }

GameLinkerApp.prototype.startDirectDownloadPolling = function() {
    if (this.directDownloadPollTimer) clearTimeout(this.directDownloadPollTimer);
    const scheduleNext = () => {
      const hasActive = (this.downloads || []).some(d => d.status === 'downloading' || d.status === 'queued' || d.status === 'connecting' || d.status === 'paused');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const delay = (hasActive || isViewVisible) ? 1000 : (document.hidden ? 30000 : 20000);
      this.directDownloadPollTimer = setTimeout(async () => {
        if (!document.hidden || hasActive || isViewVisible) {
          await this.pollDirectDownloads();
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

GameLinkerApp.prototype.pollDirectDownloads = async function() {
    try {
      const resp = await apiFetch('/api/download/list');
      if (resp.ok) {
        const data = await resp.json();
        const serverList = data.downloads || [];
        let needsFullRender = false;

        serverList.forEach(st => {
          const local = this.downloads.find(d => d.id === st.id);
          if (local) {
            const prevStatus = local.status;
            const statusChanged = prevStatus !== st.status;
            local.downloaded_bytes = Number(st.downloaded_bytes) || 0;
            local.total_bytes = Number(st.total_bytes) || 0;
            local.progress_percent = Number(st.progress_percent) || 0;
            local.speed_bytes_per_sec = Number(st.speed_bytes_per_sec) || 0;
            local.time_remaining = Number(st.time_remaining) || 0;
            local.status = st.status || local.status;
            local.error_message = st.error_message || null;
            local.file_name = st.file_name || local.file_name;
            local.file_path = st.file_path || local.file_path;
            if (statusChanged) {
              needsFullRender = true;
              if (local.status === 'completed' && prevStatus !== 'completed') {
                this.handlePostDownloadCompleted(local);
              } else if (local.status === 'error' && prevStatus !== 'error') {
                const isEn = this.currentLang === 'en-US';
                const errMsg = local.error_message || (isEn ? 'File not found on source.' : 'Ficheiro não encontrado na fonte.');
                this.showToast(`${local.title || local.file_name || 'Download'}: ${errMsg}`, 'error');
              }
            }
          } else {
            this.downloads.unshift(st);
            if (st.status === 'error' && !st._errorToasted) {
              st._errorToasted = true;
              const isEn = this.currentLang === 'en-US';
              const errMsg = st.error_message || (isEn ? 'File not found on source.' : 'Ficheiro não encontrado na fonte.');
              this.showToast(`${st.title || st.file_name || 'Download'}: ${errMsg}`, 'error');
            }
            needsFullRender = true;
          }
        });

        this.updateDownloadsBadge();
        this.updateLiveNetworkMetrics?.(false);
        const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
        if (this.currentView === 'downloads' || isModalOpen) {
          if (needsFullRender) this.renderDownloadsView();
          else this.updateDirectDownloadsViewLive();
        }
      }
    } catch {
      // Ignora erro de polling
    }
  }

GameLinkerApp.prototype.updateDirectDownloadsViewLive = function() {
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView !== 'downloads' && !isModalOpen) return;
    const isEn = this.currentLang === 'en-US';

    (this.downloads || []).forEach(task => {
      const card = document.getElementById(`task-card-${task.id}`);
      if (!card) return;

      const totalKnown = task.total_bytes > 0;
      const progress = totalKnown ? Math.min(100, Math.round(task.progress_percent || 0)) : 0;
      const fill = card.querySelector('.download-progress-fill');
      if (fill) {
        fill.style.width = `${totalKnown ? progress : 100}%`;
        fill.classList.toggle('indeterminate', !totalKnown && task.status === 'downloading');
      }

      const pill = card.querySelector('.download-task-status-pill');
      if (pill) {
        if (task.status === 'paused') {
          pill.className = 'download-task-status-pill paused';
          pill.textContent = isEn ? 'Paused' : 'Pausado';
        } else if (task.status === 'completed') {
          pill.className = 'download-task-status-pill completed';
          pill.textContent = isEn ? 'Completed' : 'Concluído';
        } else if (task.status === 'error') {
          pill.className = 'download-task-status-pill error';
          pill.textContent = isEn ? 'Error' : 'Erro';
        } else {
          pill.className = 'download-task-status-pill downloading';
          pill.textContent = totalKnown
            ? `${isEn ? 'Downloading' : 'Baixando'} (${progress}%)`
            : `${isEn ? 'Downloading' : 'Baixando'} ${this.formatBytes(task.downloaded_bytes)}`;
        }
      }

      const meta = card.querySelector('.download-task-meta-row > div:first-child');
      if (meta && task.status !== 'completed') {
        const downloadedStr = this.formatBytes(task.downloaded_bytes);
        const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
        if (totalKnown) {
          const totalStr = this.formatBytes(task.total_bytes);
          const eta = this.formatEta(task.time_remaining);
          meta.textContent = `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedMB} MB/s • ${eta}`;
        } else {
          meta.textContent = `${downloadedStr} • ${speedMB} MB/s • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`;
        }
      }
    });
  }

GameLinkerApp.prototype.pauseDownload = async function(id) {
    const task = this.downloads.find(t => t.id === id);
    if (!task) return;
    task.status = 'paused';
    task.speed_bytes_per_sec = 0;
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('pause_download', { id });
      } catch (e) {
        console.warn('Tauri pause_download error:', e);
      }
    }
  }

GameLinkerApp.prototype.resumeDownload = async function(id) {
    const task = this.downloads.find(t => t.id === id);
    if (!task) return;
    task.status = 'downloading';
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('resume_download', { id });
      } catch (e) {
        console.warn('Tauri resume_download error:', e);
      }
    }
  }

GameLinkerApp.prototype.cancelDownload = async function(id, skipConfirm = true) {
    const isEn = this.currentLang === 'en-US';
    const task = this.downloads.find(t => t.id === id);
    if (!task) {
      try {
        await apiFetch('/api/download/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id })
        });
      } catch {}
      return;
    }

    task.status = 'cancelled';
    this.downloads = this.downloads.filter(t => t.id !== id);
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('cancel_download', { id });
      } catch (e) {
        console.warn('Tauri cancel_download error:', e);
      }
    }
    this.showToast(isEn ? `Download of "${task.title}" removed.` : `Download de "${task.title}" removido.`, 'info');
  }

GameLinkerApp.prototype.startTorrentPolling = function() {
    if (this.torrentPollTimer) clearTimeout(this.torrentPollTimer);
    const scheduleNext = () => {
      const hasActive = (this.torrentTasks || []).some(t => t.status === 'downloading' || t.status === 'seeding' || t.status === 'queued' || t.status === 'paused' || t.status === 'connecting');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const delay = (hasActive || isViewVisible) ? 1000 : (document.hidden ? 30000 : 20000);
      this.torrentPollTimer = setTimeout(async () => {
        if (!document.hidden || hasActive || isViewVisible) {
          await this.pollTorrents();
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

GameLinkerApp.prototype.pollTorrents = async function() {
    try {
      const resp = await apiFetch('/api/torrent/list');
      if (resp.ok) {
        const data = await resp.json();
        const now = Date.now();
        const cancelled = this._recentlyCancelledTorrents || new Map();
        const prevMap = new Map((this.torrentTasks || []).map(t => [t.infoHash || t.id, t.status]));
        const incoming = (data.torrents || []).filter(t => {
          const tsId = t.id ? cancelled.get(t.id) : 0;
          const tsHash = t.infoHash ? cancelled.get(t.infoHash) : 0;
          if ((tsId && now - tsId < 5000) || (tsHash && now - tsHash < 5000)) return false;
          return true;
        });

        let stateChanged = incoming.length !== (this.torrentTasks || []).length;
        incoming.forEach(t => {
          const prevStatus = prevMap.get(t.infoHash || t.id);
          if (prevStatus && prevStatus !== t.status) stateChanged = true;
          if ((t.status === 'completed' || t.status === 'seeding') && prevStatus === 'downloading') {
            this.handlePostDownloadCompleted(t);
          }
        });

        this.torrentTasks = incoming;
        this.updateDownloadsBadge();
        this.updateLiveNetworkMetrics?.(false);
        const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
        if (this.currentView === 'downloads' || isModalOpen) {
          if (stateChanged) this.renderDownloadsView();
          else this.updateDownloadsViewLive();
        }
      }
    } catch {
      // Ignora erro de rede periódico
    }
  }

GameLinkerApp.prototype.startTorrentDownload = async function(game, magnetUri, customDir = null) {
    if (!magnetUri) return;
    const isEn = this.currentLang === 'en-US';
    const tempId = `tor_${game.id}_${Date.now()}`;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';
    const bannerUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';

    // Mostrar imediatamente na lista de downloads enquanto procura peers e metadados
    if (!Array.isArray(this.torrentTasks)) this.torrentTasks = [];
    const optimisticTask = {
      id: tempId,
      title: game.title || 'Torrent',
      platform: game.platform || 'pc',
      cover_url: coverUrl,
      banner_url: bannerUrl,
      uri: magnetUri,
      infoHash: this.extractInfoHash(magnetUri) || '',
      status: 'connecting',
      progress: 0,
      downloadSpeed: 0,
      uploadSpeed: 0,
      downloaded: 0,
      total: 0,
      numPeers: 0,
      timeRemaining: 0
    };
    this.torrentTasks.unshift(optimisticTask);
    this.updateDownloadsBadge();
    this.closeModal();
    this.switchView('downloads');
    this.renderDownloadsView();

    try {
      await this.autoAddToLibrary(game, magnetUri);
      this.showToast(this.t('toastTorrentStarted'), 'info');
      const destDir = customDir || this.settings.downloadDir || '';
      const resp = await apiFetch('/api/torrent/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uri: magnetUri,
          title: game.title,
          platform: game.platform,
          destination_path: destDir,
          downloadDir: destDir,
          cover_url: coverUrl,
          banner_url: bannerUrl,
          id: tempId
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || (isEn ? 'Failed to start torrent' : 'Falha ao iniciar torrent'));
      }
      if (data.infoHash) optimisticTask.infoHash = data.infoHash;
      await this.pollTorrents();
    } catch (e) {
      this.showToast(`Erro ao iniciar download torrent: ${e.message}`, 'error');
    }
  }

GameLinkerApp.prototype.pauseTorrent = async function(hash) {
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'paused';
      task.downloadSpeed = 0;
    }
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao pausar torrent:', e);
    }
  }

GameLinkerApp.prototype.resumeTorrent = async function(hash) {
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'downloading';
    }
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao retomar torrent:', e);
    }
  }

GameLinkerApp.prototype.stopTorrentSeeding = async function(hash) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'completed';
      task.seeding = false;
      task.uploadSpeed = 0;
    }
    this.renderDownloadsView();
    this.updateDownloadsBadge();
    try {
      await apiFetch('/api/torrent/stop-seeding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      this.showToast(isEn ? 'Seeding stopped.' : 'Seeding interrompido com sucesso.', 'info');
    } catch (e) {
      console.warn('Erro ao parar seeding:', e);
    }
  }

GameLinkerApp.prototype.cancelTorrent = async function(hash, skipConfirm = true) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    const title = task ? task.title : 'Torrent';

    if (!this._recentlyCancelledTorrents) this._recentlyCancelledTorrents = new Map();
    const now = Date.now();
    if (hash) this._recentlyCancelledTorrents.set(hash, now);
    if (task?.id) this._recentlyCancelledTorrents.set(task.id, now);
    if (task?.infoHash) this._recentlyCancelledTorrents.set(task.infoHash, now);

    // Immediately remove from local state
    this.torrentTasks = (this.torrentTasks || []).filter(t => t.infoHash !== hash && t.id !== hash && (!task || (t.id !== task.id && t.infoHash !== task.infoHash)));
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView === 'downloads' || isModalOpen) this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash: task?.infoHash || hash, id: task?.id || hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao cancelar torrent:', e);
    }
    this.showToast(isEn ? `Torrent "${title}" removed.` : `Download torrent "${title}" removido.`, 'info');
  }

GameLinkerApp.prototype.updateDownloadsBadge = function() {
    const activeDirect = (this.downloads || []).filter(t => t.status === 'downloading').length;
    const activeTorrents = (this.torrentTasks || []).filter(t => t.status === 'downloading').length;
    const totalActive = activeDirect + activeTorrents;

    if (this.dom.downloadsBadge) {
      if (totalActive > 0) {
        this.dom.downloadsBadge.textContent = totalActive;
        this.dom.downloadsBadge.style.display = 'inline-flex';
        this.dom.downloadsBadge.classList.add('active-glow');
      } else {
        this.dom.downloadsBadge.textContent = '0';
        this.dom.downloadsBadge.style.display = 'none';
        this.dom.downloadsBadge.classList.remove('active-glow');
      }
    }

    const bpBadge = document.getElementById('bp-downloads-badge');
    if (bpBadge) {
      if (totalActive > 0) {
        bpBadge.textContent = totalActive;
        bpBadge.classList.remove('hidden');
      } else {
        bpBadge.textContent = '0';
        bpBadge.classList.add('hidden');
      }
    }
  }

GameLinkerApp.prototype.handlePostDownloadCompleted = async function(task) {
    if (!task || task._postHandled) return;
    task._postHandled = true;
    const isEn = this.currentLang === 'en-US';
    const filePath = task.file_path || (task.destination_path && task.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!filePath) return;

    const lower = filePath.toLowerCase();
    const isArchive = /\.(zip|rar|7z|tar|gz|tgz)$/i.test(lower);
    if (isArchive && task.auto_extract !== false) {
      this.showToast(isEn ? `Extracting "${task.title}"...` : `Extraindo "${task.title}"...`, 'info');
      await this.extractDownloadTask(task.id, filePath);
    } else {
      await this.inspectAndLinkDownload(task, filePath);
    }
  }

GameLinkerApp.prototype.extractDownloadTask = async function(taskId, explicitPath = null) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.downloads || []).find(t => t.id === taskId) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === taskId);
    const archivePath = explicitPath || task?.file_path || (task?.destination_path && task?.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!archivePath) {
      this.showToast(isEn ? 'Archive path not found.' : 'Caminho do arquivo não encontrado.', 'warning');
      return;
    }

    try {
      const resp = await apiFetch('/api/post-download/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archivePath })
      });
      const data = await resp.json();
      if (data.success) {
        if (task) task.extracted_dir = data.targetDir;
        this.showToast(isEn ? `Extracted to "${data.targetDir}"!` : `Extraído em "${data.targetDir}"!`, 'success');
        if (task) await this.inspectAndLinkDownload(task, data.targetDir, data.artifacts);
      } else {
        this.showToast(data.error || (isEn ? 'Extraction failed.' : 'Falha na extração.'), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'Extraction error: ' : 'Erro ao extrair: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.mountDownloadIso = async function(taskId, explicitPath = null) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.downloads || []).find(t => t.id === taskId) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === taskId);
    const isoPath = explicitPath || task?.file_path || (task?.destination_path && task?.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!isoPath) return;

    try {
      const resp = await apiFetch('/api/post-download/mount-iso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isoPath })
      });
      const data = await resp.json();
      if (data.success) {
        this.showToast(isEn ? `ISO mounted on ${data.driveLetter}!` : `ISO montada em ${data.driveLetter}!`, 'success');
        const installer = data.artifacts?.installers?.[0];
        if (installer) {
          const runSetup = await this.showConfirmModal({
            title: isEn ? 'Installer Found' : 'Instalador Encontrado',
            message: isEn ? `Installer found (${installer}). Run setup now?` : `Instalador encontrado (${installer}). Executar agora?`,
            confirmText: isEn ? 'Yes, run setup' : 'Sim, executar',
            cancelText: isEn ? 'No' : 'Não',
            iconName: 'hardDrive'
          });
          if (runSetup) {
            await apiFetch('/api/post-download/run-installer', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ installerPath: installer, silent: false })
            });
          } else if (data.driveRoot) {
            this.openFolder(data.driveRoot);
          }
        } else if (data.driveRoot) {
          this.openFolder(data.driveRoot);
        }
      } else {
        this.showToast(data.error || (isEn ? 'Failed to mount ISO.' : 'Erro ao montar ISO.'), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'ISO mount error: ' : 'Erro ao montar ISO: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.inspectAndLinkDownload = async function(task, targetPath, precomputedArtifacts = null) {
    if (!task) return;
    const isEn = this.currentLang === 'en-US';
    let artifacts = precomputedArtifacts;
    if (!artifacts && targetPath) {
      try {
        const res = await apiFetch('/api/post-download/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dirPath: targetPath })
        });
        const data = await res.json();
        if (data.success) artifacts = data.artifacts;
      } catch {}
    }
    if (!artifacts) return;

    const candidateExe = artifacts.executables?.[0] || artifacts.roms?.[0] || '';
    if (candidateExe) {
      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const existing = this.library.find(i =>
        (task.game_id && String(i.game_id) === String(task.game_id)) ||
        this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle
      );
      if (existing && (!existing.executable_path || existing.status === 'not_installed')) {
        existing.executable_path = candidateExe;
        existing.working_dir = candidateExe.substring(0, Math.max(candidateExe.lastIndexOf('\\'), candidateExe.lastIndexOf('/')));
        existing.status = 'ready';
        await this.saveInstallation(existing, true);
        this.updateLibraryBadge();
        this.showToast(isEn ? `"${task.title}" linked in Library and ready to play!` : `"${task.title}" vinculado na Biblioteca e pronto a jogar!`, 'success');
      }
    } else if (artifacts.installers?.length > 0) {
      const runInst = await this.showConfirmModal({
        title: isEn ? 'Run Game Installer' : 'Executar Instalador',
        message: isEn ? `Installer detected for "${task.title}". Run installer?` : `Instalador detetado para "${task.title}". Executar instalador?`,
        confirmText: isEn ? 'Yes, run' : 'Sim, executar',
        cancelText: isEn ? 'No' : 'Não',
        iconName: 'package'
      });
      if (runInst) {
        await apiFetch('/api/post-download/run-installer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ installerPath: artifacts.installers[0], silent: false })
        });
      }
    }
  }

// ==========================================================================
// Module: js/storage/storage.js
// ==========================================================================
/**
 * AZMEUS - Local Storage, Settings & Library Persistence
 */

GameLinkerApp.prototype.loadFavorites = function() {
    try {
      const stored = localStorage.getItem('gamelinker_favorites');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

GameLinkerApp.prototype.saveFavorites = function() {
    try {
      localStorage.setItem('gamelinker_favorites', JSON.stringify(Array.from(this.favorites)));
    } catch (e) {
      console.warn('Erro ao salvar favoritos', e);
    }
  }

GameLinkerApp.prototype.toggleFavorite = function(id) {
    let isNowFav = false;
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      this.showToast('Removido dos favoritos.');
      isNowFav = false;
    } else {
      this.favorites.add(id);
      this.showToast('Salvo nos favoritos! ⭐');
      isNowFav = true;
    }
    this.saveFavorites();
    this.updateFavoritesBadge();
    this.scheduleGoogleAccountPush?.();
    if (this.currentView === 'library') {
      this.renderLibraryView();
    } else if (this.currentView === 'home') {
      this.renderHomeView();
    } else if (this.currentView === 'downloads') {
      this.renderDownloadsView();
    } else {
      this.render();
    }
    return isNowFav;
  }

GameLinkerApp.prototype.updateFavoritesBadge = function() {
    if (this.dom.favoritesBadge) {
      this.dom.favoritesBadge.textContent = this.favorites.size;
    }
  }

GameLinkerApp.prototype.loadSettings = function() {
    const defaults = {
      downloadDir: '',
      closeOnLaunch: false,
      language: 'en-US',
      theme: 'azmeus-v2',
      emulators: { ps1: '', ps2: '', ps3: '', switch: '', snes: '' },
      emulatorArgs: { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' },
      maxDownloadKBps: 0,
      maxUploadKBps: 0,
      autoExtract: true,
      neverSeed: false,
      steamgridApiKey: ''
    };
    try {
      const stored = localStorage.getItem('gamelinker_settings');
      if (stored) return { ...defaults, ...JSON.parse(stored) };
    } catch {
      return defaults;
    }
    return defaults;
  }

GameLinkerApp.prototype.saveSettings = function(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem('gamelinker_settings', JSON.stringify(this.settings));
    } catch {}
  }

GameLinkerApp.prototype.loadConfig = async function() {
    try {
      const resp = await apiFetch('/api/config');
      if (resp.ok) {
        const json = await resp.json();
        if (this.dom.apiKeyMasked && json.maskedKey) {
          this.dom.apiKeyMasked.textContent = json.maskedKey;
        }
        if (this.dom.apiStatusBadge) {
          if (json.isCustom) {
            this.dom.apiStatusBadge.textContent = 'Custom Key Active';
            this.dom.apiStatusBadge.style.color = '#38bdf8';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(56, 189, 248, 0.4)';
          } else if (json.hasSteamgridKey) {
            this.dom.apiStatusBadge.textContent = 'Global Key Active & Protected';
            this.dom.apiStatusBadge.style.color = '#10b981';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(16, 185, 129, 0.4)';
          } else {
            this.dom.apiStatusBadge.textContent = 'Inactive (Steam Store Fallback)';
            this.dom.apiStatusBadge.style.color = '#94a3b8';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(148, 163, 184, 0.3)';
          }
        }
      }
    } catch {}
  }

GameLinkerApp.prototype.saveConfig = async function() {
    const key = (this.dom.steamgridApiKey?.value || '').trim();
    if (!key) {
      this.showToast('Digite uma nova chave para salvar ou clique em Restaurar Padrão.', 'info');
      return false;
    }
    try {
      const resp = await apiFetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steamgridApiKey: key })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        this.showToast(data.message || 'Configuração salva com sucesso!', 'success');
        if (this.dom.steamgridApiKey) this.dom.steamgridApiKey.value = '';
        await this.loadConfig();
        return true;
      } else {
        throw new Error(data.error || 'Erro ao salvar.');
      }
    } catch (e) {
      this.showToast('Erro ao salvar configuração: ' + e.message, 'error');
      return false;
    }
  }

GameLinkerApp.prototype.resetConfig = async function() {
    try {
      const resp = await apiFetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steamgridApiKey: '' })
      });
      const data = await resp.json();
      if (resp.ok) {
        this.showToast('Chave removida — usando fallback automático da Steam Store.', 'success');
        this.dom.steamgridApiKey.value = '';
        await this.loadConfig();
      }
    } catch {
      this.showToast('Erro ao restaurar chave padrão.', 'error');
    }
  }

GameLinkerApp.prototype.loadSourcesList = async function() {
    try {
      const resp = await apiFetch('/api/sources');
      if (resp.ok) {
        const json = await resp.json();
        this.sources = Array.isArray(json) ? json : (json.sources || []);
      } else {
        throw new Error('Falha HTTP ao carregar fontes');
      }
    } catch {
      if (window.RT_GAMES_DATA && window.RT_GAMES_DATA.sources) {
        this.sources = window.RT_GAMES_DATA.sources;
      } else {
        this.sources = [];
      }
    }
    this.updateSourcesUI();
    this.renderRecommendedSources();
    this.renderSourcesListInModal();
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.updateSourcesUI = function() {
    const isEn = this.currentLang === 'en-US';
    const activeCount = this.sources.filter(s => s.enabled).length;
    if (this.dom.sourcesBadge) this.dom.sourcesBadge.textContent = activeCount;
    if (this.dom.sourcesCountLabel) {
      this.dom.sourcesCountLabel.textContent = `${activeCount} ${isEn ? `of ${this.sources.length} active` : `de ${this.sources.length} ativas`}`;
    }

    let optionsHtml = `<option value="all">${isEn ? `All Sources (${activeCount} active)` : `Todas as Fontes (${activeCount} ativas)`}</option>`;
    this.sources.forEach(src => {
      if (src.enabled) {
        const count = src.gameCount || src.itemCount || 0;
        optionsHtml += `<option value="${this.escapeHtml(src.id)}">${this.escapeHtml(src.name)} (${count.toLocaleString(isEn ? 'en-US' : 'pt-BR')})</option>`;
      }
    });
    this.dom.sourceSelect.innerHTML = optionsHtml;
    this.dom.sourceSelect.value = this.currentSource;
  }

GameLinkerApp.prototype.loadLibrary = async function() {
    let tauriItems = [];
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        tauriItems = (await window.__TAURI__.core.invoke('get_library')) || [];
      } catch (e) {
        console.warn('Tauri get_library fallback:', e);
      }
    }

    let serverItems = [];
    try {
      const res = await apiFetch('/api/library');
      if (res.ok) {
        serverItems = (await res.json()) || [];
      }
    } catch {}

    let localItems = [];
    let prevStored = null;
    try {
      prevStored = localStorage.getItem('gamelinker_local_library');
      localItems = prevStored ? JSON.parse(prevStored) : [];
    } catch {}

    const merged = [...tauriItems];
    const byId = new Map();
    const byTitle = new Map();
    for (const m of merged) {
      if (!m) continue;
      if (m.id) byId.set(m.id, m);
      if (m.title) byTitle.set(m.title.toLowerCase().trim(), m);
    }

    for (const item of [...serverItems, ...localItems]) {
      if (!item || !item.title) continue;
      const tKey = item.title.toLowerCase().trim();
      const existing = (item.id && byId.get(item.id)) || byTitle.get(tKey);
      if (!existing) {
        merged.push(item);
        if (item.id) byId.set(item.id, item);
        byTitle.set(tKey, item);
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('save_installation', { installation: item });
          } catch {}
        }
      } else {
        if (!existing.cover_url && item.cover_url) existing.cover_url = item.cover_url;
        if (!existing.banner_url && item.banner_url) existing.banner_url = item.banner_url;
        if (!existing.logo_url && item.logo_url) existing.logo_url = item.logo_url;
      }
    }

    this.library = merged;
    this.applyClientArtOverrides?.();
    this.rebuildLibraryIndex();
    try {
      const nextSerialized = JSON.stringify(this.library);
      if (nextSerialized !== prevStored) {
        localStorage.setItem('gamelinker_local_library', nextSerialized);
      }
    } catch {}
    this.updateLibraryBadge();
    this.renderSidebarLibraryList?.();
    if (this.currentView === 'library') this.renderLibraryView();
  }

GameLinkerApp.prototype.rebuildLibraryIndex = function() {
    this._libById = new Map();
    this._libByCleanTitle = new Map();
    this._libByCanonTitle = new Map();
    this._libCleanEntries = [];
    if (!Array.isArray(this.library)) return;
    for (const item of this.library) {
      if (!item) continue;
      if (item.id !== undefined && item.id !== null) this._libById.set(String(item.id), item);
      if (item.game_id !== undefined && item.game_id !== null) this._libById.set(String(item.game_id), item);
      const cleanItem = this.cleanGameTitle(item.title || '').toLowerCase().trim();
      if (cleanItem) {
        if (!this._libByCleanTitle.has(cleanItem)) this._libByCleanTitle.set(cleanItem, item);
        this._libCleanEntries.push({ clean: cleanItem, item });
      }
      const canonItem = this.canonicalGameKey ? this.canonicalGameKey(item.title || '') : cleanItem;
      if (canonItem && !this._libByCanonTitle.has(canonItem)) {
        this._libByCanonTitle.set(canonItem, item);
      }
    }
  }

GameLinkerApp.prototype.saveInstallation = async function(installation, options = {}) {
    if (!installation) return null;
    const { silent = false } = options;
    if (!installation.added_at) {
      installation.added_at = installation.installed_at || new Date().toISOString();
    }
    const isEn = this.currentLang === 'en-US';

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        const saved = await window.__TAURI__.core.invoke('save_installation', { installation });
        if (!silent) {
          this.showToast(isEn ? `"${installation.title}" saved to library!` : `"${installation.title}" salvo na biblioteca!`, 'success');
          await this.loadLibrary();
        } else {
          this.rebuildLibraryIndex();
        }
        return saved;
      } catch (e) {
        if (!silent) this.showToast((isEn ? 'Error saving in Tauri: ' : 'Erro ao salvar no Tauri: ') + e, 'error');
        return null;
      }
    }

    // Fallback LocalStorage & Server Sync
    const idx = this.library.findIndex(i => i.id === installation.id);
    if (idx >= 0) this.library[idx] = installation;
    else this.library.push(installation);
    localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
    try {
      apiFetch('/api/library/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installation })
      }).catch(() => {});
    } catch {}
    if (!silent) {
      this.updateLibraryBadge();
      this.renderSidebarLibraryList?.();
      if (this.currentView === 'library') this.renderLibraryView();
      this.showToast(isEn ? `"${installation.title}" saved to library!` : `"${installation.title}" salvo na biblioteca!`, 'success');
    } else {
      this.renderSidebarLibraryList?.();
    }
    return installation;
  }

GameLinkerApp.prototype.handleDeleteInstalled = async function(id) {
    const isEn = this.currentLang === 'en-US';
    if (String(id).startsWith('fav_')) {
      const rawGameId = String(id).slice(4);
      const gameObj = this.getGameById(rawGameId);
      const label = gameObj ? gameObj.title : rawGameId;
      const okFav = await this.showConfirmModal({
        title: isEn ? 'Remove Favorite' : 'Remover Favorito',
        message: isEn ? `Remove "${label}" from favorites?` : `Remover "${label}" dos favoritos?`,
        confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
        cancelText: isEn ? 'No' : 'Não',
        danger: true,
        icon: '⭐'
      });
      if (!okFav) return;
      this.favorites.delete(rawGameId);
      this.favorites.delete(id);
      this.saveFavorites();
      this.updateFavoritesBadge();
      if (this.currentView === 'library') this.renderLibraryView();
      this.showToast(isEn ? `"${label}" removed from favorites.` : `"${label}" removido dos favoritos.`);
      return;
    }
    const item = this.library.find(i => i.id === id);
    if (!item) return;
    const okLib = await this.showConfirmModal({
      title: isEn ? 'Remove from Library' : 'Remover da Biblioteca',
      message: isEn ? `Remove "${item.title}" from your library?` : `Deseja remover "${item.title}" da sua biblioteca?`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!okLib) return;

    this.library = this.library.filter(i => i.id !== id && i.game_id !== id);
    try {
      localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('delete_installation', { id });
      } catch (e) {
        console.warn('Tauri delete error:', e);
      }
    }

    try {
      await apiFetch('/api/library/' + encodeURIComponent(id), { method: 'DELETE' });
    } catch (e) {
      console.warn('Server delete error:', e);
    }

    this.updateLibraryBadge();
    this.rebuildLibraryIndex();
    this.scheduleGoogleAccountPush?.();
    if (this.currentView === 'library') this.renderLibraryView();
    this.showToast(isEn ? `"${item.title}" removed from library.` : `"${item.title}" removido da biblioteca.`);
  }

GameLinkerApp.prototype.getGameInLibrary = function(game) {
    if (!game || !this.library || this.library.length === 0) return null;
    if (!this._libById || !this._libByCleanTitle || !this._libByCanonTitle) this.rebuildLibraryIndex();

    const strId = game.id !== undefined && game.id !== null ? String(game.id) : '';
    if (strId && this._libById.has(strId)) return this._libById.get(strId);

    const cleanGame = game._cleanLower || (game._cleanLower = this.cleanGameTitle(game.title || '').toLowerCase().trim());
    if (cleanGame && this._libByCleanTitle.has(cleanGame)) return this._libByCleanTitle.get(cleanGame);

    const canonGame = game._canonKey !== undefined
      ? game._canonKey
      : (game._canonKey = this.canonicalGameKey ? this.canonicalGameKey(game.title || '') : cleanGame);
    if (canonGame && this._libByCanonTitle.has(canonGame)) {
      return this._libByCanonTitle.get(canonGame);
    }
    return null;
  }

GameLinkerApp.prototype.isGameInstalled = function(game) {
    const item = this.getGameInLibrary(game);
    if (!item) return null;
    if (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed' || item.status === 'missing_executable') {
      return null;
    }
    return item;
  }

GameLinkerApp.prototype.autoAddToLibrary = async function(game, downloadUri = '') {
    if (!game) return;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const existing = this.library.find(i => 
      String(i.game_id) === String(game.id) || 
      (i.title && this.cleanGameTitle(i.title).toLowerCase().trim() === cleanTitle)
    );
    if (existing) return;

    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || '';
    const heroUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';
    const uris = game.uris && game.uris.length > 0 ? game.uris : (downloadUri ? [downloadUri] : []);

    const inst = {
      id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      game_id: String(game.id),
      title: game.title,
      platform: game.platform || 'pc',
      executable_path: '',
      working_dir: '',
      launch_arguments: '',
      cover_url: coverUrl,
      banner_url: heroUrl,
      added_at: new Date().toISOString(),
      total_play_time_seconds: 0,
      last_played_at: null,
      status: 'not_installed',
      uris: uris,
      file_size: game.fileSize || ''
    };

    await this.saveInstallation(inst);
    this.updateLibraryBadge();

    // Buscar cover e hero em segundo plano se faltar
    if (!coverUrl || !heroUrl) {
      apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(async res => {
          let updated = false;
          if (res.success) {
            const fetchedCover = res.coverUrl || res.url;
            if (fetchedCover && !inst.cover_url) {
              inst.cover_url = fetchedCover;
              this.clientCoverCache.set(cleanTitle, fetchedCover);
              updated = true;
            }
            if (res.heroUrl && !inst.banner_url) {
              inst.banner_url = res.heroUrl;
              if (this.clientHeroCache) this.clientHeroCache.set(cleanTitle, res.heroUrl);
              updated = true;
            }
            if (updated) await this.saveInstallation(inst);
          }
        })
        .catch(() => {});
    }
  }

GameLinkerApp.prototype.exportBackup = async function() {
    const isEn = this.currentLang === 'en-US';
    const defaultName = `AZMEUS-Backup-${new Date().toISOString().split('T')[0]}.json`;
    const backupData = {
      app: 'AZMEUS',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      settings: this.settings,
      sources: this.sources,
      library: this.library,
      favorites: Array.from(this.favorites)
    };
    const jsonStr = JSON.stringify(backupData, null, 2);

    try {
      const dialogTitle = isEn ? 'Choose where to save AZMEUS Full Backup' : 'Escolher onde guardar o Backup Completo do AZMEUS';
      const pickRes = await apiFetch(`/api/dialog/save-file?defaultName=${encodeURIComponent(defaultName)}&title=${encodeURIComponent(dialogTitle)}`);
      if (pickRes.ok) {
        const pickData = await pickRes.json();
        if (pickData.canceled) {
          this.showToast(isEn ? 'Backup export canceled.' : 'Exportação de backup cancelada.', 'info');
          return;
        }
        if (pickData.path) {
          const saveRes = await apiFetch('/api/backup/export-to-path', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath: pickData.path, content: jsonStr })
          });
          const saveData = await saveRes.json();
          if (!saveRes.ok || !saveData.success) {
            throw new Error(saveData.error || 'Falha ao guardar ficheiro de backup.');
          }
          const savedPath = saveData.path || pickData.path;
          const statusEl = document.getElementById('backup-status-text');
          if (statusEl) {
            statusEl.textContent = isEn ? `Last backup saved to: ${savedPath}` : `Último backup guardado em: ${savedPath}`;
          }
          this.showToast(
            isEn ? `Backup saved to: ${savedPath}` : `Backup guardado em: ${savedPath}`,
            'success'
          );
          return;
        }
      }
    } catch (err) {
      console.warn('[Backup SaveDialog Fallback]', err.message);
    }

    // Fallback para download no navegador caso o diálogo nativo não esteja disponível
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(
      isEn ? `Backup exported as "${defaultName}" (Downloads folder)` : `Backup exportado como "${defaultName}" (pasta Transferências/Downloads)`,
      'success'
    );
  }

GameLinkerApp.prototype.importBackup = async function(file) {
    if (!file) return;
    const isEn = this.currentLang === 'en-US';
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || (data.app !== 'AZMEUS' && data.app !== 'GameLinker')) {
        const warnMsg = isEn 
          ? 'This file does not appear to be a standard AZMEUS backup. Do you want to continue anyway?' 
          : 'Este arquivo não parece ser um backup padrão do AZMEUS. Deseja continuar mesmo assim?';
        const okWarn = await this.showConfirmModal({
          title: isEn ? 'Unrecognized Backup Format' : 'Formato de Backup Não Reconhecido',
          message: warnMsg,
          confirmText: isEn ? 'Yes, continue' : 'Sim, continuar',
          cancelText: isEn ? 'No, cancel' : 'Não, cancelar',
          danger: true,
          iconName: 'alert'
        });
        if (!okWarn) return;
      }
      if (data.settings) this.saveSettings(data.settings);
      if (Array.isArray(data.library)) {
        this.library = data.library;
        localStorage.setItem('azmeus_local_library', JSON.stringify(this.library));
        localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
        this.updateLibraryBadge();
      }
      if (Array.isArray(data.favorites)) {
        this.favorites = new Set(data.favorites);
        this.saveFavorites();
        this.updateFavoritesBadge();
      }
      this.showToast(isEn ? 'Backup restored successfully!' : 'Backup restaurado com sucesso!', 'success');
      if (this.currentView === 'library') this.renderLibraryView();
      else this.render();
    } catch (err) {
      this.showToast((isEn ? 'Error importing backup: ' : 'Erro ao importar arquivo de backup: ') + err.message, 'error');
    }
  }

// ==========================================================================
// Module: js/components/toast.js
// ==========================================================================
/**
 * AZMEUS - Toast Notifications & UI Status Messages
 */

GameLinkerApp.prototype.showToast = function(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconName = type === 'success' ? 'check' : (type === 'error' || type === 'warning' ? 'alert' : 'zap');
    toast.innerHTML = `<span style="display:inline-flex; align-items:center;">${azIcon(iconName, 14)}</span> <span>${this.escapeHtml(message)}</span>`;
    this.dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }

GameLinkerApp.prototype.showStatus = function(message, type = 'info') {
    this.dom.statusMessage.textContent = message;
    this.dom.statusBar.className = `status-bar ${type}`;
    this.dom.statusBar.classList.remove('hidden');
  }

GameLinkerApp.prototype.showConfirmModal = function(options = {}) {
    const isEn = this.currentLang === 'en-US';
    const opts = typeof options === 'string' ? { message: options } : (options || {});
    const modal = document.getElementById('azmeus-confirm-modal');
    if (!modal) {
      return Promise.resolve(true);
    }

    const dialog = document.getElementById('azmeus-confirm-dialog');
    const iconEl = document.getElementById('azmeus-confirm-icon');
    const titleEl = document.getElementById('azmeus-confirm-title');
    const msgEl = document.getElementById('azmeus-confirm-message');
    const okBtn = document.getElementById('azmeus-confirm-ok');
    const cancelBtn = document.getElementById('azmeus-confirm-cancel');
    const closeBtn = document.getElementById('azmeus-confirm-close');

    if (dialog) dialog.classList.toggle('is-danger', !!opts.danger);
    if (iconEl) iconEl.innerHTML = opts.danger ? azIcon('alert', 22) : azIcon(opts.iconName || 'shield', 22);
    if (titleEl) titleEl.textContent = opts.title || (isEn ? 'Confirm Action' : 'Confirmar Ação');
    if (msgEl) msgEl.textContent = opts.message || '';
    if (okBtn) {
      okBtn.textContent = opts.confirmText || (isEn ? 'Yes' : 'Sim');
      okBtn.className = opts.danger ? 'btn btn-danger' : 'btn btn-primary btn-glow';
    }
    if (cancelBtn) cancelBtn.textContent = opts.cancelText || (isEn ? 'No' : 'Não');

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');

    return new Promise((resolve) => {
      let settled = false;
      const cleanup = (result) => {
        if (settled) return;
        settled = true;
        modal.classList.add('hidden');
        modal.classList.remove('in-bigpicture');
        window.removeEventListener('keydown', onKeyDown, true);
        resolve(result);
      };

      const onKeyDown = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cleanup(false);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          cleanup(true);
        }
      };

      window.addEventListener('keydown', onKeyDown, true);
      if (okBtn) okBtn.onclick = () => cleanup(true);
      if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
      if (closeBtn) closeBtn.onclick = () => cleanup(false);
      modal.onclick = (e) => {
        if (e.target === modal) cleanup(false);
      };
      setTimeout(() => { (opts.danger ? cancelBtn : okBtn)?.focus(); }, 20);
    });
  }

// ==========================================================================
// Module: js/components/gamepad.js
// ==========================================================================
/**
 * AZMEUS - Gamepad Controller & Spatial Navigation Engine
 */

GameLinkerApp.prototype.initGamepadNavigation = function() {
    this.gamepadConnected = false;
    this.gamepadFocusIndex = -1;
    this._lastGamepadAction = 0;

    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      const indicator = document.getElementById('gamepad-status-indicator');
      const nameEl = document.getElementById('gamepad-device-name');
      const bpIndicator = document.getElementById('bp-gamepad-pill');
      const bpStatusText = document.getElementById('bp-controller-status-text');

      if (indicator) indicator.classList.remove('hidden');
      if (nameEl) nameEl.textContent = (e.gamepad.id || 'Gamepad').slice(0, 16);
      if (bpIndicator) bpIndicator.classList.remove('hidden');
      if (bpStatusText) bpStatusText.textContent = (e.gamepad.id || 'Controller').slice(0, 18);

      this.showToast(`Controller connected: ${e.gamepad.id.slice(0, 20)}...`, 'success');
      this.startGamepadLoop();
    });

    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadConnected = false;
      const indicator = document.getElementById('gamepad-status-indicator');
      const bpIndicator = document.getElementById('bp-gamepad-pill');
      if (indicator) indicator.classList.add('hidden');
      if (bpIndicator) bpIndicator.classList.add('hidden');
      document.querySelectorAll('.gamepad-focused').forEach(el => el.classList.remove('gamepad-focused'));
    });
  }

GameLinkerApp.prototype.startGamepadLoop = function() {
    if (this._gamepadLoopActive) return;
    this._gamepadLoopActive = true;

    const loop = () => {
      if (!this.gamepadConnected) {
        this._gamepadLoopActive = false;
        return;
      }

      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0] || gamepads[1];
      const now = Date.now();

      if (gp && now - this._lastGamepadAction > 180) {
        const dUp = gp.buttons[12]?.pressed || gp.axes[1] < -0.5;
        const dDown = gp.buttons[13]?.pressed || gp.axes[1] > 0.5;
        const dLeft = gp.buttons[14]?.pressed || gp.axes[0] < -0.5;
        const dRight = gp.buttons[15]?.pressed || gp.axes[0] > 0.5;

        const btnA = gp.buttons[0]?.pressed; // Confirm / Play
        const btnB = gp.buttons[1]?.pressed; // Back / Close modal
        const btnX = gp.buttons[2]?.pressed; // Favorite
        const btnY = gp.buttons[3]?.pressed; // Search or Details
        const btnLB = gp.buttons[4]?.pressed; // Prev Tab
        const btnRB = gp.buttons[5]?.pressed; // Next Tab

        // Short-circuit idle frames BEFORE querying DOM / getBoundingClientRect()
        const hasInput = dUp || dDown || dLeft || dRight || btnA || btnB || btnX || btnY || btnLB || btnRB;
        if (hasInput) {
        // SE O MODO BIG PICTURE ESTIVER ATIVO:
        if (this.bigPictureActive) {
          // 1. Navegação no Teclado Virtual (OSK):
          if (this.oskActive) {
            if (dUp) {
              this._lastGamepadAction = now;
              this.navigateOSK('up');
            } else if (dDown) {
              this._lastGamepadAction = now;
              this.navigateOSK('down');
            } else if (dLeft) {
              this._lastGamepadAction = now;
              this.navigateOSK('left');
            } else if (dRight) {
              this._lastGamepadAction = now;
              this.navigateOSK('right');
            } else if (btnA) {
              this._lastGamepadAction = now + 150;
              this.pressCurrentOSKKey();
            } else if (btnX) {
              this._lastGamepadAction = now + 150;
              this.handleOSKKeyInput('backspace');
            } else if (btnY) {
              this._lastGamepadAction = now + 150;
              this.handleOSKKeyInput('space');
            } else if (btnB) {
              this._lastGamepadAction = now + 150;
              this.closeOSK();
            }
            requestAnimationFrame(loop);
            return;
          }

          // 2. Navegação dentro de Páginas / Modais abertos no Big Picture:
          if (this.isAnyModalOpenInBigPicture && this.isAnyModalOpenInBigPicture()) {
            const activeModal = document.querySelector('.modal-backdrop.in-bigpicture:not(.hidden), #sources-modal:not(.hidden), #recomp-setup-modal:not(.hidden), #cloudflare-challenge-modal:not(.hidden), #add-game-modal:not(.hidden), #scan-games-modal:not(.hidden)');
            if (activeModal) {
              const focusables = Array.from(activeModal.querySelectorAll(
                '.btn-back, .btn, .tab-btn, .profile-tab-btn, .platform-tab, .btn-multi-dropdown, .modal-platform-group-header, .game-ach-filter-pill, .profile-ach-game-pill, .source-switch-toggle input, button:not([disabled]), .form-input, .custom-select, input[type="checkbox"], [tabindex="0"]'
              )).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && !el.closest('.hidden');
              });

              if (focusables.length > 0) {
                if (dDown || dRight) {
                  this._lastGamepadAction = now;
                  this.modalFocusIndex = ((this.modalFocusIndex || 0) + 1) % focusables.length;
                  this.setGamepadFocus(focusables[this.modalFocusIndex]);
                } else if (dUp || dLeft) {
                  this._lastGamepadAction = now;
                  this.modalFocusIndex = ((this.modalFocusIndex || 0) - 1 + focusables.length) % focusables.length;
                  this.setGamepadFocus(focusables[this.modalFocusIndex]);
                } else if (btnA) {
                  this._lastGamepadAction = now + 150;
                  const target = focusables[this.modalFocusIndex];
                  if (target) {
                    if (target.tagName === 'SELECT' && target.options?.length) {
                      target.selectedIndex = (target.selectedIndex + 1) % target.options.length;
                      target.dispatchEvent(new Event('change', { bubbles: true }));
                    } else {
                      target.click();
                    }
                  }
                }
              }

              if (btnB) {
                this._lastGamepadAction = now + 150;
                this.closeAllBigPictureModals();
              } else if (btnLB || btnRB) {
                this._lastGamepadAction = now + 200;
                const tabs = Array.from(activeModal.querySelectorAll('.tab-btn, .profile-tab-btn, .platform-tab')).filter(t => !t.closest('.hidden'));
                if (tabs.length > 0) {
                  const activeIdx = tabs.findIndex(t => t.classList.contains('active'));
                  const nextIdx = btnRB ? (activeIdx + 1) % tabs.length : (activeIdx - 1 + tabs.length) % tabs.length;
                  tabs[nextIdx].click();
                  this.setGamepadFocus(tabs[nextIdx]);
                }
              }

              requestAnimationFrame(loop);
              return;
            }
          }

          // 3. Navegação completa por todas as zonas do Big Picture (Topbar, Categorias, Filtros, Prateleiras/Carrossel, Ações):
          if (dUp) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('up');
          } else if (dDown) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('down');
          } else if (dLeft) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('left');
          } else if (dRight) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('right');
          } else if (btnA) {
            this._lastGamepadAction = now + 150;
            this.activateBigPictureFocusedElement();
          } else if (btnB) {
            this._lastGamepadAction = now + 150;
            this.backBigPictureZone();
          } else if (btnX) {
            this._lastGamepadAction = now + 150;
            this.toggleFavoriteBigPictureFocusedGame();
          } else if (btnY) {
            this._lastGamepadAction = now + 150;
            this.openOSK();
          } else if (btnLB || btnRB) {
            this._lastGamepadAction = now + 200;
            const cats = Array.from(document.querySelectorAll('.bp-cat-btn')).map(b => b.dataset.cat).filter(Boolean);
            if (cats.length > 0) {
              const curIdx = Math.max(0, cats.indexOf(this.bigPictureCategory));
              const nextIdx = btnRB ? (curIdx + 1) % cats.length : (curIdx - 1 + cats.length) % cats.length;
              const targetBtn = document.querySelector(`.bp-cat-btn[data-cat="${cats[nextIdx]}"]`);
              if (targetBtn) targetBtn.click();
            }
          }
        } else {
          // NAVEGAÇÃO NORMAL DO LAUNCHER DESKTOP:
          const interactiveEls = Array.from(document.querySelectorAll(
            '.game-card, .sidebar-nav-item, #sidebar-profile-btn, #btn-bigpicture-toggle, .modal-close, #modal-play-game-btn, #btn-recomp-highlight-action, .btn-primary'
          )).filter(el => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && !el.closest('.hidden');
          });

          if (dRight || dDown) {
            this._lastGamepadAction = now;
            this.gamepadFocusIndex = (this.gamepadFocusIndex + 1) % interactiveEls.length;
            this.setGamepadFocus(interactiveEls[this.gamepadFocusIndex]);
          } else if (dLeft || dUp) {
            this._lastGamepadAction = now;
            this.gamepadFocusIndex = (this.gamepadFocusIndex - 1 + interactiveEls.length) % interactiveEls.length;
            this.setGamepadFocus(interactiveEls[this.gamepadFocusIndex]);
          } else if (btnA) {
            this._lastGamepadAction = now + 150;
            if (interactiveEls[this.gamepadFocusIndex]) {
              interactiveEls[this.gamepadFocusIndex].click();
            }
          } else if (btnB) {
            this._lastGamepadAction = now + 150;
            const isOpen = (id) => {
              const el = document.getElementById(id);
              return el && !el.classList.contains('hidden');
            };
            if (isOpen('cloudflare-challenge-modal')) this.closeCloudflareChallengeModal?.();
            else if (isOpen('recomp-setup-modal')) this.closeRecompSetupModal?.();
            else if (isOpen('scan-games-modal')) this.closeScanModal?.();
            else if (isOpen('add-game-modal')) this.closeAddGameModal?.();
            else if (isOpen('downloads-modal')) this.closeDownloadsModal?.();
            else if (isOpen('sources-modal')) this.closeSourcesModal?.();
            else if (isOpen('game-modal')) this.closeModal?.();
            else if (isOpen('profiles-modal')) this.closeProfilesModal?.();
            else if (isOpen('settings-modal')) this.closeSettingsModal?.();
          } else if (btnY) {
            this._lastGamepadAction = now + 250;
            this.dom.searchInput?.focus();
          } else if (btnLB || btnRB) {
            this._lastGamepadAction = now + 200;
            const tabs = ['home', 'catalog', 'library', 'downloads', 'settings'];
            const curIdx = tabs.indexOf(this.currentView);
            const nextIdx = btnRB ? (curIdx + 1) % tabs.length : (curIdx - 1 + tabs.length) % tabs.length;
            this.switchView(tabs[nextIdx]);
          }
        }
        }
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

GameLinkerApp.prototype.setGamepadFocus = function(el) {
    if (!el) return;
    document.querySelectorAll('.gamepad-focused').forEach(node => node.classList.remove('gamepad-focused'));
    el.classList.add('gamepad-focused');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }

// ==========================================================================
// Module: js/views/catalog-view.js
// ==========================================================================
/**
 * AZMEUS - Catalog View (Grid & List Table Rendering)
 */

GameLinkerApp.prototype.render = function() {
    this.updateResultsSummary();
    this.renderGamesList();
    this.renderPagination();
    this.updateBatchBar();
  }

GameLinkerApp.prototype.renderGamesList = function() {
    const total = this.filteredGames.length;
    const quickCountEl = document.getElementById('catalog-quick-count');
    if (quickCountEl) {
      const isEn = this.currentLang === 'en-US';
      quickCountEl.textContent = isEn
        ? `${total.toLocaleString('en-US')} titles • Deduplicated`
        : `${total.toLocaleString('pt-BR')} títulos • Deduplicados`;
    }

    // Se o catálogo estiver completamente vazio
    if (this.allGames.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.dom.container.innerHTML = `
        <div class="empty-state empty-catalog">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">${azIcon('gamepad', 42)}</div>
          <h2 class="empty-title">${isEn ? 'Your Catalog is Clean' : 'O Teu Catálogo Está Limpo'}</h2>
          <p class="empty-desc">
            ${isEn
              ? 'AZMEUS operates as a neutral, open-source media reader and launcher with no pre-bundled or recommended external sources. Import your own JSON files or add a custom URL in Settings.'
              : 'O AZMEUS opera como um cliente neutro e privado, sem fontes externas pré-embutidas nem recomendações. Importa os teus próprios ficheiros JSON ou adiciona uma URL personalizada nas Definições.'}
          </p>
          
          <div class="empty-quick-add-grid">
            <div class="empty-quick-card">
              <div class="quick-card-badge">JSON LOCAL</div>
              <h4 class="quick-card-title">${azIcon('folder', 15)} ${isEn ? 'Import .JSON Files' : 'Importar Ficheiros .JSON'}</h4>
              <p class="quick-card-desc">${isEn ? 'Import one or multiple JSON catalog files directly from your computer.' : 'Importa um ou vários ficheiros JSON de catálogo diretamente do teu computador.'}</p>
              <button class="btn btn-primary btn-sm" onclick="app.openSourcesModal('tab-upload')">
                ${azIcon('folder', 13)} ${isEn ? 'Import JSON' : 'Importar JSON'}
              </button>
            </div>

            <div class="empty-quick-card">
              <div class="quick-card-badge">CUSTOM URL</div>
              <h4 class="quick-card-title">${azIcon('globe', 15)} ${isEn ? 'Add Source by URL' : 'Adicionar por URL'}</h4>
              <p class="quick-card-desc">${isEn ? 'Connect custom JSON repository URLs or paste raw JSON in Sources.' : 'Associa os teus próprios links JSON ou cola JSON diretamente nas Fontes.'}</p>
              <button class="btn btn-secondary btn-sm" onclick="app.openSourcesModal('tab-url')">
                ${azIcon('link', 13)} ${isEn ? 'Add URL' : 'Adicionar URL'}
              </button>
            </div>
          </div>

          <button id="btn-empty-open-sources" class="btn btn-secondary btn-lg" style="margin-top: 1.5rem;" onclick="app.openSourcesModal('tab-upload')">
            <span>${azIcon('settings', 15)} ${isEn ? 'Manage Sources & Settings' : 'Gerir Fontes & Definições'}</span>
          </button>
        </div>
      `;
      return;
    }

    const isEn = this.currentLang === 'en-US';
    if (total === 0) {
      this.dom.container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${azIcon('search', 36)}</div>
          <div class="empty-title">${isEn ? 'No games found with current filters' : 'Nenhum jogo encontrado com os filtros atuais'}</div>
          <p>${isEn ? 'Try changing your search term or resetting platform and download type filters.' : 'Tente alterar o termo de busca ou redefinir os filtros de plataforma e tipo de download.'}</p>
          <button id="btn-empty-reset-filters" class="btn btn-secondary">${isEn ? 'Reset Filters & Search' : 'Limpar Filtros e Busca'}</button>
        </div>
      `;
      const btnReset = document.getElementById('btn-empty-reset-filters');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          this.searchQuery = '';
          this.dom.searchInput.value = '';
          this.dom.btnClearSearch.classList.add('hidden');
          this.currentPlatform = 'all';
          this.currentSource = 'all';
          this.currentType = 'all';
          this.dom.typeSelect.value = 'all';
          this.showOnlyFavorites = false;
          if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
          this.renderPlatformSelectors();
          this.updateSourcesUI();
          this.applyFiltersAndSort();
        });
      }
      return;
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const pageItems = this.filteredGames.slice(startIndex, startIndex + this.itemsPerPage);

    if (this.dom.container) {
      this.dom.container.classList.toggle('list-view', this.viewMode === 'list');
      this.dom.container.classList.toggle('grid-view', this.viewMode !== 'list');
    }

    if (this.viewMode === 'grid') {
      this.renderGridView(pageItems);
    } else {
      this.renderListView(pageItems);
    }
  }

GameLinkerApp.prototype.renderGridView = function(items) {
    let html = '<div class="games-grid">';
    const showSourceBadge = this.sources.filter(s => s.enabled).length > 1;
    const isEn = this.currentLang === 'en-US';

    items.forEach(game => {
      const cfg = PLATFORM_CONFIG[game.platform] || {
        name: game.platform,
        badge: (game.platform || 'OUTROS').toUpperCase(),
        color: '#64748b',
        bg: 'rgba(100, 116, 139, 0.15)',
        icon: (game.platform || 'PC').toUpperCase()
      };

      const allPlatforms = (game.platforms && game.platforms.length > 0) ? game.platforms : [game.platform || 'pc'];
      const platformBadgesHtml = allPlatforms.map(p => {
        const pCfg = PLATFORM_CONFIG[p] || {
          name: p,
          badge: (p || 'OUTROS').toUpperCase(),
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.15)'
        };
        return `<span class="platform-badge" style="background: ${pCfg.bg}; color: ${pCfg.color}; border: 1px solid ${pCfg.color}33;">${pCfg.badge}</span>`;
      }).join('');

      const inLibrary = this.getGameInLibrary(game);
      const isInstalled = this.isGameInstalled(game);
      const isRecomp = game.platform === 'recomp' || game.is_recomp;
      const isFav = this.favorites.has(game.id);
      const isSelected = this.selectedGames.has(game.id);
      const dateFormatted = this.formatDate(game.uploadDate);
      const highlightedTitle = this.highlightText(game.title, this.searchQuery);

      const libraryBadgeHtml = isInstalled
        ? `<div class="card-installed-badge">${azIcon('check', 11)} ${isEn ? 'Installed' : 'Instalado'}</div>`
        : (inLibrary ? `<div class="card-installed-badge in-library" style="background: rgba(192, 132, 252, 0.9); box-shadow: 0 0 10px rgba(192, 132, 252, 0.4);">${azIcon('library', 11)} ${isEn ? 'In Library' : 'Na Biblioteca'}</div>` : '');

      const tagsHtml = game.tags.map(t => {
        let tagClass = 'format';
        const upper = t.toUpperCase();
        if (upper.includes('DLC') || upper.includes('MOD') || upper.includes('UPDATE')) tagClass = 'dlc';
        else if (upper.includes('RUS') || upper.includes('ENG') || upper.includes('EUR') || upper.includes('USA') || upper.includes('MULTI')) tagClass = 'lang';
        return `<span class="tag-badge ${tagClass}">${this.escapeHtml(t)}</span>`;
      }).join('');

      const isDirect = game.isDirect;
      const downloadBtnClass = isDirect ? 'btn-direct' : 'btn-magnet';
      const downloadBtnText = isDirect ? `${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}` : `${azIcon('zap', 13)} Magnet`;
      const targetAttr = isDirect ? 'target="_blank" rel="noopener noreferrer"' : '';
      const mirrorsCount = game.uris.length;

      const cleanTitle = game._cleanLower || this.cleanGameTitle(game.title || '').toLowerCase().trim();
      const rawTitle = (game.title || '').toLowerCase().trim();
      const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
      const portraitCached = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
      const tAttr = document.body.getAttribute('data-theme');
      const isV2 = !tAttr || tAttr === 'azmeus-v2' || tAttr === 'azmeus-default';
      // Penpot 02 · Catalogue (Grid 2:3) prefers portrait SteamGridDB 2:3 poster
      const cachedCover = portraitCached || heroCached;
      const hasPreloadedCover = !!cachedCover;

      const hltbEntry = this.hltbCache ? this.hltbCache.get(cleanTitle) : null;
      const hltbHours = game.hltbMain || (hltbEntry && hltbEntry.main) || null;
      const hltbBadge = hltbHours ? `<span class="card-hltb-pill">${azIcon('clock', 10)} ${this.escapeHtml(String(hltbHours))}</span>` : '';

      if (isV2) {
        const platLabel = (game.platform || 'PC').toUpperCase();
        const sizeLabel = game.fileSize ? ` • ${game.fileSize}` : '';
        const metaLine = `${platLabel}${sizeLabel} • ${game.year || 2024}`;
        const v2ActionBtn = isInstalled
          ? `<button type="button" class="card-v2-action-btn" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Play / Details' : 'Jogar / Detalhes'}">${azIcon('play', 13)}</button>`
          : (isRecomp
              ? `<button type="button" class="card-v2-action-btn btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="Setup Recomp">${azIcon('cpu', 13)}</button>`
              : (game.hasMagnet
                  ? `<button type="button" class="card-v2-action-btn" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download Torrent' : 'Baixar Torrent'}">${azIcon('download', 13)}</button>`
                  : `<button type="button" class="card-v2-action-btn" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download DDL' : 'Baixar Direto'}">${azIcon('download', 13)}</button>`));

        html += `
          <article class="game-card card-v2-catalog ${isSelected ? 'selected' : ''}" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
              <div class="card-cover-placeholder">
                <span class="placeholder-mono-label">${this.escapeHtml((game.title || '').toUpperCase().slice(0, 22))}</span>
              </div>
              <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
              <div class="card-badges-overlay">
                <span class="card-platform-badge ${this.escapeHtml(game.platform || 'pc')}">${this.escapeHtml(platLabel)}</span>
                ${isInstalled ? `<span class="card-installed-pill">${isEn ? 'READY' : 'PRONTO'}</span>` : (hltbBadge || (inLibrary ? `<span class="card-installed-pill" style="background: var(--bg-purple-tint); color: var(--accent-purple);">${isEn ? 'IN LIBRARY' : 'NA BIBLIOTECA'}</span>` : ''))}
              </div>
            </div>
            <div class="card-content-body">
              <div class="card-v2-row">
                <div class="card-info-main">
                  <h3 class="game-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${this.escapeHtml(game.title)}">${highlightedTitle}</h3>
                  <div class="card-meta card-v2-meta">${this.escapeHtml(metaLine)}</div>
                </div>
                ${v2ActionBtn}
              </div>
              ${isInstalled ? `<div class="card-v2-ach-track"><div class="card-v2-ach-fill" style="width: 100%;"></div></div>` : ''}
            </div>
          </article>
        `;
        return;
      }

      const favSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

      html += `
        <article class="game-card ${isSelected ? 'selected' : ''}" style="--card-platform-color: ${cfg.color}">
          ${libraryBadgeHtml}
          <!-- Capa do Jogo (Cover) -->
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-placeholder">
              <span>${azIcon('gamepad', 24)}</span>
            </div>
            <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          </div>

          <div class="card-content-body">
            <div class="card-top">
              <div class="card-badges">
                ${platformBadgesHtml}
                <span class="rating-badge" title="Avaliação">${azIcon('star', 11)} ${(game.rating || 4.5).toFixed(1)}</span>
                <span class="genre-badge">${this.escapeHtml(game.genre || 'Ação')}</span>
                <span class="tag-badge" title="Ano">${game.year || 2020}</span>
                ${showSourceBadge ? `<span class="source-badge" title="Fonte: ${this.escapeHtml(game.sourceName)}">${this.escapeHtml(game.sourceName)}</span>` : ''}
                <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">
                  ${isDirect ? 'DDL' : 'MAGNET'}
                </span>
                ${game.sources && game.sources.length > 1 ? `<span class="tag-badge sources-count-badge" title="${game.sources.length} ${isEn ? 'sources & versions available' : 'fontes e versões disponíveis'}">${azIcon('package', 11)} ${game.sources.length} ${isEn ? 'sources' : 'fontes'}</span>` : ''}
                ${mirrorsCount > 1 ? `<span class="tag-badge" title="${mirrorsCount} opções de download">${azIcon('link', 11)} ${mirrorsCount}</span>` : ''}
              </div>
            </div>

            <div class="card-title-wrap">
              <h3 class="game-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${this.escapeHtml(game.title)}">
                ${highlightedTitle}
              </h3>
              ${tagsHtml ? `<div class="tags-list">${tagsHtml}</div>` : ''}
            </div>

            <div class="card-meta">
              <div class="meta-item">
                <span>${azIcon('hardDrive', 12)}</span>
                <span class="meta-size">${game.fileSize}</span>
              </div>
              <div class="meta-item" title="Data de Upload">
                <span>${azIcon('clock', 12)}</span>
                <span>${dateFormatted}</span>
              </div>
            </div>

            <div class="card-actions">
              ${isRecomp && !isInstalled ? `
                <button class="btn btn-primary btn-sm btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Install Recomp with original game ROM' : 'Instalar Recomp com ROM original'}">
                  <span>${azIcon('cpu', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</span>
                </button>
              ` : (game.hasMagnet ? `
                <button class="btn btn-magnet btn-sm" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download torrent in launcher' : 'Baixar torrent direto na aplicação'}">
                  <span>${azIcon('zap', 13)} ${isEn ? 'Download' : 'Baixar'}</span>
                </button>
              ` : `
                <button class="btn btn-direct btn-sm" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download in launcher' : 'Baixar no launcher'}">
                  <span>${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}</span>
                </button>
              `)}
              <button class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(game.primaryUri)}" title="Copiar link principal">
                <span>${azIcon('copy', 13)}</span>
              </button>
              <button class="btn btn-secondary btn-sm ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}">
                <span>${favSvg}</span>
              </button>
              <button class="btn btn-ghost btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="Mais detalhes e links">
                <span>${azIcon('sliders', 13)}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    });

    html += '</div>';
    this.dom.container.innerHTML = html;

    // Conectar observador de capas para carregar conforme aparecem na tela
    if (this.coverObserver) {
      this.coverObserver.disconnect();
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        this.coverObserver.observe(wrap);
      });
    }
  }

GameLinkerApp.prototype.renderListView = function(items) {
    const showSourceBadge = this.sources.filter(s => s.enabled).length > 1;
    const isEn = this.currentLang === 'en-US';

    let html = `
      <div class="games-table-wrapper">
      <table class="games-table">
        <thead>
          <tr>
            <th class="col-cover">${isEn ? 'Cover' : 'Capa'}</th>
            <th class="col-title">${isEn ? 'Game Title' : 'Título do Jogo'}</th>
            <th class="col-platforms">${isEn ? 'Platforms' : 'Plataformas'}</th>
            <th class="col-size">${isEn ? 'Size' : 'Tamanho'}</th>
            <th class="col-rating">${isEn ? 'Rating' : 'Nota'}</th>
            ${showSourceBadge ? `<th class="col-source">${isEn ? 'Source' : 'Fonte'}</th>` : ''}
            <th class="col-type">${isEn ? 'Type' : 'Tipo'}</th>
            <th class="col-year">${isEn ? 'Year' : 'Ano'}</th>
            <th class="col-actions">${isEn ? 'Actions' : 'Ações'}</th>
          </tr>
        </thead>
        <tbody>
    `;

    items.forEach(game => {
      const allPlatforms = (game.platforms && game.platforms.length > 0) ? game.platforms : [game.platform || 'pc'];
      const visiblePlatforms = allPlatforms.slice(0, 3);
      let platformBadgesHtml = visiblePlatforms.map(p => {
        const pCfg = PLATFORM_CONFIG[p] || {
          name: p,
          badge: (p || 'OUTROS').toUpperCase(),
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.15)'
        };
        const shortBadge = (pCfg.badge && pCfg.badge.includes('('))
          ? (pCfg.badge.match(/\(([^)]+)\)/)?.[1] || p.toUpperCase())
          : (p || 'PC').toUpperCase();
        return `<span class="platform-badge platform-badge-compact" style="background: ${pCfg.bg}; color: ${pCfg.color};" title="${this.escapeHtml(pCfg.name || p)}">${shortBadge}</span>`;
      }).join(' ');

      if (allPlatforms.length > 3) {
        platformBadgesHtml += ` <span class="platform-badge platform-badge-compact" style="background: rgba(100, 116, 139, 0.2); color: #cbd5e1;" title="${allPlatforms.join(', ')}">+${allPlatforms.length - 3}</span>`;
      }

      const isRecomp = game.platform === 'recomp' || game.is_recomp;
      const isFav = this.favorites.has(game.id);
      const isSelected = this.selectedGames.has(game.id);
      const isInstalled = this.isGameInstalled(game);
      const dateFormatted = this.formatDate(game.uploadDate);
      const highlightedTitle = this.highlightText(game.title, this.searchQuery);
      const isDirect = game.isDirect;
      const downloadBtnClass = isDirect ? 'btn-direct' : 'btn-magnet';
      const downloadBtnText = isDirect ? `${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}` : `${azIcon('zap', 13)} Magnet`;
      const targetAttr = isDirect ? 'target="_blank" rel="noopener noreferrer"' : '';

      const cleanTitle = game._cleanLower || this.cleanGameTitle(game.title || '').toLowerCase().trim();
      const rawTitle = (game.title || '').toLowerCase().trim();
      const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
      const cachedCover = heroCached || game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
      const hasPreloadedCover = !!cachedCover;
      const cfg = PLATFORM_CONFIG[game.platform] || { color: '#00f0ff', icon: (game.platform || 'PC').toUpperCase() };
      const favSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

      html += `
        <tr class="${isSelected ? 'selected' : ''}">
          <td class="col-cover" style="vertical-align: middle;">
            <div class="card-cover-wrap table-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
              <div class="card-cover-placeholder">
                <span>${azIcon('gamepad', 20)}</span>
              </div>
              <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            </div>
          </td>
          <td class="col-title" style="vertical-align: middle;">
            <div class="table-title-main">
              <span class="table-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
                ${highlightedTitle}
              </span>
              ${game.sources && game.sources.length > 1 ? `<span class="tag-badge sources-count-badge" style="margin-left: 0.4rem;">${azIcon('package', 11)} ${game.sources.length}</span>` : ''}
              ${isInstalled ? `<span class="card-installed-badge" style="position: static; margin-left: 0.5rem; padding: 2px 7px; font-size: 0.65rem;">${azIcon('check', 10)} ${isEn ? 'Installed' : 'Instalado'}</span>` : ''}
            </div>
            <div class="table-title-meta catalog-title-meta">
              <span class="table-meta-platforms">${platformBadgesHtml}</span>
              <span class="rating-badge">${azIcon('star', 10)} ${(game.rating || 4.5).toFixed(1)}</span>
              <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">${isDirect ? 'DDL' : 'MAGNET'}</span>
              <span class="meta-size-badge">${game.fileSize}</span>
              ${game.year ? `<span class="meta-year-badge">• ${game.year}</span>` : ''}
            </div>
          </td>
          <td class="col-platforms" style="vertical-align: middle;">
            <div style="display: flex; gap: 2px; flex-wrap: wrap; align-items: center;">
              ${platformBadgesHtml}
            </div>
          </td>
          <td class="col-size" style="vertical-align: middle;"><strong>${game.fileSize}</strong></td>
          <td class="col-rating" style="vertical-align: middle;">
            <span class="rating-badge">${azIcon('star', 11)} ${(game.rating || 4.5).toFixed(1)}</span>
          </td>
          ${showSourceBadge ? `<td class="col-source" style="vertical-align: middle;"><span class="source-badge">${this.escapeHtml(game.sourceName)}</span></td>` : ''}
          <td class="col-type" style="vertical-align: middle;">
            <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">
              ${isDirect ? 'DDL' : 'MAGNET'}
            </span>
          </td>
          <td class="col-year" style="vertical-align: middle;">${game.year || 2020}</td>
          <td class="col-actions" style="vertical-align: middle;">
            <div class="table-actions" style="justify-content: flex-end;">
              ${isRecomp && !isInstalled ? `
                <button class="btn btn-primary btn-sm btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Install Recomp with original game ROM' : 'Instalar Recomp com ROM original'}">
                  <span>${azIcon('cpu', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</span>
                </button>
              ` : (game.hasMagnet ? `
                <button class="btn btn-magnet btn-sm" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download torrent in launcher' : 'Baixar torrent direto no GameLinker'}">
                  <span>${azIcon('zap', 13)} Torrent</span>
                </button>
              ` : `
                <button class="btn ${downloadBtnClass} btn-sm" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download in launcher' : 'Baixar no launcher'}">
                  <span>${downloadBtnText}</span>
                </button>
              `)}
              <button class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(game.primaryUri)}" title="Copiar Link">
                <span>${azIcon('copy', 13)}</span>
              </button>
              <button class="btn btn-secondary btn-sm ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}">
                <span>${favSvg}</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
      </div>
    `;

    this.dom.container.innerHTML = html;

    // Observar capas da tabela para lazy-loading
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        this.coverObserver.observe(wrap);
      });
    }

    const selectAllCheckbox = document.getElementById('select-all-page');
    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', e => {
        const checked = e.target.checked;
        items.forEach(item => {
          if (checked) this.selectedGames.add(item.id);
          else this.selectedGames.delete(item.id);
        });
        this.render();
      });
    }
  }

GameLinkerApp.prototype.renderPlatformSelectors = function() {
    const totalAll = this.allGames.length;
    const isEn = this.currentLang === 'en-US';
    const allLabel = isEn ? 'All Platforms' : 'Todas as Plataformas';

    // Obter todas as plataformas disponíveis e ordenar alfabeticamente pelo nome/badge
    const platformKeys = Object.keys(this.platformCounts).filter(k => k && k !== 'all' && (this.platformCounts[k] || 0) > 0);
    platformKeys.sort((a, b) => {
      const cfgA = PLATFORM_CONFIG[a];
      const cfgB = PLATFORM_CONFIG[b];
      const nameA = cfgA ? (cfgA.badge || cfgA.name) : a.toUpperCase();
      const nameB = cfgB ? (cfgB.badge || cfgB.name) : b.toUpperCase();
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });

    if (this.dom.platformPills) {
      this.dom.platformPills.innerHTML = '';
    }

    // Renderizar select dropdown ordenado alfabeticamente
    let selectHtml = `<option value="all">${allLabel} (${totalAll.toLocaleString(isEn ? 'en-US' : 'pt-BR')})</option>`;

    platformKeys.forEach(key => {
      const cfg = PLATFORM_CONFIG[key];
      const name = cfg ? cfg.badge : key.toUpperCase();
      const cnt = this.platformCounts[key] || 0;
      selectHtml += `<option value="${key}">${name} — ${cnt.toLocaleString(isEn ? 'en-US' : 'pt-BR')} ${isEn ? 'games' : 'jogos'}</option>`;
    });

    this.dom.platformSelect.innerHTML = selectHtml;
    this.dom.platformSelect.value = this.currentPlatform;
  }

GameLinkerApp.prototype.updateResultsSummary = function() {
    const total = this.filteredGames.length;
    const start = total === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, total);
    const isEn = this.currentLang === 'en-US';

    if (total === 0) {
      this.dom.resultsSummary.textContent = isEn ? '0 games found' : '0 jogos encontrados';
    } else {
      if (isEn) {
        this.dom.resultsSummary.textContent = `Showing ${start.toLocaleString('en-US')}–${end.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} games`;
      } else {
        this.dom.resultsSummary.textContent = `Mostrando ${start.toLocaleString('pt-BR')}–${end.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} jogos`;
      }
    }
  }

GameLinkerApp.prototype.renderPagination = function() {
    const totalItems = this.filteredGames.length;
    const totalPages = Math.ceil(totalItems / this.itemsPerPage);

    if (totalPages <= 1) {
      this.dom.paginationContainer.innerHTML = '';
      return;
    }

    const isEn = this.currentLang === 'en-US';
    let html = `<span class="pagination-info">${isEn ? `Page ${this.currentPage} of ${totalPages}` : `Página ${this.currentPage} de ${totalPages}`}</span>`;

    html += `
      <div class="pagination-buttons">
      <button class="page-btn" data-page="${this.currentPage - 1}" ${this.currentPage === 1 ? 'disabled' : ''} title="Página Anterior">
        ${isEn ? 'Prev' : 'Ant'}
      </button>
    `;

    const maxVisible = 7;
    let startPage = Math.max(1, this.currentPage - 3);
    let endPage = Math.min(totalPages, this.currentPage + 3);

    if (this.currentPage <= 4) {
      endPage = Math.min(totalPages, maxVisible);
    } else if (this.currentPage >= totalPages - 3) {
      startPage = Math.max(1, totalPages - maxVisible + 1);
    }

    if (startPage > 1) {
      html += `<button class="page-btn" data-page="1">1</button>`;
      if (startPage > 2) html += `<span class="page-ellipsis">…</span>`;
    }

    for (let p = startPage; p <= endPage; p++) {
      html += `
        <button class="page-btn ${p === this.currentPage ? 'active' : ''}" data-page="${p}">
          ${p}
        </button>
      `;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) html += `<span class="page-ellipsis">…</span>`;
      html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
    }

    html += `
      <button class="page-btn" data-page="${this.currentPage + 1}" ${this.currentPage === totalPages ? 'disabled' : ''} title="Próxima Página">
        ${isEn ? 'Next' : 'Próx'}
      </button>
      </div>
    `;

    this.dom.paginationContainer.innerHTML = html;
  }

GameLinkerApp.prototype.setPlatform = function(platform) {
    this.currentPlatform = platform;
    this.dom.platformSelect.value = platform;

    if (this.dom.platformPills) {
      const pills = this.dom.platformPills.querySelectorAll('.pill-btn');
      pills.forEach(p => {
        if (p.dataset.platform === platform) p.classList.add('active');
        else p.classList.remove('active');
      });
    }

    const quickPlatBtns = document.querySelectorAll('.quick-plat-btn');
    quickPlatBtns.forEach(b => {
      if (b.dataset.platform === platform) b.classList.add('active');
      else b.classList.remove('active');
    });

    this.applyFiltersAndSort();
  }

GameLinkerApp.prototype.resetAllFilters = function() {
    this.currentPlatform = 'all';
    this.currentSource = 'all';
    this.currentType = 'all';
    this.currentGenre = 'all';
    this.currentSort = 'popularity-desc';
    this.searchQuery = '';
    this.minYear = 1980;
    this.maxYear = 2026;
    this.yearMin = 1980;
    this.yearMax = 2026;
    this.currentPage = 1;

    if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
    if (this.dom.sourceSelect) this.dom.sourceSelect.value = 'all';
    if (this.dom.typeSelect) this.dom.typeSelect.value = 'all';
    if (this.dom.genreSelect) this.dom.genreSelect.value = 'all';
    if (this.dom.sortSelect) this.dom.sortSelect.value = 'popularity-desc';
    if (this.dom.searchInput) this.dom.searchInput.value = '';
    if (this.dom.btnClearSearch) this.dom.btnClearSearch.classList.add('hidden');

    if (this.dom.yearMinRange) this.dom.yearMinRange.value = 1980;
    if (this.dom.yearMaxRange) this.dom.yearMaxRange.value = 2026;
    const yearDisp = document.getElementById('year-range-display');
    if (yearDisp) yearDisp.textContent = this.currentLang === 'en-US' ? '1980 to 2026' : '1980 a 2026';
    const sliderActive = document.getElementById('year-slider-active');
    if (sliderActive) {
      sliderActive.style.left = '0%';
      sliderActive.style.width = '100%';
    }

    if (this.dom.btnResetFilters) this.dom.btnResetFilters.classList.add('hidden');
    this.applyFiltersAndSort();
  }

GameLinkerApp.prototype.applyFiltersAndSort = function(resetPage = true) {
    if (resetPage) this.currentPage = 1;

    // Referência zero-copy inicial; clona apenas se precisar ordenar fora de popularity-desc
    let list = this.allGames;

    if (this.showOnlyFavorites) {
      list = list.filter(g => this.favorites.has(g.id));
    }

    if (this.catalogQuickChip === 'installed') {
      list = list.filter(g => this.getGameInLibrary && this.getGameInLibrary(g));
    } else if (this.catalogQuickChip === 'controller') {
      list = list.filter(g => {
        if (g.controllerSupport || ['recomp', 'ps4', 'ps3', 'ps2', 'ps1', 'ns', 'x360', 'xbox', 'pc'].includes(g.platform)) return true;
        const txt = `${g.title || ''} ${g.tags ? g.tags.join(' ') : ''} ${g.genre || ''}`.toLowerCase();
        return txt.includes('controller') || txt.includes('gamepad');
      });
    }

    if (this.currentSource !== 'all') {
      list = list.filter(g => g.sourceId === this.currentSource || (g.sources && g.sources.some(s => s.sourceId === this.currentSource)));
    }

    if (this.currentType === 'magnet') {
      list = list.filter(g => g.hasMagnet || (g.sources && g.sources.some(s => s.hasMagnet)));
    } else if (this.currentType === 'direct') {
      list = list.filter(g => g.hasDirect || (g.sources && g.sources.some(s => s.hasDirect)));
    }

    if (this.currentPlatform !== 'all') {
      if (this.currentPlatform === 'other') {
        const topSet = new Set(TOP_PILL_PLATFORMS.filter(p => p !== 'all' && p !== 'other'));
        list = list.filter(g => {
          const plats = g.platforms || [g.platform];
          return plats.some(p => !topSet.has(p));
        });
      } else {
        list = list.filter(g => {
          const plats = g.platforms || [g.platform];
          return plats.includes(this.currentPlatform);
        });
      }
    }

    if (this.searchQuery) {
      const terms = this.normalizeText(this.searchQuery).split(/\s+/).filter(Boolean);
      list = list.filter(game => {
        if (!game._searchBlob) {
          let sourcesText = '';
          if (game.sources && game.sources.length > 1) {
            sourcesText = game.sources.map(s => `${s.rawTitle !== game.title ? s.rawTitle : ''} ${s.sourceName !== game.sourceName ? s.sourceName : ''} ${s.version || ''}`).join(' ');
          }
          game._searchBlob = `${game.normalizedTitle || ''} ${game.title || ''} ${(game.platforms || [game.platform || '']).join(' ')} ${(game.tags || []).join(' ')} ${this.normalizeText(game.sourceName || '')} ${sourcesText}`.toLowerCase();
        }
        return terms.every(term => game._searchBlob.includes(term));
      });
    }

    if (this.currentGenre && this.currentGenre !== 'all') {
      const gLower = this.currentGenre.toLowerCase();
      list = list.filter(g => (g.genre && g.genre.toLowerCase() === gLower) || (g.tags && g.tags.some(t => t.toLowerCase().includes(gLower))));
    }

    if (this.minYear !== undefined && this.maxYear !== undefined) {
      list = list.filter(g => {
        const y = g.year || 2020;
        return y >= this.minYear && y <= this.maxYear;
      });
    }

    if (this.currentSort && this.currentSort !== 'popularity-desc' && list === this.allGames) {
      list = list.slice();
    }

    switch (this.currentSort) {
      case 'popularity-desc':
        // this.allGames já é mantido pré-ordenado por popularity desc no processData()
        break;
      case 'popularity-asc':
        list.sort((a, b) => (a.popularity || 0) - (b.popularity || 0));
        break;
      case 'rating-desc':
        list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'rating-asc':
        list.sort((a, b) => (a.rating || 0) - (b.rating || 0));
        break;
      case 'date-desc':
        list.sort((a, b) => b.timestamp - a.timestamp);
        break;
      case 'date-asc':
        list.sort((a, b) => a.timestamp - b.timestamp);
        break;
      case 'name-asc':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'name-desc':
        list.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case 'size-desc':
        list.sort((a, b) => b.sizeBytes - a.sizeBytes);
        break;
      case 'size-asc':
        list.sort((a, b) => a.sizeBytes - b.sizeBytes);
        break;
    }

    this.filteredGames = list;

    const isFiltered = (
      (this.currentPlatform && this.currentPlatform !== 'all') ||
      (this.currentSource && this.currentSource !== 'all') ||
      (this.currentType && this.currentType !== 'all') ||
      (this.currentGenre && this.currentGenre !== 'all') ||
      (this.currentSort && this.currentSort !== 'popularity-desc') ||
      (this.searchQuery && this.searchQuery.trim() !== '') ||
      ((this.minYear || this.yearMin || 1980) > 1980) ||
      ((this.maxYear || this.yearMax || 2026) < 2026)
    );
    if (this.dom.btnResetFilters) {
      if (isFiltered) this.dom.btnResetFilters.classList.remove('hidden');
      else this.dom.btnResetFilters.classList.add('hidden');
    }

    this.render();
  }

// ==========================================================================
// Module: js/views/home-view.js
// ==========================================================================
/**
 * AZMEUS - Home View & Curated Recommendation Shelves
 */

GameLinkerApp.prototype.renderHomeView = function() {
    const isEn = this.currentLang === 'en-US';
    if (this.dom.paginationContainer) {
      this.dom.paginationContainer.innerHTML = '';
    }

    // Se o catálogo estiver limpo (zero fontes ativas por padrão no Modelo Legal Neutro)
    if (!this.allGames || this.allGames.length === 0) {
      this.dom.container.innerHTML = `
        <div class="home-view">
          <div class="home-hero-banner" style="min-height: 320px;">
            <div class="home-hero-badge">AZMEUS • LANÇADOR NEUTRO & PRIVADO</div>
            <h1 class="home-hero-title">${isEn ? 'Welcome to AZMEUS' : 'Bem-vindo ao AZMEUS'}</h1>
            <p class="home-hero-desc">
              ${isEn
                ? 'Your personal gaming vault and universal desktop launcher. AZMEUS ships 100% clean with zero pre-bundled copyrighted catalogs (DMCA Safe Harbor compliant). Add external community JSON sources in Settings or organize your locally installed games in the Library.'
                : 'A tua central de jogos e lançador desktop universal. O AZMEUS nasce 100% limpo sem catálogos externos protegidos embutidos (em conformidade estrita com o Safe Harbor). Adiciona repositórios comunitários em Definições ou organiza os teus jogos locais na Biblioteca.'}
            </p>
            <div class="home-hero-actions">
              <button class="btn btn-primary btn-glow" onclick="app.openSourcesModal('tab-upload')">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>${isEn ? 'Import JSON / Sources' : 'Importar JSON / Fontes'}</span>
              </button>
              <button class="btn btn-secondary" onclick="app.switchView('library')">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                <span>${isEn ? 'Open Local Library' : 'Abrir Biblioteca Local'}</span>
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // Cache em O(N) único das prateleiras para evitar ordenar 34k jogos 3x a cada troca de view
    const cacheLen = this.allGames.length;
    if (!this._homeShelvesCache || this._homeShelvesCache.len !== cacheLen) {
      let spotlightGame = null;
      const seenHot = new Set(), hotNowGames = [];
      const seenRecomp = new Set(), recompGames = [];
      const topCandidates = [];
      const recentCandidates = [];
      const recompKeywords = ['longshot', 'zelda', 'jak and daxter', 'jak ii', 'spider-man 2', 'dino crisis', 'sonic cd', 'racer', 'perfect dark', 'mario 64', 'wipeout'];

      for (let i = 0; i < this.allGames.length; i++) {
        const g = this.allGames[i];
        const key = g.canonicalKey || g._cleanLower || (g.title || '').toLowerCase().trim();
        if (!key) continue;

        if (!spotlightGame && (g.popularity || 0) >= 96000 && (g.bannerUrl || g.coverUrl)) spotlightGame = g;

        // allGames já está pré-ordenado por popularity desc no processData()
        if (hotNowGames.length < 8 && !seenHot.has(key)) {
          seenHot.add(key);
          hotNowGames.push(g);
        }

        if ((g.rating || 0) >= 4.8) {
          topCandidates.push(g);
        }

        if (recompGames.length < 8 && !seenRecomp.has(key)) {
          const lower = g._cleanLower || (g.title || '').toLowerCase();
          if (g.is_recomp || g.platform === 'recomp' || recompKeywords.some(kw => lower.includes(kw))) {
            seenRecomp.add(key);
            recompGames.push(g);
          }
        }

        const ts = g.timestamp || 0;
        if (ts > 0) {
          recentCandidates.push(g);
        }
      }

      if (!spotlightGame) {
        spotlightGame = hotNowGames[0] || this.allGames[0] || null;
      }

      topCandidates.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      const seenTop = new Set(), topWeekGames = [];
      for (const g of topCandidates) {
        const key = g.canonicalKey || g._cleanLower;
        if (!key || seenTop.has(key)) continue;
        seenTop.add(key);
        topWeekGames.push(g);
        if (topWeekGames.length >= 8) break;
      }

      recentCandidates.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      const seenRecent = new Set(), recentGames = [];
      for (const g of recentCandidates) {
        const key = g.canonicalKey || g._cleanLower;
        if (!key || seenRecent.has(key)) continue;
        seenRecent.add(key);
        recentGames.push(g);
        if (recentGames.length >= 8) break;
      }

      this._homeShelvesCache = { len: cacheLen, spotlightGame, hotNowGames, topWeekGames, recompGames, recentGames };
    }

    const { spotlightGame, hotNowGames, topWeekGames, recompGames, recentGames } = this._homeShelvesCache;

    const spotlightHeroBg = spotlightGame && (spotlightGame.bannerUrl || spotlightGame.coverUrl)
      ? `background: linear-gradient(90deg, rgba(11, 17, 26, 0.96) 0%, rgba(11, 17, 26, 0.86) 48%, rgba(11, 17, 26, 0.4) 100%), url('${this.escapeHtml(spotlightGame.bannerUrl || spotlightGame.coverUrl)}') right center / cover no-repeat;`
      : '';

    const continueGames = Array.isArray(this.library)
      ? this.library
          .filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed')
          .slice()
          .sort((a, b) => (b.last_played_at ? new Date(b.last_played_at).getTime() : 0) - (a.last_played_at ? new Date(a.last_played_at).getTime() : 0))
          .slice(0, 4)
      : [];

    const isSpotlightRecomp = spotlightGame && (spotlightGame.platform === 'recomp' || spotlightGame.is_recomp);
    const spotlightInstalled = spotlightGame ? this.isGameInstalled(spotlightGame) : null;

    let html = `
      <div class="home-view">
        <!-- Hero Spotlight Banner (Penpot v2) -->
        <div class="home-hero-banner" style="${spotlightHeroBg}">
          <div class="home-hero-tags-row">
            <div class="home-hero-badge">${isSpotlightRecomp ? 'FEATURED • RECOMPLAUNCHER HUB' : `FEATURED • ${spotlightGame ? this.escapeHtml((spotlightGame.genre || 'SPOTLIGHT').toUpperCase()) : 'AZMEUS'}`}</div>
            <div class="home-hero-compat-badge">CONTROLLER READY</div>
          </div>
          <h1 class="home-hero-title">${spotlightGame ? this.escapeHtml(spotlightGame.title) : (isEn ? 'Find Your Next Great Adventure' : 'Descubra Sua Próxima Aventura')}</h1>
          <p class="home-hero-desc">
            ${spotlightGame
              ? `${spotlightGame.year || 2024} • ${this.escapeHtml(spotlightGame.genre || 'Action')} • ${spotlightGame.rating || '4.9'}/5 • ${spotlightGame.fileSize || 'PC Game'}. ${isEn ? 'Explore multi-source downloads, community patches and instant setup.' : 'Disponível em múltiplas fontes com alta velocidade e instalação simplificada.'}`
              : (isEn ? 'Explore handpicked masterworks, trending community recompilations, and top-rated classics across all platforms.' : 'Explore obras-primas selecionadas, recompilações nativas da comunidade e clássicos lendários.')}
          </p>
          <div class="home-hero-actions">
            ${spotlightGame ? (
              isSpotlightRecomp
                ? `<button class="btn btn-primary" onclick="app.openRecompSetupModal(app.getGameById('${this.escapeHtml(String(spotlightGame.id))}'))">
                     <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
                     <span>${isEn ? 'Setup Recomp' : 'Configurar Recomp'}</span>
                   </button>`
                : (spotlightInstalled
                    ? `<button class="btn btn-primary" onclick="app.launchGame('${this.escapeHtml(String(spotlightInstalled.id))}')">
                         <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>
                         <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>
                       </button>`
                    : `<button class="btn btn-primary" onclick="app.openModal('${this.escapeHtml(String(spotlightGame.id))}')">
                         <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                         <span>${isEn ? 'View Details' : 'Ver Detalhes'}</span>
                       </button>`)
            ) : ''}
            ${spotlightGame && (isSpotlightRecomp || spotlightInstalled) ? `
              <button class="btn btn-secondary" onclick="app.openModal('${this.escapeHtml(String(spotlightGame.id))}')">
                <span>${isEn ? 'View Details' : 'Ver Detalhes'}</span>
              </button>
            ` : ''}
            <button class="btn btn-secondary" onclick="app.surpriseMe()">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
              <span>${isEn ? 'Surprise Me' : 'Surpreenda-me'}</span>
            </button>
            <button class="btn btn-secondary" onclick="app.switchView('catalog')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
              <span>${isEn ? 'Browse Catalogue' : 'Explorar Catálogo'}</span>
            </button>
          </div>
        </div>

        ${continueGames.length > 0 ? `
        <!-- Prateleira Continue Playing (Jogos Instalados na Biblioteca) -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Continue Playing' : 'Continuar a Jogar'}</h2>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('library')">
              <span>${isEn ? 'View Library' : 'Ver Biblioteca'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${continueGames.map(inst => this.renderHomeInstalledCard(inst)).join('')}
          </div>
        </section>
        ` : ''}

        <!-- Prateleira 1: Destaques do Catálogo -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Catalog Highlights' : 'Destaques do Catálogo'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Most sought-after titles across active sources' : 'Os títulos mais procurados nas fontes ativas'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${hotNowGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 2: Aclamados pela Crítica -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Critically Acclaimed' : 'Aclamados pela Crítica'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Highest community ratings (4.8 - 5.0)' : 'Maiores notas da comunidade (4.8 - 5.0)'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${topWeekGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 3: Portes Nativos & Recompilações de PC -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Native PC Ports & Recompilations' : 'Portes Nativos & Recompilações'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Native 60+ FPS PC decompilations (no emulator needed)' : 'Projetos nativos de recompilação para PC a 60+ FPS'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recompGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 4: Recém-Adicionados -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Recently Added' : 'Recém-Adicionados'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Latest additions across configured repositories' : 'Últimos lançamentos e atualizações no catálogo'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recentGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>
      </div>
    `;

    this.dom.container.innerHTML = html;

    // Observar capas carregadas dinamicamente
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap:not(.has-cover)').forEach(el => {
        this.coverObserver.observe(el);
      });
    }

    // Conectar botões de setup recomp dentro dos cards da Home
    this.dom.container.querySelectorAll('.btn-recomp-setup-trigger').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const gid = btn.dataset.id;
        const g = this.allGames.find(x => String(x.id) === String(gid));
        if (g) this.openRecompSetupModal(g);
      });
    });

    // Conectar botões de play dentro dos cards da Home
    this.dom.container.querySelectorAll('[data-action="play-game"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const gid = btn.dataset.id;
        const g = this.allGames.find(x => String(x.id) === String(gid));
        if (g) {
          const item = this.isGameInstalled(g);
          if (item) this.launchGame(item.id);
        }
      });
    });

    // Conectar cliques nos cards e botões 'Ver Detalhes' da Home
    this.dom.container.querySelectorAll('.game-card, [data-action="view-details"]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.btn-recomp-setup-trigger, [data-action="play-game"], [data-action="toggle-fav"]')) return;
        e.preventDefault();
        e.stopPropagation();
        const gid = el.dataset.id || el.closest('[data-id]')?.dataset.id;
        if (gid) this.openModal(gid);
      });
    });
  }

GameLinkerApp.prototype.renderHomeInstalledCard = function(inst) {
    if (!inst) return '';
    const isEn = this.currentLang === 'en-US';
    const plat = (inst.platform || 'PC').toUpperCase();
    const cleanTitle = this.cleanGameTitle ? this.cleanGameTitle(inst.title || '').toLowerCase().trim() : (inst.title || '').toLowerCase().trim();
    const portraitCached = inst.cover_url || this.clientCoverCache?.get(cleanTitle) || '';
    const heroCached = inst.banner_url || inst.hero_url || this.clientHeroCache?.get(cleanTitle) || '';
    const cachedCover = this.viewMode === 'list' ? (heroCached || portraitCached) : (portraitCached || heroCached);
    const hasPreloadedCover = !!cachedCover;
    const playStr = inst.total_play_time_seconds ? this.formatPlaytime(inst.total_play_time_seconds) : (isEn ? 'Ready' : 'Pronto');
    const targetId = inst.game_id || inst.id;
    const isRunning = this.runningSessions && this.runningSessions.has(inst.id);
    const achRatio = typeof this.getGameAchProgressPct === 'function' ? this.getGameAchProgressPct(inst.title) : null;
    const achWidth = achRatio !== null ? achRatio : 0;

    const isFav = this.favorites.has(String(targetId));
    const favSvg = azIcon('heart', 14);

    if (this.viewMode === 'list') {
      const sizeStr = inst.file_size ? ` • ${this.escapeHtml(inst.file_size)}` : '';
      return `
        <article class="game-card home-installed-card" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}" style="cursor: pointer;">
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(inst.title || '')}" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
            <div class="card-cover-placeholder">
              <span class="placeholder-mono-label">92:43 HERO</span>
            </div>
            <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(inst.title || '')}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          </div>
          <div class="card-content">
            <div class="card-info-main">
              <h3 class="card-title" title="${this.escapeHtml(inst.title || '')}">${this.escapeHtml(inst.title || '')}</h3>
              <div class="card-meta">
                <span class="platform-badge">${this.escapeHtml(plat)}</span>
                <span class="meta-dot">•</span>
                <span class="meta-year">${inst.year || 2024}${sizeStr}</span>
                <span class="meta-dot">•</span>
                <span style="color: var(--accent-green); font-family: var(--font-mono); font-weight: 600;">${this.escapeHtml(playStr)}</span>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); app.launchGame('${this.escapeHtml(String(inst.id))}')">
                ${azIcon('play', 14)}
                <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
                <span>${isEn ? 'Details' : 'Detalhes'}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm btn-icon ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(targetId))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>
            </div>
          </div>
        </article>
      `;
    }

    return `
      <article class="game-card home-installed-card" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}" style="cursor: pointer;">
        <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(inst.title || '')}" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
          <div class="card-cover-placeholder">
            <span class="placeholder-mono-label">${this.escapeHtml((inst.title || '').toUpperCase().slice(0, 22))}</span>
          </div>
          <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(inst.title || '')}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          <div class="card-badges-overlay">
            <span class="card-platform-badge ${this.escapeHtml(inst.platform || 'pc')}">${this.escapeHtml(plat)}</span>
            <span class="card-installed-pill">${isRunning ? (isEn ? 'RUNNING' : 'ATIVO') : (isEn ? 'INSTALLED' : 'INSTALADO')}</span>
          </div>
        </div>
        <div class="card-content">
          <div class="card-v2-row">
            <div class="card-info-main">
              <h3 class="card-title" title="${this.escapeHtml(inst.title || '')}">${this.escapeHtml(inst.title || '')}</h3>
              <div class="card-meta">${this.escapeHtml(playStr)} • ${this.escapeHtml(plat)}${achRatio !== null ? ` • ${achWidth}% ACH` : ''}</div>
            </div>
            <button type="button" class="card-v2-action-btn" onclick="event.stopPropagation(); app.launchGame('${this.escapeHtml(String(inst.id))}')" title="${isEn ? 'Play Now' : 'Jogar'}">
              ${azIcon('play', 13)}
            </button>
          </div>
          <div class="card-v2-ach-track" title="${achRatio !== null ? `${achWidth}%` : 'Ready'}">
            <div class="card-v2-ach-fill" style="width: ${achRatio !== null ? Math.max(achWidth, 4) : 100}%; opacity: ${achRatio !== null ? 1 : 0.35};"></div>
          </div>
        </div>
      </article>
    `;
  }

GameLinkerApp.prototype.renderHomeCard = function(game) {
    if (!game) return '';
    const isEn = this.currentLang === 'en-US';
    const cfg = PLATFORM_CONFIG[game.platform] || {
      name: game.platform,
      badge: (game.platform || 'PC').toUpperCase(),
      color: '#00f0ff',
      bg: 'rgba(0, 240, 255, 0.15)',
      icon: (game.platform || 'PC').toUpperCase()
    };

    const inLibrary = this.getGameInLibrary(game);
    const isInstalled = this.isGameInstalled(game);
    const isRecomp = game.platform === 'recomp' || game.is_recomp;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const rawTitle = (game.title || '').toLowerCase().trim();
    const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
    const portraitCached = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
    const tAttr = document.body.getAttribute('data-theme');
    const isV2 = !tAttr || tAttr === 'azmeus-v2' || tAttr === 'azmeus-default';
    // Penpot spec: Grid = 2:3 portrait cover, Compact List = 92:43 horizontal hero cover
    const cachedCover = this.viewMode === 'list'
      ? (heroCached || portraitCached)
      : (portraitCached || heroCached);
    const hasPreloadedCover = !!cachedCover;

    const ratingVal = game.rating ? game.rating.toFixed(1) : '4.8';
    const shortPlatform = (game.platform || 'PC').toUpperCase();
    const sizeText = game.fileSize ? ` • ${game.fileSize}` : '';
    const metaText = `${game.year || 2024}${sizeText} • ${ratingVal}`;

    if (isV2 && this.viewMode !== 'list') {
      const actionIcon = isInstalled
        ? azIcon('play', 13)
        : (isRecomp ? azIcon('cpu', 13) : azIcon('download', 13));
      const actionBtn = isInstalled
        ? `<button type="button" class="card-v2-action-btn" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Play' : 'Jogar'}">${actionIcon}</button>`
        : (isRecomp
            ? `<button type="button" class="card-v2-action-btn btn-recomp-setup-trigger" data-id="${this.escapeHtml(String(game.id))}" title="Setup Recomp">${actionIcon}</button>`
            : `<button type="button" class="card-v2-action-btn" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Details & Download' : 'Detalhes'}">${actionIcon}</button>`);

      return `
        <article class="game-card" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-placeholder">
              <span class="placeholder-mono-label">${this.escapeHtml((game.title || '').toUpperCase().slice(0, 22))}</span>
            </div>
            <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            <div class="card-badges-overlay">
              <span class="card-platform-badge ${this.escapeHtml(game.platform || 'pc')}">${this.escapeHtml(shortPlatform)}</span>
              ${isInstalled ? `<span class="card-installed-pill">${isEn ? 'READY' : 'PRONTO'}</span>` : ''}
            </div>
          </div>
          <div class="card-content">
            <div class="card-v2-row">
              <div class="card-info-main">
                <h3 class="card-title" title="${this.escapeHtml(game.title)}">${this.escapeHtml(game.title)}</h3>
                <div class="card-meta">${this.escapeHtml(metaText)}</div>
              </div>
              ${actionBtn}
            </div>
            ${isInstalled ? `<div class="card-v2-ach-track"><div class="card-v2-ach-fill" style="width: 100%;"></div></div>` : ''}
          </div>
        </article>
      `;
    }

    const libraryBadgeHtml = isInstalled
      ? `<div class="card-installed-badge">${azIcon('check', 11)} ${isEn ? 'Installed' : 'Instalado'}</div>`
      : (inLibrary ? `<div class="card-installed-badge in-library" style="background: rgba(192, 132, 252, 0.9); box-shadow: 0 0 10px rgba(192, 132, 252, 0.4);">${azIcon('library', 11)} ${isEn ? 'In Library' : 'Na Biblioteca'}</div>` : '');

    const isFav = this.favorites.has(game.id);
    const sourcesCount = (game.sources && game.sources.length > 1) ? game.sources.length : 0;

    let actionBtnHtml = '';
    if (isRecomp) {
      actionBtnHtml = `<button class="btn btn-primary btn-sm btn-recomp-setup-trigger" data-id="${this.escapeHtml(String(game.id))}">${azIcon('zap', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</button>`;
    } else if (isInstalled) {
      actionBtnHtml = this.viewMode === 'list'
        ? `<button class="btn btn-primary btn-sm" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}">${azIcon('play', 13)} ${isEn ? 'Play Now' : 'Jogar'}</button>
           <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${isEn ? 'Details' : 'Detalhes'}</button>`
        : `<button class="btn btn-primary btn-sm" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}">${azIcon('play', 13)} ${isEn ? 'Play Game' : 'Jogar'}</button>`;
    } else {
      actionBtnHtml = this.viewMode === 'list'
        ? `<button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}</button>
           <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${isEn ? 'Details' : 'Detalhes'}</button>`
        : `<button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${azIcon('search', 13)} ${isEn ? 'View Details' : 'Ver Detalhes'}</button>`;
    }

    const favSvg = azIcon('heart', 14);
    const listFavBtnHtml = this.viewMode === 'list'
      ? `<button class="btn btn-secondary btn-sm btn-icon ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>`
      : '';
    const gridFavBtnHtml = this.viewMode !== 'list'
      ? `<button class="btn btn-secondary btn-sm btn-icon btn-fav-card ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>`
      : '';

    return `
      <article class="game-card" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
        ${libraryBadgeHtml}
        <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
          <div class="card-cover-placeholder">
            <div class="placeholder-icon">${azIcon('gamepad', 26)}</div>
          </div>
          <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          <div class="card-badges-overlay">
            <span class="card-platform-badge ${game.platform}">
              <span>${this.escapeHtml(shortPlatform)}</span>
            </span>
            <span class="card-rating-badge">${azIcon('star', 11)} ${ratingVal}</span>
          </div>
        </div>
        <div class="card-content">
          <div class="card-info-main">
            <h3 class="card-title" title="${this.escapeHtml(game.title)}">
              ${this.escapeHtml(game.title)}
            </h3>
            <div class="card-meta">
              <span class="platform-badge" style="background: ${cfg.bg}; color: ${cfg.color};" title="${this.escapeHtml(cfg.badge)}">${this.escapeHtml(shortPlatform)}</span>
              <span class="rating-badge">${azIcon('star', 11)} ${ratingVal}</span>
              <span class="meta-dot">•</span>
              <span class="meta-year">${game.year || 2024}</span>
              <span class="meta-dot">•</span>
              <span class="meta-genre" title="${this.escapeHtml(game.genre || 'Action')}">${this.escapeHtml(game.genre || 'Action')}</span>
              ${sourcesCount > 1 ? `<span class="sources-count-badge">${azIcon('package', 11)} ${sourcesCount}</span>` : ''}
            </div>
          </div>
          <div class="card-actions">
            ${actionBtnHtml}
            ${listFavBtnHtml || gridFavBtnHtml}
          </div>
        </div>
      </article>
    `;
  }

GameLinkerApp.prototype.surpriseMe = function() {
    if (!this.allGames || this.allGames.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.showToast(isEn ? 'No games loaded yet!' : 'Nenhum jogo carregado ainda!', 'warning');
      return;
    }
    const candidates = this.allGames.filter(g => (g.rating && g.rating >= 4.7) || g.is_recomp || (g.popularity && g.popularity > 1500));
    const pool = candidates.length > 0 ? candidates : this.allGames;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    const isEn = this.currentLang === 'en-US';
    this.showToast(`${isEn ? 'AZMEUS picked' : 'AZMEUS escolheu'}: "${picked.title}"`, 'info');
    this.openModal(picked.id);
  }

// ==========================================================================
// Module: js/views/library-view.js
// ==========================================================================
/**
 * AZMEUS - Library View & Installed Games Management
 */

GameLinkerApp.prototype.renderLibraryView = function() {
    const isEn = this.currentLang === 'en-US';
    if (this.dom.paginationContainer) {
      this.dom.paginationContainer.innerHTML = '';
    }
    if (!this.libraryFilter) this.libraryFilter = 'all';
    if (this.librarySearch === undefined) this.librarySearch = '';

    const totalCount = this.library.length;
    const installedCount = this.library.filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed').length;
    const notInstalledCount = totalCount - installedCount;

    // Helper para verificar se um item é favorito
    const isItemFav = (i) => {
      if (!i) return false;
      if (this.favorites.has(i.id)) return true;
      if (i.game_id && this.favorites.has(i.game_id)) return true;
      const t = (i.title || '').trim().toLowerCase();
      const ct = this.cleanGameTitle(i.title || '').trim().toLowerCase();
      if (this.favorites.has(t) || this.favorites.has(ct)) return true;
      return false;
    };

    const libraryFavs = this.library.filter(i => isItemFav(i));

    // Incluir jogos favoritados no catálogo via lookup O(1) em gamesById (evita varrer 34k jogos)
    const catalogFavs = [];
    if (this.favorites.size > 0 && this.gamesById) {
      const existingIds = new Set(this.library.map(i => String(i.game_id || i.id)));
      const existingTitles = new Set(this.library.map(i => this.cleanGameTitle(i.title || '').toLowerCase().trim()));
      const seenFavGames = new Set();

      for (const favKey of this.favorites) {
        const g = this.gamesById.get(String(favKey));
        if (!g || seenFavGames.has(g.id)) continue;
        seenFavGames.add(g.id);
        const cTitle = g._cleanLower || this.cleanGameTitle(g.title || '').toLowerCase().trim();
        if (!existingIds.has(String(g.id)) && !existingTitles.has(cTitle)) {
          catalogFavs.push({
            id: 'fav_' + g.id,
            game_id: String(g.id),
            title: g.title,
            platform: g.platform || 'pc',
            executable_path: '',
            working_dir: '',
            launch_arguments: '',
            cover_url: g.coverUrl || this.clientCoverCache.get(cTitle) || '',
            banner_url: g.bannerUrl || '',
            added_at: new Date().toISOString(),
            total_play_time_seconds: 0,
            last_played_at: null,
            status: 'not_installed',
            uris: g.uris || [],
            file_size: g.fileSize || '',
            is_recomp: g.is_recomp || g.platform === 'recomp'
          });
        }
      }
    }

    const allFavItems = [...libraryFavs, ...catalogFavs];
    const favoritesCount = allFavItems.length;

    let filteredItems = this.library.slice();
    if (this.libraryFilter === 'installed') {
      filteredItems = filteredItems.filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed');
    } else if (this.libraryFilter === 'not_installed') {
      filteredItems = filteredItems.filter(i => !i.executable_path || i.executable_path.trim() === '' || i.status === 'not_installed');
    } else if (this.libraryFilter === 'favorites') {
      filteredItems = allFavItems;
    }

    if (this.librarySearch && this.librarySearch.trim() !== '') {
      const q = this.librarySearch.toLowerCase().trim();
      filteredItems = filteredItems.filter(i => (i.title || '').toLowerCase().includes(q));
    }

    let html = `
      <div class="library-section-header">
        <div class="library-header-info">
          <div class="library-icon-badge">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          </div>
          <div class="library-header-titles">
            <h2 class="library-title">${isEn ? 'My Game Library' : 'Minha Biblioteca de Jogos'}</h2>
            <p class="library-subtitle">${totalCount} ${isEn ? 'titles in collection' : 'títulos na coleção'} (${installedCount} ${isEn ? 'installed' : 'instalados'}, ${notInstalledCount} ${isEn ? 'uninstalled' : 'não instalados'}, ${favoritesCount} ${isEn ? 'favorites' : 'favoritos'})</p>
          </div>
        </div>
        <div class="library-header-actions" style="display:flex; align-items:center; gap:0.6rem;">
          <button id="btn-scan-pc-games" class="btn btn-secondary" style="display:inline-flex; align-items:center; gap:0.45rem;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span>${isEn ? 'Scan PC Games' : 'Escanear Jogos no PC'}</span>
          </button>
          <button id="btn-open-add-game-modal" class="btn btn-primary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>${isEn ? 'Add Local Game' : 'Adicionar Jogo Local'}</span>
          </button>
        </div>
      </div>

      <!-- Library Filter Bar -->
      <div class="library-filter-bar">
        <div class="library-filter-pills">
          <button class="library-pill-btn ${this.libraryFilter === 'all' ? 'active' : ''}" data-filter="all">
            <span>${isEn ? 'All Games' : 'Todos'}</span> (${totalCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'installed' ? 'active' : ''}" data-filter="installed">
            <span>${isEn ? 'Installed' : 'Instalados'}</span> (${installedCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'not_installed' ? 'active' : ''}" data-filter="not_installed">
            <span>${isEn ? 'Not Installed' : 'Não Instalados'}</span> (${notInstalledCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'favorites' ? 'active' : ''}" data-filter="favorites">
            <span>${isEn ? 'Favorites' : 'Favoritos'}</span> (${favoritesCount})
          </button>
        </div>
      </div>
    `;

    if (totalCount === 0 && this.libraryFilter !== 'favorites' && favoritesCount === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">${azIcon('gamepad', 42)}</div>
          <h2 class="empty-title">${isEn ? 'Your Library is Empty' : 'Sua Biblioteca Está Vazia'}</h2>
          <p class="empty-desc">
            ${isEn
              ? 'Scan your PC to automatically detect installed games, add custom executables, or add games from the Catalog directly to your library.'
              : 'Escaneie seu PC para detectar jogos instalados automaticamente, adicione executáveis manuais ou adicione jogos do Catálogo diretamente à sua biblioteca.'}
          </p>
          <div style="display:flex; gap:0.75rem; justify-content:center; margin-top:1.25rem;">
            <button id="btn-empty-scan-games" class="btn btn-primary btn-glow" style="display:inline-flex; align-items:center; gap:0.4rem;">
              ${azIcon('search', 14)} <span>${isEn ? 'Scan Games on PC' : 'Escanear Jogos no PC'}</span>
            </button>
            <button id="btn-empty-add-game" class="btn btn-secondary">
              ${azIcon('plus', 14)} ${isEn ? 'Add Manually' : 'Cadastrar Manualmente'}
            </button>
          </div>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (this.libraryFilter === 'favorites' && filteredItems.length === 0) {
      html += `
        <div class="empty-state" style="padding: 3rem 1rem;">
          <div class="empty-icon-wrap">${azIcon('star', 36)}</div>
          <h2 class="empty-title" style="font-size: 1.15rem;">${isEn ? 'No Favorite Games' : 'Nenhum Jogo Favorito'}</h2>
          <p class="empty-desc" style="font-size: 0.88rem;">${isEn ? 'Click the star icon on any game in the Catalog or Library to save it here.' : 'Clique no ícone de estrela em qualquer jogo do Catálogo ou Biblioteca para salvá-lo aqui.'}</p>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (filteredItems.length === 0) {
      html += `
        <div class="empty-state" style="padding: 3rem 1rem;">
          <div class="empty-icon-wrap">${azIcon('search', 36)}</div>
          <h2 class="empty-title" style="font-size: 1.15rem;">${isEn ? 'No games matched the filter' : 'Nenhum jogo encontrado com esse filtro'}</h2>
          <p class="empty-desc" style="font-size: 0.88rem;">${isEn ? 'Try selecting "All Games" or clearing the search box.' : 'Tente selecionar "Todos os Jogos" ou limpar a busca.'}</p>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (this.viewMode === 'list') {
      html += `
        <div class="games-table-wrapper library-table-wrapper">
          <table class="games-table library-table">
            <thead>
              <tr>
                <th class="col-cover">${isEn ? 'Cover' : 'Capa'}</th>
                <th class="col-title">${isEn ? 'Game Title' : 'Título do Jogo'}</th>
                <th class="col-platform">${isEn ? 'Platform' : 'Plataforma'}</th>
                <th class="col-playtime">${isEn ? 'Playtime' : 'Tempo de Jogo'}</th>
                <th class="col-status">${isEn ? 'Status' : 'Estado'}</th>
                <th class="col-actions">${isEn ? 'Actions' : 'Ações'}</th>
              </tr>
            </thead>
            <tbody>
      `;

      filteredItems.forEach(item => {
        const isCloudOnly = item.status === 'cloud_only';
        const isUninstalled = !isCloudOnly && (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed');
        const isRunning = !isCloudOnly && !isUninstalled && this.runningSessions.has(item.id);
        const isMissing = !isCloudOnly && !isUninstalled && item.status === 'missing_executable';

        let statusClass = 'ready';
        let statusLabel = isEn ? 'Ready' : 'Pronto';
        if (isCloudOnly) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'Cloud Library' : 'Na Nuvem';
        } else if (isUninstalled) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'In Library' : 'Na Biblioteca';
        } else if (isRunning) {
          statusClass = 'running';
          statusLabel = isEn ? 'Running' : 'Em Execução';
        } else if (isMissing) {
          statusClass = 'missing';
          statusLabel = isEn ? 'Missing Executable' : 'Executável Ausente';
        }

        const cleanTitle = this.cleanGameTitle(item.title || '').toLowerCase().trim();
        const rawTitle = (item.title || '').toLowerCase().trim();
        const heroCached = item.bannerUrl || item.banner_url || item.hero_url || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
        const resolvedCover = heroCached || item.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || '';
        const playtimeStr = this.formatPlaytime(item.total_play_time_seconds || 0);

        const uris = item.uris || [];
        const magnetUri = uris.find(u => u.startsWith('magnet:'));
        const directUri = uris.find(u => !u.startsWith('magnet:'));
        const cardGameId = String(item.game_id || item.id);

        html += `
          <tr data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}">
            <td class="col-cover" style="vertical-align: middle;">
              <div class="library-table-cover-wrap">
                ${resolvedCover
                  ? `<img src="${this.escapeHtml(resolvedCover)}" alt="${this.escapeHtml(item.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                     <span style="display:none; color:var(--text-muted);">${azIcon('gamepad', 22)}</span>`
                  : `<span style="color:var(--text-muted);">${azIcon('gamepad', 22)}</span>`
                }
              </div>
            </td>
            <td class="col-title" style="vertical-align: middle;">
              <div class="table-title" style="font-size: 1.05rem; font-weight: 700; color: var(--text-white); cursor: pointer; line-height: 1.3;" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}">
                ${this.escapeHtml(item.title)}
              </div>
              <div class="table-title-meta library-title-meta">
                <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff;">
                  ${(item.platform || 'PC').toUpperCase()}
                </span>
                <span class="library-card-status-pill ${statusClass}" style="position: static; display: inline-flex;">
                  <span class="status-dot-sm ${statusClass}"></span>
                  <span>${statusLabel}</span>
                </span>
                <span class="meta-playtime-badge">
                  ${isUninstalled ? (item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')) : playtimeStr}
                </span>
              </div>
            </td>
            <td class="col-platform" style="vertical-align: middle;">
              <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff; font-size: 0.76rem; font-weight: 700; padding: 3px 8px;">
                ${(item.platform || 'PC').toUpperCase()}
              </span>
            </td>
            <td class="col-playtime" style="vertical-align: middle; color: var(--text-secondary); font-size: 0.92rem; font-weight: 600;">
              ${isUninstalled ? (item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')) : playtimeStr}
            </td>
            <td class="col-status" style="vertical-align: middle;">
              <span class="library-card-status-pill ${statusClass}" style="position: static; display: inline-flex; padding: 0.35rem 0.75rem; font-size: 0.78rem;">
                <span class="status-dot-sm ${statusClass}"></span>
                <span>${statusLabel}</span>
              </span>
            </td>
            <td class="col-actions" style="vertical-align: middle; text-align: right;">
              <div style="display: inline-flex; align-items: center; gap: 0.45rem; justify-content: flex-end;">
                ${!isUninstalled ? `
                  <button class="btn btn-primary btn-sm ${isRunning ? 'btn-kill' : ''}" data-action="launch-installed" data-inst-id="${item.id}" ${isMissing && !isRunning ? 'disabled' : ''}>
                    <span>${isRunning ? (isEn ? 'End' : 'Encerrar') : (isEn ? 'Play' : 'Jogar')}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}" title="${isEn ? 'Configure' : 'Configurar'}">
                    <span>${azIcon('settings', 13)}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(item.working_dir || item.executable_path)}" title="${isEn ? 'Folder' : 'Pasta'}">
                    <span>${azIcon('folder', 13)}</span>
                  </button>
                ` : (magnetUri ? `
                  <button class="btn btn-magnet btn-sm" data-action="download-lib-torrent" data-inst-id="${item.id}">
                    <span>${azIcon('zap', 13)} Magnet</span>
                  </button>
                ` : (directUri ? `
                  <button class="btn btn-direct btn-sm" data-action="download-lib-direct" data-inst-id="${item.id}">
                    <span>${azIcon('download', 13)} DDL</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}">
                    <span>${azIcon('link', 13)} Exe</span>
                  </button>
                `))}
                <button class="btn btn-ghost btn-sm btn-fav-card ${isItemFav(item) ? 'is-fav' : ''}" data-action="toggle-fav-installed" data-inst-id="${item.id}" data-game-id="${item.game_id || ''}" title="${isItemFav(item) ? (isEn ? 'Remove from favorites' : 'Remover dos favoritos') : (isEn ? 'Add to favorites' : 'Adicionar aos favoritos')}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="${isItemFav(item) ? '#eab308' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
                <button class="btn btn-ghost btn-sm" data-action="delete-installed" data-inst-id="${item.id}" title="${isEn ? 'Remove from library' : 'Remover da biblioteca'}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      });

      html += `
            </tbody>
          </table>
        </div>
      `;
    } else {
      html += '<div class="games-grid" style="padding: 1.5rem 2rem;">';
      filteredItems.forEach(item => {
        const isCloudOnly = item.status === 'cloud_only';
        const isUninstalled = !isCloudOnly && (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed');
        const isRunning = !isCloudOnly && !isUninstalled && this.runningSessions.has(item.id);
        const isMissing = !isCloudOnly && !isUninstalled && item.status === 'missing_executable';

        let statusClass = 'ready';
        let statusLabel = isEn ? 'Ready' : 'Pronto';
        if (isCloudOnly) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'Cloud Library' : 'Na Nuvem';
        } else if (isUninstalled) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'In Library' : 'Na Biblioteca';
        } else if (isRunning) {
          statusClass = 'running';
          statusLabel = isEn ? 'Running' : 'Em Execução';
        } else if (isMissing) {
          statusClass = 'missing';
          statusLabel = isEn ? 'Missing Executable' : 'Executável Ausente';
        }

        const cleanTitle = this.cleanGameTitle(item.title || '').toLowerCase().trim();
        const rawTitle = (item.title || '').toLowerCase().trim();
        const heroCached = item.banner_url || item.hero_url || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
        const portraitCached = item.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
        // Penpot 03 · Library (Grid 2:3) prefers SteamGridDB 2:3 portrait cover
        const resolvedCover = portraitCached || heroCached || '';
        const hasCover = !!resolvedCover;

        const playtimeStr = this.formatPlaytime(item.total_play_time_seconds || 0);

        // Links de download
        const uris = item.uris || [];
        const magnetUri = uris.find(u => u.startsWith('magnet:'));
        const directUri = uris.find(u => !u.startsWith('magnet:'));

        const cardGameId = String(item.game_id || item.id);

        html += `
          <article class="library-card ${statusClass}" data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
            <div class="library-card-status-pill ${statusClass}">
              <span class="status-dot-sm ${statusClass}"></span>
              <span>${statusLabel}</span>
            </div>

            <div class="card-cover-wrap ${hasCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(item.title)}" data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
              <div class="card-cover-placeholder">
                <span>${azIcon('gamepad', 26)}</span>
              </div>
              <img class="card-cover-img ${hasCover ? 'loaded' : ''}" ${hasCover ? `src="${this.escapeHtml(resolvedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(item.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            </div>

            <div class="card-content-body">
              <div class="card-top">
                <div class="card-badges">
                  <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff;">
                    ${(item.platform || 'PC').toUpperCase()}
                  </span>
                  ${isUninstalled ? `<span class="tag-badge" style="background: rgba(192, 132, 252, 0.15); color: #c084fc;">${isEn ? 'Not Installed' : 'Não Instalado'}</span>` : ''}
                </div>
              </div>

              <div class="card-title-wrap">
                <h3 class="game-title" title="${this.escapeHtml(item.title)}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
                  ${this.escapeHtml(item.title)}
                </h3>
              </div>

              <div class="library-playtime-row">
                ${isUninstalled ? `
                  <span>${isEn ? 'Size:' : 'Tamanho:'}</span>
                  <strong>${item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')}</strong>
                ` : `
                  <span>${isEn ? 'Playtime:' : 'Tempo:'}</span>
                  <strong>${playtimeStr}</strong>
                `}
              </div>

              <!-- Ação Principal -->
              <div class="card-actions" style="margin-top: 0.75rem;">
                ${!isUninstalled ? `
                  <button class="btn-play-game ${isRunning ? 'btn-kill' : ''}" data-action="launch-installed" data-inst-id="${item.id}" ${isMissing && !isRunning ? 'disabled' : ''}>
                    <span>${isRunning ? (isEn ? 'End Process' : 'Encerrar') : (isEn ? 'Play' : 'Jogar')}</span>
                  </button>
                ` : (magnetUri ? `
                  <button class="btn btn-magnet" data-action="download-lib-torrent" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Download Torrent' : 'Baixar Torrent'}</span>
                  </button>
                ` : (directUri ? `
                  <button class="btn btn-direct" data-action="download-lib-direct" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Download Game' : 'Baixar Jogo'}</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary" data-action="edit-installed" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Link Executable (.exe)' : 'Vincular Executável (.exe)'}</span>
                  </button>
                `))}
              </div>

              <!-- Ações Secundárias -->
              <div class="card-actions" style="margin-top: 0.5rem; justify-content: space-between;">
                ${!isUninstalled ? `
                  <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" title="${isEn ? 'View Game Profile' : 'Ver Perfil do Jogo'}">
                    <span>${isEn ? 'Details' : 'Detalhes'}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}" title="${isEn ? 'Configure game' : 'Configurar jogo'}">
                    <span>${isEn ? 'Configure' : 'Configurar'}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(item.working_dir || item.executable_path)}" title="${isEn ? 'Open folder in Explorer' : 'Abrir pasta no Explorer'}">
                    <span>${isEn ? 'Folder' : 'Pasta'}</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" title="${isEn ? 'View Game Profile' : 'Ver Perfil do Jogo'}">
                    <span>${isEn ? 'Details' : 'Detalhes'}</span>
                  </button>
                `}
                <button class="btn btn-ghost btn-sm btn-fav-card ${isItemFav(item) ? 'is-fav' : ''}" data-action="toggle-fav-installed" data-inst-id="${item.id}" data-game-id="${item.game_id || ''}" title="${isItemFav(item) ? (isEn ? 'Remove from favorites' : 'Remover dos favoritos') : (isEn ? 'Add to favorites' : 'Adicionar aos favoritos')}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="${isItemFav(item) ? '#eab308' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
                <button class="btn btn-ghost btn-sm" data-action="delete-installed" data-inst-id="${item.id}" title="${isEn ? 'Remove from library' : 'Remover da biblioteca'}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </div>
          </article>
        `;
      });
      html += '</div>';
    }
    this.dom.container.innerHTML = html;
    this.attachLibraryHeaderEvents();

    // Lazy load de capas faltantes
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        const img = wrap.querySelector('.card-cover-img');
        if (img && !img.dataset.loaded) {
          this.coverObserver.observe(wrap);
        }
      });
    }
  }

GameLinkerApp.prototype.attachLibraryHeaderEvents = function() {
    const addBtn = document.getElementById('btn-open-add-game-modal');
    if (addBtn) addBtn.onclick = () => this.openAddGameModal();
    const emptyAddBtn = document.getElementById('btn-empty-add-game');
    if (emptyAddBtn) emptyAddBtn.onclick = () => this.openAddGameModal();
    const scanBtn = document.getElementById('btn-scan-pc-games');
    if (scanBtn) scanBtn.onclick = () => this.openScanModal();
    const emptyScanBtn = document.getElementById('btn-empty-scan-games');
    if (emptyScanBtn) emptyScanBtn.onclick = () => this.openScanModal();

    // Filtros de tabs da biblioteca
    const filterPills = this.dom.container.querySelectorAll('.library-pill-btn');
    filterPills.forEach(btn => {
      btn.onclick = () => {
        this.libraryFilter = btn.dataset.filter || 'all';
        this.renderLibraryView();
      };
    });
  }

GameLinkerApp.prototype.updateLibraryBadge = function() {
    if (this.dom.libraryBadge) {
      this.dom.libraryBadge.textContent = this.library.length;
    }
    this.renderSidebarLibraryList?.();
  }

GameLinkerApp.prototype.renderSidebarLibraryList = function() {
    const listEl = document.getElementById('sidebar-library-list');
    const countEl = document.getElementById('sidebar-lib-count');
    const searchEl = document.getElementById('sidebar-library-search');
    if (!listEl) return;

    if (searchEl && !searchEl.dataset.bound) {
      searchEl.dataset.bound = 'true';
      searchEl.addEventListener('input', () => {
        this._sidebarLibraryQuery = (searchEl.value || '').toLowerCase().trim();
        this.renderSidebarLibraryList();
      });
    }

    const items = Array.isArray(this.library) ? this.library : [];
    if (countEl) countEl.textContent = items.length;
    const q = (this._sidebarLibraryQuery || '').trim();
    const filtered = q ? items.filter(i => (i.title || '').toLowerCase().includes(q)) : items;

    const isEn = this.currentLang === 'en-US';
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="sidebar-lib-empty">${q ? (isEn ? 'No matches.' : 'Sem correspondências.') : (isEn ? 'Add or download games to see them here.' : 'Adicione ou baixe jogos para aparecerem aqui.')}</div>`;
      return;
    }

    const sorted = filtered.slice().sort((a, b) => {
      const ta = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const tb = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      return tb - ta;
    }).slice(0, 60);

    this.clientIconCache = this.clientIconCache || new Map();
    this._iconFetchingSet = this._iconFetchingSet || new Set();

    const activeId = this.activeModalGame?.id ? String(this.activeModalGame.id) : null;
    let html = '';
    const missingIconItems = [];
    sorted.forEach(item => {
      const targetId = item.game_id || item.id;
      const clean = this.cleanGameTitle ? this.cleanGameTitle(item.title || '').toLowerCase().trim() : (item.title || '').toLowerCase().trim();
      const cachedIcon = this.clientIconCache.get(clean);
      const thumb = item.icon_url || cachedIcon || item.cover_url || this.clientCoverCache?.get(clean) || 'icons/icon.png';
      if (!item.icon_url && !cachedIcon && item.title && !this._iconFetchingSet.has(clean)) {
        missingIconItems.push({ clean, title: item.title, targetId: String(targetId) });
      }
      const plat = (item.platform || 'PC').toUpperCase();
      const isInstReady = !!(item.executable_path && item.executable_path.trim() !== '' && item.status !== 'not_installed');
      const isRecompItem = item.is_recomp || item.platform === 'recomp';
      const dotClass = isInstReady ? (isRecompItem ? 'is-recomp' : 'is-ready') : 'is-idle';
      const playStr = item.total_play_time_seconds ? this.formatPlaytime(item.total_play_time_seconds) : (isInstReady ? (isEn ? 'Ready' : 'Pronto') : (isEn ? 'Queued' : 'Na fila'));
      const isActive = activeId && (String(targetId) === activeId || String(item.id) === activeId);

      html += `
        <button type="button" class="sidebar-lib-item ${isActive ? 'is-active' : ''}" data-sidebar-game-id="${this.escapeHtml(String(targetId))}" data-sidebar-inst-id="${this.escapeHtml(String(item.id))}" data-sidebar-clean="${this.escapeHtml(clean)}" title="${this.escapeHtml(item.title)}">
          <img class="sidebar-lib-thumb" src="${this.escapeHtml(thumb)}" alt="" loading="lazy" onerror="this.src='icons/icon.png'">
          <div class="sidebar-lib-meta">
            <span class="sidebar-lib-name">${this.escapeHtml(item.title || 'Jogo')}</span>
            <span class="sidebar-lib-sub">${this.escapeHtml(plat)} • ${this.escapeHtml(playStr)}</span>
          </div>
          <span class="sidebar-lib-status-dot ${dotClass}"></span>
        </button>
      `;
    });
    listEl.innerHTML = html;

    if (missingIconItems.length > 0) {
      const batch = missingIconItems.slice(0, 12);
      const workers = Array.from({ length: Math.min(4, batch.length) }, async () => {
        while (batch.length > 0) {
          const entry = batch.shift();
          if (!entry) break;
          const { clean, title } = entry;
          this._iconFetchingSet.add(clean);
          try {
            const res = await apiFetch(`/api/game-icon?title=${encodeURIComponent(title)}`);
            if (!res.ok) continue;
            const data = await res.json();
            if (data?.success && data.iconUrl) {
              if (this.clientIconCache.size >= 500 && !this.clientIconCache.has(clean)) {
                const oldest = this.clientIconCache.keys().next().value;
                if (oldest !== undefined) this.clientIconCache.delete(oldest);
              }
              this.clientIconCache.set(clean, data.iconUrl);
              listEl.querySelectorAll('.sidebar-lib-item').forEach(btn => {
                if (btn.dataset.sidebarClean === clean) {
                  const img = btn.querySelector('.sidebar-lib-thumb');
                  if (img) img.src = data.iconUrl;
                }
              });
            }
          } catch {}
        }
      });
      Promise.allSettled(workers);
    }

    listEl.querySelectorAll('.sidebar-lib-item').forEach(btn => {
      btn.onclick = () => {
        const gId = btn.dataset.sidebarGameId;
        const iId = btn.dataset.sidebarInstId;
        this.closeProfilesModal?.();
        this.closeSettingsModal?.();
        document.getElementById('downloads-modal')?.classList.add('hidden');
        const inst = this.library.find(x => String(x.id) === String(iId));
        let found = this.getGameById?.(gId) || this.getGameById?.(iId);
        const keyOf = (t) => (this.canonicalGameKey ? this.canonicalGameKey(t || '') : (t || '').toLowerCase().trim());
        if (inst && found && inst.title && found.title && keyOf(found.title) !== keyOf(inst.title)) {
          const instKey = keyOf(inst.title);
          const exactByTitle = this.allGames?.find(g => keyOf(g.title) === instKey);
          if (exactByTitle) {
            return this.openModal(exactByTitle.id, exactByTitle);
          }
        }
        if (found) {
          this.openModal(found.id);
        } else if (inst) {
          this.openModal(inst.game_id || inst.id);
        }
      };
    });
  }

// ==========================================================================
// Module: js/views/downloads-view.js
// ==========================================================================
/**
 * AZMEUS - Downloads & Queue Management View
 */

GameLinkerApp.prototype.getNetworkBandwidthStats = function(pushSample = false) {
    const activeDirect = (this.downloads || []).filter(t => t.status === 'downloading' || t.status === 'connecting' || t.status === 'queued').length;
    const activeTorrents = (this.torrentTasks || []).filter(t => t.status === 'downloading' || t.status === 'connecting' || t.status === 'queued').length;
    const completedDirect = (this.downloads || []).filter(t => t.status === 'completed').length;
    const completedTorrents = (this.torrentTasks || []).filter(t => t.status === 'completed').length;
    const totalActive = activeDirect + activeTorrents;
    const totalCompleted = completedDirect + completedTorrents;

    let totalBytesPerSec = 0;
    (this.downloads || []).forEach(t => {
      if (t.status === 'downloading') {
        totalBytesPerSec += (Number(t.speed_bytes_per_sec || t.speed_bps || t.downloadSpeed || 0) || 0);
      }
    });
    (this.torrentTasks || []).forEach(t => {
      if (t.status === 'downloading') {
        totalBytesPerSec += (Number(t.downloadSpeed || t.speed_bps || t.speed_bytes_per_sec || 0) || 0);
      }
    });
    const speedMBs = totalBytesPerSec / (1024 * 1024);

    if (!Array.isArray(this._speedHistory)) this._speedHistory = new Array(60).fill(0);
    if (pushSample) {
      this._speedHistory.push(speedMBs);
      while (this._speedHistory.length > 60) this._speedHistory.shift();
    }
    const peakMBs = Math.max(0.1, ...this._speedHistory);
    const pts = this._speedHistory.map((v, idx) => {
      const x = (idx / Math.max(1, this._speedHistory.length - 1)) * 400;
      const y = 40 - Math.min(1, v / peakMBs) * 34;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    return { totalActive, totalCompleted, speedMBs, peakMBs, pts };
  };

GameLinkerApp.prototype.updateLiveNetworkMetrics = function(pushSample = false) {
    const isEn = this.currentLang === 'en-US';
    const { totalActive, totalCompleted, speedMBs, peakMBs, pts } = this.getNetworkBandwidthStats(pushSample);

    // Always update global Topbar live net pill on every page
    const netSpeedEl = document.getElementById('topbar-net-speed');
    const netPillEl = document.getElementById('topbar-net-pill');
    if (netSpeedEl) netSpeedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (netPillEl) netPillEl.classList.toggle('is-idle', totalActive === 0 && speedMBs < 0.05);

    // Update Downloads KPIs & 60s Sparkline via direct DOM when Downloads view/modal is open
    const activeEl = document.getElementById('dl-kpi-active');
    const speedEl = document.getElementById('dl-kpi-speed');
    const completedEl = document.getElementById('dl-kpi-completed');
    const peakEl = document.getElementById('dl-sparkline-peak');
    const polyEl = document.getElementById('dl-sparkline-polyline');
    const subEl = document.getElementById('dl-subtitle');

    if (activeEl) activeEl.textContent = String(totalActive);
    if (speedEl) speedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (completedEl) completedEl.textContent = String(totalCompleted);
    if (peakEl) peakEl.textContent = `PEAK ${peakMBs.toFixed(1)} MB/s`;
    if (polyEl) polyEl.setAttribute('points', pts);
    if (subEl) subEl.textContent = `${totalActive} ${isEn ? 'in progress' : 'em andamento'} • ${totalCompleted} ${isEn ? 'completed' : 'concluídos'}`;
  };

GameLinkerApp.prototype.startGlobalLiveSpeedLoop = function() {
    if (this._liveSpeedTimer) clearTimeout(this._liveSpeedTimer);
    const tick = () => {
      const hasActive = (this.downloads || []).some(d => d.status === 'downloading' || d.status === 'queued' || d.status === 'connecting') ||
                        (this.torrentTasks || []).some(t => t.status === 'downloading' || t.status === 'queued' || t.status === 'connecting');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const hasNonZeroHistory = Array.isArray(this._speedHistory) && this._speedHistory[this._speedHistory.length - 1] > 0;
      if (hasActive || isViewVisible || hasNonZeroHistory) {
        this.updateLiveNetworkMetrics(true);
        this._liveSpeedTimer = setTimeout(tick, 1000);
      } else {
        this._liveSpeedTimer = setTimeout(tick, 8000);
      }
    };
    this._liveSpeedTimer = setTimeout(tick, 1000);
  };

GameLinkerApp.prototype.renderDownloadsView = function(targetContainer) {
    const isEn = this.currentLang === 'en-US';
    const target = targetContainer || (this.bigPictureActive && document.getElementById('downloads-modal-body')) || this.dom.container;
    if (!target) return;

    const { totalActive, totalCompleted, speedMBs, peakMBs, pts } = this.getNetworkBandwidthStats(false);

    // Update topbar live net pill immediately
    const netSpeedEl = document.getElementById('topbar-net-speed');
    const netPillEl = document.getElementById('topbar-net-pill');
    if (netSpeedEl) netSpeedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (netPillEl) netPillEl.classList.toggle('is-idle', totalActive === 0 && speedMBs < 0.05);

    let html = `
      <div class="downloads-section-header">
        <div class="downloads-header-info">
          <div class="downloads-icon-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </div>
          <div class="downloads-header-titles">
            <h2 class="downloads-title">${isEn ? 'Downloads & Queue Manager' : 'Gerenciador de Downloads & Fila'}</h2>
            <p id="dl-subtitle" class="downloads-subtitle">${totalActive} ${isEn ? 'in progress' : 'em andamento'} • ${totalCompleted} ${isEn ? 'completed' : 'concluídos'}</p>
          </div>
        </div>
        <div class="downloads-header-actions">
          <button id="btn-open-catalog-from-dl" class="btn btn-secondary btn-sm" data-action="goto-catalog">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            <span>${isEn ? 'Explore Catalog' : 'Explorar Catálogo'}</span>
          </button>
        </div>
      </div>

      <div class="dl-kpi-grid">
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'ACTIVE TRANSFERS' : 'TRANSFERÊNCIAS ATIVAS'}</span>
          <span id="dl-kpi-active" class="dl-kpi-val is-cyan">${totalActive}</span>
        </div>
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'CURRENT SPEED' : 'VELOCIDADE ATUAL'}</span>
          <span id="dl-kpi-speed" class="dl-kpi-val is-green">${speedMBs.toFixed(1)} MB/s</span>
        </div>
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'COMPLETED' : 'CONCLUÍDOS'}</span>
          <span id="dl-kpi-completed" class="dl-kpi-val">${totalCompleted}</span>
        </div>
        <div class="dl-kpi-card dl-sparkline-card">
          <div class="dl-sparkline-head">
            <span class="dl-kpi-lbl">${isEn ? 'NETWORK BANDWIDTH (60S)' : 'LARGURA DE BANDA (60S)'}</span>
            <span id="dl-sparkline-peak" class="dl-sparkline-peak">PEAK ${peakMBs.toFixed(1)} MB/s</span>
          </div>
          <svg class="dl-sparkline-svg" viewBox="0 0 400 44" preserveAspectRatio="none">
            <polyline id="dl-sparkline-polyline" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
          </svg>
        </div>
      </div>
    `;

    const hasAnyDownloads = (this.downloads && this.downloads.length > 0) || (this.torrentTasks && this.torrentTasks.length > 0);

    if (!hasAnyDownloads) {
      html += `
        <div class="empty-state">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </div>
          <h2 class="empty-title">${isEn ? 'No Active Downloads' : 'Nenhum Download em Andamento'}</h2>
          <p class="empty-desc">
            ${isEn 
              ? 'You have not started any downloads yet. In the catalog, select any game and click "Download Torrent in Launcher" or "Download in Launcher" to start direct downloading.'
              : 'Você ainda não iniciou downloads. No catálogo, clique em qualquer jogo e selecione "Baixar Torrent no Launcher" para realizar o download nativo com fila e progresso em tempo real.'}
          </p>
          <button id="btn-empty-goto-catalog" class="btn btn-primary btn-lg" data-action="goto-catalog" style="margin-top: 1.5rem;">
            <span>${isEn ? 'Explore Game Catalog' : 'Explorar Catálogo de Jogos'}</span>
          </button>
        </div>
      `;
      target.innerHTML = html;
      const b1 = target.querySelector('#btn-empty-goto-catalog');
      if (b1) {
        b1.onclick = () => {
          if (this.bigPictureActive) {
            this.closeDownloadsModal();
            this.filterBigPictureCategory('all');
          } else {
            this.switchView('catalog');
          }
        };
      }
      const b2 = target.querySelector('#btn-open-catalog-from-dl');
      if (b2) {
        b2.onclick = () => {
          if (this.bigPictureActive) {
            this.closeDownloadsModal();
            this.filterBigPictureCategory('all');
          } else {
            this.switchView('catalog');
          }
        };
      }
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      return;
    }

    let torrentList = this.torrentTasks || [];
    let directList = this.downloads || [];

    if (this.downloadsSearchQuery) {
      const q = this.downloadsSearchQuery.trim().toLowerCase();
      torrentList = torrentList.filter(t => (t.title && t.title.toLowerCase().includes(q)) || (t.infoHash && t.infoHash.toLowerCase().includes(q)));
      directList = directList.filter(t => (t.title && t.title.toLowerCase().includes(q)) || (t.file_name && t.file_name.toLowerCase().includes(q)));
    }

    if (this.downloadsSearchQuery && torrentList.length === 0 && directList.length === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-icon-wrap">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <h2 class="empty-title">${isEn ? 'No downloads match your search' : 'Nenhum download encontrado'}</h2>
          <p class="empty-desc">${isEn ? 'No tasks matching' : 'Nenhum item corresponde à busca'}: "${this.escapeHtml(this.downloadsSearchQuery)}"</p>
          <button class="btn btn-secondary btn-sm" onclick="app.clearDownloadsSearch()" style="margin-top: 1rem;">${isEn ? 'Clear Search' : 'Limpar Busca'}</button>
        </div>
      `;
      target.innerHTML = html;
      return;
    }

    html += `<div class="downloads-list">`;

    // 1. Torrents ativos / concluídos
    torrentList.forEach(task => {
      const isConnecting = task.status === 'connecting';
      const isDownloading = task.status === 'downloading' || isConnecting;
      const isPaused = task.status === 'paused';
      const isSeeding = task.status === 'seeding';
      const isCompleted = task.status === 'completed' || isSeeding;
      const isError = task.status === 'error';

      const downloadedStr = this.formatBytes(task.downloaded);
      const totalStr = task.total > 0 ? this.formatBytes(task.total) : (isEn ? 'Calculating...' : 'Calculando...');
      const speedMB = ((task.downloadSpeed || 0) / (1024 * 1024)).toFixed(2);
      const upSpeedMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
      const uploadedStr = this.formatBytes(task.uploaded || 0);
      const progress = isCompleted ? 100 : Math.min(100, Math.round((task.progress || 0) * 100));
      const peers = task.numPeers || 0;
      const eta = this.formatEta(task.timeRemaining);

      let statusPillClass = 'downloading';
      let statusLabel = isConnecting
        ? (isEn ? 'Searching torrent...' : 'A procurar torrent...')
        : (isEn ? `Downloading (${progress}%)` : `Baixando (${progress}%)`);
      if (isPaused) { statusPillClass = 'paused'; statusLabel = isEn ? 'Paused' : 'Pausado'; }
      else if (isSeeding) { statusPillClass = 'completed'; statusLabel = isEn ? `Seeding (UP ${upSpeedMB} MB/s)` : `Semeando (UP ${upSpeedMB} MB/s)`; }
      else if (isCompleted) { statusPillClass = 'completed'; statusLabel = isEn ? 'Completed' : 'Concluído'; }
      else if (isError) { statusPillClass = 'error'; statusLabel = isEn ? 'Error' : 'Erro'; }

      let speedPeersText = `${speedMB} MB/s • ${peers} peers • ${eta}`;
      if (isConnecting) {
        speedPeersText = isEn ? 'Searching peers and torrent metadata (DHT / Trackers)...' : 'A procurar peers e metadados do torrent (DHT / Trackers)...';
      } else if (isDownloading && speedMB === '0.00' && peers === 0) {
        speedPeersText = isEn ? 'Connecting to peers / Initializing...' : 'Conectando aos pares / Iniciando...';
      }

      const hashKey = task.infoHash || task.id;
      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const rawTitle = (task.title || '').toLowerCase().trim();
      const resolvedCover = task.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';

      if (!resolvedCover && cleanTitle) {
        apiFetch(`/api/cover?title=${encodeURIComponent(cleanTitle)}`)
          .then(r => r.json())
          .then(data => {
            if (data && data.success && data.coverUrl) {
              this.clientCoverCache.set(cleanTitle, data.coverUrl);
              const img = document.querySelector(`#torrent-card-${hashKey} .download-task-thumb`);
              if (img) {
                img.src = data.coverUrl;
                img.style.display = 'block';
                const ph = img.parentElement?.querySelector('.download-task-thumb-placeholder');
                if (ph) ph.style.display = 'none';
              }
            }
          }).catch(() => {});
      }

      html += `
        <div class="download-task-card" id="torrent-card-${hashKey}">
          <div class="download-task-main-layout">
            <div class="download-task-thumb-wrap">
              ${resolvedCover 
                ? `<img class="download-task-thumb" src="${resolvedCover}" alt="${this.escapeHtml(task.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                   <div class="download-task-thumb-placeholder" style="display:none;">${azIcon('gamepad', 22)}</div>`
                : `<img class="download-task-thumb" alt="${this.escapeHtml(task.title)}" style="display:none;" onerror="this.style.display='none';">
                   <div class="download-task-thumb-placeholder">${azIcon('gamepad', 22)}</div>`
              }
            </div>
            <div class="download-task-content">
              <div class="download-task-header">
                <div class="download-task-title-group">
                  <span class="status-indicator-dot ${statusPillClass}"></span>
                  <div style="min-width: 0;">
                    <h3 class="download-task-title" title="${this.escapeHtml(task.title)}">${this.escapeHtml(task.title)}</h3>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">
                      Torrent P2P • ${task.platform ? task.platform.toUpperCase() : 'PC'} ${task.infoHash ? `• BTIH: ${task.infoHash.slice(0, 10)}...` : ''}
                    </span>
                  </div>
                </div>
                <span class="download-task-status-pill ${statusPillClass}">${statusLabel}</span>
              </div>

              <div class="download-progress-track">
                <div class="download-progress-fill ${isCompleted ? 'completed' : ''} ${(isConnecting || (isDownloading && task.total <= 0)) ? 'indeterminate' : ''}" style="width: ${(isConnecting || (isDownloading && task.total <= 0)) ? 100 : progress}%;"></div>
              </div>

              <div class="download-task-meta-row">
                <div>
                  ${isSeeding
                    ? `${isEn ? 'Seeding' : 'A semear'} • UP ${upSpeedMB} MB/s (${uploadedStr} ${isEn ? 'uploaded' : 'enviados'}) • ${peers} peers`
                    : (isCompleted 
                        ? `${isEn ? 'Finished size' : 'Tamanho final'}: ${downloadedStr} • ${this.escapeHtml(task.path || 'Downloads')}` 
                        : (isError
                            ? `<span style="color: var(--accent-danger);">${this.escapeHtml(task.error || (isEn ? 'Download failed' : 'Falha no download'))}</span>`
                            : (isConnecting ? speedPeersText : `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedPeersText}`)))}
                </div>
                <div class="download-task-actions">
                  ${isDownloading ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.pauseTorrent('${hashKey}')">${azIcon('pause', 12)} ${isEn ? 'Pause' : 'Pausar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}')">${azIcon('close', 12)} ${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isPaused ? `
                    <button class="btn btn-primary btn-sm" onclick="app.resumeTorrent('${hashKey}')">${azIcon('play', 12)} ${isEn ? 'Resume' : 'Continuar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}')">${azIcon('close', 12)} ${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isSeeding ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.stopTorrentSeeding('${hashKey}')">${azIcon('pause', 12)} ${isEn ? 'Stop Seeding' : 'Parar Seeding'}</button>
                  ` : ''}
                  ${isCompleted ? `
                    ${/\.iso$/i.test(task.name || task.title || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.mountDownloadIso('${hashKey}')">${azIcon('hardDrive', 12)} ${isEn ? 'Mount ISO' : 'Montar ISO'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" data-action="inspect-dl-link" data-task-id="${this.escapeHtml(hashKey)}" data-path="${this.escapeHtml(task.path || '')}">${azIcon('link', 12)} ${isEn ? 'Link Game' : 'Vincular'}</button>
                    <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(task.path || '')}">${isEn ? 'Open Folder' : 'Abrir Pasta'}</button>
                    <button class="btn btn-primary btn-sm" onclick="app.switchView('library')">${isEn ? 'View in Library' : 'Ver na Biblioteca'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                  ${isError ? `
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    // 2. Downloads diretos (DDL)
    directList.forEach(task => {
      const isDownloading = task.status === 'downloading';
      const isPaused = task.status === 'paused';
      const isCompleted = task.status === 'completed';
      const isError = task.status === 'error';

      const totalKnown = task.total_bytes > 0;
      const downloadedStr = this.formatBytes(task.downloaded_bytes);
      const totalStr = totalKnown ? this.formatBytes(task.total_bytes) : (isEn ? 'unknown size' : 'tamanho desconhecido');
      const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      const progress = totalKnown ? Math.min(100, Math.round(task.progress_percent || 0)) : 0;

      let statusPillClass = 'downloading';
      let statusLabel = totalKnown
        ? (isEn ? `Downloading (${progress}%)` : `Baixando (${progress}%)`)
        : (isEn ? `Downloading ${downloadedStr}` : `Baixando ${downloadedStr}`);
      if (isPaused) { statusPillClass = 'paused'; statusLabel = isEn ? 'Paused' : 'Pausado'; }
      else if (isCompleted) { statusPillClass = 'completed'; statusLabel = isEn ? 'Completed' : 'Concluído'; }
      else if (isError) { statusPillClass = 'error'; statusLabel = isEn ? 'Error' : 'Erro'; }

      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const rawTitle = (task.title || '').toLowerCase().trim();
      const resolvedCover = task.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';

      if (!resolvedCover && cleanTitle) {
        apiFetch(`/api/cover?title=${encodeURIComponent(cleanTitle)}`)
          .then(r => r.json())
          .then(data => {
            if (data && data.success && data.coverUrl) {
              this.clientCoverCache.set(cleanTitle, data.coverUrl);
              const img = document.querySelector(`#task-card-${task.id} .download-task-thumb`);
              if (img) {
                img.src = data.coverUrl;
                img.style.display = 'block';
                const ph = img.parentElement?.querySelector('.download-task-thumb-placeholder');
                if (ph) ph.style.display = 'none';
              }
            }
          }).catch(() => {});
      }

      html += `
        <div class="download-task-card" id="task-card-${task.id}">
          <div class="download-task-main-layout">
            <div class="download-task-thumb-wrap">
              ${resolvedCover 
                ? `<img class="download-task-thumb" src="${resolvedCover}" alt="${this.escapeHtml(task.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                   <div class="download-task-thumb-placeholder" style="display:none;">${azIcon('gamepad', 22)}</div>`
                : `<img class="download-task-thumb" alt="${this.escapeHtml(task.title)}" style="display:none;" onerror="this.style.display='none';">
                   <div class="download-task-thumb-placeholder">${azIcon('gamepad', 22)}</div>`
              }
            </div>
            <div class="download-task-content">
              <div class="download-task-header">
                <div class="download-task-title-group">
                  <span class="status-indicator-dot ${statusPillClass}"></span>
                  <div style="min-width: 0;">
                    <h3 class="download-task-title" title="${this.escapeHtml(task.title)}">${this.escapeHtml(task.title)}</h3>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(task.file_name)}</span>
                  </div>
                </div>
                <span class="download-task-status-pill ${statusPillClass}">${statusLabel}</span>
              </div>

              <div class="download-progress-track">
                <div class="download-progress-fill ${isCompleted ? 'completed' : ''} ${(!totalKnown && isDownloading) ? 'indeterminate' : ''}" style="width: ${isCompleted ? 100 : (totalKnown ? progress : 0)}%;"></div>
              </div>

              <div class="download-task-meta-row">
                <div>
                  ${isCompleted
                    ? `${isEn ? 'Finished size' : 'Tamanho final'}: ${downloadedStr}`
                    : (isError
                        ? `<span style="color: var(--accent-danger);">${task.error_message || (isEn ? 'Download failed' : 'Falha no download')}</span>`
                        : (totalKnown
                            ? `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr}${isDownloading ? ` • ${speedMB} MB/s` : ''}`
                            : `${downloadedStr}${isDownloading ? ` • ${speedMB} MB/s` : ''} • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`))}
                </div>
                <div class="download-task-actions">
                  ${isDownloading ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.pauseDownload('${task.id}')">${isEn ? 'Pause' : 'Pausar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}')">${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isPaused ? `
                    <button class="btn btn-primary btn-sm" onclick="app.resumeDownload('${task.id}')">${isEn ? 'Resume' : 'Continuar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}')">${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isCompleted ? `
                    ${/\.(zip|rar|7z|tar|gz|tgz)$/i.test(task.file_name || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.extractDownloadTask('${task.id}')">${azIcon('package', 12)} ${isEn ? 'Extract' : 'Extrair'}</button>` : ''}
                    ${/\.iso$/i.test(task.file_name || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.mountDownloadIso('${task.id}')">${azIcon('hardDrive', 12)} ${isEn ? 'Mount ISO' : 'Montar ISO'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" data-action="inspect-dl-link" data-task-id="${this.escapeHtml(task.id)}" data-path="${this.escapeHtml(task.extracted_dir || task.destination_path || '')}">${azIcon('link', 12)} ${isEn ? 'Link Game' : 'Vincular'}</button>
                    <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(task.destination_path || '')}">${isEn ? 'Open Folder' : 'Abrir Pasta'}</button>
                    <button class="btn btn-primary btn-sm" onclick="app.switchView('library')">${isEn ? 'View in Library' : 'Ver na Biblioteca'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                  ${isError ? `
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    html += `</div>`;
    target.innerHTML = html;
    const btnCat = target.querySelector('#btn-open-catalog-from-dl');
    if (btnCat) {
      btnCat.onclick = () => {
        if (this.bigPictureActive) {
          this.closeDownloadsModal();
          this.filterBigPictureCategory('all');
        } else {
          this.switchView('catalog');
        }
      };
    }
    target.querySelectorAll('[data-action="open-folder"]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (btn.dataset.path) this.openFolder(btn.dataset.path);
      };
    });
    target.querySelectorAll('[data-action="inspect-dl-link"]').forEach(btn => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const tid = btn.dataset.taskId;
        const task = (this.downloads || []).find(t => t.id === tid) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === tid);
        if (task) {
          await this.inspectAndLinkDownload(task, btn.dataset.path || task.destination_path || task.path);
        }
      };
    });
    if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
  }

GameLinkerApp.prototype.openDownloadsModal = function() {
    const modal = document.getElementById('downloads-modal');
    const body = document.getElementById('downloads-modal-body');
    if (!modal || !body) return;
    if (this.bigPictureActive) {
      modal.classList.add('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
      const backText = document.querySelector('#downloads-modal-back-btn span');
      if (backText) backText.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
    } else {
      modal.classList.remove('in-bigpicture');
      const backText = document.querySelector('#downloads-modal-back-btn span');
      if (backText) backText.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
    }
    this.renderDownloadsView(body);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeDownloadsModal = function() {
    const modal = document.getElementById('downloads-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.clearDownloadsSearch = function() {
    this.downloadsSearchQuery = '';
    if (this.dom.searchInput) this.dom.searchInput.value = '';
    if (this.dom.btnClearSearch) this.dom.btnClearSearch.classList.add('hidden');
    const group = this.dom.searchInput ? this.dom.searchInput.closest('.search-input-group') : null;
    if (group) group.classList.remove('has-text');
    this.renderDownloadsView();
  }

GameLinkerApp.prototype.updateDownloadsViewLive = function() {
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView !== 'downloads' && !isModalOpen) return;
    const isEn = this.currentLang === 'en-US';

    (this.torrentTasks || []).forEach(task => {
      const hashKey = task.infoHash || task.id;
      let card = document.getElementById(`torrent-card-${hashKey}`);
      if (!card) {
        this.renderDownloadsView();
        return;
      }
      const progress = Math.min(100, Math.round((task.progress || 0) * 100));
      const fill = card.querySelector('.download-progress-fill');
      if (fill) fill.style.width = `${progress}%`;

      const pill = card.querySelector('.download-task-status-pill');
      if (pill) {
        if (task.status === 'paused') {
          pill.className = 'download-task-status-pill paused';
          pill.textContent = isEn ? 'Paused' : 'Pausado';
        } else if (task.status === 'seeding') {
          const upMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
          pill.className = 'download-task-status-pill completed';
          pill.textContent = isEn ? `Seeding (UP ${upMB} MB/s)` : `Semeando (UP ${upMB} MB/s)`;
        } else if (task.status === 'completed') {
          pill.className = 'download-task-status-pill completed';
          pill.textContent = isEn ? 'Completed' : 'Concluído';
        } else if (task.status === 'error') {
          pill.className = 'download-task-status-pill error';
          pill.textContent = isEn ? 'Error' : 'Erro';
        } else {
          pill.className = 'download-task-status-pill downloading';
          pill.textContent = `${isEn ? 'Downloading' : 'Baixando'} (${progress}%)`;
        }
      }

      const meta = card.querySelector('.download-task-meta-row > div:first-child');
      if (meta && task.status === 'seeding') {
        const upMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
        const upStr = this.formatBytes(task.uploaded || 0);
        const peers = task.numPeers || 0;
        meta.textContent = `${isEn ? 'Seeding' : 'A semear'} • UP ${upMB} MB/s (${upStr} ${isEn ? 'uploaded' : 'enviados'}) • ${peers} peers`;
      } else if (meta && task.status !== 'completed') {
        const downloadedStr = this.formatBytes(task.downloaded);
        const totalStr = task.total > 0 ? this.formatBytes(task.total) : (isEn ? 'Calculating...' : 'Calculando...');
        const speedMB = ((task.downloadSpeed || 0) / (1024 * 1024)).toFixed(2);
        const peers = task.numPeers || 0;
        const eta = this.formatEta(task.timeRemaining);
        meta.textContent = `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedMB} MB/s • ${peers} peers • ${eta}`;
      }
    });
    this.updateLiveNetworkMetrics?.(false);
  }

GameLinkerApp.prototype.updateDownloadCardDOM = function(task) {
    const card = document.getElementById(`task-card-${task.id}`);
    if (!card) return;
    const isEn = this.currentLang === 'en-US';
    const totalKnown = task.total_bytes > 0;
    const progress = totalKnown ? Math.min(100, Math.round(task.progress_percent || 0)) : 0;

    const fill = card.querySelector('.download-progress-fill');
    if (fill) {
      fill.style.width = `${totalKnown ? progress : 100}%`;
      fill.classList.toggle('indeterminate', !totalKnown && task.status === 'downloading');
    }

    const pill = card.querySelector('.download-task-status-pill');
    if (pill) {
      if (task.status === 'paused') {
        pill.className = 'download-task-status-pill paused';
        pill.textContent = isEn ? 'Paused' : 'Pausado';
      } else if (task.status === 'completed') {
        pill.className = 'download-task-status-pill completed';
        pill.textContent = isEn ? 'Completed' : 'Concluído';
      } else if (task.status === 'error') {
        pill.className = 'download-task-status-pill error';
        pill.textContent = isEn ? 'Error' : 'Erro';
      } else {
        pill.className = 'download-task-status-pill downloading';
        pill.textContent = totalKnown
          ? `${isEn ? 'Downloading' : 'Baixando'} (${progress}%)`
          : `${isEn ? 'Downloading' : 'Baixando'} ${this.formatBytes(task.downloaded_bytes)}`;
      }
    }

    const meta = card.querySelector('.download-task-meta-row > div:first-child');
    if (meta) {
      const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      if (task.status === 'completed') {
        meta.textContent = `${isEn ? 'Finished size' : 'Tamanho final'}: ${this.formatBytes(task.downloaded_bytes)}`;
      } else if (totalKnown) {
        const eta = this.formatEta(task.time_remaining);
        meta.textContent = `${this.formatBytes(task.downloaded_bytes)} ${isEn ? 'of' : 'de'} ${this.formatBytes(task.total_bytes)} • ${speedMB} MB/s • ${eta}`;
      } else {
        meta.textContent = `${this.formatBytes(task.downloaded_bytes)} • ${speedMB} MB/s • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`;
      }
    }
    this.updateLiveNetworkMetrics?.(false);
  }

// ==========================================================================
// Module: js/views/bigpicture-view.js
// ==========================================================================
/**
 * AZMEUS - Big Picture Fullscreen Console Experience
 */

GameLinkerApp.prototype.initBigPicture = function() {
    this.bigPictureActive = false;
    this.bigPictureIndex = 0;
    this.bigPictureGames = [];
    this.bigPictureCategory = 'home';
    this.bigPictureSearchQuery = '';
    this.bpFilterPlatform = 'all';
    this.bpFilterType = 'all';
    this.bpFilterSort = 'popularity-desc';
    this.bpFocusZone = 'shelf-my';
    this.bpZoneIndex = 0;
    this.bpHomeMyGames = [];
    this.bpHomeFeaturedGames = [];
    this.bpHomeActiveShelf = 'my';
    this.bpHomeMyIndex = 0;
    this.bpHomeFeaturedIndex = 0;
    this.bpActiveFocusedGame = null;
    this.oskActive = false;
    this.oskKeyRow = 2;
    this.oskKeyCol = 4;
    this.modalFocusIndex = 0;

    const toggleBtn = document.getElementById('btn-bigpicture-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = () => this.openBigPicture();
    }

    // Único botão que realmente sai do modo Big Picture
    const exitBtn = document.getElementById('bp-btn-exit');
    if (exitBtn) {
      exitBtn.onclick = () => this.closeBigPicture();
    }

    const playBtn = document.getElementById('bp-spot-btn-play');
    if (playBtn) {
      playBtn.onclick = () => this.launchBigPictureFocusedGame();
    }

    const detailsBtn = document.getElementById('bp-spot-btn-details');
    if (detailsBtn) {
      detailsBtn.onclick = () => this.openModalForBigPictureFocusedGame();
    }

    const favBtn = document.getElementById('bp-spot-btn-fav');
    if (favBtn) {
      favBtn.onclick = () => this.toggleFavoriteBigPictureFocusedGame();
    }

    // Botões da Topbar do Big Picture (Downloads, Definições, Perfil)
    const bpDownloadsBtn = document.getElementById('bp-btn-downloads');
    if (bpDownloadsBtn) {
      bpDownloadsBtn.onclick = () => this.openDownloadsModal();
    }

    const bpSettingsBtn = document.getElementById('bp-btn-settings');
    if (bpSettingsBtn) {
      bpSettingsBtn.onclick = () => this.openSettingsModal();
    }

    const bpUserPill = document.getElementById('bp-user-pill');
    if (bpUserPill) {
      bpUserPill.onclick = () => this.openProfilesModal();
    }

    const dlModalBackBtn = document.getElementById('downloads-modal-back-btn');
    if (dlModalBackBtn) {
      dlModalBackBtn.onclick = () => this.closeDownloadsModal();
    }

    // Barra de Pesquisa do Big Picture
    const bpSearchInput = document.getElementById('bp-search-input');
    const bpSearchClear = document.getElementById('bp-search-clear');
    const bpSearchPill = document.getElementById('bp-search-pill');

    if (bpSearchInput) {
      bpSearchInput.addEventListener('input', (e) => {
        this.filterBigPictureSearch(e.target.value);
      });

      bpSearchInput.addEventListener('click', () => {
        if (this.gamepadConnected) {
          this.openOSK();
        }
      });
    }

    if (bpSearchClear) {
      bpSearchClear.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearBigPictureSearch();
      });
    }

    if (bpSearchPill) {
      bpSearchPill.addEventListener('click', () => {
        if (this.gamepadConnected) {
          this.openOSK();
        } else if (bpSearchInput) {
          bpSearchInput.focus();
        }
      });
    }

    // Inicializa o Teclado Virtual (OSK)
    this.initOSK();

    // Abas de categorias no Big Picture
    document.querySelectorAll('.bp-cat-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.bp-cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.clearBigPictureSearch(false);
        this.filterBigPictureCategory(btn.dataset.cat || 'home');
      };
    });

    // Filtros inline no Big Picture (Plataforma, Tipo, Ordenação)
    const platSel = document.getElementById('bp-filter-platform');
    const typeSel = document.getElementById('bp-filter-type');
    const sortSel = document.getElementById('bp-filter-sort');
    const resetBtn = document.getElementById('bp-filter-reset');
    const refreshFilters = () => {
      this.bpFilterPlatform = platSel ? platSel.value : 'all';
      this.bpFilterType = typeSel ? typeSel.value : 'all';
      this.bpFilterSort = sortSel ? sortSel.value : 'popularity-desc';
      if (resetBtn) {
        const isFiltered = this.bpFilterPlatform !== 'all' || this.bpFilterType !== 'all' || this.bpFilterSort !== 'popularity-desc';
        resetBtn.classList.toggle('hidden', !isFiltered);
      }
      if (this.bigPictureSearchQuery) this.filterBigPictureSearch(this.bigPictureSearchQuery);
      else this.filterBigPictureCategory(this.bigPictureCategory || 'home');
    };
    if (platSel) platSel.onchange = refreshFilters;
    if (typeSel) typeSel.onchange = refreshFilters;
    if (sortSel) sortSel.onchange = refreshFilters;
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (platSel) platSel.value = 'all';
        if (typeSel) typeSel.value = 'all';
        if (sortSel) sortSel.value = 'popularity-desc';
        refreshFilters();
      };
    }

    // Teclado físico para Big Picture
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F11') {
        e.preventDefault();
        if (this.bigPictureActive) this.closeBigPicture();
        else this.openBigPicture();
        return;
      }

      if (!this.bigPictureActive) return;

      // Se o Teclado Virtual estiver ativo
      if (this.oskActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeOSK();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.navigateOSK('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.navigateOSK('down');
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.navigateOSK('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.navigateOSK('right');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.pressCurrentOSKKey();
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          this.handleOSKKeyInput('backspace');
        }
        return;
      }

      const ae = document.activeElement;
      const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT');

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTyping)) {
        e.preventDefault();
        if (this.isAnyModalOpenInBigPicture()) {
          this.closeAllBigPictureModals();
        } else {
          this.backBigPictureZone();
        }
      } else if (!isTyping && !this.isAnyModalOpenInBigPicture()) {
        const lowerKey = (e.key || '').toLowerCase();
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.navigateBigPictureZone('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.navigateBigPictureZone('right');
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.navigateBigPictureZone('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.navigateBigPictureZone('down');
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.activateBigPictureFocusedElement();
        } else if (lowerKey === 'f') {
          e.preventDefault();
          this.toggleFavoriteBigPictureFocusedGame();
        } else if (lowerKey === 'i') {
          e.preventDefault();
          this.openModalForBigPictureFocusedGame();
        } else if (lowerKey === 'y') {
          e.preventDefault();
          this.openOSK();
        }
      }
    });

    // Recalcular centralização em redimensionamento da janela sem roubar o foco da fila ativa
    let bpResizeTimer = null;
    window.addEventListener('resize', () => {
      if (!this.bigPictureActive) return;
      if (bpResizeTimer) clearTimeout(bpResizeTimer);
      bpResizeTimer = setTimeout(() => {
        bpResizeTimer = null;
        if (this.bigPictureActive) this.recenterVisibleBigPictureTracks?.();
      }, 90);
    });

    // Relógio do Big Picture (iniciado apenas ao entrar no Big Picture para zero overhead em segundo plano)
    this._updateBpClock = () => {
      if (!this.bigPictureActive) return;
      const clockEl = document.getElementById('bp-clock');
      if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    };
  }

GameLinkerApp.prototype.setFullscreen = async function(enable) {
    if (window.__TAURI__?.core) {
      try {
        await window.__TAURI__.core.invoke('app_set_fullscreen', { fullscreen: enable });
        return;
      } catch (e) {
        console.warn('[Tauri Fullscreen Warning]', e);
      }
    }
    try {
      if (enable) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {});
        }
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.openBigPicture = async function(category = 'home') {
    const overlay = document.getElementById('bigpicture-overlay');
    if (!overlay) return;

    this.bigPictureActive = true;
    this._updateBpClock?.();
    if (this._bpClockInterval) clearInterval(this._bpClockInterval);
    this._bpClockInterval = setInterval(() => this._updateBpClock?.(), 15000);

    // 1. Ativa Fullscreen Nativo
    await this.setFullscreen(true);

    // 2. Animação Cinemática de Boot com Logótipo AZMEUS
    const curtain = document.getElementById('bp-transition-curtain');
    if (curtain) {
      curtain.classList.remove('hidden');
      curtain.classList.remove('fade-out');
      setTimeout(() => {
        curtain.classList.add('fade-out');
        setTimeout(() => {
          curtain.classList.add('hidden');
        }, 500);
      }, 750);
    }

    overlay.classList.remove('hidden');
    overlay.classList.remove('bp-exiting');
    overlay.classList.add('bp-entering');
    setTimeout(() => {
      overlay.classList.remove('bp-entering');
    }, 600);

    // Atualiza info do utilizador no topo do Big Picture
    if (this.activeProfile) {
      const bpAvatar = document.getElementById('bp-user-avatar');
      const bpName = document.getElementById('bp-user-name');
      const bpLvl = document.getElementById('bp-user-lvl');
      if (bpAvatar) bpAvatar.src = this.activeProfile.avatar || 'icons/icon.png';
      if (bpName) bpName.textContent = this.activeProfile.name || 'Jogador';
      if (bpLvl) bpLvl.textContent = `Nvl ${this.activeProfile.level || 1}`;
    }

    // Atualiza badge de downloads se existir tarefas ativas
    this.updateDownloadsBadge();

    // Popular filtro de plataformas do Big Picture
    const bpPlatSel = document.getElementById('bp-filter-platform');
    if (bpPlatSel) {
      const plats = Array.from(new Set((this.allGames || []).map(g => g.platform).filter(Boolean))).sort();
      let opts = `<option value="all">All Consoles / Platforms</option>`;
      plats.forEach(p => {
        const cfg = (typeof PLATFORM_CONFIG !== 'undefined' && PLATFORM_CONFIG[p]) ? PLATFORM_CONFIG[p] : null;
        opts += `<option value="${this.escapeHtml(p)}">${cfg ? (cfg.icon + ' · ' + cfg.name) : p.toUpperCase()}</option>`;
      });
      bpPlatSel.innerHTML = opts;
      bpPlatSel.value = this.bpFilterPlatform || 'all';
    }

    document.querySelectorAll('.bp-cat-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === category);
    });

    this.filterBigPictureCategory(category);

    // Recalibrar centralização após transição de ecrã inteiro e entrada cinemática
    setTimeout(() => {
      if (this.bigPictureActive) this.recenterVisibleBigPictureTracks?.();
    }, 650);
  }

GameLinkerApp.prototype.centerBigPictureTrack = function(trackEl, activeCardEl) {
    if (!trackEl || !activeCardEl) return;
    if (!this._bpTrackRaf) this._bpTrackRaf = new WeakMap();
    const prevRaf = this._bpTrackRaf.get(trackEl);
    if (prevRaf) cancelAnimationFrame(prevRaf);

    const apply = () => {
      const wrap = trackEl.parentElement;
      const wrapWidth = (wrap && wrap.clientWidth > 0) ? wrap.clientWidth : window.innerWidth;
      const cardWidth = activeCardEl.offsetWidth || parseFloat(getComputedStyle(activeCardEl).width) || 210;
      const cardCenter = activeCardEl.offsetLeft + (cardWidth / 2);
      const targetOffset = (wrapWidth / 2) - cardCenter;
      trackEl.style.transform = `translateX(${Math.round(targetOffset)}px)`;
    };
    apply();
    const rafId = requestAnimationFrame(() => {
      this._bpTrackRaf.delete(trackEl);
      apply();
    });
    this._bpTrackRaf.set(trackEl, rafId);
  }

GameLinkerApp.prototype.setHomeDualActiveShelfMode = function(mode) {
    const mainStage = document.getElementById('bp-main-stage');
    if (!mainStage) return;
    const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
    if (!isHome) {
      mainStage.classList.remove('bp-home-focus-my', 'bp-home-focus-featured');
      return;
    }
    const targetMode = mode === 'featured' ? 'featured' : 'my';
    const targetClass = targetMode === 'my' ? 'bp-home-focus-my' : 'bp-home-focus-featured';
    if (mainStage.classList.contains(targetClass)) return;

    mainStage.classList.toggle('bp-home-focus-my', targetMode === 'my');
    mainStage.classList.toggle('bp-home-focus-featured', targetMode === 'featured');

    if (this._bpModeTimer) clearTimeout(this._bpModeTimer);
    // Recalibrar uma única vez após a transição de tamanho entre fila ativa e inativa
    this._bpModeTimer = setTimeout(() => {
      this._bpModeTimer = null;
      this.recenterVisibleBigPictureTracks?.();
    }, 260);
  }

GameLinkerApp.prototype.recenterVisibleBigPictureTracks = function() {
    const myTrack = document.getElementById('bp-home-my-track');
    const myCard = myTrack?.querySelector(`.bp-home-card[data-index="${this.bpHomeMyIndex || 0}"]`)
      || myTrack?.querySelector('.bp-home-card-empty');
    if (myTrack && myCard && !document.getElementById('bp-home-shelves')?.classList.contains('hidden')) {
      this.centerBigPictureTrack(myTrack, myCard);
    }
    const carTrack = document.getElementById('bp-carousel-track');
    const carCard = carTrack?.querySelector(`.bp-card[data-index="${this.bigPictureIndex || 0}"]`);
    if (carTrack && carCard && !document.getElementById('bp-carousel-wrap')?.classList.contains('hidden')) {
      this.centerBigPictureTrack(carTrack, carCard);
    }
  }

GameLinkerApp.prototype.closeBigPicture = async function() {
    if (this._bpClockInterval) {
      clearInterval(this._bpClockInterval);
      this._bpClockInterval = null;
    }
    this.closeOSK();
    this.closeAllBigPictureModals();
    await this.setFullscreen(false);

    const overlay = document.getElementById('bigpicture-overlay');
    if (!overlay) return;
    overlay.classList.add('bp-exiting');
    setTimeout(() => {
      this.bigPictureActive = false;
      overlay.classList.add('hidden');
      overlay.classList.remove('bp-exiting');
    }, 280);
  }

GameLinkerApp.prototype.isAnyModalOpenInBigPicture = function() {
    const modal = document.querySelector('.modal-backdrop.in-bigpicture:not(.hidden), #sources-modal:not(.hidden), #recomp-setup-modal:not(.hidden), #cloudflare-challenge-modal:not(.hidden), #add-game-modal:not(.hidden), #scan-games-modal:not(.hidden)');
    return !!modal;
  }

GameLinkerApp.prototype.closeAllBigPictureModals = function() {
    this.closeCloudflareChallengeModal?.();
    this.closeRecompSetupModal?.();
    this.closeScanModal?.();
    this.closeAddGameModal?.();
    this.closeSourcesModal?.();
    this.closeModal?.();
    this.closeSettingsModal?.();
    this.closeProfilesModal?.();
    this.closeDownloadsModal?.();
    this.applyBigPictureZoneFocus?.();
  }

GameLinkerApp.prototype.applyBigPictureFilters = function(list, maxLimit = 0) {
    const src = Array.isArray(list) ? list : [];
    const plat = (this.bpFilterPlatform || 'all').toLowerCase();
    const type = this.bpFilterType || 'all';
    const sort = this.bpFilterSort || 'popularity-desc';
    const isAllPreSorted = (src === this.allGames) && sort === 'popularity-desc';

    let out = [];
    const needFullScan = !isAllPreSorted || !maxLimit;
    for (let i = 0; i < src.length; i++) {
      const g = src[i];
      if (!g) continue;
      if (plat !== 'all' && (g.platform || '').toLowerCase() !== plat) continue;
      if (type === 'magnet' && !(Array.isArray(g.uris) && g.uris.some(u => u.startsWith('magnet:')))) continue;
      if (type === 'direct' && !(Array.isArray(g.uris) && g.uris.some(u => !u.startsWith('magnet:')))) continue;
      if (type === 'installed' && !this.isGameInstalled(g)) continue;
      out.push(g);
      if (!needFullScan && out.length >= maxLimit) return out;
    }

    if (sort === 'title-asc') {
      out.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sort === 'rating-desc') {
      out.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === 'year-desc') {
      out.sort((a, b) => (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0));
    } else if (!isAllPreSorted) {
      out.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    return maxLimit > 0 ? out.slice(0, maxLimit) : out;
  }

GameLinkerApp.prototype.filterBigPictureCategory = function(cat) {
    this.bigPictureCategory = cat;
    document.querySelectorAll('.bp-cat-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === cat);
    });

    const homeShelves = document.getElementById('bp-home-shelves');
    const carouselWrap = document.getElementById('bp-carousel-wrap');
    const carouselHeading = document.getElementById('bp-carousel-heading');
    const mainStage = document.getElementById('bp-main-stage');

    if (cat === 'home' && !this.bigPictureSearchQuery) {
      if (homeShelves) homeShelves.classList.remove('hidden');
      if (carouselHeading) carouselHeading.classList.remove('hidden');
      if (carouselWrap) carouselWrap.classList.remove('hidden');
      if (mainStage) mainStage.classList.add('is-home-dual');
      this.renderBigPictureHome();
      return;
    }

    if (homeShelves) homeShelves.classList.add('hidden');
    if (carouselHeading) carouselHeading.classList.add('hidden');
    if (mainStage) mainStage.classList.remove('is-home-dual', 'bp-home-focus-my', 'bp-home-focus-featured');
    if (carouselWrap) carouselWrap.classList.remove('hidden');

    let list = [];

    if (cat === 'library') {
      list = (this.library || []).map(inst => {
        const full = this.getGameById(inst.game_id);
        return full || {
          id: inst.game_id || inst.id,
          title: inst.title,
          platform: inst.platform || 'pc',
          coverUrl: inst.cover_url,
          bannerUrl: inst.banner_url,
          rating: 5.0,
          genre: 'Biblioteca',
          year: 2024
        };
      });
      list = this.applyBigPictureFilters(list);
    } else if (cat === 'recomp') {
      list = this.applyBigPictureFilters((this.allGames || []).filter(g => g.hasRecomp || g.platform === 'recomp' || g.is_recomp)).slice(0, 40);
    } else if (cat === 'favorites') {
      list = this.applyBigPictureFilters((this.allGames || []).filter(g => this.favorites && this.favorites.has(g.id))).slice(0, 40);
    } else if (cat === 'recent') {
      const libSorted = (this.library || []).slice().sort((a, b) => (b.last_played_at ? new Date(b.last_played_at).getTime() : 0) - (a.last_played_at ? new Date(a.last_played_at).getTime() : 0));
      list = this.applyBigPictureFilters(libSorted.map(inst => this.getGameById(inst.game_id) || { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform || 'pc', coverUrl: inst.cover_url, bannerUrl: inst.banner_url, rating: 5.0, genre: 'Recent', year: 2024 })).slice(0, 30);
    } else if (cat === 'all') {
      list = this.applyBigPictureFilters(this.allGames || [], 60);
    } else if (cat === 'downloads') {
      const isEn = this.currentLang === 'en-US';
      const torrents = (this.torrentTasks || []).map(t => {
        const full = t.game_id ? this.getGameById(t.game_id) : null;
        if (full) {
          return { ...full, isDownloadItem: true, downloadType: 'torrent', taskData: t };
        }
        return {
          id: t.id || t.infoHash,
          title: t.title || 'Download Torrent',
          platform: 'pc',
          coverUrl: t.cover_url || this.clientCoverCache?.get(this.cleanGameTitle(t.title || '').toLowerCase().trim()) || 'icons/icon.png',
          bannerUrl: t.banner_url || null,
          rating: 5.0,
          genre: `Torrent (${t.status})`,
          year: 2024,
          isDownloadItem: true,
          downloadType: 'torrent',
          taskData: t
        };
      });
      const directs = (this.downloads || []).map(d => {
        const full = d.game_id ? this.getGameById(d.game_id) : null;
        if (full) {
          return { ...full, isDownloadItem: true, downloadType: 'direct', taskData: d };
        }
        return {
          id: d.id,
          title: d.title || d.file_name || 'Download Direto',
          platform: 'pc',
          coverUrl: d.cover_url || this.clientCoverCache?.get(this.cleanGameTitle(d.title || '').toLowerCase().trim()) || 'icons/icon.png',
          bannerUrl: d.banner_url || null,
          rating: 5.0,
          genre: `DDL (${d.status})`,
          year: 2024,
          isDownloadItem: true,
          downloadType: 'direct',
          taskData: d
        };
      });
      list = [...torrents, ...directs];
      if (list.length === 0) {
        list = [{
          id: 'bp_empty_dl',
          title: isEn ? 'No Active Downloads' : 'Nenhum Download Ativo',
          platform: 'pc',
          coverUrl: 'icons/icon.png',
          rating: 5.0,
          genre: isEn ? 'Queue Empty' : 'Fila Vazia',
          year: 2024,
          description: isEn 
            ? 'There are no active downloads in the queue right now. Select any game in the catalog to begin downloading.'
            : 'Não há downloads em andamento ou na fila no momento. Selecione qualquer jogo no catálogo para baixar via Torrent ou DDL no launcher.',
          isEmptyState: true
        }];
      }
    } else {
      // Fallback: Populares + Biblioteca combinados
      const hot = this.applyBigPictureFilters(this.allGames || [], 30);
      const lib = (this.library || []).slice(0, 6).map(inst => this.getGameById(inst.game_id)).filter(Boolean);
      const combined = [...lib, ...hot];
      const seen = new Set();
      list = combined.filter(g => {
        if (!g || seen.has(g.id)) return false;
        seen.add(g.id);
        return true;
      });
    }

    if (list.length === 0 && cat !== 'downloads') {
      const isEn = this.currentLang === 'en-US';
      const emptyLabels = {
        library: isEn ? ['No Installed Games', 'Add or install games to see them in your Library.'] : ['Sem Jogos na Biblioteca', 'Adicione ou instale jogos para os ver na Biblioteca.'],
        favorites: isEn ? ['No Favorite Games', 'Press X on any game to mark it as a favorite.'] : ['Sem Favoritos', 'Prima X em qualquer jogo para o adicionar aos favoritos.'],
        recent: isEn ? ['No Recently Played Games', 'Launch a game from your library to track recent sessions.'] : ['Sem Jogos Recentes', 'Inicie um jogo da sua biblioteca para registar sessões recentes.'],
        recomp: isEn ? ['No Recomp Games Found', 'Enable the RecompLauncher Hub source or adjust filters.'] : ['Sem Jogos Recomp', 'Ative a fonte RecompLauncher Hub ou ajuste os filtros.']
      };
      const [emptyTitle, emptyDesc] = emptyLabels[cat] || (isEn ? ['No Results', 'No games match your current filters.'] : ['Sem Resultados', 'Nenhum jogo corresponde aos filtros atuais.']);
      list = [{
        id: `bp_empty_${cat}`,
        title: emptyTitle,
        platform: 'pc',
        coverUrl: 'icons/icon.png',
        rating: 5.0,
        genre: isEn ? 'Empty' : 'Vazio',
        year: 2025,
        description: emptyDesc,
        isEmptyState: true
      }];
    }

    this.bigPictureGames = list;
    this.bpFocusZone = 'cards';
    this.renderBigPictureTrack();
    this.focusBigPictureGame(0);
  }

GameLinkerApp.prototype.renderBigPictureHome = function() {
    const isEn = this.currentLang === 'en-US';
    // 1. Ordenar "Os Meus Jogos" por mais recentemente jogados (last_played_at desc), depois por adição mais recente
    const sortedLib = (this.library || []).slice().sort((a, b) => {
      const aPlay = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const bPlay = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      if (aPlay !== bPlay) return bPlay - aPlay;
      const aAdd = a.added_at ? new Date(a.added_at).getTime() : 0;
      const bAdd = b.added_at ? new Date(b.added_at).getTime() : 0;
      return bAdd - aAdd;
    });

    const myRaw = sortedLib.map(inst => {
      const full = this.getGameById(inst.game_id);
      if (full) {
        return { ...full, _lastPlayedAt: inst.last_played_at || null, _addedAt: inst.added_at || null };
      }
      return {
        id: inst.game_id || inst.id,
        title: inst.title,
        platform: inst.platform || 'pc',
        coverUrl: inst.cover_url,
        bannerUrl: inst.banner_url,
        logoUrl: inst.logo_url,
        rating: 5.0,
        genre: isEn ? 'Library' : 'Biblioteca',
        year: 2024,
        _lastPlayedAt: inst.last_played_at || null,
        _addedAt: inst.added_at || null
      };
    });

    // Se a ordenação estiver no padrão, preservar exatamente a ordem de recentes jogados em "Os Meus Jogos"
    const isDefaultSort = !this.bpFilterSort || this.bpFilterSort === 'popularity-desc';
    const platFilter = this.bpFilterPlatform || 'all';
    const typeFilter = this.bpFilterType || 'all';
    if (isDefaultSort) {
      this.bpHomeMyGames = myRaw.filter(g => {
        if (platFilter !== 'all' && (g.platform || '').toLowerCase() !== platFilter.toLowerCase()) return false;
        if (typeFilter === 'magnet' && !(Array.isArray(g.uris) && g.uris.some(u => u.startsWith('magnet:')))) return false;
        if (typeFilter === 'direct' && !(Array.isArray(g.uris) && g.uris.some(u => !u.startsWith('magnet:')))) return false;
        if (typeFilter === 'installed' && !this.isGameInstalled(g)) return false;
        return true;
      });
    } else {
      this.bpHomeMyGames = this.applyBigPictureFilters(myRaw);
    }

    // 2. Jogos em Destaque no Carrossel Central Grande (streaming rápido até 28 sem copiar 34k)
    const myIds = new Set(this.bpHomeMyGames.map(g => String(g.id)));
    const rawFeat = this.applyBigPictureFilters(this.allGames || [], 28 + myIds.size);
    const featuredPool = rawFeat.filter(g => !myIds.has(String(g.id)));
    this.bpHomeFeaturedGames = featuredPool.length > 0 ? featuredPool.slice(0, 28) : rawFeat.slice(0, 28);
    this.bigPictureGames = this.bpHomeFeaturedGames;

    const myCountEl = document.getElementById('bp-home-my-count');
    const featCountEl = document.getElementById('bp-home-featured-count');
    if (myCountEl) myCountEl.textContent = this.bpHomeMyGames.length;
    if (featCountEl) featCountEl.textContent = this.bpHomeFeaturedGames.length;

    const myTrack = document.getElementById('bp-home-my-track');
    if (myTrack) {
      if (this.bpHomeMyGames.length === 0) {
        myTrack.innerHTML = `
          <div class="bp-home-card-empty" data-shelf="my">
            <span style="display:inline-flex; color:var(--accent-cyan);">${azIcon('gamepad', 22)}</span>
            <span>${isEn ? 'No games in your Library yet. Press Down to browse Featured!' : 'Ainda sem jogos na Biblioteca. Prime Baixo para explorar os Destaques!'}</span>
          </div>
        `;
      } else {
        let html = '';
        this.bpHomeMyGames.forEach((g, idx) => {
          const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
          const coverUrl = g.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((g.title || '').toLowerCase().trim()) || 'icons/icon.png';
          const isRecomp = g.hasRecomp || g.platform === 'recomp' || g.is_recomp;
          const badge = isRecomp ? 'RECOMP' : (g.platform || 'PC').toUpperCase();
          html += `
            <div class="bp-home-card" data-shelf="my" data-index="${idx}" onclick="app.focusBigPictureHomeCard('my', ${idx})">
              <img src="${coverUrl}" alt="${this.escapeHtml(g.title)}" onerror="this.src='icons/icon.png'">
              <div class="bp-card-badge">${badge}</div>
            </div>
          `;
        });
        myTrack.innerHTML = html;
      }
    }

    // Renderizar Carrossel Grande Central com "Jogos em Destaque"
    this.renderBigPictureTrack();
    this.bigPictureIndex = 0;

    // Centralizar o primeiro card do carrossel de destaques
    const carTrack = document.getElementById('bp-carousel-track');
    const firstCarCard = carTrack?.querySelector('.bp-card[data-index="0"]');
    if (carTrack && firstCarCard) {
      this.centerBigPictureTrack(carTrack, firstCarCard);
    }

    if (this.bpHomeMyGames.length > 0) {
      this.bpHomeActiveShelf = 'my';
      this.bpFocusZone = 'shelf-my';
      this.setHomeDualActiveShelfMode('my');
      this.focusBigPictureHomeCard('my', 0);
    } else if (this.bpHomeFeaturedGames.length > 0) {
      this.bpHomeActiveShelf = 'cards';
      this.bpFocusZone = 'cards';
      this.setHomeDualActiveShelfMode('featured');
      this.focusBigPictureGame(0);
    } else {
      const emptyCard = document.querySelector('#bp-home-my-track .bp-home-card-empty');
      const myTrackEl = document.getElementById('bp-home-my-track');
      this.setHomeDualActiveShelfMode('featured');
      if (myTrackEl && emptyCard) this.centerBigPictureTrack(myTrackEl, emptyCard);
      this.bpFocusZone = 'categories';
    }
  }

GameLinkerApp.prototype.focusBigPictureHomeCard = function(shelfKey, index) {
    const list = this.bpHomeMyGames || [];
    if (!list || list.length === 0) return;
    const clamped = Math.max(0, Math.min(index, list.length - 1));
    this.bpHomeActiveShelf = 'my';
    this.bpFocusZone = 'shelf-my';
    this.bpHomeMyIndex = clamped;
    this.setHomeDualActiveShelfMode('my');

    document.querySelectorAll('.bp-home-card, .bp-card, .gamepad-focused').forEach(el => {
      el.classList.remove('active', 'focused', 'gamepad-focused');
    });
    const track = document.getElementById('bp-home-my-track');
    const targetCard = track ? track.querySelector(`.bp-home-card[data-index="${clamped}"]`) : null;
    if (targetCard) {
      targetCard.classList.add('active', 'focused', 'gamepad-focused');
      this.centerBigPictureTrack(track, targetCard);
    }
    this.updateBigPictureSpotlight(list[clamped]);
  }

GameLinkerApp.prototype.filterBigPictureSearch = function(rawQuery) {
    this.bigPictureSearchQuery = (rawQuery || '').trim();
    const query = this.bigPictureSearchQuery.toLowerCase();
    const clearBtn = document.getElementById('bp-search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !this.bigPictureSearchQuery);

    const oskPreview = document.getElementById('bp-osk-preview-text');
    if (oskPreview) oskPreview.textContent = this.bigPictureSearchQuery || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');

    if (!query) {
      this.filterBigPictureCategory(this.bigPictureCategory || 'home');
      return;
    }

    const homeShelves = document.getElementById('bp-home-shelves');
    const carouselWrap = document.getElementById('bp-carousel-wrap');
    const carouselHeading = document.getElementById('bp-carousel-heading');
    const mainStage = document.getElementById('bp-main-stage');
    if (homeShelves) homeShelves.classList.add('hidden');
    if (carouselHeading) carouselHeading.classList.add('hidden');
    if (mainStage) mainStage.classList.remove('is-home-dual', 'bp-home-focus-my', 'bp-home-focus-featured');
    if (carouselWrap) carouselWrap.classList.remove('hidden');

    const matches = this.applyBigPictureFilters((this.allGames || []).filter(g => {
      const title = (g.title || '').toLowerCase();
      const clean = this.cleanGameTitle(g.title || '').toLowerCase();
      const genre = (g.genre || '').toLowerCase();
      const plat = (g.platform || '').toLowerCase();
      return title.includes(query) || clean.includes(query) || genre.includes(query) || plat.includes(query);
    })).slice(0, 40);

    if (matches.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.bigPictureGames = [{
        id: 'search_empty',
        title: isEn ? 'No Games Found' : 'Nenhum Jogo Encontrado',
        platform: 'AZMEUS',
        coverUrl: 'icons/icon.png',
        rating: 5.0,
        genre: isEn ? 'Search' : 'Pesquisa',
        year: 2025,
        description: isEn 
          ? `No games found in catalog matching "${this.escapeHtml(this.bigPictureSearchQuery)}".`
          : `Nenhum jogo encontrado no catálogo para o termo "${this.escapeHtml(this.bigPictureSearchQuery)}". Tente outra palavra-chave.`,
        isEmptyState: true
      }];
    } else {
      this.bigPictureGames = matches;
    }

    this.renderBigPictureTrack();
    this.focusBigPictureGame(0);
  }

GameLinkerApp.prototype.clearBigPictureSearch = function(refilter = true) {
    this.bigPictureSearchQuery = '';
    const input = document.getElementById('bp-search-input');
    if (input) input.value = '';
    const clearBtn = document.getElementById('bp-search-clear');
    if (clearBtn) clearBtn.classList.add('hidden');
    const oskPreview = document.getElementById('bp-osk-preview-text');
    if (oskPreview) oskPreview.textContent = this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...';

    if (refilter) {
      this.filterBigPictureCategory(this.bigPictureCategory || 'home');
    }
  }

/* ==========================================================================
   Teclado Virtual On-Screen Keyboard (OSK) para Comando
   ========================================================================== */
const BP_OSK_LAYOUT = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  [
    { label: 'Backspace', action: 'backspace', class: 'wide-key action-key' },
    { label: 'Space', action: 'space', class: 'space-key' },
    { label: 'Clear', action: 'clear', class: 'wide-key' },
    { label: 'Done', action: 'submit', class: 'wide-key action-key' }
  ]
];

GameLinkerApp.prototype.initOSK = function() {
    const grid = document.getElementById('bp-osk-grid');
    if (!grid) return;

    let html = '';
    BP_OSK_LAYOUT.forEach((row, rIdx) => {
      html += `<div class="bp-osk-row" data-row="${rIdx}">`;
      row.forEach((item, cIdx) => {
        const isObj = typeof item === 'object';
        const label = isObj ? item.label : item;
        const val = isObj ? item.action : item;
        const extraClass = isObj ? (item.class || '') : '';
        html += `
          <button type="button" class="bp-osk-key ${extraClass}" data-row="${rIdx}" data-col="${cIdx}" data-val="${val}">
            ${label}
          </button>
        `;
      });
      html += `</div>`;
    });
    grid.innerHTML = html;

    // Vincula cliques do rato nas teclas
    grid.querySelectorAll('.bp-osk-key').forEach(keyEl => {
      keyEl.onclick = () => {
        const val = keyEl.dataset.val;
        this.handleOSKKeyInput(val);
      };
    });
  }

GameLinkerApp.prototype.openOSK = function() {
    const overlay = document.getElementById('bp-osk-overlay');
    if (!overlay) return;

    this.oskActive = true;
    overlay.classList.remove('hidden');

    const preview = document.getElementById('bp-osk-preview-text');
    if (preview) {
      preview.textContent = this.bigPictureSearchQuery || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');
    }

    this.oskKeyRow = 2; // Linha central (A S D F G...)
    this.oskKeyCol = 4; // Letra G
    this.updateOSKFocus();
  }

GameLinkerApp.prototype.closeOSK = function() {
    const overlay = document.getElementById('bp-osk-overlay');
    if (!overlay) return;
    this.oskActive = false;
    overlay.classList.add('hidden');
    document.querySelectorAll('.bp-osk-key.focused').forEach(k => k.classList.remove('focused', 'gamepad-focused'));

    // Foco de volta à zona ativa do Big Picture
    if (this.bpFocusZone === 'shelf-my' && this.bpHomeMyGames?.length > 0) {
      this.focusBigPictureHomeCard('my', this.bpHomeMyIndex || 0);
    } else {
      this.bpFocusZone = 'cards';
      this.focusBigPictureGame(this.bigPictureIndex || 0);
    }
  }

GameLinkerApp.prototype.updateOSKFocus = function() {
    document.querySelectorAll('.bp-osk-key.focused').forEach(k => k.classList.remove('focused', 'gamepad-focused'));
    const targetKey = document.querySelector(`.bp-osk-key[data-row="${this.oskKeyRow}"][data-col="${this.oskKeyCol}"]`);
    if (targetKey) {
      targetKey.classList.add('focused', 'gamepad-focused');
      targetKey.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

GameLinkerApp.prototype.navigateOSK = function(direction) {
    const maxRows = BP_OSK_LAYOUT.length;
    if (direction === 'up') {
      this.oskKeyRow = (this.oskKeyRow - 1 + maxRows) % maxRows;
    } else if (direction === 'down') {
      this.oskKeyRow = (this.oskKeyRow + 1) % maxRows;
    }

    const rowItems = BP_OSK_LAYOUT[this.oskKeyRow];
    const maxCols = rowItems.length;

    if (direction === 'left') {
      this.oskKeyCol = (this.oskKeyCol - 1 + maxCols) % maxCols;
    } else if (direction === 'right') {
      this.oskKeyCol = (this.oskKeyCol + 1) % maxCols;
    } else {
      // Ajusta coluna ao mudar de linha com comprimentos diferentes
      if (this.oskKeyCol >= maxCols) {
        this.oskKeyCol = maxCols - 1;
      }
    }

    this.updateOSKFocus();
  }

GameLinkerApp.prototype.pressCurrentOSKKey = function() {
    const activeKey = document.querySelector(`.bp-osk-key[data-row="${this.oskKeyRow}"][data-col="${this.oskKeyCol}"]`);
    if (activeKey) {
      activeKey.click();
    }
  }

GameLinkerApp.prototype.handleOSKKeyInput = function(actionOrChar) {
    let current = this.bigPictureSearchQuery || '';

    if (actionOrChar === 'backspace') {
      current = current.slice(0, -1);
    } else if (actionOrChar === 'space') {
      current += ' ';
    } else if (actionOrChar === 'clear') {
      current = '';
    } else if (actionOrChar === 'submit') {
      this.closeOSK();
      return;
    } else if (actionOrChar && actionOrChar.length === 1) {
      current += actionOrChar;
    }

    this.bigPictureSearchQuery = current;
    const input = document.getElementById('bp-search-input');
    if (input) input.value = current;

    const preview = document.getElementById('bp-osk-preview-text');
    if (preview) {
      preview.textContent = current || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');
    }

    this.filterBigPictureSearch(current);
  }

/* ==========================================================================
   Carrossel e Centralização Geométrica Suave
   ========================================================================== */
GameLinkerApp.prototype.renderBigPictureTrack = function() {
    const track = document.getElementById('bp-carousel-track');
    if (!track) return;

    let html = '';
    this.bigPictureGames.forEach((g, idx) => {
      const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
      const coverUrl = g.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((g.title || '').toLowerCase().trim()) || 'icons/icon.png';
      const isRecomp = g.hasRecomp || g.platform === 'recomp' || g.is_recomp;
      let platformBadge = isRecomp ? 'RECOMP' : (g.platform || 'PC').toUpperCase();
      if (g.isDownloadItem) {
        platformBadge = (g.taskData?.status || 'DL').toUpperCase();
      }

      html += `
        <div class="bp-card ${idx === 0 ? 'active focused gamepad-focused' : ''}" data-index="${idx}" onclick="app.focusBigPictureGame(${idx})">
          <div class="bp-card-cover-wrap">
            <img src="${coverUrl}" class="bp-card-cover" alt="${this.escapeHtml(g.title)}" onerror="this.src='icons/icon.png'">
            <div class="bp-card-badge">${platformBadge}</div>
          </div>
          <div class="bp-card-info">
            <div class="bp-card-title">${this.escapeHtml(g.title)}</div>
          </div>
        </div>
      `;
    });
    track.innerHTML = html;
  }

GameLinkerApp.prototype.focusBigPictureGame = function(index) {
    if (!this.bigPictureGames || this.bigPictureGames.length === 0) return;
    const clamped = Math.max(0, Math.min(index, this.bigPictureGames.length - 1));
    this.bigPictureIndex = clamped;
    this.bpFocusZone = 'cards';
    if (this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery) {
      this.setHomeDualActiveShelfMode('featured');
    }
    const game = this.bigPictureGames[clamped];
    if (!game) return;

    // 1. Atualiza classes ativas e focadas nos cards (limpando eventual foco da fila superior)
    document.querySelectorAll('.bp-home-card, .gamepad-focused').forEach(el => el.classList.remove('active', 'focused', 'gamepad-focused'));
    const cards = document.querySelectorAll('.bp-card');
    cards.forEach((card, idx) => {
      if (idx === clamped) {
        card.classList.add('active', 'focused', 'gamepad-focused');
      } else {
        card.classList.remove('active', 'focused', 'gamepad-focused');
      }
    });

    // 2. Centralização exata do card selecionado na tela
    const track = document.getElementById('bp-carousel-track');
    const activeCard = cards[clamped];
    this.centerBigPictureTrack(track, activeCard);

    this.updateBigPictureSpotlight(game);
  }

GameLinkerApp.prototype.updateBigPictureSpotlight = function(game) {
    if (!game) return;
    this.bpActiveFocusedGame = game;

    // 3. Atualiza Backdrop ambiente com Hero ou Capa
    const ambientBg = document.getElementById('bp-ambient-bg');
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const canonTitle = this.canonicalGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || 'icons/icon.png';
    const heroUrl = this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(canonTitle) || game.bannerUrl || coverUrl;
    if (ambientBg) {
      ambientBg.style.backgroundImage = `url("${heroUrl}")`;
    }

    // 4. Atualiza Spotlight Info + Deteção de Proporção de Logótipos (Emblemas vs Wordmarks)
    const spotTitle = document.getElementById('bp-spot-title');
    const spotLogoImg = document.getElementById('bp-spot-logo-img');
    const spotDesc = document.getElementById('bp-spot-desc');
    const spotPlatform = document.getElementById('bp-spot-platform');
    const spotRating = document.getElementById('bp-spot-rating');
    const spotGenre = document.getElementById('bp-spot-genre');
    const spotYear = document.getElementById('bp-spot-year');
    const isInstalled = this.isGameInstalled(game);
    const playBtn = document.getElementById('bp-spot-btn-play');
    const playText = document.getElementById('bp-spot-play-text');
    const favIcon = document.getElementById('bp-spot-fav-icon');
    const favBtn = document.getElementById('bp-spot-btn-fav');
    const detailsBtn = document.getElementById('bp-spot-btn-details');

    const applyLogoPresentation = () => {
      if (!spotLogoImg || !spotTitle) return;
      const w = spotLogoImg.naturalWidth || 0;
      const h = spotLogoImg.naturalHeight || 0;
      const ratio = h > 0 ? (w / h) : 3;
      spotLogoImg.classList.remove('hidden');
      // Nunca exibir o texto do título por cima/ao lado quando o logótipo já carregou
      spotTitle.classList.remove('bp-title-beside-emblem');
      spotTitle.classList.add('hidden');
      if (w > 0 && (ratio < 2.3 || w < 360)) {
        // Logótipo compacto/quadrado ou pequeno (ex: Zelda, How to Fish): amplia a altura para máxima legibilidade
        spotLogoImg.classList.add('bp-logo-emblem');
      } else {
        spotLogoImg.classList.remove('bp-logo-emblem');
      }
    };

    const logoCached = this.clientLogoCache.get(cleanTitle) || 
                       this.clientLogoCache.get(canonTitle) || 
                       this.clientLogoCache.get((game.title || '').toLowerCase().trim()) || 
                       game.logoUrl;

    if (!game.isEmptyState && logoCached) {
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.remove('bp-title-beside-emblem');
        // Mostra o texto enquanto a imagem do logótipo carrega; o onload oculta-o automaticamente
        spotTitle.classList.remove('hidden');
      }
      if (spotLogoImg) {
        spotLogoImg.classList.add('hidden');
        spotLogoImg.onload = () => {
          if (this.bpActiveFocusedGame?.id === game.id) applyLogoPresentation();
        };
        spotLogoImg.onerror = () => {
          if (this.bpActiveFocusedGame?.id === game.id) {
            spotLogoImg.classList.add('hidden');
            if (spotTitle) spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
          }
        };
        spotLogoImg.src = logoCached;
        if (spotLogoImg.complete && spotLogoImg.naturalWidth > 0) {
          applyLogoPresentation();
        }
      }
    } else {
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
      }
      if (spotLogoImg) {
        spotLogoImg.src = '';
        spotLogoImg.classList.add('hidden');
        spotLogoImg.classList.remove('bp-logo-emblem');
      }

      if (!game.isEmptyState) {
        apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
          .then(r => r.json())
          .then(res => {
            if (res.success && res.logoUrl) {
              this.clientLogoCache.set(cleanTitle, res.logoUrl);
              this.clientLogoCache.set(canonTitle, res.logoUrl);
              if (this.bpActiveFocusedGame?.id === game.id && spotLogoImg) {
                spotLogoImg.onload = () => {
                  if (this.bpActiveFocusedGame?.id === game.id) applyLogoPresentation();
                };
                spotLogoImg.onerror = () => {
                  if (this.bpActiveFocusedGame?.id === game.id) {
                    spotLogoImg.classList.add('hidden');
                    if (spotTitle) spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
                  }
                };
                spotLogoImg.src = res.logoUrl;
              }
            }
          }).catch(() => {});
      }
    }

    // Metadados do Spotlight
    if (game.isDownloadItem && game.taskData) {
      const task = game.taskData;
      const speedMB = ((task.downloadSpeed || task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      const isTorrent = game.downloadType === 'torrent';
      const progress = isTorrent
        ? Math.min(100, Math.round((task.progress || 0) * 100))
        : (task.total_bytes > 0 ? Math.min(100, Math.round(task.progress_percent || 0)) : 0);

      if (spotDesc) {
        spotDesc.textContent = `${task.status === 'downloading' ? 'Baixando' : (task.status === 'paused' ? 'Pausado' : 'Concluído')} • ${progress}% • ${speedMB} MB/s ${isTorrent ? `• ${task.numPeers || 0} pares` : ''}`;
      }
      if (spotPlatform) spotPlatform.textContent = isTorrent ? 'TORRENT P2P' : 'DOWNLOAD DIRETO';
      if (spotRating) spotRating.textContent = `Progresso: ${progress}%`;
      if (spotGenre) spotGenre.textContent = task.status ? task.status.toUpperCase() : 'DOWNLOAD';
      if (spotYear) spotYear.textContent = '2025';

      if (playText) {
        if (task.status === 'downloading') playText.textContent = 'PAUSAR DOWNLOAD';
        else if (task.status === 'paused') playText.textContent = 'RETOMAR DOWNLOAD';
        else if (task.status === 'completed') playText.textContent = 'JOGAR AGORA';
        else playText.textContent = 'GERENCIAR DOWNLOAD';
      }
      if (detailsBtn) detailsBtn.style.display = 'inline-flex';
      if (favBtn) favBtn.style.display = 'none';
    } else if (game.isEmptyState) {
      if (spotDesc) spotDesc.textContent = game.description;
      if (spotPlatform) spotPlatform.textContent = 'AZMEUS';
      if (spotRating) spotRating.textContent = '5.0';
      if (spotGenre) spotGenre.textContent = 'Pesquisa';
      if (spotYear) spotYear.textContent = '2025';
      if (playBtn) playBtn.style.display = 'none';
      if (detailsBtn) detailsBtn.style.display = 'none';
      if (favBtn) favBtn.style.display = 'none';
    } else {
      if (playBtn) playBtn.style.display = 'inline-flex';
      if (detailsBtn) detailsBtn.style.display = 'inline-flex';
      if (favBtn) favBtn.style.display = 'inline-flex';

      if (spotDesc) spotDesc.textContent = game.description || `${game.title} disponível para jogar no AZMEUS com suporte a alta performance, saves na nuvem e conquistas.`;
      if (spotPlatform) spotPlatform.textContent = (game.platform || 'PC').toUpperCase();
      if (spotRating) spotRating.textContent = `${game.rating ? game.rating.toFixed(1) : '5.0'}`;
      if (spotGenre) spotGenre.textContent = game.genre || 'Ação / Aventura';
      if (spotYear) spotYear.textContent = game.year || '2024';
      if (playText) playText.textContent = isInstalled ? 'JOGAR AGORA' : 'INSTALAR / JOGAR';
      const achTrack = document.getElementById('bp-spot-ach-track');
      const achFill = document.getElementById('bp-spot-ach-fill');
      if (achTrack && achFill) {
        const cleanTitle = this.cleanGameTitle ? this.cleanGameTitle(game.title || '').toLowerCase().trim() : (game.title || '').toLowerCase().trim();
        const achInfo = this._achSummaryByTitle?.get(cleanTitle) || null;
        if (isInstalled && achInfo && achInfo.totalCount > 0) {
          const pct = Math.max(0, Math.min(100, Math.round((achInfo.unlockedCount / achInfo.totalCount) * 100)));
          achTrack.classList.remove('hidden');
          achFill.style.width = `${pct}%`;
        } else {
          achTrack.classList.add('hidden');
        }
      }
      if (favIcon) {
        const isFavNow = this.favorites.has(game.id);
        favIcon.innerHTML = isFavNow
          ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="var(--accent-cyan)" stroke="var(--accent-cyan)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
          : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      }
    }
  }

GameLinkerApp.prototype.getBigPictureFocusedGame = function() {
    if (this.bpActiveFocusedGame) return this.bpActiveFocusedGame;
    if (this.bpFocusZone === 'shelf-my') {
      return (this.bpHomeMyGames || [])[this.bpHomeMyIndex || 0] || null;
    }
    return (this.bigPictureGames || [])[this.bigPictureIndex || 0] || null;
  }

GameLinkerApp.prototype.getBigPictureZoneElements = function(zone) {
    const isVis = (el) => {
      if (!el || el.closest('.hidden') || el.classList.contains('hidden')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    if (zone === 'topbar') {
      return ['#bp-search-pill', '#bp-btn-downloads', '#bp-btn-settings', '#bp-user-pill', '#bp-btn-exit']
        .map(s => document.querySelector(s)).filter(isVis);
    }
    if (zone === 'categories') {
      return Array.from(document.querySelectorAll('.bp-cat-btn')).filter(isVis);
    }
    if (zone === 'filters') {
      return Array.from(document.querySelectorAll('#bp-filters-inline select, #bp-filters-inline button')).filter(isVis);
    }
    if (zone === 'actions') {
      return ['#bp-spot-btn-play', '#bp-spot-btn-details', '#bp-spot-btn-fav']
        .map(s => document.querySelector(s)).filter(isVis);
    }
    return [];
  }

GameLinkerApp.prototype.getBigPictureZonesOrder = function() {
    const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
    const hasMyGames = Array.isArray(this.bpHomeMyGames) && this.bpHomeMyGames.length > 0;
    return (isHome && hasMyGames)
      ? ['topbar', 'categories', 'filters', 'shelf-my', 'cards', 'actions']
      : ['topbar', 'categories', 'filters', 'cards', 'actions'];
  }

GameLinkerApp.prototype.applyBigPictureZoneFocus = function() {
    document.querySelectorAll('.gamepad-focused').forEach(el => el.classList.remove('gamepad-focused'));
    const zone = this.bpFocusZone;
    if (zone === 'shelf-my') {
      if (this.bpHomeMyGames && this.bpHomeMyGames.length > 0) this.focusBigPictureHomeCard('my', this.bpHomeMyIndex || 0);
      else {
        const emptyCard = document.querySelector('#bp-home-my-track .bp-home-card-empty');
        if (emptyCard) emptyCard.classList.add('gamepad-focused');
      }
      return;
    }
    if (zone === 'cards') {
      this.focusBigPictureGame(this.bigPictureIndex || 0);
      return;
    }
    const els = this.getBigPictureZoneElements(zone);
    if (els.length === 0) return;
    this.bpZoneIndex = Math.max(0, Math.min(this.bpZoneIndex || 0, els.length - 1));
    const el = els[this.bpZoneIndex];
    if (el) {
      el.classList.add('gamepad-focused');
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

GameLinkerApp.prototype.navigateBigPictureZone = function(dir) {
    const zones = this.getBigPictureZonesOrder();
    if (!zones.includes(this.bpFocusZone)) {
      this.bpFocusZone = (zones.includes('shelf-my') && this.bpHomeMyGames?.length > 0) ? 'shelf-my' : 'cards';
    }

    if (dir === 'left' || dir === 'right') {
      const delta = dir === 'left' ? -1 : 1;
      if (this.bpFocusZone === 'cards') {
        this.navigateBigPicture(delta);
      } else if (this.bpFocusZone === 'shelf-my') {
        this.focusBigPictureHomeCard('my', (this.bpHomeMyIndex || 0) + delta);
      } else {
        const els = this.getBigPictureZoneElements(this.bpFocusZone);
        if (els.length > 0) {
          this.bpZoneIndex = ((this.bpZoneIndex || 0) + delta + els.length) % els.length;
          this.applyBigPictureZoneFocus();
        }
      }
      return;
    }

    // Vertical movement (up / down) across all Big Picture zones
    const curIdx = zones.indexOf(this.bpFocusZone);
    const step = dir === 'up' ? -1 : 1;
    let nextIdx = curIdx + step;
    while (nextIdx >= 0 && nextIdx < zones.length) {
      const candidate = zones[nextIdx];
      if (candidate === 'shelf-my' || candidate === 'cards' || this.getBigPictureZoneElements(candidate).length > 0) {
        this.bpFocusZone = candidate;
        this.bpZoneIndex = 0;
        this.applyBigPictureZoneFocus();
        return;
      }
      nextIdx += step;
    }
  }

GameLinkerApp.prototype.activateBigPictureFocusedElement = function() {
    const zone = this.bpFocusZone;
    if (zone === 'cards' || zone === 'shelf-my') {
      this.launchBigPictureFocusedGame();
      return;
    }
    const els = this.getBigPictureZoneElements(zone);
    const el = els[this.bpZoneIndex || 0];
    if (!el) return;
    if (el.id === 'bp-search-pill') {
      this.openOSK();
    } else if (el.tagName === 'SELECT') {
      const opts = el.options;
      if (opts && opts.length > 0) {
        el.selectedIndex = (el.selectedIndex + 1) % opts.length;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } else {
      el.click();
    }
  }

GameLinkerApp.prototype.backBigPictureZone = function() {
    if (this.bpFocusZone !== 'cards' && this.bpFocusZone !== 'shelf-my') {
      const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
      this.bpFocusZone = (isHome && this.bpHomeMyGames?.length > 0) ? 'shelf-my' : 'cards';
      this.applyBigPictureZoneFocus();
    } else {
      this.closeBigPicture();
    }
  }

GameLinkerApp.prototype.navigateBigPicture = function(delta) {
    this.focusBigPictureGame((this.bigPictureIndex || 0) + delta);
  }

GameLinkerApp.prototype.launchBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
    if (!game || game.isEmptyState) return;

    // Se for um item da fila de downloads
    if (game.isDownloadItem && game.taskData) {
      const task = game.taskData;
      if (game.downloadType === 'torrent') {
        const hash = task.infoHash || task.id;
        if (task.status === 'downloading') {
          this.pauseTorrent(hash);
        } else if (task.status === 'paused') {
          this.resumeTorrent(hash);
        } else if (task.status === 'completed') {
          const isInst = this.isGameInstalled(game);
          if (isInst) this.launchGame(isInst.id);
          else this.openModal(game.id);
        }
      } else {
        const id = task.id;
        if (task.status === 'downloading') {
          this.pauseDownload(id);
        } else if (task.status === 'paused') {
          this.resumeDownload(id);
        } else if (task.status === 'completed') {
          const isInst = this.isGameInstalled(game);
          if (isInst) this.launchGame(isInst.id);
          else this.openModal(game.id);
        }
      }
      return;
    }

    const isInstalled = this.isGameInstalled(game);
    if (isInstalled) {
      // Inicia o jogo mantendo o Big Picture ativo (nunca sai do Big Picture!)
      this.showToast(`Iniciando ${game.title}...`, 'info');
      this.launchGame(isInstalled.id);
    } else {
      // Abre detalhes diretamente dentro do Big Picture
      this.openModalForBigPictureFocusedGame();
    }
  }

GameLinkerApp.prototype.openModalForBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
    if (!game || game.isEmptyState) return;
    this.openModal(game.id);
  }

GameLinkerApp.prototype.toggleFavoriteBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
    if (!game || game.isEmptyState) return;
    const isFav = this.toggleFavorite(game.id);
    const favIcon = document.getElementById('bp-spot-fav-icon');
    if (favIcon) favIcon.innerHTML = isFav
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="var(--accent-cyan)" stroke="var(--accent-cyan)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    this.showToast(isFav ? `"${game.title}" adicionado aos favoritos!` : `"${game.title}" removido dos favoritos!`, 'info');
  }

// ==========================================================================
// Module: js/modals/game-details.js
// ==========================================================================
/**
 * AZMEUS - Game Details & Versions Modal
 */

GameLinkerApp.prototype.switchGameDetailsTab = function(tabName = 'overview') {
    document.querySelectorAll('#gd-tabs-bar .gd-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.gdTab === tabName);
    });
    document.querySelectorAll('.gd-body .gd-panel').forEach(panel => {
      panel.classList.toggle('active', panel.dataset.gdPanel === tabName);
    });
  };

GameLinkerApp.prototype.openModal = async function(id, explicitGame = null) {
    let game = explicitGame || this.getGameById(id);
    if (!game && Array.isArray(this.library)) {
      const inst = this.library.find(x => String(x.id) === String(id) || String(x.game_id) === String(id));
      if (inst) {
        game = {
          id: inst.game_id || inst.id,
          title: inst.title || 'Game',
          platform: inst.platform || 'pc',
          sourceName: inst.source || 'Library',
          coverUrl: inst.cover_url || null,
          sources: []
        };
      }
    }
    if (!game) return;
    if (!this.bigPictureActive) {
      this.closeProfilesModal?.();
      this.closeSettingsModal?.();
      document.getElementById('downloads-modal')?.classList.add('hidden');
    }
    this.activeModalGame = game;
    this.modalPlatformFilter = 'all';

    // Bind tabs & reset to overview
    if (!this._gdTabsBound) {
      this._gdTabsBound = true;
      document.querySelectorAll('#gd-tabs-bar .gd-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.switchGameDetailsTab(btn.dataset.gdTab || 'overview');
        });
      });
    }
    this.switchGameDetailsTab('overview');
    this.renderSidebarLibraryList?.();

    // Inicializar filtros multi-seleção de plataformas e fontes
    const allSources = game.sources || [];
    const allPlatKeys = [...new Set(allSources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')))];
    const allSourceNames = [...new Set(allSources.map(s => s.sourceName || 'Unknown'))];
    this.modalSelectedPlatforms = new Set(allPlatKeys.length > 0 ? allPlatKeys : [game.platform || 'pc']);
    this.modalSelectedSources = new Set(allSourceNames.length > 0 ? allSourceNames : [game.sourceName || 'Unknown']);
    this.modalCollapsedGroups = new Set();
    this.activeModalDropdown = null;

    // Prioridade inteligente de fonte inicial:
    // 1. Filtro ativo do utilizador, ou
    // 2. Recomp Nativo (se existir), ou
    // 3. Versão PC Nativa (se existir), ou
    // 4. Primeira fonte disponível
    let initialSource = null;
    if (game.sources && game.sources.length > 0) {
      if (this.currentPlatform !== 'all') {
        initialSource = game.sources.find(s => s.platform === this.currentPlatform);
      }
      if (!initialSource) {
        initialSource = game.sources.find(s => s.is_recomp || s.platform === 'recomp') ||
                        game.sources.find(s => s.platform === 'pc') ||
                        game.sources[0];
      }
    }
    if (!initialSource) initialSource = game;
    this.activeModalSource = initialSource;

    const cfg = PLATFORM_CONFIG[initialSource.platform] || PLATFORM_CONFIG[game.platform] || {
      name: initialSource.platform || game.platform,
      badge: (initialSource.platform || game.platform || 'OUTROS').toUpperCase(),
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.15)',
      icon: (initialSource.platform || game.platform || 'PC').toUpperCase()
    };

    const ctrlBadge = document.getElementById('modal-controller-badge');
    if (ctrlBadge) {
      const txt = `${game.title || ''} ${game.tags ? game.tags.join(' ') : ''}`.toLowerCase();
      const hasCtrl = txt.includes('controller') || txt.includes('gamepad') || ['recomp', 'ps4', 'ps3', 'ps2', 'ps1', 'ns', 'x360', 'xbox', 'pc'].includes(initialSource.platform || game.platform);
      ctrlBadge.classList.toggle('hidden', !hasCtrl);
    }

    // Renderiza dados do jogo, abas de plataforma e lista de fontes/versões
    this.renderModalGameInfo(game, initialSource);
    this.renderModalSourcesList(game, initialSource, 'all');

    // Carregar faixa de 4 Screenshots (Penpot 05 · Game Details)
    const ssSec = document.getElementById('modal-screenshots-section');
    const ssGrid = document.getElementById('modal-screenshots-grid');
    const ssCount = document.getElementById('modal-screenshots-count');
    if (ssSec && ssGrid) {
      ssSec.classList.add('hidden');
      ssGrid.innerHTML = '';
      const ssGameId = game.id;
      apiFetch(`/api/screenshots?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(ssData => {
          if (!this.activeModalGame || String(this.activeModalGame.id) !== String(ssGameId)) return;
          const shots = Array.isArray(ssData?.screenshots) ? ssData.screenshots.slice(0, 4) : [];
          if (shots.length === 0) return;
          ssGrid.innerHTML = shots.map((s, idx) => `
            <div class="gd-screenshot-thumb" data-full="${this.escapeHtml(s.full || s.thumb)}" title="${this.escapeHtml(game.title)} #${idx + 1}">
              <img src="${this.escapeHtml(s.thumb || s.full)}" alt="${this.escapeHtml(game.title)} screenshot ${idx + 1}" loading="lazy">
            </div>
          `).join('');
          ssGrid.querySelectorAll('.gd-screenshot-thumb').forEach(thumb => {
            thumb.addEventListener('click', () => {
              const fullUrl = thumb.dataset.full;
              const heroBackdrop = document.getElementById('modal-cover-backdrop');
              const heroImg = this.dom.modalCoverImg;
              if (heroBackdrop) { heroBackdrop.src = fullUrl; heroBackdrop.classList.remove('hidden'); }
              if (heroImg) { heroImg.src = fullUrl; heroImg.classList.remove('hidden'); }
            });
          });
          if (ssCount) ssCount.textContent = `${shots.length} ${isEn ? 'media items' : 'capturas'}`;
          ssSec.classList.remove('hidden');
        }).catch(() => {});
    }

    // Destaque PC Recomp Integrado (Agente 2)
    const recompHighlightEl = document.getElementById('modal-recomp-highlight-card');
    const hasRecomp = game.hasRecomp || (game.sources && game.sources.some(s => s.is_recomp || s.platform === 'recomp'));
    if (recompHighlightEl) {
      if (hasRecomp) {
        recompHighlightEl.classList.remove('hidden');
        const recompActionBtn = document.getElementById('btn-recomp-highlight-action');
        if (recompActionBtn) {
          recompActionBtn.onclick = () => {
            const recompSrc = game.sources?.find(s => s.is_recomp || s.platform === 'recomp') || game;
            this.openRecompSetupModal(recompSrc);
          };
        }
      } else {
        recompHighlightEl.classList.add('hidden');
      }
    }

    // Consulta HowLongToBeat (Agente 5) - Sempre visível com indicador visual de carregamento
    const hltbBar = document.getElementById('modal-hltb-bar');
    const hltbMetricEl = document.getElementById('gd-metric-hltb');
    if (hltbMetricEl) hltbMetricEl.textContent = '...';
    if (hltbBar) {
      const isEnLang = this.currentLang === 'en-US';
      const ms = document.getElementById('hltb-main-story');
      const me = document.getElementById('hltb-main-extra');
      const mc = document.getElementById('hltb-completionist');
      const badgeEl = hltbBar.querySelector('.hltb-badge-source');

      hltbBar.classList.remove('hidden');
      hltbBar.classList.add('is-loading');
      if (ms) ms.textContent = '...';
      if (me) me.textContent = '...';
      if (mc) mc.textContent = '...';
      if (badgeEl) badgeEl.textContent = isEnLang ? 'HLTB • Loading...' : 'HLTB • A carregar...';

      const requestedGameId = game.id;
      apiFetch(`/api/hltb?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(data => {
          if (!this.activeModalGame || String(this.activeModalGame.id) !== String(requestedGameId)) return;
          hltbBar.classList.remove('is-loading');
          if (data.success && data.hltb) {
            if (ms) ms.textContent = data.hltb.mainStory || 'N/D';
            if (me) me.textContent = data.hltb.mainExtra || 'N/D';
            if (mc) mc.textContent = data.hltb.completionist || 'N/D';
            if (hltbMetricEl) hltbMetricEl.textContent = data.hltb.mainStory || 'N/D';
            if (badgeEl) badgeEl.innerHTML = `${azIcon('clock', 12)} HLTB`;
          } else {
            if (ms) ms.textContent = 'N/D';
            if (me) me.textContent = 'N/D';
            if (mc) mc.textContent = 'N/D';
            if (hltbMetricEl) hltbMetricEl.textContent = 'N/D';
            if (badgeEl) badgeEl.textContent = isEnLang ? 'HLTB • N/A' : 'HLTB • Sem dados';
          }
        }).catch(() => {
          if (this.activeModalGame && String(this.activeModalGame.id) === String(requestedGameId)) {
            hltbBar.classList.remove('is-loading');
            if (ms) ms.textContent = 'N/D';
            if (me) me.textContent = 'N/D';
            if (mc) mc.textContent = 'N/D';
            if (hltbMetricEl) hltbMetricEl.textContent = 'N/D';
            if (badgeEl) badgeEl.textContent = isEnLang ? 'HLTB • Unavailable' : 'HLTB • Indisponível';
          }
        });
    }

    // Consulta Saves e Snapshots do Jogo (Agente 4)
    const savesSection = document.getElementById('modal-saves-section');
    if (savesSection) {
      savesSection.classList.remove('hidden');
      const instForSaves = this.getGameInLibrary(game);
      const effectiveSaveGameId = instForSaves?.id || game.id;
      const wd = instForSaves?.working_dir || '';
      const ep = instForSaves?.executable_path || '';
      this.activeModalSavePath = '';
      apiFetch(`/api/saves/detect?title=${encodeURIComponent(game.title)}&gameId=${encodeURIComponent(effectiveSaveGameId)}&workingDir=${encodeURIComponent(wd)}&exePath=${encodeURIComponent(ep)}`)
        .then(r => r.json())
        .then(data => {
          const pathEl = document.getElementById('saves-detected-path');
          const tagEl = document.getElementById('saves-status-tag');
          const resolvedSavePath = typeof data.primarySavePath === 'string'
            ? data.primarySavePath
            : (data.primarySavePath && data.primarySavePath.path) || '';
          this.activeModalSavePath = resolvedSavePath;
          const isEnLang = this.currentLang === 'en-US';
          if (data.success && data.detected && resolvedSavePath) {
            if (pathEl) pathEl.textContent = resolvedSavePath;
            if (tagEl) {
              tagEl.textContent = isEnLang ? 'Local Save Detected' : 'Save Local Detetado';
              tagEl.style.background = 'rgba(34, 197, 94, 0.15)';
              tagEl.style.color = '#4ade80';
            }
          } else {
            if (pathEl) pathEl.textContent = isEnLang ? 'No local save detected yet.' : 'Nenhum save local identificado ainda.';
            if (tagEl) {
              tagEl.textContent = isEnLang ? 'No Active Save' : 'Sem Save Ativo';
              tagEl.style.background = 'rgba(234, 179, 8, 0.15)';
              tagEl.style.color = '#facc15';
            }
          }
        }).catch(() => {});
      this.refreshSavesList(effectiveSaveGameId);
    }

    // Carregar Conquistas do Jogo em Tempo Real (Agente 4)
    this.loadModalGameAchievements(game);

    // Botão de Encerrar Processo
    const killBtn = document.getElementById('modal-kill-game-btn');
    if (killBtn) {
      const isRunning = this.runningSessions && this.runningSessions.has(game.id);
      if (isRunning) {
        killBtn.classList.remove('hidden');
        killBtn.onclick = () => this.killGame(game.id);
      } else {
        killBtn.classList.add('hidden');
      }
    }

    // Capa do modal
    this.dom.modalCoverImg.classList.add('hidden');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('has-cover');
    this.dom.modalCoverPlaceholder.innerHTML = `<span>${azIcon('gamepad', 36)}</span>`;
    this.dom.modalCoverPlaceholder.classList.remove('hidden');
    this.dom.modalCoverPlaceholder.style.display = 'flex';

    const backdropEl = document.getElementById('modal-cover-backdrop');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('is-vertical');
    if (backdropEl) backdropEl.classList.add('hidden');

    const setModalCover = (url) => {
      if (backdropEl) {
        backdropEl.src = url;
        backdropEl.classList.remove('hidden');
      }
      this.dom.modalCoverImg.src = url;
      this.dom.modalCoverImg.onload = () => {
        const isVertical = this.dom.modalCoverImg.naturalHeight > (this.dom.modalCoverImg.naturalWidth * 1.05);
        if (this.dom.modalCoverBanner) {
          this.dom.modalCoverBanner.classList.add('has-cover');
          if (isVertical) this.dom.modalCoverBanner.classList.add('is-vertical');
          else this.dom.modalCoverBanner.classList.remove('is-vertical');
        }
        this.dom.modalCoverImg.classList.remove('hidden');
        this.dom.modalCoverPlaceholder.classList.add('hidden');
        this.dom.modalCoverPlaceholder.style.display = 'none';
      };
      this.dom.modalCoverImg.onerror = () => {
        this.dom.modalCoverImg.classList.add('hidden');
        if (backdropEl) backdropEl.classList.add('hidden');
        if (this.dom.modalCoverBanner) {
          this.dom.modalCoverBanner.classList.remove('has-cover');
          this.dom.modalCoverBanner.classList.remove('is-vertical');
        }
        this.dom.modalCoverPlaceholder.classList.remove('hidden');
        this.dom.modalCoverPlaceholder.style.display = 'flex';
      };
    };

    // Configurar Logo Oficial do SteamGridDB ou Título Estilizado no canto inferior esquerdo do Hero
    if (this.dom.modalHeroLogoImg) {
      this.dom.modalHeroLogoImg.src = '';
      this.dom.modalHeroLogoImg.classList.add('hidden');
    }
    if (this.dom.modalHeroTitleText) {
      this.dom.modalHeroTitleText.textContent = game.title;
      this.dom.modalHeroTitleText.classList.remove('hidden');
    }

    const setModalLogo = (logoUrl) => {
      if (!logoUrl || !this.dom.modalHeroLogoImg) return;
      this.dom.modalHeroLogoImg.src = logoUrl;
      this.dom.modalHeroLogoImg.onload = () => {
        if (this.activeModalGame?.id === game.id) {
          this.dom.modalHeroLogoImg.classList.remove('hidden');
          if (this.dom.modalHeroTitleText) this.dom.modalHeroTitleText.classList.add('hidden');
        }
      };
      this.dom.modalHeroLogoImg.onerror = () => {
        if (this.activeModalGame?.id === game.id) {
          this.dom.modalHeroLogoImg.classList.add('hidden');
          if (this.dom.modalHeroTitleText) {
            this.dom.modalHeroTitleText.textContent = game.title;
            this.dom.modalHeroTitleText.classList.remove('hidden');
          }
        }
      };
    };

    // Configurar pasta padrão de instalação para este jogo
    if (this.dom.modalInstallDirInput) {
      this.dom.modalInstallDirInput.value = this.settings.downloadDir || 'D:\\Games';
    }
    if (this.dom.btnModalChangeInstallDir) {
      this.dom.btnModalChangeInstallDir.onclick = async () => {
        const chosen = await this.pickFolder(this.currentLang === 'en-US' ? 'Select installation folder' : 'Selecione a pasta de instalação');
        if (chosen && this.dom.modalInstallDirInput) {
          this.dom.modalInstallDirInput.value = chosen;
          this.settings.downloadDir = chosen;
          this.saveSettings();
        }
      };
    }

    // Buscar Hero oficial do SteamGridDB para o topo do modal (imagem de alta resolução 1920x620)
    const clean = this.canonicalGameTitle(game.title).toLowerCase().trim();
    let heroCached = this.getCachedArtUrl(this.clientHeroCache, game.title);
    if (!heroCached && game.bannerUrl && !game.bannerUrl.includes('/grid/') && !game.bannerUrl.includes('/thumb/')) {
      heroCached = game.bannerUrl;
    }
    const logoCached = this.getCachedArtUrl(this.clientLogoCache, game.title) || game.logoUrl;

    if (logoCached) {
      setModalLogo(logoCached);
    }

    if (heroCached) {
      setModalCover(heroCached);
      if (!logoCached) {
        apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
          .then(r => r.json())
          .then(res => {
            if (res.success && res.logoUrl) {
              this.clientLogoCache.set(clean, res.logoUrl);
              if (this.activeModalGame?.id === game.id) setModalLogo(res.logoUrl);
            }
          }).catch(() => {});
      }
    } else {
      // Buscar hero e logo dedicados via SteamGridDB API
      apiFetch(`/api/hero?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(res => {
          if (res.success && res.heroUrl) {
            this.clientHeroCache.set(clean, res.heroUrl);
            if (this.activeModalGame?.id === game.id) {
              setModalCover(res.heroUrl);
            }
            if (res.logoUrl && !logoCached) {
              this.clientLogoCache.set(clean, res.logoUrl);
              if (this.activeModalGame?.id === game.id) setModalLogo(res.logoUrl);
            }
          } else {
            // Se não houver hero, usar capa padrão (grid) como fallback
            const fallbackCover = this.clientCoverCache.get(clean) || game.coverUrl;
            if (fallbackCover && this.activeModalGame?.id === game.id) {
              setModalCover(fallbackCover);
            } else {
              apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`)
                .then(r2 => r2.json())
                .then(res2 => {
                  const cUrl = res2.coverUrl || res2.url;
                  if (cUrl) {
                    this.clientCoverCache.set(clean, cUrl);
                    if (this.activeModalGame?.id === game.id) setModalCover(cUrl);
                  }
                }).catch(() => {});
            }
          }

          if (!logoCached && (!res || !res.logoUrl)) {
            apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
              .then(r3 => r3.json())
              .then(res3 => {
                if (res3.success && res3.logoUrl) {
                  this.clientLogoCache.set(clean, res3.logoUrl);
                  if (this.activeModalGame?.id === game.id) setModalLogo(res3.logoUrl);
                }
              }).catch(() => {});
          }
        })
        .catch(() => {
          const fallbackCover = this.clientCoverCache.get(clean) || game.coverUrl;
          if (fallbackCover && this.activeModalGame?.id === game.id) {
            setModalCover(fallbackCover);
          }
        });
    }

    const isEn = this.currentLang === 'en-US';
    const inLibrary = this.getGameInLibrary(game);
    const isInstalled = this.isGameInstalled(game);

    // Estado na Biblioteca
    const statusMetricEl = document.getElementById('gd-metric-status');
    if (statusMetricEl) {
      if (isInstalled) {
        const playTxt = isInstalled.total_play_time_seconds ? this.formatPlaytime(isInstalled.total_play_time_seconds) : (isEn ? 'Installed' : 'Instalado');
        statusMetricEl.textContent = playTxt;
      } else if (inLibrary) {
        statusMetricEl.textContent = isEn ? 'In Library' : 'Na Biblioteca';
      } else {
        statusMetricEl.textContent = isEn ? 'Catalogue' : 'Catálogo';
      }
    }

    if (isInstalled) {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.remove('hidden');
        this.dom.modalPlayGameBtn.innerHTML = `<span>▶ ${isEn ? 'Play Now' : 'Jogar Agora'}</span>`;
        this.dom.modalPlayGameBtn.onclick = () => {
          this.closeModal();
          this.launchGame(isInstalled.id);
        };
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `${azIcon('trash', 14)} <span>${isEn ? 'Remove from Library' : 'Remover da Biblioteca'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = async () => {
          const ok = await this.showConfirmModal({
            title: isEn ? 'Remove from Library' : 'Remover da Biblioteca',
            message: isEn
              ? `Remove "${game.title}" from your AZMEUS library? (Your game files on disk will NOT be deleted.)`
              : `Remover "${game.title}" da sua biblioteca AZMEUS? (Os ficheiros do jogo no disco NÃO serão apagados.)`,
            confirmText: isEn ? 'Remove' : 'Remover',
            cancelText: isEn ? 'Cancel' : 'Cancelar',
            iconName: 'trash'
          });
          if (!ok) return;
          await this.handleDeleteInstalled(isInstalled.id);
          this.openModal(game.id);
        };
      }
    } else if (inLibrary) {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.add('hidden');
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `${azIcon('trash', 14)} <span>${isEn ? 'Remove from Library' : 'Remover da Biblioteca'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = async () => {
          const ok = await this.showConfirmModal({
            title: isEn ? 'Remove from Library' : 'Remover da Biblioteca',
            message: isEn
              ? `Remove "${game.title}" from your AZMEUS library?`
              : `Remover "${game.title}" da sua biblioteca AZMEUS?`,
            confirmText: isEn ? 'Remove' : 'Remover',
            cancelText: isEn ? 'Cancel' : 'Cancelar',
            iconName: 'trash'
          });
          if (!ok) return;
          await this.handleDeleteInstalled(inLibrary.id);
          this.openModal(game.id);
        };
      }
    } else {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.add('hidden');
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `${azIcon('library', 14)} <span>${isEn ? 'Add to Library' : 'Adicionar à Biblioteca'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = async () => {
          const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
          const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((game.title || '').toLowerCase().trim()) || '';
          const inst = {
            id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            game_id: String(game.id),
            title: game.title,
            platform: game.platform || 'pc',
            executable_path: '',
            working_dir: '',
            launch_arguments: '',
            cover_url: coverUrl,
            banner_url: game.bannerUrl || '',
            added_at: new Date().toISOString(),
            total_play_time_seconds: 0,
            last_played_at: null,
            status: 'not_installed',
            uris: game.uris || [],
            file_size: game.fileSize || ''
          };
          await this.saveInstallation(inst);
          this.dom.modalAddLibraryBtn.innerHTML = `${azIcon('check', 14)} <span>${isEn ? 'In Library' : 'Na Biblioteca'}</span>`;
          this.dom.modalAddLibraryBtn.onclick = () => {
            this.closeModal();
            this.switchView('library');
          };
          this.showToast(isEn ? `Added "${game.title}" to your library!` : `"${game.title}" adicionado à sua biblioteca!`, 'success');

          if (!coverUrl) {
            try {
              const res = await apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`);
              if (res.ok) {
                const j = await res.json();
                const fetchedCover = j.url || j.coverUrl;
                if (fetchedCover) {
                  inst.cover_url = fetchedCover;
                  this.clientCoverCache.set(cleanTitle, fetchedCover);
                  await this.saveInstallation(inst);
                }
              }
            } catch {}
          }
        };
      }
    }

    const isFav = this.favorites.has(game.id);
    const favBtnHtml = (fav) => `${azIcon('star', 14)} <span>${fav ? (isEn ? 'Remove Favorite' : 'Remover Favorito') : (isEn ? 'Save to Favorites' : 'Favoritar')}</span>`;
    this.dom.modalFavBtn.innerHTML = favBtnHtml(isFav);
    this.dom.modalFavBtn.classList.toggle('active', isFav);
    this.dom.modalFavBtn.onclick = () => {
      const nowFav = this.toggleFavorite(game.id);
      this.dom.modalFavBtn.innerHTML = favBtnHtml(nowFav);
      this.dom.modalFavBtn.classList.toggle('active', nowFav);
    };

    this.dom.modalCopyPrimaryLink.onclick = () => {
      const targetUri = (this.activeModalSource && this.activeModalSource.primaryUri) || game.primaryUri;
      this.copyToClipboard(targetUri, this.t('toastLinkCopied'));
    };

    // Secção de Definições do Jogo, Pasta, Downloads e Personalização de Arte (SteamGridDB)
    this.renderModalGameSettingsSection(game);
    this.initModalArtworkPicker(game);

    const crumbTitle = document.getElementById('modal-crumb-title');
    if (crumbTitle) crumbTitle.textContent = game.title;
    const crumbParent = document.getElementById('modal-crumb-parent');
    if (crumbParent) {
      const isEn = this.currentLang === 'en-US';
      if (this.bigPictureActive) crumbParent.textContent = 'Big Picture';
      else if (this.currentView === 'library') crumbParent.textContent = isEn ? 'Library' : 'Biblioteca';
      else if (this.currentView === 'home') crumbParent.textContent = isEn ? 'Home' : 'Início';
      else crumbParent.textContent = isEn ? 'Catalogue' : 'Catálogo';
    }

    const backBtn = document.getElementById('modal-back-btn');
    if (backBtn) {
      backBtn.onclick = () => this.closeModal();
      const backSpan = backBtn.querySelector('span');
      if (backSpan) {
        if (this.bigPictureActive) {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
        } else {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
        }
      }
    }

    if (this.bigPictureActive) {
      this.dom.modal.classList.add('in-bigpicture');
    } else {
      this.dom.modal.classList.remove('in-bigpicture');
    }

    this.dom.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeModal = function() {
    this.dom.modal.classList.add('hidden');
    this.dom.modal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
    const backdropEl = document.getElementById('modal-cover-backdrop');
    if (backdropEl) backdropEl.classList.add('hidden');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('is-vertical');
    this.activeModalGame = null;
    this.activeModalDropdown = null;
    if (this.bigPictureActive) {
      this.focusBigPictureGame(this.bigPictureIndex || 0);
    }
  }

GameLinkerApp.prototype.renderModalSourcesList = function(game, activeSource, selectedPlatformFilter = 'all') {
    const sec = document.getElementById('modal-sources-selector-section');
    const tabsEl = document.getElementById('modal-platform-tabs');
    const listEl = document.getElementById('modal-sources-list');
    const countEl = document.getElementById('modal-sources-count');
    if (!sec || !listEl) return;

    const sources = game.sources || [];
    if (sources.length === 0) {
      sec.classList.add('hidden');
      return;
    }

    sec.classList.remove('hidden');
    const isEn = this.currentLang === 'en-US';

    // Helper: Ordenar fontes estritamente da versão mais recente para a mais antiga
    const sortSourcesNewestFirst = (list) => {
      return list.slice().sort((a, b) => {
        const va = a.version ? a.version.replace(/^v/i, '') : '';
        const vb = b.version ? b.version.replace(/^v/i, '') : '';
        if (va && vb && va !== vb) {
          return vb.localeCompare(va, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (va && !vb) return -1;
        if (!va && vb) return 1;
        if (a.timestamp && b.timestamp && a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
        return (b.sizeBytes || 0) - (a.sizeBytes || 0);
      });
    };

    // Mapeamento e contagens de plataformas e fontes do jogo
    const platformsMap = new Map();
    const sourcesMap = new Map();
    sources.forEach(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      platformsMap.set(p, (platformsMap.get(p) || 0) + 1);
      const sName = s.sourceName || 'Unknown';
      sourcesMap.set(sName, (sourcesMap.get(sName) || 0) + 1);
    });

    const allPlatKeys = Array.from(platformsMap.keys());
    const allSourceNames = Array.from(sourcesMap.keys());

    // Garantir que os sets de seleção estejam inicializados
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set(allPlatKeys);
    if (!this.modalSelectedSources) this.modalSelectedSources = new Set(allSourceNames);
    if (!this.modalCollapsedGroups) this.modalCollapsedGroups = new Set();

    // Fontes visíveis conforme filtros de plataforma e fonte
    const visibleSources = sources.filter(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      const sName = s.sourceName || 'Unknown';
      return this.modalSelectedPlatforms.has(p) && this.modalSelectedSources.has(sName);
    });

    if (countEl) countEl.textContent = `${visibleSources.length}/${sources.length}`;

    // 1. Resumos para os botões Dropdown
    const isAllPlats = this.modalSelectedPlatforms.size === allPlatKeys.length;
    const platSummary = isAllPlats 
      ? (isEn ? `All (${allPlatKeys.length})` : `Todas (${allPlatKeys.length})`)
      : (this.modalSelectedPlatforms.size === 0 
          ? (isEn ? 'None' : 'Nenhuma') 
          : `${this.modalSelectedPlatforms.size}/${allPlatKeys.length}`);

    const isAllSources = this.modalSelectedSources.size === allSourceNames.length;
    const sourceSummary = isAllSources 
      ? (isEn ? `All (${allSourceNames.length})` : `Todas (${allSourceNames.length})`)
      : (this.modalSelectedSources.size === 0 
          ? (isEn ? 'None' : 'Nenhuma') 
          : `${this.modalSelectedSources.size}/${allSourceNames.length}`);

    // Gerar checkboxes de Plataformas
    let platItemsHtml = '';
    allPlatKeys.forEach(p => {
      const isRecomp = p === 'recomp';
      const pCfg = PLATFORM_CONFIG[p] || { name: p.toUpperCase(), badge: p.toUpperCase(), icon: p.toUpperCase() };
      const label = isRecomp ? 'PC Recomp' : (pCfg.name || p.toUpperCase());
      const isChecked = this.modalSelectedPlatforms.has(p);
      const count = platformsMap.get(p) || 0;

      platItemsHtml += `
        <label class="multi-dropdown-item">
          <span style="display: flex; align-items: center; gap: 0.45rem;">
            <input type="checkbox" value="${p}" ${isChecked ? 'checked' : ''} onchange="app.toggleModalPlatformCheck('${p}', this.checked)">
            <span>${label}</span>
          </span>
          <span class="multi-item-count">${count}</span>
        </label>
      `;
    });

    // Gerar checkboxes de Fontes
    let sourceItemsHtml = '';
    allSourceNames.forEach(sName => {
      const isChecked = this.modalSelectedSources.has(sName);
      const count = sourcesMap.get(sName) || 0;

      sourceItemsHtml += `
        <label class="multi-dropdown-item">
          <span style="display: flex; align-items: center; gap: 0.45rem;">
            <input type="checkbox" value="${this.escapeHtml(sName)}" ${isChecked ? 'checked' : ''} onchange="app.toggleModalSourceCheck(this.value, this.checked)">
            <span>${this.escapeHtml(sName)}</span>
          </span>
          <span class="multi-item-count">${count}</span>
        </label>
      `;
    });

    // 2. Renderizar Toolbar no topo do selector de fontes (#modal-platform-tabs)
    if (tabsEl) {
      tabsEl.innerHTML = `
        <div class="modal-sources-filter-bar" onclick="event.stopPropagation()">
          <div class="filter-dropdown-group">
            <!-- Dropdown Multi-Choice de Plataformas -->
            <div class="modal-multi-dropdown" id="modal-plat-dropdown-wrap">
              <button type="button" class="btn-multi-dropdown ${this.activeModalDropdown === 'plat' ? 'active' : ''}" onclick="app.toggleModalMultiDropdown('plat', event)">
                <span>${azIcon('gamepad', 13)} ${isEn ? 'Platforms' : 'Plataformas'}: <strong>${platSummary}</strong></span>
                <span class="dropdown-chevron">${azIcon('chevronDown', 12)}</span>
              </button>
              <div class="multi-dropdown-menu ${this.activeModalDropdown === 'plat' ? '' : 'hidden'}" id="modal-plat-dropdown-menu" onclick="event.stopPropagation()">
                <div class="multi-dropdown-header">
                  <label class="multi-check-label">
                    <input type="checkbox" ${isAllPlats ? 'checked' : ''} onchange="app.toggleAllModalPlatforms(this.checked)">
                    <span><strong>${isEn ? 'Select All' : 'Selecionar Todas'}</strong></span>
                  </label>
                  <div class="multi-quick-actions">
                    <button type="button" class="btn-quick-pill" onclick="app.quickFilterModalPlatform('pc')">PC</button>
                    <button type="button" class="btn-quick-pill" onclick="app.quickFilterModalPlatform('recomp')">Recomp</button>
                  </div>
                </div>
                <div class="multi-dropdown-list">
                  ${platItemsHtml}
                </div>
              </div>
            </div>

            <!-- Dropdown Multi-Choice de Fontes -->
            <div class="modal-multi-dropdown" id="modal-source-dropdown-wrap">
              <button type="button" class="btn-multi-dropdown ${this.activeModalDropdown === 'source' ? 'active' : ''}" onclick="app.toggleModalMultiDropdown('source', event)">
                <span>${azIcon('globe', 13)} ${isEn ? 'Sources' : 'Fontes'}: <strong>${sourceSummary}</strong></span>
                <span class="dropdown-chevron">${azIcon('chevronDown', 12)}</span>
              </button>
              <div class="multi-dropdown-menu ${this.activeModalDropdown === 'source' ? '' : 'hidden'}" id="modal-source-dropdown-menu" onclick="event.stopPropagation()">
                <div class="multi-dropdown-header">
                  <label class="multi-check-label">
                    <input type="checkbox" ${isAllSources ? 'checked' : ''} onchange="app.toggleAllModalSources(this.checked)">
                    <span><strong>${isEn ? 'Select All' : 'Selecionar Todas'}</strong></span>
                  </label>
                </div>
                <div class="multi-dropdown-list">
                  ${sourceItemsHtml}
                </div>
              </div>
            </div>
          </div>

          <!-- Ações Rápidas de Fechar / Abrir / Só PC -->
          <div class="modal-sources-quick-toggles">
            <button type="button" class="btn-source-toggle" onclick="app.collapseAllModalPlatformGroups()" title="${isEn ? 'Collapse all sources' : 'Fechar todas as fontes'}">
              <span>${isEn ? 'Collapse All' : 'Fechar Todas'}</span>
            </button>
            <button type="button" class="btn-source-toggle" onclick="app.expandAllModalPlatformGroups()" title="${isEn ? 'Expand all sources' : 'Abrir todas as fontes'}">
              <span>${isEn ? 'Expand All' : 'Abrir Todas'}</span>
            </button>
            <button type="button" class="btn-source-toggle btn-source-toggle-pc" onclick="app.openOnlyPcModalPlatformGroup()" title="${isEn ? 'Open only PC sources' : 'Abrir só as fontes de PC'}">
              <span>${azIcon('monitor', 13)} ${isEn ? 'Open PC Only' : 'Abrir Só PC'}</span>
            </button>
          </div>
        </div>
      `;
    }

    // 3. Renderizar Lista de Fontes com Accordion Colapsável
    const renderSourceCard = (src) => {
      const realIndex = sources.indexOf(src);
      const isActive = src.id === activeSource.id || (!activeSource.id && realIndex === 0);
      const isRecomp = src.is_recomp || src.platform === 'recomp';
      const isMag = src.hasMagnet;
      const pUpper = (src.platform || 'PC').toUpperCase();

      let verBadge = '';
      if (src.version) {
        verBadge = `<span class="tag-badge" style="background: rgba(0, 240, 255, 0.15); color: var(--accent-cyan); font-weight: 700;">v${this.escapeHtml(src.version.replace(/^v/i, ''))}</span>`;
      } else if (isRecomp) {
        verBadge = `<span class="tag-badge" style="background: rgba(168, 85, 247, 0.2); color: #c084fc;">RECOMP</span>`;
      }

      return `
        <div class="source-option-card ${isActive ? 'active' : ''}" data-source-index="${realIndex}" onclick="app.selectModalSource(${realIndex})">
          <div class="source-option-left">
            <div class="source-option-radio"></div>
            <div class="source-option-info">
              <div class="source-option-title" title="${this.escapeHtml(src.rawTitle)}">
                ${this.escapeHtml(src.rawTitle)}
              </div>
              <div class="source-option-meta">
                <span class="source-badge">${this.escapeHtml(src.sourceName)}</span>
                <span class="platform-badge" style="font-size: 0.68rem; padding: 0.1rem 0.35rem;">${pUpper}</span>
                ${verBadge}
                <span>${azIcon('hardDrive', 11)} ${src.fileSize}</span>
                ${src.uploadDate ? `<span>${azIcon('clock', 11)} ${this.formatDate(src.uploadDate)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="source-option-right">
            <span class="link-type-badge ${isMag ? 'magnet' : 'direct'}">${isMag ? 'MAGNET' : 'DDL'}</span>
          </div>
        </div>
      `;
    };

    if (visibleSources.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem 1rem; text-align: center; background: rgba(0,0,0,0.3); border-radius: var(--radius-sm); border: 1px dashed rgba(255,255,255,0.08);">
          <div style="margin-bottom: 0.5rem; color: var(--text-muted);">${azIcon('search', 28)}</div>
          <h4 style="font-size: 0.95rem; color: #fff; margin-bottom: 0.3rem;">${isEn ? 'No sources match the selected filters' : 'Nenhuma fonte encontrada com os filtros atuais'}</h4>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 1rem;">${isEn ? 'Try selecting other platforms or repositories in the dropdowns above.' : 'Experimente marcar outras plataformas ou repositórios nos menus acima.'}</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="app.resetModalSourcesFilter()">
            <span>${azIcon('refresh', 13)} ${isEn ? 'Reset All Filters' : 'Redefinir Filtros'}</span>
          </button>
        </div>
      `;
      return;
    }

    // Agrupar fontes visíveis por plataforma
    const groups = new Map();
    visibleSources.forEach(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(s);
    });

    let html = '';
    for (const [platKey, groupList] of groups.entries()) {
      const sortedGroup = sortSourcesNewestFirst(groupList);
      const pCfg = PLATFORM_CONFIG[platKey] || { name: platKey.toUpperCase(), badge: platKey.toUpperCase(), icon: platKey.toUpperCase() };
      const isCollapsed = this.modalCollapsedGroups.has(platKey);

      html += `
        <div class="modal-platform-group ${isCollapsed ? 'collapsed' : ''}" data-plat-group="${platKey}">
          <div class="modal-platform-group-header" onclick="app.toggleModalPlatformGroup('${platKey}')">
            <div class="group-header-left">
              <span class="group-chevron">${isCollapsed ? azIcon('play', 10) : azIcon('chevronDown', 12)}</span>
              <span class="group-title">${azIcon('gamepad', 14)} ${pCfg.name || platKey.toUpperCase()}</span>
              <span class="group-count-badge">${sortedGroup.length}</span>
            </div>
            <div class="group-header-right">
              <span class="group-toggle-hint">${isCollapsed ? (isEn ? 'Click to expand' : 'Clique para abrir') : (isEn ? 'Click to collapse' : 'Clique para fechar')}</span>
            </div>
          </div>
          <div class="modal-platform-group-body ${isCollapsed ? 'hidden' : ''}">
            ${sortedGroup.map(src => renderSourceCard(src)).join('')}
          </div>
        </div>
      `;
    }

    listEl.innerHTML = html;
  }

GameLinkerApp.prototype.toggleModalMultiDropdown = function(type, e) {
    if (e) e.stopPropagation();
    if (this.activeModalDropdown === type) {
      this.activeModalDropdown = null;
    } else {
      this.activeModalDropdown = type;
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleModalPlatformCheck = function(platform, isChecked) {
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set();
    if (isChecked) {
      this.modalSelectedPlatforms.add(platform);
    } else {
      this.modalSelectedPlatforms.delete(platform);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleAllModalPlatforms = function(isChecked) {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    if (isChecked) {
      this.modalSelectedPlatforms = new Set(allPlats);
    } else {
      this.modalSelectedPlatforms = new Set();
    }
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.quickFilterModalPlatform = function(platform) {
    if (!this.activeModalGame) return;
    this.modalSelectedPlatforms = new Set([platform]);
    if (this.modalCollapsedGroups) {
      this.modalCollapsedGroups.delete(platform);
    }
    this.activeModalDropdown = null;
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.toggleModalSourceCheck = function(sourceName, isChecked) {
    if (!this.modalSelectedSources) this.modalSelectedSources = new Set();
    if (isChecked) {
      this.modalSelectedSources.add(sourceName);
    } else {
      this.modalSelectedSources.delete(sourceName);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleAllModalSources = function(isChecked) {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allNames = sources.map(s => s.sourceName || 'Unknown');
    if (isChecked) {
      this.modalSelectedSources = new Set(allNames);
    } else {
      this.modalSelectedSources = new Set();
    }
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.toggleModalPlatformGroup = function(platKey) {
    if (!this.modalCollapsedGroups) this.modalCollapsedGroups = new Set();
    if (this.modalCollapsedGroups.has(platKey)) {
      this.modalCollapsedGroups.delete(platKey);
    } else {
      this.modalCollapsedGroups.add(platKey);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.collapseAllModalPlatformGroups = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    this.modalCollapsedGroups = new Set(allPlats);
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.expandAllModalPlatformGroups = function() {
    this.modalCollapsedGroups = new Set();
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.openOnlyPcModalPlatformGroup = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = [...new Set(sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')))];
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set();
    this.modalSelectedPlatforms.add('pc');
    if (allPlats.includes('recomp')) this.modalSelectedPlatforms.add('recomp');
    this.modalCollapsedGroups = new Set(allPlats.filter(p => p !== 'pc' && p !== 'recomp'));
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.resetModalSourcesFilter = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    const allNames = sources.map(s => s.sourceName || 'Unknown');
    this.modalSelectedPlatforms = new Set(allPlats);
    this.modalSelectedSources = new Set(allNames);
    this.modalCollapsedGroups = new Set();
    this.activeModalDropdown = null;
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.filterModalSourcesByPlatform = function(platform) {
    if (!this.activeModalGame) return;
    this.modalPlatformFilter = platform;
    const sources = this.activeModalGame.sources || [];
    let match = null;
    if (platform !== 'all') {
      match = sources.find(s => ((s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')) === platform);
    }
    if (!match) match = this.activeModalSource || sources[0];
    this.selectModalSource(sources.indexOf(match), platform);
  }

GameLinkerApp.prototype.selectModalSource = function(index, platformFilter = null) {
    if (!this.activeModalGame || !this.activeModalGame.sources) return;
    const src = this.activeModalGame.sources[index];
    if (!src) return;

    this.activeModalSource = src;
    const filter = platformFilter || this.modalPlatformFilter || 'all';
    this.renderModalSourcesList(this.activeModalGame, src, filter);
    this.renderModalGameInfo(this.activeModalGame, src);
  }

GameLinkerApp.prototype.renderModalGameInfo = function(game, source) {
    const isEn = this.currentLang === 'en-US';
    const cfg = PLATFORM_CONFIG[source.platform] || PLATFORM_CONFIG[game.platform] || {
      name: source.platform || game.platform,
      badge: (source.platform || game.platform || 'OUTROS').toUpperCase(),
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.15)',
      icon: (source.platform || game.platform || 'PC').toUpperCase()
    };

    this.dom.modalTitle.textContent = game.title;
    this.dom.modalPlatformBadge.textContent = cfg.badge;
    this.dom.modalPlatformBadge.style.background = cfg.bg;
    this.dom.modalPlatformBadge.style.color = cfg.color;
    this.dom.modalSourceBadge.textContent = source.sourceName;

    this.dom.modalSize.textContent = source.fileSize;
    this.dom.modalDate.textContent = this.formatDate(source.uploadDate);
    this.dom.modalPlatform.textContent = `${cfg.name} • ${game.genre || 'Ação'} • ${game.year || 2020} • ${(game.rating || 4.5).toFixed(1)}/5`;

    const forumUrl = source.forumUrl || game.forumUrl;
    if (forumUrl) {
      this.dom.modalForumLink.innerHTML = `<a href="${this.escapeHtml(forumUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Open original thread' : 'Abrir tópico original'}</a>`;
    } else {
      this.dom.modalForumLink.textContent = isEn ? 'Not specified' : 'Não especificado';
    }

    // Renderizar lista de links / mirrors da fonte ativa
    const uris = source.uris || [];
    let mirrorsHtml = '';
    uris.forEach((uri, idx) => {
      const isMag = uri.startsWith('magnet:');
      const domain = this.extractDomain(uri);
      const btnClass = isMag ? 'btn-magnet' : 'btn-direct';
      const label = isMag ? `${isEn ? 'Option' : 'Opção'} ${idx + 1}: Magnet Torrent` : `${isEn ? 'Option' : 'Opção'} ${idx + 1}: ${isEn ? 'Direct Download' : 'Download Direto'} (${domain})`;

      mirrorsHtml += `
        <div class="mirror-item">
          <div class="mirror-info">
            <span class="link-type-badge ${isMag ? 'magnet' : 'direct'}">${isMag ? 'MAGNET' : 'DDL'}</span>
            <span class="mirror-url-text" title="${this.escapeHtml(uri)}">${this.escapeHtml(label)}</span>
          </div>
          <div class="mirror-actions">
            <button type="button" class="btn ${btnClass} btn-sm" data-uri="${this.escapeHtml(uri)}" onclick="app.downloadUriFromModal(this.dataset.uri)" title="${isEn ? 'Download in Launcher' : 'Baixar no Launcher'}">
              <span>${isMag ? azIcon('zap', 12) : azIcon('download', 12)} ${isEn ? 'In-Launcher' : 'No Launcher'}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(uri)}" title="${isEn ? 'Copy Link' : 'Copiar Link'}">
              <span>${azIcon('copy', 12)}</span>
            </button>
          </div>
        </div>
      `;
    });

    const isInstalled = this.isGameInstalled(game);
    const inLibrary = this.getGameInLibrary(game);
    const statusMetricEl = document.getElementById('gd-metric-status');
    if (statusMetricEl) {
      if (isInstalled) {
        const playTxt = isInstalled.total_play_time_seconds ? this.formatPlaytime(isInstalled.total_play_time_seconds) : (isEn ? 'Installed' : 'Instalado');
        statusMetricEl.textContent = playTxt;
      } else if (inLibrary) {
        statusMetricEl.textContent = isEn ? 'In Library' : 'Na Biblioteca';
      } else {
        statusMetricEl.textContent = isEn ? 'Catalogue' : 'Catálogo';
      }
    }

    if (uris.length === 0) {
      if (isInstalled) {
        this.dom.modalLinksContainer.innerHTML = `<p style="color: var(--accent-cyan); padding: 0.5rem 0; font-size: 0.9rem; display:flex; align-items:center; gap:0.4rem;">${azIcon('check', 14)} ${isEn ? 'Game already installed and ready to play.' : 'Jogo já instalado e pronto para jogar.'}</p>`;
      } else {
        this.dom.modalLinksContainer.innerHTML = `<p style="color: var(--text-muted);">${isEn ? 'No links available.' : 'Nenhum link disponível.'}</p>`;
      }
    } else {
      this.dom.modalLinksContainer.innerHTML = mirrorsHtml;
    }

    const hash = source.hash || game.hash;
    if (hash) {
      document.getElementById('modal-hash-section').classList.remove('hidden');
      this.dom.modalHash.textContent = hash;
    } else {
      document.getElementById('modal-hash-section').classList.add('hidden');
    }

    if (this.dom.modalDownloadLink) {
      this.dom.modalDownloadLink.classList.add('hidden');
      this.dom.modalDownloadLink.style.display = 'none';
    }

    // Ocultar seção de pasta de instalação se o jogo já estiver instalado
    const installDirSec = document.getElementById('modal-install-dir-section');
    if (installDirSec) {
      if (isInstalled) {
        installDirSec.classList.add('hidden');
      } else {
        installDirSec.classList.remove('hidden');
      }
    }

    // Botões de ação de download com suporte a pasta de instalação customizada
    const directUri = uris.find(u => !u.startsWith('magnet:'));
    if (directUri && this.dom.modalStartDownloadBtn) {
      this.dom.modalStartDownloadBtn.classList.remove('hidden');
      this.dom.modalStartDownloadBtn.className = 'btn btn-primary btn-glow';
      this.dom.modalStartDownloadBtn.innerHTML = `${azIcon('download', 14)} <span>${isEn ? 'Download in Launcher' : 'Baixar no Launcher'}</span>`;
      this.dom.modalStartDownloadBtn.onclick = () => {
        const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
        this.startDownload(game, directUri, customDir);
      };
    } else if (this.dom.modalStartDownloadBtn) {
      this.dom.modalStartDownloadBtn.classList.add('hidden');
    }

    const magnetUri = uris.find(u => u.startsWith('magnet:'));
    if (magnetUri && this.dom.modalBtnDownloadTorrent) {
      this.dom.modalBtnDownloadTorrent.classList.remove('hidden');
      this.dom.modalBtnDownloadTorrent.className = 'btn btn-primary btn-glow btn-torrent-download';
      this.dom.modalBtnDownloadTorrent.innerHTML = `${azIcon('zap', 14)} <span>${isEn ? 'Download Torrent in Launcher' : 'Baixar Torrent no Launcher'}</span>`;
      this.dom.modalBtnDownloadTorrent.onclick = () => {
        const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
        this.startTorrentDownload(game, magnetUri, customDir);
      };
    } else if (this.dom.modalBtnDownloadTorrent) {
      this.dom.modalBtnDownloadTorrent.classList.add('hidden');
    }

    const isRecomp = source.is_recomp || source.platform === 'recomp' || game.is_recomp;
    const recompBtn = document.getElementById('modal-recomp-setup-btn');
    if (recompBtn) {
      if (isRecomp && !isInstalled) {
        recompBtn.classList.remove('hidden');
        recompBtn.innerHTML = `${azIcon('cpu', 14)} <span>${isEn ? 'Install Recomp with ROM' : 'Instalar Recomp com ROM'}</span>`;
        recompBtn.onclick = () => {
          const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
          this.closeModal();
          this.openRecompSetupModal(game, customDir);
        };
      } else {
        recompBtn.classList.add('hidden');
      }
    }
  }

GameLinkerApp.prototype.downloadUriFromModal = function(uri) {
    if (!uri || !this.activeModalGame) return;
    const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
    if (uri.startsWith('magnet:')) {
      this.startTorrentDownload(this.activeModalGame, uri, customDir);
    } else {
      this.startDownload(this.activeModalGame, uri, customDir);
    }
  }

GameLinkerApp.prototype.loadModalGameAchievements = async function(game) {
    const section = document.getElementById('modal-game-achievements-section');
    const progressText = document.getElementById('game-ach-progress-text');
    const progressFill = document.getElementById('game-ach-progress-fill');
    const grid = document.getElementById('modal-game-achievements-grid');
    const pillsWrap = document.getElementById('modal-game-ach-filter-pills');
    const searchInput = document.getElementById('modal-game-ach-search');
    if (!section || !grid) return;
    this.modalAchievements = [];
    this.modalAchievementsFilter = 'all';
    this.modalAchievementsQuery = '';
    grid.innerHTML = '';
    if (pillsWrap) pillsWrap.innerHTML = '';
    if (progressFill) progressFill.style.width = '0%';
    if (progressText) progressText.textContent = this.currentLang === 'en-US' ? '0 / 0 Achievements' : '0 / 0 Conquistas';

    const achBadge = document.getElementById('gd-tab-ach-badge');
    if (achBadge) { achBadge.classList.add('hidden'); achBadge.textContent = '0'; }

    try {
      const inst = this.getGameInLibrary ? this.getGameInLibrary(game) : null;
      const q = new URLSearchParams({
        title: game.title || '',
        gameId: inst?.id || game.id || '',
        appId: inst?.steam_appid || game.steam_appid || game.appId || '',
        executablePath: inst?.executable_path || game.executable_path || '',
        workingDir: inst?.working_dir || game.working_dir || '',
        platform: inst?.platform || game.platform || '',
        lang: this.currentLang || 'pt-BR'
      });

      const res = await apiFetch(`/api/game-achievements?${q.toString()}`);
      if (!res.ok) {
        section.classList.remove('hidden');
        if (progressText) progressText.textContent = 'Sem conquistas Steam associadas.';
        grid.innerHTML = '<div style="grid-column:1/-1;color:var(--text-muted);font-size:0.85rem;padding:1.5rem;text-align:center;">Nenhuma conquista encontrada para este título.</div>';
        return;
      }
      const data = await res.json();
      const achievements = data.achievements || [];
      if (achievements.length === 0) {
        const isEn = this.currentLang === 'en-US';
        section.classList.remove('hidden');
        if (progressText) progressText.textContent = isEn ? '0 / 0 Achievements' : '0 / 0 Conquistas';
        if (progressFill) progressFill.style.width = '0%';
        grid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);font-size:0.85rem;padding:1.5rem;text-align:center;">${isEn ? 'No achievements found for this title.' : 'Nenhuma conquista encontrada para este título.'}</div>`;
        return;
      }

      section.classList.remove('hidden');
      this.modalAchievements = achievements;
      this.modalAchievementsFilter = 'all';
      this.modalAchievementsQuery = '';

      const unlockedCount = achievements.filter(a => a.unlocked).length;
      const totalCount = achievements.length;
      if (achBadge) {
        achBadge.textContent = `${unlockedCount}/${totalCount}`;
        achBadge.classList.remove('hidden');
      }
      const pct = data.completionPercentage !== undefined ? data.completionPercentage : (totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0);
      const points = data.totalPoints || 0;

      const isEn = this.currentLang === 'en-US';
      if (progressText) {
        const sourceBadge = data.appId ? `<span class="badge" style="margin-left:8px; font-size:0.7rem; background:rgba(0,240,255,0.15); color:var(--accent-cyan);">AppID: ${data.appId}</span>` : '';
        progressText.innerHTML = `${unlockedCount} / ${totalCount} ${isEn ? 'Unlocked' : 'Desbloqueadas'} (${pct}%) • ${points} XP${sourceBadge}`;
      }
      if (progressFill) progressFill.style.width = `${pct}%`;

      // Renderizar botões de filtro
      if (pillsWrap) {
        const lockedCount = totalCount - unlockedCount;
        pillsWrap.innerHTML = `
          <button type="button" class="game-ach-pill-btn active" data-filter="all">${isEn ? 'All' : 'Todas'} (${totalCount})</button>
          <button type="button" class="game-ach-pill-btn" data-filter="unlocked">${isEn ? 'Unlocked' : 'Desbloqueadas'} (${unlockedCount})</button>
          <button type="button" class="game-ach-pill-btn" data-filter="locked">${isEn ? 'Locked' : 'Bloqueadas'} (${lockedCount})</button>
        `;

        pillsWrap.querySelectorAll('.game-ach-pill-btn').forEach(btn => {
          btn.onclick = () => {
            pillsWrap.querySelectorAll('.game-ach-pill-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.modalAchievementsFilter = btn.dataset.filter || 'all';
            this.renderModalGameAchievementsGrid();
          };
        });
      }

      if (searchInput) {
        searchInput.value = '';
        searchInput.oninput = (e) => {
          this.modalAchievementsQuery = e.target.value.toLowerCase().trim();
          this.renderModalGameAchievementsGrid();
        };
      }

      this.modalAchievementsFilter = 'all';
      this.modalAchievementsQuery = '';
      this.renderModalGameAchievementsGrid();
    } catch (e) {
      if (section) section.classList.add('hidden');
    }
  };

  GameLinkerApp.prototype.renderModalGameAchievementsGrid = function() {
    const grid = document.getElementById('modal-game-achievements-grid');
    if (!grid || !Array.isArray(this.modalAchievements)) return;

    const filter = this.modalAchievementsFilter || 'all';
    const query = this.modalAchievementsQuery || '';

    let filtered = this.modalAchievements.filter(a => {
      if (filter === 'unlocked' && !a.unlocked) return false;
      if (filter === 'locked' && a.unlocked) return false;
      if (query) {
        const nameMatch = (a.displayName || a.title || '').toLowerCase().includes(query);
        const descMatch = (a.description || '').toLowerCase().includes(query);
        if (!nameMatch && !descMatch) return false;
      }
      return true;
    });

    const isEn = this.currentLang === 'en-US';
    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">${isEn ? 'No achievements match the selected filter.' : 'Nenhuma conquista corresponde ao filtro selecionado.'}</div>`;
      return;
    }

    let html = '';
    filtered.forEach(a => {
      const isUnlocked = !!a.unlocked;
      const isSecret = !!a.hidden && !isUnlocked;
      const rarityClass = a.rarity ? `rarity-${a.rarity}` : 'rarity-comum';
      const rarityLabel = typeof a.globalUnlockPercentage === 'number'
        ? `${a.globalUnlockPercentage}% ${isEn ? 'OF PLAYERS' : 'DOS JOGADORES'}`
        : (a.rarity ? a.rarity.toUpperCase() : (isEn ? 'COMMON' : 'COMUM'));

      const iconSrc = isUnlocked ? a.icon : (a.icongray || a.icon);
      const hasValidImg = typeof iconSrc === 'string' && /^(https?:\/\/|data:|\/)/i.test(iconSrc.trim());
      const displayTitle = isSecret ? `${azIcon('lock', 12)} ${isEn ? 'Hidden Achievement' : 'Conquista Oculta'}` : this.escapeHtml(a.displayName || a.title || (isEn ? 'Achievement' : 'Conquista'));
      const displayDesc = isSecret 
        ? (isEn ? 'Achievement details remain hidden until unlocked.' : 'Os detalhes desta conquista permanecem em segredo até serem desbloqueados.')
        : this.escapeHtml(a.description || '');

      const sourceTag = a.source ? `<span class="game-achievement-source-pill">${this.escapeHtml(a.source)}</span>` : '';
      const dateStr = a.unlockDate ? `${isEn ? 'Unlocked on' : 'Desbloqueada em'} ${this.escapeHtml(a.unlockDate)}` : (isUnlocked ? (isEn ? 'Unlocked' : 'Conquistada') : (isEn ? 'Locked' : 'Bloqueada'));

      html += `
        <div class="game-achievement-card ${isUnlocked ? 'unlocked' : 'locked'} ${isSecret ? 'is-secret' : ''}">
          <div class="game-achievement-icon-wrap">
            ${hasValidImg ? `<img class="game-achievement-icon-img" src="${this.escapeHtml(iconSrc)}" alt="${this.escapeHtml(a.displayName || 'Conquista')}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
            <div class="game-achievement-icon-fallback" style="display:${hasValidImg ? 'none' : 'flex'};">${isUnlocked ? azIcon('trophy', 18) : azIcon('lock', 18)}</div>
          </div>
          <div class="game-achievement-meta">
            <div class="game-achievement-top">
              <span class="game-achievement-name" title="${this.escapeHtml(a.displayName || a.title || '')}">${displayTitle}</span>
              <span class="game-achievement-rarity ${rarityClass}">${rarityLabel}</span>
            </div>
            <div class="game-achievement-desc">${displayDesc}</div>
            ${isSecret ? `<span class="game-achievement-secret-hint" data-secret-title="${this.escapeHtml(a.displayName || a.title || (isEn ? 'Secret Achievement' : 'Conquista Secreta'))}" data-secret-desc="${this.escapeHtml(a.description || (isEn ? '(Description hidden by Steam until unlocked)' : '(Descrição oculta pela Steam até ser desbloqueada)'))}" onclick="app.revealSecretAchievement(this)">${isEn ? 'Reveal Secret' : 'Revelar Segredo'}</span>` : ''}
            <div class="game-achievement-bottom">
              <span class="game-achievement-xp">+${a.xp || a.points || 50} XP</span>
              <div style="display: flex; align-items: center; gap: 0.4rem;">
                ${sourceTag}
                <span class="game-achievement-status ${isUnlocked ? 'unlocked' : 'locked'}">${dateStr}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    grid.innerHTML = html;
  };

  GameLinkerApp.prototype.revealSecretAchievement = function(hintEl) {
    if (!hintEl) return;
    const card = hintEl.closest('.game-achievement-card');
    if (card) {
      card.classList.remove('is-secret');
      const nameEl = card.querySelector('.game-achievement-name');
      if (nameEl && hintEl.dataset.secretTitle) {
        nameEl.textContent = hintEl.dataset.secretTitle;
      }
      const descEl = card.querySelector('.game-achievement-desc');
      if (descEl) {
        descEl.textContent = hintEl.dataset.secretDesc || '';
      }
    }
    hintEl.remove();
  };

/* ==========================================================================
   Definições do Jogo & Seletor de Arte SteamGridDB (Grid / Hero / Logo)
   ========================================================================== */
GameLinkerApp.prototype.renderModalGameSettingsSection = function(game) {
  if (!game) return;
  const isEn = this.currentLang === 'en-US';
  const inLibrary = this.getGameInLibrary(game);
  const folderPath = (inLibrary && (inLibrary.working_dir || inLibrary.executable_path)) || '';

  // Procurar download ativo ou concluído para este jogo
  const canon = this.canonicalGameTitle ? this.canonicalGameTitle(game.title || '').toLowerCase() : (game.title || '').toLowerCase();
  const dlTask = (this.downloads || []).find(d => String(d.game_id) === String(game.id) || (d.title || '').toLowerCase() === (game.title || '').toLowerCase())
    || (this.torrentTasks || []).find(t => String(t.game_id) === String(game.id) || (this.canonicalGameTitle ? this.canonicalGameTitle(t.title || '').toLowerCase() === canon : false));

  const downloadFolder = folderPath || (dlTask && (dlTask.destination_path || dlTask.path)) || '';
  const configureAction = () => {
    const inst = this.getGameInLibrary(game);
    if (inst) this.openAddGameModal(inst.id);
    else this.openAddGameModal(null, game);
  };
  const openFolderAction = () => {
    if (downloadFolder) this.openFolder(downloadFolder);
    else this.showToast(isEn ? 'No folder configured for this game yet.' : 'Nenhuma pasta configurada para este jogo ainda.', 'info');
  };

  // Botões na Action Bar
  const topCfgBtn = document.getElementById('modal-configure-btn');
  const topCfgLabel = document.getElementById('modal-configure-btn-label');
  const topFolderBtn = document.getElementById('modal-open-folder-btn');
  const topFolderLabel = document.getElementById('modal-open-folder-btn-label');
  const cardCfgBtn = document.getElementById('modal-settings-configure-btn');
  const cardFolderBtn = document.getElementById('modal-settings-folder-btn');
  const cardArtBtn = document.getElementById('modal-settings-art-btn');
  const topArtBtn = document.getElementById('modal-customize-art-btn');
  const topArtLabel = document.getElementById('modal-customize-art-btn-label');

  if (topCfgLabel) topCfgLabel.textContent = isEn ? 'Configure' : 'Configurar';
  if (topFolderLabel) topFolderLabel.textContent = isEn ? 'Open Folder' : 'Abrir Pasta';
  if (topArtLabel) topArtLabel.textContent = isEn ? 'Change Art' : 'Alterar Arte';

  if (topCfgBtn) topCfgBtn.onclick = configureAction;
  if (cardCfgBtn) {
    cardCfgBtn.innerHTML = `${azIcon('settings', 13)} ${isEn ? 'Configure Game' : 'Configurar Jogo'}`;
    cardCfgBtn.onclick = configureAction;
  }

  [topFolderBtn, cardFolderBtn].forEach(btn => {
    if (!btn) return;
    if (downloadFolder) {
      btn.classList.remove('hidden');
      btn.onclick = openFolderAction;
    } else {
      btn.classList.add('hidden');
    }
  });
  if (cardFolderBtn) cardFolderBtn.innerHTML = `${azIcon('folder', 13)} ${isEn ? 'Open Folder' : 'Abrir Pasta'}`;

  const openArtPickerModal = () => {
    this.openArtworkPickerModal(game);
  };
  if (topArtBtn) topArtBtn.onclick = openArtPickerModal;
  if (cardArtBtn) {
    cardArtBtn.innerHTML = `${azIcon('image', 13)} ${isEn ? 'Customize Art (SteamGridDB)' : 'Personalizar Arte (SteamGridDB)'}`;
    cardArtBtn.onclick = openArtPickerModal;
  }

  // Sumário visual das definições e download do jogo
  const summaryEl = document.getElementById('modal-game-settings-summary');
  const headingEl = document.getElementById('modal-game-settings-heading');
  if (headingEl) headingEl.textContent = isEn ? 'GAME SETTINGS, FOLDER & DOWNLOADS' : 'DEFINIÇÕES DO JOGO, PASTA & DOWNLOADS';

  if (summaryEl) {
    const exeVal = inLibrary?.executable_path || (isEn ? 'Not configured' : 'Não configurado');
    const dirVal = downloadFolder || (this.settings?.downloadDir || 'D:\\Games');
    let dlStatusVal = isEn ? 'No active transfer' : 'Sem transferência ativa';
    if (dlTask) {
      const pct = Math.round(dlTask.progress || 0);
      dlStatusVal = `${(dlTask.status || 'active').toUpperCase()} (${pct}%)`;
    } else if (inLibrary?.executable_path) {
      dlStatusVal = isEn ? 'Installed & Ready' : 'Instalado e Pronto';
    }
    const argsVal = inLibrary?.launch_arguments || (isEn ? 'Default (none)' : 'Padrão (nenhum)');

    summaryEl.innerHTML = `
      <div class="modal-setting-pill">
        <span class="modal-setting-pill-label">${isEn ? 'Executable' : 'Executável'}</span>
        <span class="modal-setting-pill-val" title="${this.escapeHtml(exeVal)}">${this.escapeHtml(exeVal)}</span>
      </div>
      <div class="modal-setting-pill">
        <span class="modal-setting-pill-label">${isEn ? 'Game / Download Folder' : 'Pasta do Jogo / Download'}</span>
        <span class="modal-setting-pill-val" title="${this.escapeHtml(dirVal)}">${this.escapeHtml(dirVal)}</span>
      </div>
      <div class="modal-setting-pill">
        <span class="modal-setting-pill-label">${isEn ? 'Download / Install Status' : 'Estado de Download / Instalação'}</span>
        <span class="modal-setting-pill-val">${this.escapeHtml(dlStatusVal)}</span>
      </div>
      <div class="modal-setting-pill">
        <span class="modal-setting-pill-label">${isEn ? 'Launch Arguments' : 'Argumentos de Arranque'}</span>
        <span class="modal-setting-pill-val" title="${this.escapeHtml(argsVal)}">${this.escapeHtml(argsVal)}</span>
      </div>
    `;
  }
};

GameLinkerApp.prototype.closeArtworkPickerModal = function() {
  const modal = document.getElementById('artwork-picker-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('in-bigpicture');
};

GameLinkerApp.prototype.initModalArtworkPicker = function(game) {
  const modal = document.getElementById('artwork-picker-modal');
  const closeBtn = document.getElementById('artwork-picker-close-btn');
  const cancelBtn = document.getElementById('artwork-picker-cancel-btn');
  const saveBtn = document.getElementById('artwork-picker-save-btn');
  const tabsWrap = document.getElementById('modal-artwork-type-tabs');
  if (!modal) return;

  modal.classList.add('hidden');
  modal.classList.remove('in-bigpicture');
  this.modalArtworkCache = null;
  this.activeModalArtType = 'grid';
  this.stagedModalArtwork = {};

  const closePicker = () => this.closeArtworkPickerModal();
  if (closeBtn) closeBtn.onclick = closePicker;
  if (cancelBtn) cancelBtn.onclick = closePicker;
  modal.onclick = (e) => {
    if (e.target === modal) closePicker();
  };

  if (saveBtn) {
    saveBtn.onclick = () => this.saveStagedArtworkChanges(game);
  }

  if (tabsWrap) {
    tabsWrap.querySelectorAll('.artwork-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.artType === 'grid');
      btn.onclick = () => {
        const artType = btn.dataset.artType || 'grid';
        this.activeModalArtType = artType;
        tabsWrap.querySelectorAll('.artwork-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        this.loadModalArtworkOptions(game, artType);
      };
    });
  }
};

GameLinkerApp.prototype.openArtworkPickerModal = function(game) {
  const modal = document.getElementById('artwork-picker-modal');
  if (!modal || !game) return;
  const isEn = this.currentLang === 'en-US';
  this.stagedModalArtwork = {};
  this.activeModalArtType = 'grid';

  const titleEl = document.getElementById('artwork-picker-title');
  const subEl = document.getElementById('artwork-picker-game-title');
  const cancelBtn = document.getElementById('artwork-picker-cancel-btn');
  const saveBtn = document.getElementById('artwork-picker-save-btn');
  if (titleEl) titleEl.textContent = isEn ? 'Change Game Art (SteamGridDB)' : 'Personalizar Arte (SteamGridDB)';
  if (subEl) subEl.textContent = game.title || '';
  if (cancelBtn) cancelBtn.textContent = isEn ? 'Cancel' : 'Cancelar';
  if (saveBtn) saveBtn.innerHTML = `${azIcon('save', 14)} ${isEn ? 'Save Changes' : 'Salvar Alterações'}`;

  const tabsWrap = document.getElementById('modal-artwork-type-tabs');
  if (tabsWrap) {
    tabsWrap.querySelectorAll('.artwork-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.artType === 'grid'));
  }

  this.updateArtworkPickerPendingCount();
  modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
  modal.classList.remove('hidden');
  this.loadModalArtworkOptions(game, 'grid');
};

GameLinkerApp.prototype.updateArtworkPickerPendingCount = function() {
  const el = document.getElementById('artwork-picker-pending-count');
  if (!el) return;
  const isEn = this.currentLang === 'en-US';
  const count = Object.keys(this.stagedModalArtwork || {}).length;
  el.textContent = count > 0
    ? (isEn ? `${count} change(s) ready to save` : `${count} alteração(ões) pronta(s) para salvar`)
    : (isEn ? 'Select options and click Save' : 'Seleciona as opções e clica em Salvar');
};

GameLinkerApp.prototype.loadModalArtworkOptions = async function(game, artType = 'grid') {
  const gridEl = document.getElementById('modal-artwork-picker-grid');
  const statusEl = document.getElementById('modal-artwork-picker-status');
  const isEn = this.currentLang === 'en-US';
  if (!gridEl || !game) return;

  if (!this.modalArtworkCache || this.modalArtworkCache.gameId !== game.id) {
    if (statusEl) statusEl.innerHTML = `<span class="spinner" style="width:12px;height:12px;border-width:2px;"></span> ${isEn ? 'Loading SteamGridDB options...' : 'A carregar opções disponíveis no SteamGridDB...'}`;
    gridEl.innerHTML = '';
    try {
      const res = await apiFetch(`/api/steamgrid/assets?title=${encodeURIComponent(game.title)}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Falha ao consultar SteamGridDB.');
      this.modalArtworkCache = { gameId: game.id, data };
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message;
      return;
    }
  }

  const assets = this.modalArtworkCache.data || {};
  const items = artType === 'hero'
    ? (assets.heroes || [])
    : (artType === 'logo' ? (assets.logos || []) : (artType === 'icon' ? (assets.icons || []) : (assets.grids || [])));
  gridEl.className = `modal-artwork-picker-grid ${artType === 'hero' ? 'is-hero' : (artType === 'logo' ? 'is-logo' : '')}`;

  if (items.length === 0) {
    if (statusEl) statusEl.textContent = isEn ? 'No options found for this artwork category.' : 'Nenhuma opção encontrada para esta categoria no SteamGridDB.';
    gridEl.innerHTML = '';
    return;
  }

  const clean = this.canonicalGameTitle ? this.canonicalGameTitle(game.title || '').toLowerCase().trim() : (game.title || '').toLowerCase().trim();
  const stagedUrl = this.stagedModalArtwork?.[artType];
  const savedUrl = artType === 'hero'
    ? (this.clientHeroCache.get(clean) || game.bannerUrl || '')
    : (artType === 'logo'
      ? (this.clientLogoCache.get(clean) || game.logoUrl || '')
      : (artType === 'icon'
        ? (this.clientIconCache?.get(clean) || game.iconUrl || '')
        : (this.clientCoverCache.get(clean) || game.coverUrl || '')));
  const currentUrl = stagedUrl || savedUrl;

  if (statusEl) {
    statusEl.textContent = isEn
      ? `${items.length} options found on SteamGridDB. Pick an image below and click Save Changes:`
      : `${items.length} opções no SteamGridDB. Escolhe uma imagem abaixo e clica em Salvar Alterações:`;
  }

  gridEl.innerHTML = items.map((item, idx) => {
    const isSel = currentUrl && item.url === currentUrl;
    const isStaged = stagedUrl && item.url === stagedUrl;
    const dims = (item.width && item.height) ? `${item.width}×${item.height}` : (item.style || 'SteamGridDB');
    return `
      <div class="artwork-choice-card ${isSel ? 'selected' : ''}" data-art-idx="${idx}" title="${this.escapeHtml(dims)}">
        <img class="artwork-choice-thumb" src="${this.escapeHtml(item.thumb || item.url)}" alt="" loading="lazy">
        <div class="artwork-choice-meta">
          <span>${this.escapeHtml(dims)}</span>
          <span>${isStaged ? 'Selecionada' : (isSel ? 'Atual' : 'Escolher')}</span>
        </div>
      </div>
    `;
  }).join('');

  gridEl.querySelectorAll('.artwork-choice-card').forEach(card => {
    card.onclick = () => {
      const idx = parseInt(card.dataset.artIdx, 10);
      const picked = items[idx];
      if (!picked || !picked.url) return;
      if (!this.stagedModalArtwork) this.stagedModalArtwork = {};
      this.stagedModalArtwork[artType] = picked.url;
      this.updateArtworkPickerPendingCount();
      this.loadModalArtworkOptions(game, artType);
    };
  });
};

GameLinkerApp.prototype.saveStagedArtworkChanges = async function(game) {
  const isEn = this.currentLang === 'en-US';
  const entries = Object.entries(this.stagedModalArtwork || {});
  if (entries.length === 0) {
    this.showToast(isEn ? 'Select at least one image before saving.' : 'Seleciona pelo menos uma imagem antes de salvar.', 'info');
    return;
  }

  const saveBtn = document.getElementById('artwork-picker-save-btn');
  const origText = saveBtn ? saveBtn.textContent : '';
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = isEn ? '⏳ Saving...' : '⏳ A guardar...';
  }

  try {
    for (const [artType, url] of entries) {
      await this.applyModalSelectedArtwork(game, artType, url, { silent: true });
    }
    const modal = document.getElementById('artwork-picker-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('in-bigpicture');
    }
    this.stagedModalArtwork = {};
    this.showToast(isEn ? 'Game artwork saved successfully!' : 'Arte do jogo salva com sucesso!', 'success');
  } catch (err) {
    this.showToast(err.message || 'Erro ao salvar arte.', 'error');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = origText;
    }
  }
};

GameLinkerApp.prototype.applyModalSelectedArtwork = async function(game, artType, url, options = {}) {
  const isEn = this.currentLang === 'en-US';
  const silent = !!(options && options.silent);
  try {
    const inLib = this.getGameInLibrary(game);
    const extraTitles = [
      game.title,
      game.rawTitle,
      inLib?.title,
      ...(Array.isArray(game.sources) ? game.sources.map(s => s?.rawTitle || s?.title) : [])
    ].filter(Boolean);

    const res = await apiFetch('/api/steamgrid/select', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: game.title, gameId: game.id, type: artType, url, extraTitles })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Erro ao guardar arte.');

    const normKey = (t) => (this.cleanGameTitle ? this.cleanGameTitle(t || '') : String(t || ''))
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const cleanCanon = this.canonicalGameTitle ? this.canonicalGameTitle(game.title || '').toLowerCase().trim() : (game.title || '').toLowerCase().trim();
    const cleanBasic = this.cleanGameTitle ? this.cleanGameTitle(game.title || '').toLowerCase().trim() : cleanCanon;
    const rawLower = (game.title || '').toLowerCase().trim();
    const matchNorms = new Set([normKey(game.title), ...extraTitles.map(normKey)].filter(Boolean));

    this.clientIconCache = this.clientIconCache || new Map();
    const cacheTarget = artType === 'hero'
      ? this.clientHeroCache
      : (artType === 'logo' ? this.clientLogoCache : (artType === 'icon' ? this.clientIconCache : this.clientCoverCache));
    for (const existingKey of cacheTarget.keys()) {
      if (matchNorms.has(normKey(existingKey))) {
        cacheTarget.set(existingKey, url);
      }
    }
    extraTitles.forEach(et => {
      const lc = String(et).toLowerCase().trim();
      const cb = this.cleanGameTitle ? this.cleanGameTitle(et).toLowerCase().trim() : lc;
      [et, lc, cb].filter(Boolean).forEach(k => cacheTarget.set(k, url));
    });
    [cleanCanon, cleanBasic, rawLower, game.title].filter(Boolean).forEach(k => cacheTarget.set(k, url));

    if (artType === 'grid') game.coverUrl = url;
    else if (artType === 'hero') game.bannerUrl = url;
    else if (artType === 'logo') game.logoUrl = url;
    else if (artType === 'icon') game.iconUrl = url;

    if (inLib) {
      if (artType === 'grid') inLib.cover_url = url;
      else if (artType === 'hero') inLib.banner_url = url;
      else if (artType === 'logo') inLib.logo_url = url;
      else if (artType === 'icon') inLib.icon_url = url;
      await this.saveInstallation(inLib, { silent: true });
      if (artType === 'icon') this.renderSidebarLibraryList?.();
    }
    if (Array.isArray(data.updatedLibraryItems)) {
      for (const srvItem of data.updatedLibraryItems) {
        if (inLib && srvItem.id === inLib.id) continue;
        await this.saveInstallation(srvItem, { silent: true });
      }
    }
    this.applyClientArtOverrides?.();

    // Atualizar visual imediatamente no Modal
    if (artType === 'hero' || (artType === 'grid' && !this.clientHeroCache.get(cleanCanon))) {
      const backdropEl = document.getElementById('modal-cover-backdrop');
      if (backdropEl) { backdropEl.src = url; backdropEl.classList.remove('hidden'); }
      if (this.dom.modalCoverImg) {
        this.dom.modalCoverImg.src = url;
        this.dom.modalCoverImg.classList.remove('hidden');
      }
      if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.add('has-cover');
      if (this.dom.modalCoverPlaceholder) {
        this.dom.modalCoverPlaceholder.classList.add('hidden');
        this.dom.modalCoverPlaceholder.style.display = 'none';
      }
    } else if (artType === 'logo' && this.dom.modalHeroLogoImg) {
      this.dom.modalHeroLogoImg.src = url;
      this.dom.modalHeroLogoImg.classList.remove('hidden');
      if (this.dom.modalHeroTitleText) this.dom.modalHeroTitleText.classList.add('hidden');
    }

    // Atualizar views em segundo plano
    if (this.currentView === 'home') this.renderHomeView?.();
    else if (this.currentView === 'library') this.renderLibraryView?.();
    else this.render?.();
    if (this.bigPictureActive) this.updateBigPictureSpotlight?.(game);

    if (!silent) {
      const typeNames = { grid: isEn ? 'Cover' : 'Capa', hero: 'Banner', logo: isEn ? 'Logo' : 'Logótipo' };
      this.showToast(isEn ? `${typeNames[artType]} updated successfully!` : `${typeNames[artType]} atualizado com sucesso!`, 'success');
    }
  } catch (err) {
    if (!silent) this.showToast(err.message || 'Erro ao aplicar arte.', 'error');
    else throw err;
  }
};

// Fechar dropdowns multi-seleção ao clicar fora
document.addEventListener('click', (e) => {
  if (window.app && window.app.activeModalDropdown) {
    if (!e.target.closest('.modal-multi-dropdown')) {
      window.app.activeModalDropdown = null;
      if (window.app.activeModalGame) {
        window.app.renderModalSourcesList(window.app.activeModalGame, window.app.activeModalSource);
      }
    }
  }
});

// ==========================================================================
// Module: js/modals/settings-modal.js
// ==========================================================================
/**
 * AZMEUS - Settings & Sources Configuration Modal
 */

GameLinkerApp.prototype.openSettingsModal = function(defaultTab = 'tab-cfg-general') {
    if (!this.dom.settingsModal) return;
    if (this.dom.cfgDownloadDir) this.dom.cfgDownloadDir.value = this.settings.downloadDir || '';
    if (this.dom.cfgCloseOnLaunch) this.dom.cfgCloseOnLaunch.checked = !!this.settings.closeOnLaunch;
    const winStartEl = document.getElementById('cfg-windows-startup');
    if (winStartEl) {
      winStartEl.checked = !!this.settings.windowsStartup;
      if (window.__TAURI__?.core?.invoke) {
        window.__TAURI__.core.invoke('get_windows_startup').then(val => {
          winStartEl.checked = !!val;
          this.settings.windowsStartup = !!val;
        }).catch(() => {});
      }
    }
    const compEl = document.getElementById('cfg-azmeus-companion');
    if (compEl) {
      compEl.checked = !!this.settings.companionEnabled;
    }
    const autoExtEl = document.getElementById('cfg-auto-extract');
    if (autoExtEl) autoExtEl.checked = this.settings.autoExtract !== false;
    const neverSeedEl = document.getElementById('cfg-never-seed');
    if (neverSeedEl) neverSeedEl.checked = !!this.settings.neverSeed;
    const dlLimitEl = document.getElementById('cfg-max-dl-kbps');
    if (dlLimitEl) dlLimitEl.value = this.settings.maxDownloadKBps || 0;
    const ulLimitEl = document.getElementById('cfg-max-ul-kbps');
    if (ulLimitEl) ulLimitEl.value = this.settings.maxUploadKBps || 0;
    const romDirEl = document.getElementById('cfg-recomp-rom-dir');
    if (romDirEl) romDirEl.value = this.settings.recompRomDir || 'D:\\Games\\ROMs';
    const concEl = document.getElementById('cfg-max-concurrent');
    if (concEl) concEl.value = String(this.settings.maxConcurrentDownloads || 3);
    const seedEl = document.getElementById('cfg-seed-ratio');
    if (seedEl) seedEl.value = String(this.settings.torrentSeedRatio || '1.50');
    const postEl = document.getElementById('cfg-post-dl-action');
    if (postEl) postEl.value = this.settings.postDownloadAction || 'verify_extract';
    const chimeEl = document.getElementById('cfg-ach-chime');
    if (chimeEl) chimeEl.checked = this.settings.achievementChime !== false;
    const hwEl = document.getElementById('cfg-hw-accel');
    if (hwEl) hwEl.checked = this.settings.hardwareAccel !== false;

    const bindBrowseRom = document.getElementById('btn-browse-recomp-rom-dir');
    if (bindBrowseRom && !bindBrowseRom.dataset.bound) {
      bindBrowseRom.dataset.bound = 'true';
      bindBrowseRom.onclick = async () => {
        const picked = await this.pickFolder?.('Recomp ROMs Directory');
        if (picked && romDirEl) romDirEl.value = picked;
      };
    }
    if (this.dom.cfgLanguage) {
      const lang = this.settings.language || this.currentLang || 'en-US';
      this.dom.cfgLanguage.value = (lang === 'en-US' || lang === 'en') ? 'en' : 'pt-BR';
    }
    if (this.dom.cfgTheme) {
      const t = this.settings.theme === 'oled' ? 'azmeus-v2' : (this.settings.theme || 'azmeus-v2');
      this.dom.cfgTheme.value = t;
      this.syncSettingsQuickPills?.();
    }

    if (this.dom.cfgEmuPs1) this.dom.cfgEmuPs1.value = this.settings.emulators?.ps1 || '';
    if (this.dom.cfgEmuPs2) this.dom.cfgEmuPs2.value = this.settings.emulators?.ps2 || '';
    if (this.dom.cfgEmuPs3) this.dom.cfgEmuPs3.value = this.settings.emulators?.ps3 || '';
    if (this.dom.cfgEmuSwitch) this.dom.cfgEmuSwitch.value = this.settings.emulators?.switch || '';
    if (this.dom.cfgEmuSnes) this.dom.cfgEmuSnes.value = this.settings.emulators?.snes || '';

    const defaultEmuArgs = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
    const curArgs = this.settings.emulatorArgs || defaultEmuArgs;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('cfg-emu-args-ps1', curArgs.ps1 ?? defaultEmuArgs.ps1);
    setVal('cfg-emu-args-ps2', curArgs.ps2 ?? defaultEmuArgs.ps2);
    setVal('cfg-emu-args-ps3', curArgs.ps3 ?? defaultEmuArgs.ps3);
    setVal('cfg-emu-args-switch', curArgs.switch ?? defaultEmuArgs.switch);
    setVal('cfg-emu-args-snes', curArgs.snes ?? defaultEmuArgs.snes);

    this.bindEmulatorTabHelpers();

    this.renderSourcesInSettings();
    this.switchSettingsTab(defaultTab);

    const backBtn = document.getElementById('settings-back-btn');
    if (backBtn) {
      backBtn.onclick = () => this.closeSettingsModal();
      const backSpan = backBtn.querySelector('span');
      if (backSpan) {
        if (this.bigPictureActive) {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
        } else {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
        }
      }
    }

    if (this.bigPictureActive) {
      this.dom.settingsModal.classList.add('in-bigpicture');
      const crumbParent = this.dom.settingsModal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
    } else {
      this.dom.settingsModal.classList.remove('in-bigpicture');
      const crumbParent = this.dom.settingsModal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'AZMEUS';
    }

    this.dom.settingsModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.syncSettingsQuickPills = function() {
    const curTheme = this.dom.cfgTheme ? this.dom.cfgTheme.value : (this.settings?.theme || 'azmeus-v2');
    const curLang = this.dom.cfgLanguage ? this.dom.cfgLanguage.value : 'en';
    const themeWrap = document.getElementById('cfg-theme-pills');
    const langWrap = document.getElementById('cfg-lang-pills');
    if (themeWrap) {
      themeWrap.querySelectorAll('.settings-pill-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.themeVal === curTheme);
      });
      if (!themeWrap.dataset.bound) {
        themeWrap.dataset.bound = 'true';
        themeWrap.addEventListener('click', (e) => {
          const btn = e.target.closest('.settings-pill-btn');
          if (!btn || !btn.dataset.themeVal) return;
          if (this.dom.cfgTheme) this.dom.cfgTheme.value = btn.dataset.themeVal;
          this.settings.theme = btn.dataset.themeVal;
          this.saveSettings?.(this.settings);
          this.applyTheme?.(btn.dataset.themeVal);
          this.syncSettingsQuickPills();
        });
      }
    }
    if (langWrap) {
      langWrap.querySelectorAll('.settings-pill-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.langVal === curLang);
      });
      if (!langWrap.dataset.bound) {
        langWrap.dataset.bound = 'true';
        langWrap.addEventListener('click', (e) => {
          const btn = e.target.closest('.settings-pill-btn');
          if (!btn || !btn.dataset.langVal) return;
          if (this.dom.cfgLanguage) this.dom.cfgLanguage.value = btn.dataset.langVal;
          const normLang = btn.dataset.langVal === 'en' ? 'en-US' : 'pt-BR';
          this.setLanguage?.(normLang);
          this.syncSettingsQuickPills();
        });
      }
    }
    if (this.dom.cfgTheme && !this.dom.cfgTheme.dataset.pillSyncBound) {
      this.dom.cfgTheme.dataset.pillSyncBound = 'true';
      this.dom.cfgTheme.addEventListener('change', () => {
        this.settings.theme = this.dom.cfgTheme.value;
        this.applyTheme?.(this.dom.cfgTheme.value);
        this.syncSettingsQuickPills();
      });
    }
  }

GameLinkerApp.prototype.closeSettingsModal = function() {
    if (!this.dom.settingsModal) return;
    this.dom.settingsModal.classList.add('hidden');
    this.dom.settingsModal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
    if (!this.bigPictureActive && this.currentView === 'settings') {
      this.switchView('catalog');
    }
  }

GameLinkerApp.prototype.switchSettingsTab = function(tabId) {
    if (!this.dom.settingsModal) return;
    if (tabId === 'tab-cfg-sources') this.renderSourcesInSettings();
    if (tabId === 'tab-cfg-info') {
      const infoCovers = document.getElementById('info-covers-count');
      if (infoCovers) {
        const coverCount = (this.clientCoverCache ? this.clientCoverCache.size : 0) + (this.clientHeroCache ? this.clientHeroCache.size : 0);
        infoCovers.textContent = `${coverCount} capas e heroes em cache local`;
      }
    }
    const tabBtns = this.dom.settingsModal.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      if (btn.dataset.tab === tabId) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    const panes = this.dom.settingsModal.querySelectorAll('.tab-pane');
    panes.forEach(pane => {
      if (pane.id === tabId) {
        pane.classList.remove('hidden');
        pane.classList.add('active');
      } else {
        pane.classList.add('hidden');
        pane.classList.remove('active');
      }
    });

    // Controlar visibilidade do rodapé de salvar preferências (exibir apenas onde há formulários com opções a salvar)
    const footer = this.dom.settingsModal.querySelector('.modal-footer');
    if (footer) {
      const needsSave = (tabId === 'tab-cfg-general' || tabId === 'tab-cfg-emulators');
      footer.classList.toggle('hidden', !needsSave);
    }
  }

GameLinkerApp.prototype.saveSettingsFromForm = function() {
    this.settings.downloadDir = this.dom.cfgDownloadDir ? this.dom.cfgDownloadDir.value.trim() : '';
    this.settings.closeOnLaunch = this.dom.cfgCloseOnLaunch ? this.dom.cfgCloseOnLaunch.checked : false;
    const winStartEl = document.getElementById('cfg-windows-startup');
    const wantWinStart = winStartEl ? !!winStartEl.checked : false;
    this.settings.windowsStartup = wantWinStart;
    if (window.__TAURI__?.core?.invoke) {
      window.__TAURI__.core.invoke('set_windows_startup', { enabled: wantWinStart }).catch(() => {});
    }
    const compEl = document.getElementById('cfg-azmeus-companion');
    const wantCompanion = compEl ? !!compEl.checked : false;
    this.settings.companionEnabled = wantCompanion;
    if (window.__TAURI__?.core?.invoke) {
      window.__TAURI__.core.invoke('set_companion_mode', { enabled: wantCompanion }).catch(() => {});
    }
    apiFetch('/api/companion/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: wantCompanion })
    }).catch(() => {});
    const autoExtEl = document.getElementById('cfg-auto-extract');
    this.settings.autoExtract = autoExtEl ? autoExtEl.checked : true;
    const neverSeedEl = document.getElementById('cfg-never-seed');
    this.settings.neverSeed = neverSeedEl ? neverSeedEl.checked : false;
    const dlLimitEl = document.getElementById('cfg-max-dl-kbps');
    const ulLimitEl = document.getElementById('cfg-max-ul-kbps');
    this.settings.maxDownloadKBps = Math.max(0, parseInt(dlLimitEl?.value || '0', 10) || 0);
    this.settings.maxUploadKBps = Math.max(0, parseInt(ulLimitEl?.value || '0', 10) || 0);
    const romDirEl = document.getElementById('cfg-recomp-rom-dir');
    if (romDirEl) this.settings.recompRomDir = romDirEl.value.trim();
    const concEl = document.getElementById('cfg-max-concurrent');
    if (concEl) this.settings.maxConcurrentDownloads = parseInt(concEl.value, 10) || 3;
    const seedEl = document.getElementById('cfg-seed-ratio');
    if (seedEl) this.settings.torrentSeedRatio = seedEl.value;
    const postEl = document.getElementById('cfg-post-dl-action');
    if (postEl) this.settings.postDownloadAction = postEl.value;
    const chimeEl = document.getElementById('cfg-ach-chime');
    if (chimeEl) this.settings.achievementChime = !!chimeEl.checked;
    const hwEl = document.getElementById('cfg-hw-accel');
    if (hwEl) this.settings.hardwareAccel = !!hwEl.checked;
    const selectedLangVal = this.dom.cfgLanguage ? this.dom.cfgLanguage.value : 'en';
    const normalizedLang = (selectedLangVal === 'en' || selectedLangVal === 'en-US') ? 'en-US' : 'pt-BR';
    this.settings.language = normalizedLang;
    this.settings.theme = this.dom.cfgTheme ? this.dom.cfgTheme.value : 'azmeus-v2';

    this.settings.emulators = {
      ps1: this.dom.cfgEmuPs1 ? this.dom.cfgEmuPs1.value.trim() : '',
      ps2: this.dom.cfgEmuPs2 ? this.dom.cfgEmuPs2.value.trim() : '',
      ps3: this.dom.cfgEmuPs3 ? this.dom.cfgEmuPs3.value.trim() : '',
      switch: this.dom.cfgEmuSwitch ? this.dom.cfgEmuSwitch.value.trim() : '',
      snes: this.dom.cfgEmuSnes ? this.dom.cfgEmuSnes.value.trim() : ''
    };
    const getVal = (id) => (document.getElementById(id)?.value || '').trim();
    this.settings.emulatorArgs = {
      ps1: getVal('cfg-emu-args-ps1'),
      ps2: getVal('cfg-emu-args-ps2'),
      ps3: getVal('cfg-emu-args-ps3'),
      switch: getVal('cfg-emu-args-switch'),
      snes: getVal('cfg-emu-args-snes')
    };

    this.saveSettings(this.settings);
    apiFetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        downloadDir: this.settings.downloadDir || '',
        maxDownloadKBps: this.settings.maxDownloadKBps || 0,
        maxUploadKBps: this.settings.maxUploadKBps || 0,
        neverSeed: !!this.settings.neverSeed
      })
    }).catch(() => {});
    if (this.applyTheme) this.applyTheme(this.settings.theme);
    if (normalizedLang !== this.currentLang) {
      this.setLanguage(normalizedLang);
    }
    this.syncGoogleAccountWithDrive?.('push').catch(() => {});
    const msg = this.currentLang === 'en-US' ? 'Preferences saved successfully!' : 'Configurações salvas com sucesso!';
    this.showToast(msg, 'success');
  }

  GameLinkerApp.prototype.bindEmulatorTabHelpers = function() {
    const detectBtn = document.getElementById('btn-detect-emulators');
    if (detectBtn && !detectBtn.dataset.bound) {
      detectBtn.dataset.bound = 'true';
      detectBtn.onclick = async () => {
        const orig = detectBtn.innerHTML;
        detectBtn.disabled = true;
        detectBtn.innerHTML = `${azIcon('search', 13)} A procurar...`;
        try {
          const res = await apiFetch('/api/emulators/detect');
          const data = await res.json();
          if (data.success && data.emulators) {
            let count = 0;
            const map = { ps1: this.dom.cfgEmuPs1, ps2: this.dom.cfgEmuPs2, ps3: this.dom.cfgEmuPs3, switch: this.dom.cfgEmuSwitch, snes: this.dom.cfgEmuSnes };
            Object.entries(data.emulators).forEach(([k, v]) => {
              if (v && map[k]) {
                map[k].value = v;
                count++;
              }
            });
            this.showToast(count > 0 ? `${count} emulador(es) detetado(s) automaticamente!` : 'Nenhum emulador encontrado nas pastas padrão.', count > 0 ? 'success' : 'info');
          }
        } catch (e) {
          this.showToast('Erro ao detetar emuladores: ' + e.message, 'error');
        } finally {
          detectBtn.disabled = false;
          detectBtn.innerHTML = orig;
        }
      };
    }

    const presetsBtn = document.getElementById('btn-apply-emu-presets');
    if (presetsBtn && !presetsBtn.dataset.bound) {
      presetsBtn.dataset.bound = 'true';
      presetsBtn.onclick = () => {
        const presets = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
        Object.entries(presets).forEach(([k, val]) => {
          const el = document.getElementById(`cfg-emu-args-${k}`);
          if (el) el.value = val;
        });
        this.showToast('Presets padrão aplicados! Clique em Salvar Preferências.', 'success');
      };
    }
  }

  GameLinkerApp.prototype.openSourcesModal = function(defaultTabId = null) {
    this.renderSourcesListInModal();

    const targetTab = (defaultTabId && defaultTabId !== 'tab-suggestions')
      ? defaultTabId
      : 'tab-upload';
    if (this.dom.sourcesModal) {
      const tabs = this.dom.sourcesModal.querySelectorAll('.tab-btn');
      const panes = this.dom.sourcesModal.querySelectorAll('.tab-pane');
      let matched = false;
      tabs.forEach(b => {
        const isActive = b.dataset.tab === targetTab;
        b.classList.toggle('active', isActive);
        if (isActive) matched = true;
      });
      if (!matched && tabs.length > 0) tabs[0].classList.add('active');
      const effectiveTab = matched ? targetTab : (tabs[0]?.dataset?.tab || 'tab-upload');
      panes.forEach(p => {
        const isTarget = p.id === effectiveTab;
        p.classList.toggle('hidden', !isTarget);
        p.classList.toggle('active', isTarget);
      });
      const modalBody = this.dom.sourcesModal.querySelector('.modal-body');
      if (modalBody) modalBody.scrollTop = 0;

      this.dom.sourcesModal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
      this.dom.sourcesModal.classList.remove('hidden');
    }
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeSourcesModal = function() {
    if (this.dom.sourcesModal) {
      this.dom.sourcesModal.classList.add('hidden');
      this.dom.sourcesModal.classList.remove('in-bigpicture');
    }
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.renderSourcesListInModal = function() {
    const isEn = this.currentLang === 'en-US';
    if (!this.sources || this.sources.length === 0) {
      this.dom.sourcesListContainer.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.9rem; padding: 1rem 0;">
          ${isEn ? 'No active sources yet. Add your own URL or import .json files above!' : 'Nenhuma fonte ativa ainda. Insira uma URL ou importe ficheiros .json acima!'}
        </p>
      `;
      return;
    }

    let html = '';
    this.sources.forEach(src => {
      const isEnabled = src.enabled !== false;
      const count = (src.gameCount || src.itemCount || 0).toLocaleString(isEn ? 'en-US' : 'pt-BR');
      const syncDate = src.lastSync ? this.formatDate(src.lastSync) : (isEn ? 'Pending' : 'Pendente');
      const isLocal = src.isLocal || src.url === 'Arquivo Local';

      html += `
        <div class="source-item-card ${isEnabled ? '' : 'disabled'}" data-source-id="${src.id}">
          <div class="source-info-wrap">
            <div class="source-switch-toggle" title="${isEnabled ? (isEn ? 'Disable this source' : 'Desativar esta fonte') : (isEn ? 'Enable this source' : 'Ativar esta fonte')}">
              <input type="checkbox" class="switch-checkbox" data-action="toggle-source" data-id="${src.id}" ${isEnabled ? 'checked' : ''}>
            </div>
            <div class="source-details">
              <div class="source-name-row">
                <span class="source-title">${this.escapeHtml(src.name)}</span>
                <span class="source-games-tag">${count} ${isEn ? 'games' : 'jogos'}</span>
                ${isLocal ? '<span class="tag-badge format">Local</span>' : ''}
              </div>
              <span class="source-url-text" title="${this.escapeHtml(src.url)}">${this.escapeHtml(src.url)}</span>
              <span class="source-sync-time">${isEn ? 'Last synced' : 'Última sincronização'}: ${syncDate}</span>
            </div>
          </div>
          <div class="source-actions">
            ${!isLocal ? `
              <button class="btn btn-secondary btn-sm" data-action="sync-source" data-id="${src.id}" title="Sincronizar esta fonte">
                ${azIcon('refresh', 13)} Atualizar
              </button>
            ` : ''}
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${src.id}" title="Excluir esta fonte">
              ${azIcon('trash', 13)} Excluir
            </button>
          </div>
        </div>
      `;
    });

    this.dom.sourcesListContainer.innerHTML = html;
  }

GameLinkerApp.prototype.renderSourcesInSettings = function() {
    if (!this.dom.cfgSourcesList) return;
    const isEn = this.currentLang === 'en-US';
    if (this.dom.cfgSourcesCount) {
      this.dom.cfgSourcesCount.textContent = (this.sources || []).length;
    }

    if (!this.sources || this.sources.length === 0) {
      this.dom.cfgSourcesList.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">
          ${isEn ? 'No active sources registered. Add a JSON URL above.' : 'Nenhuma fonte cadastrada. Adicione uma URL JSON acima.'}
        </p>
      `;
      return;
    }

    let html = '';
    this.sources.forEach(src => {
      const isEnabled = src.enabled !== false;
      const count = (src.gameCount || src.itemCount || 0).toLocaleString(isEn ? 'en-US' : 'pt-BR');
      html += `
        <div class="source-item ${isEnabled ? 'source-active' : 'source-disabled'}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 1rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); gap: 1rem; transition: all 0.2s ease;">
          <div style="min-width: 0; flex: 1;">
            <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
              <span style="font-weight: 700; color: ${isEnabled ? 'var(--text-main)' : 'var(--text-muted)'}; font-size: 0.95rem;">${this.escapeHtml(src.name)}</span>
              <span style="font-size: 0.72rem; padding: 0.15rem 0.5rem; border-radius: 4px; background: rgba(56, 189, 248, 0.12); color: var(--accent-cyan); font-weight: 700;">${count} ${isEn ? 'games' : 'jogos'}</span>
              ${isEnabled ? `<span class="status-pill status-pill-active">${isEn ? 'ACTIVE' : 'ATIVA'}</span>` : `<span class="status-pill status-pill-disabled">${isEn ? 'DISABLED' : 'DESATIVADA'}</span>`}
            </div>
            <div style="font-size: 0.76rem; font-family: var(--font-mono); color: var(--text-muted); text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 0.25rem;" title="${this.escapeHtml(src.url)}">
              ${this.escapeHtml(src.url)}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;">
            <button class="btn btn-sm btn-source-toggle ${isEnabled ? 'btn-toggle-on' : 'btn-toggle-off'}" data-action="toggle-source" data-id="${this.escapeHtml(src.id)}" title="${isEnabled ? (isEn ? 'Disable Source' : 'Desativar Fonte') : (isEn ? 'Enable Source' : 'Ativar Fonte')}">
              <span class="toggle-switch-slider"></span>
              <span class="toggle-switch-label">${isEnabled ? (isEn ? 'Enabled' : 'Ativa') : (isEn ? 'Disabled' : 'Desativada')}</span>
            </button>
            <button class="btn btn-secondary btn-sm" data-action="sync-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Sync Source' : 'Sincronizar Fonte'}">${azIcon('refresh', 13)}</button>
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Remove Source' : 'Remover Fonte'}">${azIcon('trash', 13)}</button>
          </div>
        </div>
      `;
    });
    this.dom.cfgSourcesList.innerHTML = html;
  }

GameLinkerApp.prototype.handleAddSourceByUrl = async function(url, name, suggestedFileName = null) {
    const targetUrl = (url || this.dom.newSourceUrl.value || '').trim();
    let targetName = (name || this.dom.newSourceName.value || '').trim();
    const isEn = this.currentLang === 'en-US';

    if (!targetUrl) {
      this.showToast(isEn ? 'Please enter a valid JSON URL.' : 'Por favor, informe a URL do JSON da fonte.', 'error');
      if (this.dom.newSourceUrl) this.dom.newSourceUrl.focus();
      return;
    }

    const btn = this.dom.btnAddSource;
    const originalBtnText = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></span> ${isEn ? 'Adding...' : 'Adicionando...'}`;
    }

    try {
      this.showToast(isEn ? 'Checking and downloading source...' : 'A verificar e baixar fonte...', 'info');

      const resp = await apiFetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl, name: targetName })
      });

      const data = await resp.json();

      // Caso o Cloudflare Turnstile exija validação pelo navegador
      if (data.cloudflare) {
        this.promptCloudflareChallenge(targetUrl, targetName, data.suggestedFileName || suggestedFileName);
        return;
      }

      if (!resp.ok || !data.success) {
        throw new Error(data.error || (isEn ? 'Error adding source.' : 'Erro ao adicionar fonte.'));
      }

      this.showToast(data.message || (isEn ? `Source added successfully! (${data.totalGames || ''} games)` : `Fonte adicionada com sucesso! (${data.totalGames || ''} jogos)`), 'success');
      if (this.dom.newSourceUrl) this.dom.newSourceUrl.value = '';
      if (this.dom.newSourceName) this.dom.newSourceName.value = '';

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      this.showToast(err.message || (isEn ? 'Failed to add source.' : 'Falha ao adicionar fonte.'), 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalBtnText;
      }
    }
  }

  GameLinkerApp.prototype.promptCloudflareChallenge = function(url, name, suggestedFileName) {
    const isEn = this.currentLang === 'en-US';
    const modal = document.getElementById('cloudflare-challenge-modal');
    const displayName = name || (url.split('/').pop().replace(/\.json$/i, '')) || 'Fonte Externa';
    const fileName = suggestedFileName || (url.split('/').pop().endsWith('.json') ? url.split('/').pop() : 'source.json');

    this.activeCloudflareChallenge = {
      url,
      name: displayName,
      fileName,
      startTime: Date.now(),
      pollInterval: null
    };

    if (!modal) {
      return this.showCloudflareAssist(url, displayName, fileName);
    }

    const nameEl = document.getElementById('cf-source-name-display');
    if (nameEl) nameEl.textContent = displayName;

    const stagePrompt = document.getElementById('cf-prompt-stage');
    const stageListening = document.getElementById('cf-listening-stage');
    if (stagePrompt) stagePrompt.classList.remove('hidden');
    if (stageListening) stageListening.classList.add('hidden');

    const statusEl = document.getElementById('cf-live-status-text');
    if (statusEl) {
      statusEl.style.color = '#38bdf8';
      statusEl.textContent = isEn ? 'Monitoring Downloads folder... (0s)' : 'A monitorizar a pasta Downloads... (0s)';
    }

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');
  }

  GameLinkerApp.prototype.startCloudflareChallengeSession = function() {
    if (!this.activeCloudflareChallenge) return;
    const challenge = this.activeCloudflareChallenge;
    const isEn = this.currentLang === 'en-US';

    // 1. Abre a URL no navegador externo padrão para o utilizador resolver o desafio
    this.openExternalUrl(challenge.url);

    // 2. Transição visual para a tela de escuta do radar
    const stagePrompt = document.getElementById('cf-prompt-stage');
    const stageListening = document.getElementById('cf-listening-stage');
    if (stagePrompt) stagePrompt.classList.add('hidden');
    if (stageListening) stageListening.classList.remove('hidden');

    this.showToast(
      isEn
        ? 'Link opened in browser. Pass the check to import automatically!'
        : 'Link aberto no navegador. Passa o desafio para importar automaticamente!',
      'info'
    );

    // 3. Inicia o loop de auto-detecção em tempo real
    if (challenge.pollInterval) clearInterval(challenge.pollInterval);
    challenge.startTime = Date.now();
    const statusEl = document.getElementById('cf-live-status-text');

    challenge.pollInterval = setInterval(async () => {
      const elapsedSecs = Math.round((Date.now() - challenge.startTime) / 1000);
      if (statusEl) {
        statusEl.textContent = isEn
          ? `Monitoring Downloads folder... (${elapsedSecs}s)`
          : `A monitorizar a pasta Downloads... (${elapsedSecs}s)`;
      }

      try {
        const resp = await apiFetch('/api/sources/detect-downloads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: challenge.fileName,
            url: challenge.url,
            name: challenge.name
          })
        });

        const data = await resp.json();
        if (resp.ok && data.success) {
          clearInterval(challenge.pollInterval);
          challenge.pollInterval = null;

          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = isEn ? 'Source detected and imported!' : 'Fonte detetada e importada!';
          }

          this.showToast(
            isEn
              ? `Cloudflare challenge passed! Source "${challenge.name}" added (${data.totalGames || ''} games).`
              : `Desafio superado! Fonte "${challenge.name}" adicionada (${data.totalGames || ''} jogos).`,
            'success'
          );

          // Fecha tudo automaticamente após 600ms
          setTimeout(async () => {
            this.closeCloudflareChallengeModal();
            await this.loadSourcesList();
            await this.loadData();
            this.renderSourcesListInModal();
            this.renderSourcesInSettings();
          }, 600);
        }
      } catch (e) {
        // Ignora erros transitórios
      }

      // Timeout de 120 segundos
      if (elapsedSecs >= 120) {
        clearInterval(challenge.pollInterval);
        challenge.pollInterval = null;
        if (statusEl) {
          statusEl.style.color = '#f59e0b';
          statusEl.textContent = isEn
            ? 'Timed out waiting. If you copied the JSON, click "Paste JSON".'
            : 'Tempo limite atingido. Se copiaste o JSON, clica em "Colar JSON".';
        }
      }
    }, 1200);
  }

  GameLinkerApp.prototype.closeCloudflareChallengeModal = function() {
    const modal = document.getElementById('cloudflare-challenge-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('in-bigpicture');
    }
    if (this.activeCloudflareChallenge && this.activeCloudflareChallenge.pollInterval) {
      clearInterval(this.activeCloudflareChallenge.pollInterval);
      this.activeCloudflareChallenge.pollInterval = null;
    }
  }

GameLinkerApp.prototype.showCloudflareAssist = function(url, name, suggestedFileName) {
    const isEn = this.currentLang === 'en-US';
    const card = document.getElementById('cloudflare-helper-card');
    const fileName = suggestedFileName || (url.split('/').pop().endsWith('.json') ? url.split('/').pop() : 'source.json');

    // Abre o link oficial no navegador externo padrão para o Cloudflare validar
    this.openExternalUrl(url);

    this.activeCloudflareSource = { url, name, fileName };

    if (card) {
      card.classList.remove('hidden');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const statusBox = document.getElementById('cf-helper-status');
      if (statusBox) {
        statusBox.className = 'cf-helper-status hidden';
        statusBox.textContent = '';
      }
    }

    this.showToast(
      isEn
        ? `Link opened in browser. Save it (Ctrl+S) and click "Detect from Downloads"!`
        : `Link aberto no navegador. Salva o ficheiro (Ctrl+S) e clica em "Detetar do Downloads"!`,
      'info'
    );
  }

GameLinkerApp.prototype.handleDetectFromDownloads = async function() {
    const active = this.activeCloudflareSource || {};
    const isEn = this.currentLang === 'en-US';
    const statusBox = document.getElementById('cf-helper-status');

    this.showToast(isEn ? 'Checking Downloads folder...' : 'A verificar pasta Downloads...', 'info');

    try {
      const res = await apiFetch('/api/sources/detect-downloads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: active.fileName,
          url: active.url,
          name: active.name
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (statusBox) {
          statusBox.className = 'cf-helper-status error';
          statusBox.textContent = data.error || (isEn ? 'File not found in Downloads folder yet.' : 'Ficheiro ainda não encontrado na pasta Downloads.');
          statusBox.classList.remove('hidden');
        }
        this.showToast(data.error || (isEn ? 'File not found in Downloads folder.' : 'Ficheiro ainda não encontrado.'), 'warning');
        return;
      }

      if (statusBox) {
        statusBox.className = 'cf-helper-status success';
        statusBox.textContent = isEn
          ? `Detected "${data.detectedFile}"! Imported ${data.source ? data.source.gameCount : ''} games.`
          : `Ficheiro "${data.detectedFile}" detetado! Importados ${data.source ? data.source.gameCount : ''} jogos.`;
        statusBox.classList.remove('hidden');
      }

      this.showToast(isEn ? `Source "${data.source?.name}" imported successfully!` : `Fonte "${data.source?.name}" importada com sucesso!`, 'success');

      setTimeout(() => {
        const card = document.getElementById('cloudflare-helper-card');
        if (card) card.classList.add('hidden');
      }, 2500);

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      if (statusBox) {
        statusBox.className = 'cf-helper-status error';
        statusBox.textContent = err.message;
        statusBox.classList.remove('hidden');
      }
      this.showToast(err.message, 'error');
    }
  }

GameLinkerApp.prototype.handlePasteFromClipboard = async function() {
    const isEn = this.currentLang === 'en-US';
    try {
      const text = await navigator.clipboard.readText();
      if (!text || (!text.includes('downloads') && !text.includes('games') && !text.includes('name'))) {
        this.showToast(isEn ? 'Clipboard does not contain valid JSON.' : 'A área de transferência não contém um JSON de catálogo válido.', 'warning');
        return;
      }
      const active = this.activeCloudflareChallenge || this.activeCloudflareSource || {};
      await this.handleImportJsonText(text, active.name || 'Fonte Importada');
      this.closeCloudflareChallengeModal();
      const card = document.getElementById('cloudflare-helper-card');
      if (card) card.classList.add('hidden');
    } catch (err) {
      this.showToast(isEn ? 'Failed to read clipboard.' : 'Falha ao ler área de transferência.', 'error');
    }
  }

GameLinkerApp.prototype.handleImportJsonText = async function(jsonText, name, options = {}) {
    const silent = !!(options && options.silent);
    try {
      if (!silent) this.showToast('Importando dados...');
      const resp = await apiFetch('/api/sources/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonText, name })
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao importar.');

      if (!silent) {
        this.showToast(data.message || 'Fonte importada com sucesso!', 'success');
        await this.loadSourcesList();
        await this.loadData();
        this.renderSourcesListInModal();
        this.renderSourcesInSettings?.();
      }
      return data;
    } catch (err) {
      console.error(err);
      if (!silent) this.showToast(err.message || 'Erro ao importar JSON.', 'error');
      return { success: false, error: err.message || 'Erro ao importar JSON.' };
    }
  }

GameLinkerApp.prototype.handleToggleSource = async function(sourceId) {
    const isEn = this.currentLang === 'en-US';
    const src = (this.sources || []).find(s => s.id === sourceId);
    if (src) {
      src.enabled = src.enabled === false ? true : false;
      this.renderSourcesInSettings();
      this.showToast(src.enabled ? (isEn ? `Source "${src.name}" enabled.` : `Fonte "${src.name}" ativada.`) : (isEn ? `Source "${src.name}" disabled.` : `Fonte "${src.name}" desativada.`), 'info');
    }

    try {
      const resp = await apiFetch(`/api/sources/${sourceId}/toggle`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        if (src) {
          src.enabled = src.enabled === false ? true : false;
          this.renderSourcesInSettings();
        }
        throw new Error(data.error || 'Falha ao alterar fonte.');
      }

      await this.loadSourcesList();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      this.showToast(isEn ? 'Error toggling source state.' : 'Erro ao alternar status da fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleSyncSingleSource = async function(sourceId) {
    this.showToast('Sincronizando fonte...');
    try {
      const resp = await apiFetch(`/api/sources/${sourceId}/sync`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao atualizar fonte.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(data.message || 'Fonte sincronizada com sucesso!', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao sincronizar fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleDeleteSource = async function(sourceId) {
    const isEn = this.currentLang === 'en-US';
    const src = this.sources.find(s => s.id === sourceId);
    const name = src ? src.name : (isEn ? 'this source' : 'esta fonte');
    const ok = await this.showConfirmModal({
      title: isEn ? 'Remove Source' : 'Excluir Fonte',
      message: isEn ? `Are you sure you want to remove "${name}"?` : `Tem a certeza que deseja excluir a fonte "${name}"?`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, excluir',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!ok) return;

    try {
      const resp = await apiFetch(`/api/sources/${sourceId}`, { method: 'DELETE' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao excluir fonte.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(isEn ? `Source "${name}" removed.` : `Fonte "${name}" excluída.`, 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao excluir fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleDeleteAllSources = async function() {
    const isEn = this.currentLang === 'en-US';
    const count = (this.sources || []).length;
    if (count === 0) {
      this.showToast(isEn ? 'There are no sources to remove.' : 'Não existem fontes para apagar.', 'info');
      return;
    }
    const ok = await this.showConfirmModal({
      title: isEn ? 'Delete All Sources' : 'Apagar Todas as Fontes',
      message: isEn
        ? `Are you sure you want to delete ALL ${count} registered sources and clear the catalog?`
        : `Tem a certeza que deseja apagar TODAS as ${count} fontes cadastradas e limpar o catálogo?`,
      confirmText: isEn ? 'Yes, delete all' : 'Sim, apagar todas',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!ok) return;

    try {
      const resp = await apiFetch('/api/sources', { method: 'DELETE' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao apagar todas as fontes.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(isEn ? 'All sources deleted successfully.' : 'Todas as fontes foram apagadas com sucesso.', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao apagar fontes.', 'error');
    }
  }

GameLinkerApp.prototype.handleAddSourceFromSettings = async function() {
    if (!this.dom.cfgSourceUrlInput) return;
    const url = this.dom.cfgSourceUrlInput.value.trim();
    if (!url) {
      this.showToast(this.currentLang === 'en-US' ? 'Please enter a valid JSON URL.' : 'Por favor insira uma URL JSON válida.', 'warning');
      return;
    }
    const btn = this.dom.btnCfgAddSourceUrl;
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '⏳ ...';
    }
    try {
      await this.handleAddSourceByUrl(url, '');
      this.dom.cfgSourceUrlInput.value = '';
      this.renderSourcesInSettings();
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

GameLinkerApp.prototype.handleSyncAllSources = async function() {
    const isEn = this.currentLang === 'en-US';
    this.showToast(isEn ? 'Syncing all sources...' : 'Sincronizando todas as fontes...', 'info');
    await this.syncRemoteData();
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.renderRecommendedSources = function() {
    if (this.dom.recommendedSourcesGrid) {
      this.dom.recommendedSourcesGrid.innerHTML = '';
    }
  }

// ==========================================================================
// Module: js/modals/profiles-modal.js
// ==========================================================================
/**
 * AZMEUS - Player Profiles, Achievements & Cloud Saves Modal
 */

GameLinkerApp.prototype.refreshProfilesData = async function() {
    try {
      const [res, authRes] = await Promise.all([
        apiFetch('/api/profiles'),
        this.activeAccount ? Promise.resolve(null) : apiFetch('/api/auth/current').catch(() => null)
      ]);
      if (authRes && authRes.ok) {
        const aData = await authRes.json();
        if (aData.account) this.activeAccount = aData.account;
      }
      if (res.ok) {
        this.profilesData = await res.json();
        const found = this.profilesData?.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData?.profiles?.[0];
        if (found) {
          this.activeProfile = {
            ...found,
            email: (found.email && !found.email.endsWith('@azmeus.local'))
              ? found.email
              : (this.activeAccount?.email || found.email || 'jogador@azmeus.local')
          };
        }
        this.updateProfileTopbarUI();
        this.renderProfileOverviewUI?.();
      }
    } catch (e) {}
  };

GameLinkerApp.prototype.initProfilesEngine = async function() {
    await this.refreshProfilesData();
    this.bindProfilesListeners();
  };

GameLinkerApp.prototype.bindProfilesListeners = function() {
    if (this._profilesListenersBound) return;
    this._profilesListenersBound = true;

    // btn-profile-pill removed from topbar - profile opens only via sidebar
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) {
      sidebarBtn.onclick = () => this.openProfilesModal();
    }

    const modal = document.getElementById('profiles-modal');
    const backBtn = document.getElementById('profiles-back-btn');
    const doneBtn = document.getElementById('profiles-modal-done-btn');
    if (backBtn) backBtn.onclick = () => this.closeProfilesModal();
    if (doneBtn) doneBtn.onclick = () => this.closeProfilesModal();

    // Sub-abas do Modal de Perfis
    document.querySelectorAll('.profile-tab-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.profile-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.profile-tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.add('active');

        // Atualizações sob demanda conforme a aba clicada
        if (btn.dataset.tab === 'tab-profile-auth') {
          this.refreshAuthUI();
        } else if (btn.dataset.tab === 'tab-profile-cloud') {
          this.refreshCloudUI();
        } else if (btn.dataset.tab === 'tab-profile-achievements') {
          this.renderAchievementsList({ fast: false });
        }
      };
    });

    // Login Exclusivo com Conta Google (OAuth2 + Google Drive Sync)
    const btnGoogleLogin = document.getElementById('btn-google-account-login');
    if (btnGoogleLogin) {
      btnGoogleLogin.onclick = async () => {
        const useForSaves = !!document.getElementById('chk-google-auth-use-saves')?.checked;
        const msgEl = document.getElementById('google-auth-progress-msg');
        try {
          btnGoogleLogin.disabled = true;
          if (msgEl) {
            msgEl.textContent = '⏳ A abrir autorização segura da Google no navegador...';
            msgEl.classList.remove('hidden');
          }
          const res = await apiFetch('/api/cloud/gdrive/oauth/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ purpose: 'account_login', useForSaves })
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            if (data.needsOAuthConfig) {
              this.showToast('Configure o Google OAuth Client ID na aba "Cloud Saves" (Opções Avançadas) primeiro.', 'warning');
            } else {
              this.showToast(data.error || 'Erro ao iniciar login com Google.', 'error');
            }
            if (msgEl) msgEl.classList.add('hidden');
            btnGoogleLogin.disabled = false;
            return;
          }

          if (window.__TAURI__?.core?.invoke) {
            window.__TAURI__.core.invoke('app_open_url', { url: data.authUrl }).catch(() => {
              apiFetch('/api/open-external-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: data.authUrl }) }).catch(() => {});
            });
          } else {
            apiFetch('/api/open-external-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: data.authUrl }) }).catch(() => {});
          }

          const startedAt = Date.now();
          const pollTimer = setInterval(async () => {
            if (Date.now() - startedAt > 5 * 60 * 1000) {
              clearInterval(pollTimer);
              btnGoogleLogin.disabled = false;
              if (msgEl) msgEl.classList.add('hidden');
              this.showToast('Tempo limite de login Google expirado.', 'warning');
              return;
            }
            try {
              const pRes = await apiFetch(`/api/cloud/gdrive/oauth/poll?state=${encodeURIComponent(data.state)}`);
              const pData = await pRes.json();
              if (pData.status === 'completed') {
                clearInterval(pollTimer);
                btnGoogleLogin.disabled = false;
                if (msgEl) msgEl.classList.add('hidden');
                this.showToast('Sessão iniciada com Google e dados sincronizados do Drive!', 'success');
                await this.initProfilesEngine();
                await this.refreshAuthUI();
                await this.refreshCloudUI();
                await this.loadLibrary?.();
                await this.syncGoogleAccountWithDrive?.('startup');
              } else if (pData.status === 'error') {
                clearInterval(pollTimer);
                btnGoogleLogin.disabled = false;
                if (msgEl) msgEl.classList.add('hidden');
                this.showToast(pData.error || 'Autorização Google falhou.', 'error');
              }
            } catch {}
          }, 1500);
        } catch (e) {
          btnGoogleLogin.disabled = false;
          if (msgEl) msgEl.classList.add('hidden');
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    const btnGoogleSyncNow = document.getElementById('btn-google-account-sync-now');
    if (btnGoogleSyncNow) {
      btnGoogleSyncNow.onclick = async () => {
        btnGoogleSyncNow.disabled = true;
        try {
          const out = await this.syncGoogleAccountWithDrive?.('push');
          if (out?.synced) {
            this.showToast('Conta, preferências e biblioteca sincronizadas com o Google Drive!', 'success');
            await this.refreshProfilesData();
            await this.refreshAuthUI();
          } else {
            this.showToast('Inicie sessão com uma conta Google primeiro.', 'info');
          }
        } catch (e) {
          this.showToast('Erro ao sincronizar conta: ' + e.message, 'error');
        } finally {
          btnGoogleSyncNow.disabled = false;
        }
      };
    }

    // Escolher ficheiro local para avatar (redimensionado para 256x256 para sync rápido no Drive)
    const btnPickAvatarFile = document.getElementById('btn-pick-profile-avatar-file');
    const inputAvatarFile = document.getElementById('input-edit-profile-avatar-file');
    if (btnPickAvatarFile && inputAvatarFile) {
      btnPickAvatarFile.onclick = () => inputAvatarFile.click();
      inputAvatarFile.onchange = () => {
        const file = inputAvatarFile.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const size = 256;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            const dataUrl = canvas.toDataURL('image/webp', 0.85);
            const avInput = document.getElementById('input-edit-profile-avatar');
            if (avInput) avInput.value = dataUrl;
            const oAvatar = document.getElementById('overview-avatar');
            if (oAvatar) oAvatar.src = dataUrl;
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      };
    }

    // Personalizar Nickname e Avatar (mesmo em contas Google)
    const btnSaveProfileCustom = document.getElementById('btn-save-profile-customization');
    if (btnSaveProfileCustom) {
      btnSaveProfileCustom.onclick = async () => {
        const activeProfId = this.profilesData?.activeProfileId || this.activeProfile?.id;
        if (!activeProfId) return;
        const name = document.getElementById('input-edit-profile-name')?.value?.trim();
        const avatar = document.getElementById('input-edit-profile-avatar')?.value?.trim();
        if (!name) {
          this.showToast('O nickname não pode estar vazio.', 'warning');
          return;
        }
        btnSaveProfileCustom.disabled = true;
        try {
          const res = await apiFetch(`/api/profiles/${encodeURIComponent(activeProfId)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              avatar: avatar || 'icons/icon.png',
              avatarUrl: avatar || null,
              customProfile: true
            })
          });
          const data = await res.json();
          if (data.success) {
            if (this.activeProfile) {
              this.activeProfile.name = data.profile.name;
              this.activeProfile.avatar = data.profile.avatar;
              this.activeProfile.avatarUrl = data.profile.avatarUrl;
            }
            await this.refreshProfilesData();
            await this.refreshAuthUI();
            this.renderProfileOverviewUI();
            this.updateProfileTopbarUI();
            await this.syncGoogleAccountWithDrive?.('push');
            this.showToast('Perfil atualizado e sincronizado com o Google Drive!', 'success');
          } else {
            this.showToast(data.error || 'Erro ao guardar perfil.', 'error');
          }
        } catch (e) {
          this.showToast('Erro ao atualizar perfil: ' + e.message, 'error');
        } finally {
          btnSaveProfileCustom.disabled = false;
        }
      };
    }

    // Modal de Apagar Dados Ocultos do Google Drive (<username>_delete_data)
    const btnOpenDeleteDriveModal = document.getElementById('btn-google-delete-drive-data');
    const deleteDriveModal = document.getElementById('google-delete-data-modal');
    const inputConfirmDelete = document.getElementById('input-confirm-delete-drive-data');
    const btnConfirmDelete = document.getElementById('btn-confirm-delete-drive-data');
    const btnCancelDelete = document.getElementById('btn-cancel-delete-drive-data');
    const requiredPhraseEl = document.getElementById('delete-data-required-phrase');

    if (btnOpenDeleteDriveModal && deleteDriveModal) {
      btnOpenDeleteDriveModal.onclick = () => {
        const prof = this.profilesData?.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData?.profiles?.[0];
        const rawUser = (prof?.name || 'utilizador').trim().replace(/\s+/g, '_');
        const requiredPhrase = `${rawUser}_delete_data`;
        deleteDriveModal.dataset.requiredPhrase = requiredPhrase;
        if (requiredPhraseEl) requiredPhraseEl.textContent = requiredPhrase;
        if (inputConfirmDelete) inputConfirmDelete.value = '';
        if (btnConfirmDelete) btnConfirmDelete.disabled = true;
        deleteDriveModal.classList.remove('hidden');
      };
    }
    if (btnCancelDelete && deleteDriveModal) {
      btnCancelDelete.onclick = () => deleteDriveModal.classList.add('hidden');
    }
    if (inputConfirmDelete && btnConfirmDelete && deleteDriveModal) {
      inputConfirmDelete.oninput = () => {
        const expected = deleteDriveModal.dataset.requiredPhrase || '';
        btnConfirmDelete.disabled = inputConfirmDelete.value.trim() !== expected;
      };
    }
    if (btnConfirmDelete && deleteDriveModal) {
      btnConfirmDelete.onclick = async () => {
        btnConfirmDelete.disabled = true;
        try {
          const res = await apiFetch('/api/auth/google/account-data', { method: 'DELETE' });
          const data = await res.json();
          if (data.success) {
            deleteDriveModal.classList.add('hidden');
            this.showToast(`Dados ocultos apagados do Google Drive (${data.deletedCount || 0} ficheiro(s)).`, 'info');
          } else {
            this.showToast(data.error || 'Erro ao apagar dados do Drive.', 'error');
          }
        } catch (e) {
          this.showToast('Erro ao apagar dados do Drive: ' + e.message, 'error');
        } finally {
          btnConfirmDelete.disabled = false;
        }
      };
    }

    // Terminar Sessão / Logout
    const btnLogout = document.getElementById('btn-account-logout');
    if (btnLogout) {
      btnLogout.onclick = async () => {
        try {
          const res = await apiFetch('/api/auth/logout', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            this.showToast('Sessão terminada com sucesso.', 'info');
            await this.initProfilesEngine();
            await this.refreshAuthUI();
          }
        } catch (e) {
          this.showToast('Erro ao terminar sessão: ' + e.message, 'error');
        }
      };
    }

    // Vincular Cloud Saves Multi-Conta (Google Drive OAuth2 + Local Folder)
    const browseCloudBtn = document.getElementById('btn-browse-cloud-folder');
    if (browseCloudBtn) {
      browseCloudBtn.onclick = async () => {
        const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select cloud sync folder (Google Drive / OneDrive)' : 'Selecione a pasta de sincronização (Google Drive / OneDrive)');
        const folderInput = document.getElementById('input-cloud-sync-folder');
        if (picked && folderInput) folderInput.value = picked;
      };
    }

    const btnToggleOAuthCfg = document.getElementById('btn-cloud-toggle-oauth-cfg');
    if (btnToggleOAuthCfg) {
      btnToggleOAuthCfg.onclick = () => {
        document.getElementById('cloud-oauth-config-drawer')?.classList.toggle('hidden');
      };
    }

    const btnToggleLocalDrawer = document.getElementById('btn-cloud-toggle-local-form');
    if (btnToggleLocalDrawer) {
      btnToggleLocalDrawer.onclick = () => {
        document.getElementById('cloud-local-form-drawer')?.classList.toggle('hidden');
      };
    }

    const btnCopyRedirect = document.getElementById('btn-copy-oauth-redirect');
    if (btnCopyRedirect) {
      btnCopyRedirect.onclick = () => {
        const uri = document.getElementById('cloud-oauth-redirect-uri')?.textContent?.trim();
        if (uri) this.copyToClipboard(uri, 'Redirect URI copiado!');
      };
    }

    const btnSaveOAuthCfg = document.getElementById('btn-save-cloud-oauth-cfg');
    if (btnSaveOAuthCfg) {
      btnSaveOAuthCfg.onclick = async () => {
        const clientId = document.getElementById('input-cloud-oauth-client-id')?.value?.trim() || '';
        const clientSecret = document.getElementById('input-cloud-oauth-client-secret')?.value?.trim() || '';
        try {
          const res = await apiFetch('/api/cloud/oauth/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientId, clientSecret })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast('Credenciais Google OAuth guardadas!', 'success');
            document.getElementById('cloud-oauth-config-drawer')?.classList.add('hidden');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Erro ao guardar credenciais OAuth', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    const cancelOAuthPolling = () => {
      if (this._cloudOAuthPollTimer) {
        clearInterval(this._cloudOAuthPollTimer);
        this._cloudOAuthPollTimer = null;
      }
      document.getElementById('cloud-oauth-pending-banner')?.classList.add('hidden');
    };

    const btnOAuthCancel = document.getElementById('btn-cloud-oauth-cancel');
    if (btnOAuthCancel) btnOAuthCancel.onclick = cancelOAuthPolling;

    const btnGDriveOAuthAdd = document.getElementById('btn-gdrive-oauth-add');
    if (btnGDriveOAuthAdd) {
      btnGDriveOAuthAdd.onclick = async () => {
        try {
          const res = await apiFetch('/api/cloud/gdrive/oauth/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            if (data.needsOAuthConfig) {
              const details = document.getElementById('cloud-oauth-config-drawer')?.closest('#tab-profile-cloud')?.querySelector('details');
              if (details) details.open = true;
              document.getElementById('cloud-oauth-config-drawer')?.classList.remove('hidden');
              this.showToast('Falta configurar o Google OAuth Client ID (AZMEUS_GDRIVE_CLIENT_ID) uma única vez para autenticar via Google.', 'warning');
              return;
            }
            this.showToast(data.error || 'Erro ao iniciar OAuth Google Drive.', 'error');
            return;
          }

          document.getElementById('cloud-oauth-pending-banner')?.classList.remove('hidden');
          await this.openExternalUrl(data.authUrl);

          cancelOAuthPolling();
          document.getElementById('cloud-oauth-pending-banner')?.classList.remove('hidden');
          const startedAt = Date.now();
          this._cloudOAuthPollTimer = setInterval(async () => {
            if (Date.now() - startedAt > 5 * 60 * 1000) {
              cancelOAuthPolling();
              return;
            }
            try {
              const pRes = await apiFetch(`/api/cloud/gdrive/oauth/poll?state=${encodeURIComponent(data.state)}`);
              if (!pRes.ok) { cancelOAuthPolling(); return; }
              const pData = await pRes.json();
              if (pData.status === 'completed') {
                cancelOAuthPolling();
                this.showToast('Conta Google Drive conectada com sucesso!', 'success');
                await this.refreshCloudUI();
              } else if (pData.status === 'error') {
                cancelOAuthPolling();
                this.showToast(pData.error || 'Autorização Google Drive falhou.', 'error');
              }
            } catch {}
          }, 1500);
        } catch (e) {
          this.showToast('Erro ao iniciar OAuth: ' + e.message, 'error');
        }
      };
    }

    const btnGDriveConnect = document.getElementById('btn-gdrive-connect');
    if (btnGDriveConnect) {
      btnGDriveConnect.onclick = async () => {
        const label = document.getElementById('input-cloud-local-label')?.value?.trim() || '';
        const email = document.getElementById('input-gdrive-email')?.value?.trim() || '';
        const syncFolder = document.getElementById('input-cloud-sync-folder')?.value?.trim() || '';
        if (!email && !syncFolder) {
          this.showToast('Introduza um email ou escolha a pasta de sincronização.', 'error');
          return;
        }
        try {
          const res = await apiFetch('/api/cloud/accounts/local', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ label, email, syncFolder })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Conta cloud "${data.account?.label || email}" adicionada!`, 'success');
            document.getElementById('cloud-local-form-drawer')?.classList.add('hidden');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Erro ao adicionar pasta cloud', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    // Guardar Preferências de Cloud Saves automaticamente ao alterar
    const saveCloudPrefs = async () => {
      try {
        await apiFetch('/api/cloud/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            autoSyncOnExit: !!document.getElementById('cfg-cloud-auto-exit')?.checked,
            excludeTempFiles: !!document.getElementById('cfg-cloud-exclude-temp')?.checked,
            maxSnapshotsPerGame: Number(document.getElementById('cfg-cloud-max-snapshots')?.value) || 5,
            maxSaveSizeMB: Number(document.getElementById('cfg-cloud-max-mb')?.value) || 250
          })
        });
      } catch {}
    };
    ['cfg-cloud-auto-exit', 'cfg-cloud-exclude-temp', 'cfg-cloud-max-snapshots', 'cfg-cloud-max-mb'].forEach(elId => {
      const el = document.getElementById(elId);
      if (el) el.onchange = saveCloudPrefs;
    });

    const btnFlushQueue = document.getElementById('btn-cloud-flush-queue');
    if (btnFlushQueue) {
      btnFlushQueue.onclick = async () => {
        try {
          const res = await apiFetch('/api/cloud/queue/flush', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Fila sincronizada: ${data.flushed} enviado(s), ${data.remaining} pendente(s).`, 'info');
            await this.refreshCloudUI();
          }
        } catch (e) {
          this.showToast('Erro ao reenviar fila: ' + e.message, 'error');
        }
      };
    }

    // Sincronização Cloud Manual
    const cloudSyncBtn = document.getElementById('btn-cloud-manual-sync');
    if (cloudSyncBtn) {
      cloudSyncBtn.onclick = async () => {
        this.showToast('A sincronizar snapshots na nuvem...', 'info');
        try {
          const res = await apiFetch('/api/saves/cloud/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'all' }),
            timeoutMs: 60000
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(data.message || 'Sincronização concluída!', 'success');
            if (Array.isArray(data.warnings) && data.warnings.length > 0) {
              this.showToast(data.warnings[0], 'warning');
            }
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Falha na sincronização.', 'error');
          }
        } catch (e) {
          this.showToast(`Erro na sincronização: ${e.message}`, 'error');
        }
      };
    }

    // Abrir pasta local de snapshots
    const openFolderBtn = document.getElementById('btn-cloud-open-folder');
    if (openFolderBtn) {
      openFolderBtn.onclick = () => {
        if (this.lastCloudSavesRoot) {
          this.openFolder(this.lastCloudSavesRoot);
        } else {
          this.showToast('Pasta de snapshots: backups\\saves', 'info');
        }
      };
    }
  }

GameLinkerApp.prototype.renderProfileOverviewUI = function() {
    const isEn = this.currentLang === 'en-US';
    const active = this.activeProfile || this.profilesData?.profiles?.find(p => p.id === this.profilesData?.activeProfileId) || this.profilesData?.profiles?.[0];
    const rawAv = active?.avatarUrl || active?.avatar || '';
    const avSrc = (rawAv && (rawAv.startsWith('http') || rawAv.startsWith('data:image/') || rawAv.includes('/'))) ? rawAv : 'icons/icon.png';

    const resolvedEmail = (active?.email && !active.email.endsWith('@azmeus.local'))
      ? active.email
      : ((this.activeAccount?.email && !this.activeAccount.email.endsWith('@azmeus.local'))
          ? this.activeAccount.email
          : (isEn ? 'Local Profile (No Google account linked)' : 'Perfil Local (Sem conta Google associada)'));

    const oName = document.getElementById('overview-name');
    const oAvatar = document.getElementById('overview-avatar');
    const oLevel = document.getElementById('overview-level-badge');
    const oEmail = document.getElementById('overview-email');
    const oXpFill = document.getElementById('overview-xp-fill');
    const oXpText = document.getElementById('overview-xp-text');
    if (oName) oName.textContent = active?.name || (isEn ? 'Player' : 'Jogador');
    if (oAvatar) oAvatar.src = avSrc;
    if (oLevel) oLevel.textContent = isEn ? `Level ${active?.level || 1}` : `Nível ${active?.level || 1}`;
    if (oEmail) oEmail.textContent = resolvedEmail;

    const editNameEl = document.getElementById('input-edit-profile-name');
    const editAvatarEl = document.getElementById('input-edit-profile-avatar');
    if (editNameEl && document.activeElement !== editNameEl) editNameEl.value = active?.name || '';
    if (editAvatarEl && document.activeElement !== editAvatarEl) editAvatarEl.value = active?.avatarUrl || active?.avatar || '';

    const xp = active?.xp || 0;
    const xpPerLevel = 250;
    const percent = Math.min(100, Math.floor(((xp % xpPerLevel) / xpPerLevel) * 100));
    if (oXpFill) oXpFill.style.width = `${percent}%`;
    if (oXpText) oXpText.textContent = `${xp % xpPerLevel} / ${xpPerLevel} XP`;

    const totalSecs = active?.totalPlaytimeSeconds || active?.totalPlayTimeSeconds || (this.library || []).reduce((s, g) => s + (Number(g.total_play_time_seconds) || 0), 0);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const pTime = document.getElementById('stat-playtime');
    const pGames = document.getElementById('stat-games');
    if (pTime) pTime.textContent = `${hrs}h ${mins}m`;
    if (pGames) pGames.textContent = this.library ? this.library.length : 0;

    this.renderProfileOverviewExtras?.();
  };

GameLinkerApp.prototype.renderProfileOverviewExtras = function() {
    const isEn = this.currentLang === 'en-US';
    const allAch = this.profileAllAchievements || [];
    const unlockedAch = allAch.filter(a => !!a.unlocked);

    // 1. Detected Emulators 2x2 Grid (RUNE, OnlineFix, Goldberg / GSE Saves, CODEX / FLT)
    const emuGrid = document.getElementById('profile-emulators-grid');
    if (emuGrid) {
      const serverEmus = Array.isArray(this.profileDetectedEmulators) && this.profileDetectedEmulators.length > 0
        ? this.profileDetectedEmulators
        : null;
      const emus = serverEmus || [
        { id: 'RUNE', name: 'RUNE', path: 'C:\\Users\\Public\\Documents\\Steam\\RUNE', match: /rune/i },
        { id: 'OnlineFix', name: 'OnlineFix', path: 'C:\\Users\\Public\\Documents\\OnlineFix', match: /onlinefix/i },
        { id: 'GSE', name: 'Goldberg / GSE Saves', path: '%APPDATA%\\GSE Saves', match: /gse|goldberg/i },
        { id: 'CODEX', name: 'CODEX / FLT', path: 'C:\\Users\\Public\\Documents\\Steam\\CODEX', match: /codex|flt|ali213/i }
      ];
      emuGrid.innerHTML = emus.map(e => {
        const count = typeof e.achievementsCount === 'number'
          ? e.achievementsCount
          : unlockedAch.filter(a => e.match && e.match.test(String(a.source || ''))).length;
        const detected = typeof e.detected === 'boolean' ? e.detected : (count > 0);
        const countLbl = isEn ? `${count} achievements` : `${count} conquistas`;
        const pillLbl = detected ? (isEn ? 'DETECTED' : 'DETETADO') : (isEn ? 'NOT FOUND' : 'NÃO DETETADO');
        return `
          <div class="profile-emu-card">
            <div class="profile-emu-left">
              <div class="profile-emu-icon">${azIcon('cpu', 18)}</div>
              <div style="min-width: 0;">
                <div class="profile-emu-name">${this.escapeHtml(e.name)}</div>
                <div class="profile-emu-path" title="${this.escapeHtml(e.path)}">${this.escapeHtml(e.path)}</div>
                <div class="profile-emu-count">${countLbl}</div>
              </div>
            </div>
            <span class="profile-emu-pill ${detected ? '' : 'idle'}">${pillLbl}</span>
          </div>
        `;
      }).join('');
    }

    // 2. Recently Unlocked 3-Card Strip
    const recentGrid = document.getElementById('profile-recent-ach-grid');
    if (recentGrid) {
      const recent = unlockedAch.slice(0, 3);
      if (recent.length === 0) {
        recentGrid.innerHTML = `
          <div class="profile-recent-ach-card" style="grid-column: 1 / -1;">
            <div class="profile-recent-trophy">${azIcon('trophy', 18)}</div>
            <div style="min-width:0;">
              <div class="profile-emu-name">${isEn ? 'No achievements unlocked yet' : 'Nenhuma conquista desbloqueada ainda'}</div>
              <div class="profile-emu-path">${isEn ? 'Click Scan Achievements or launch a game to track progress.' : 'Clique em Verificar Conquistas ou inicie um jogo para rastrear.'}</div>
            </div>
          </div>
        `;
      } else {
        recentGrid.innerHTML = recent.map(a => `
          <div class="profile-recent-ach-card">
            <div class="profile-recent-trophy">${azIcon('trophy', 18)}</div>
            <div style="min-width: 0;">
              <div class="profile-emu-name" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(a.displayName || a.title || 'Achievement')}</div>
              <div class="profile-emu-path">${this.escapeHtml(a.gameTitle || 'Game')} • ${this.escapeHtml((a.source || 'STEAM').toUpperCase())}</div>
            </div>
          </div>
        `).join('');
      }
    }
  };

GameLinkerApp.prototype.openProfilesModal = function() {
    const modal = document.getElementById('profiles-modal');
    if (!modal) return;

    this.bindProfilesListeners();
    this.applyProfilesLanguage?.();
    this.renderProfileOverviewUI();

    const statEl = document.getElementById('stat-achievements');
    if (statEl && this._cachedAchievementsTotal !== undefined) {
      statEl.textContent = `${this._cachedAchievementsTotal} Conquistas`;
    } else if (statEl) {
      statEl.textContent = 'A verificar...';
    }

    if (this.bigPictureActive) {
      modal.classList.add('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
      const backSpan = document.querySelector('#profiles-back-btn span');
      if (backSpan) backSpan.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
    } else {
      modal.classList.remove('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'AZMEUS';
      const backSpan = document.querySelector('#profiles-back-btn span');
      if (backSpan) backSpan.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
    }

    // Mostrar modal imediatamente (0ms)
    modal.classList.remove('hidden');
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) sidebarBtn.classList.add('active');

    // Atualizar dados em segundo plano sem bloquear a abertura
    Promise.allSettled([
      this.refreshProfilesData().then(() => this.renderProfileOverviewUI()),
      this.refreshAuthUI(),
      this.refreshCloudUI()
    ]);

    const achTabActive = document.getElementById('tab-profile-achievements')?.classList.contains('active');
    if (achTabActive) {
      this.renderAchievementsList({ fast: true });
    } else {
      apiFetch('/api/game-achievements/summary?fast=1', { timeoutMs: 8000 })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data && data.success) {
            this._cachedAchievementsTotal = data.totalUnlocked || 0;
            this.profileGamesList = data.games || this.profileGamesList || [];
            this.profileAllAchievements = data.achievements || this.profileAllAchievements || [];
            if (Array.isArray(data.detectedEmulators)) this.profileDetectedEmulators = data.detectedEmulators;
            const sEl = document.getElementById('stat-achievements');
            if (sEl) sEl.textContent = `${this._cachedAchievementsTotal} Conquistas`;
            this.renderProfileOverviewExtras?.();
          }
        })
        .catch(() => {});
    }
  };

GameLinkerApp.prototype.applyProfilesLanguage = function() {
    const isEn = this.currentLang === 'en-US';
    document.querySelectorAll('#profiles-modal [data-en][data-pt]').forEach(el => {
      el.textContent = isEn ? el.dataset.en : el.dataset.pt;
    });
    document.querySelectorAll('#profiles-modal [data-en-html][data-pt-html]').forEach(el => {
      el.innerHTML = isEn ? el.dataset.enHtml : el.dataset.ptHtml;
    });
    document.querySelectorAll('#profiles-modal [data-en-placeholder][data-pt-placeholder]').forEach(el => {
      el.placeholder = isEn ? el.dataset.enPlaceholder : el.dataset.ptPlaceholder;
    });

    const modal = document.getElementById('profiles-modal');
    if (modal) {
      const doneBtn = document.getElementById('profiles-modal-done-btn');
      if (doneBtn) doneBtn.textContent = isEn ? 'Close' : 'Fechar';
      const titleEl = modal.querySelector('.modal-title');
      if (titleEl) titleEl.textContent = isEn ? 'Player Hub & Accounts' : 'Central do Jogador & Contas';
      const tabs = modal.querySelectorAll('.profile-tab-btn');
      const tabLabels = isEn
        ? ['Profile Overview', 'Google Account', 'Game Achievements', 'Google Drive Cloud']
        : ['Meu Perfil', 'Conta Google', 'Conquistas dos Jogos', 'Google Drive Cloud'];
      tabs.forEach((t, i) => { if (tabLabels[i]) t.textContent = tabLabels[i]; });
    }
    this.renderProfileOverviewUI?.();
  };

GameLinkerApp.prototype.closeProfilesModal = function() {
    const modal = document.getElementById('profiles-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('in-bigpicture');
    }
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) sidebarBtn.classList.remove('active');
  }

GameLinkerApp.prototype.updateProfileTopbarUI = function() {
    if (!this.profilesData) return;
    const active = this.profilesData.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData.profiles?.[0];
    if (!active) return;

    this.activeProfile = active;
    const rawAv = active.avatarUrl || active.avatar || '';
    const avSrc = (rawAv && (rawAv.startsWith('http') || rawAv.startsWith('data:image/') || rawAv.includes('/'))) ? rawAv : 'icons/icon.png';

    // 1. Topbar Profile Pill
    const nameEl = document.getElementById('topbar-profile-name');
    const levelEl = document.getElementById('topbar-profile-level');
    const avatarEl = document.getElementById('topbar-profile-avatar');
    if (nameEl) nameEl.textContent = active.name;
    if (levelEl) levelEl.textContent = `Nvl ${active.level || 1}`;
    if (avatarEl) avatarEl.src = avSrc;

    // 2. Sidebar Header Profile (No lugar do símbolo AZMEUS)
    const sideAvatar = document.getElementById('sidebar-profile-avatar-img');
    const sideName = document.getElementById('sidebar-profile-name');
    const sideLevel = document.getElementById('sidebar-profile-level');
    if (sideAvatar) sideAvatar.src = avSrc;
    if (sideName) sideName.textContent = active.name;
    if (sideLevel) sideLevel.textContent = `Nvl ${active.level || 1} • ${active.xp || 0} XP`;
  }

GameLinkerApp.prototype.refreshAuthUI = async function() {
    try {
      const [curRes, accountsRes] = await Promise.all([
        apiFetch('/api/auth/current'),
        apiFetch('/api/auth/accounts')
      ]);
      const curData = curRes.ok ? await curRes.json() : {};
      const user = curData.account || curData.user;
      this.activeAccount = user || null;
      if (curData.profile) {
        this.activeProfile = { ...curData.profile, email: user?.email || curData.profile.email };
      }

      if (user) {
        this.renderProfileOverviewUI();
      }

      if (accountsRes.ok) {
        const accData = await accountsRes.json();
        const listEl = document.getElementById('profiles-grid-list');
        if (listEl && accData.accounts) {
          const isEn = this.currentLang === 'en-US';
          let html = '';
          const activeUserId = user ? user.id : null;
          const googleAccounts = accData.accounts.filter(acc => acc.provider === 'google' || (acc.email && !acc.email.endsWith('@azmeus.local')));
          if (googleAccounts.length === 0) {
            html = isEn
              ? '<div style="font-size: 0.85rem; color: var(--text-muted); padding: 0.75rem; background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); border-radius: var(--radius-sm);">No Google account linked on this device yet. Click <strong>Sign in with Google</strong> above to start.</div>'
              : '<div style="font-size: 0.85rem; color: var(--text-muted); padding: 0.75rem; background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); border-radius: var(--radius-sm);">Nenhuma conta Google associada neste dispositivo. Clique em <strong>Entrar com Google</strong> acima para começar.</div>';
          }
          googleAccounts.forEach(acc => {
            const isActive = acc.id === activeUserId;
            const activeBadge = isActive ? (isEn ? '⭐ (Active Session)' : '⭐ (Sessão Ativa)') : '';
            const lvlWord = isEn ? 'Level' : 'Nível';
            const enterLabel = isEn ? 'Sign In' : 'Entrar';
            const activeLabel = isEn ? 'Active' : 'Ativa';
            const removeTitle = isEn ? 'Remove account from this device' : 'Remover conta deste dispositivo';
            html += `
              <div class="profile-select-card ${isActive ? 'active' : ''}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: rgba(255,255,255,0.03); border: 1px solid ${isActive ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.08)'}; border-radius: var(--radius-sm); margin-bottom: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                  <img src="${this.escapeHtml(acc.avatar || 'icons/icon.png')}" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover;" alt="" onerror="this.src='icons/icon.png'">
                  <div>
                    <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">${this.escapeHtml(acc.name || acc.username)} ${activeBadge}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(acc.email)} • ${lvlWord} ${acc.level || 1} • ${acc.xp || 0} XP</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  ${!isActive ? `<button type="button" class="btn btn-sm btn-secondary" data-acc-id="${this.escapeHtml(acc.id)}" onclick="app.switchAuthAccount(this.dataset.accId)">${enterLabel}</button>` : `<span style="color: var(--accent-cyan); font-size: 0.8rem; font-weight: 700;">${activeLabel}</span>`}
                  <button type="button" class="btn btn-sm btn-ghost" style="color: var(--accent-danger); border-color: rgba(239,68,68,0.35);" data-acc-id="${this.escapeHtml(acc.id)}" data-acc-name="${this.escapeHtml(acc.name || acc.username || acc.email)}" onclick="app.removeAuthAccount(this.dataset.accId, this.dataset.accName)" title="${removeTitle}">${azIcon('trash', 14)}</button>
                </div>
              </div>
            `;
          });
          listEl.innerHTML = html;
        }
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.switchAuthAccount = async function(userId) {
    try {
      const res = await apiFetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (data.success) {
        const displayName = data.account?.username || data.user?.name || data.profile?.name || '';
        this.showToast(`Conta alternada para "${displayName}"!`, 'success');
        await this.initProfilesEngine();
        await this.refreshAuthUI();
        await this.refreshCloudUI();
      } else {
        this.showToast(data.error || 'Erro ao alternar de conta', 'error');
      }
    } catch (e) {
      this.showToast('Erro ao alternar conta: ' + e.message, 'error');
    }
  }

GameLinkerApp.prototype.removeAuthAccount = async function(accId, accName) {
    if (!accId) return;
    const isEn = this.currentLang === 'en-US';
    const ok = await this.showConfirmModal?.({
      title: isEn ? 'Remove Account from Device' : 'Remover Conta do Dispositivo',
      message: isEn
        ? `Remove "${accName || accId}" from this device? Your files in Google Drive will not be deleted.`
        : `Remover a conta "${accName || accId}" deste dispositivo? Os ficheiros na sua Google Drive não serão apagados.`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
      cancelText: isEn ? 'Cancel' : 'Cancelar',
      danger: true,
      iconName: 'trash'
    });
    if (ok === false) return;
    try {
      const res = await apiFetch(`/api/auth/accounts/${encodeURIComponent(accId)}`, { method: 'DELETE' });
      const rawText = await res.text();
      let data = {};
      try { data = JSON.parse(rawText); } catch {}
      if (res.ok && data.success) {
        this.showToast(isEn ? `Account "${accName || accId}" removed from this device.` : `Conta "${accName || accId}" removida deste dispositivo.`, 'info');
        await this.initProfilesEngine();
        await this.refreshAuthUI();
        await this.refreshCloudUI();
      } else {
        this.showToast(data.error || (res.status === 404 ? (isEn ? 'Restart AZMEUS server to enable account removal.' : 'Reinicie o servidor AZMEUS para aplicar a rota de remoção.') : `Error (HTTP ${res.status}).`), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'Error removing account: ' : 'Erro ao remover conta: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.refreshCloudUI = async function() {
    try {
      const [statusRes, accRes] = await Promise.all([
        apiFetch('/api/saves/cloud/status'),
        apiFetch('/api/cloud/accounts')
      ]);
      const statusData = statusRes.ok ? await statusRes.json() : {};
      const accData = accRes.ok ? await accRes.json() : {};
      if (statusData.savesRoot) this.lastCloudSavesRoot = statusData.savesRoot;

      const accounts = Array.isArray(accData.accounts) ? accData.accounts : [];
      this.cloudAccountsCache = accounts;
      this.cloudSettingsCache = accData.settings || {};

      const statusBadge = document.getElementById('cloud-connection-status');
      const statCloud = document.getElementById('stat-cloud-status');
      const countEl = document.getElementById('cloud-accounts-count');
      const listEl = document.getElementById('cloud-accounts-list');
      const queuePill = document.getElementById('cloud-pending-queue-pill');

      if (countEl) countEl.textContent = accounts.length;
      if (queuePill) {
        const qCount = accData.pendingQueueCount || 0;
        queuePill.classList.toggle('hidden', qCount === 0);
        if (qCount > 0) {
          queuePill.innerHTML = `${qCount} pendente(s) offline <button type="button" id="btn-cloud-flush-queue-dyn" class="btn btn-xs btn-secondary">Reenviar</button>`;
          const dynBtn = document.getElementById('btn-cloud-flush-queue-dyn');
          if (dynBtn) {
            dynBtn.onclick = async () => {
              const r = await apiFetch('/api/cloud/queue/flush', { method: 'POST' });
              const d = await r.json();
              if (d.success) {
                this.showToast(`Fila sincronizada: ${d.flushed} enviado(s), ${d.remaining} pendente(s).`, 'info');
                this.refreshCloudUI();
              }
            };
          }
        }
      }

      if (accData.redirectUri) {
        const redirEl = document.getElementById('cloud-oauth-redirect-uri');
        if (redirEl) redirEl.textContent = accData.redirectUri;
      }

      // Sync preferences checkboxes/inputs
      const s = accData.settings || {};
      const autoExitEl = document.getElementById('cfg-cloud-auto-exit');
      const exclTempEl = document.getElementById('cfg-cloud-exclude-temp');
      const maxSnapsEl = document.getElementById('cfg-cloud-max-snapshots');
      const maxMbEl = document.getElementById('cfg-cloud-max-mb');
      if (autoExitEl) autoExitEl.checked = s.autoSyncOnExit !== false;
      if (exclTempEl) exclTempEl.checked = s.excludeTempFiles !== false;
      if (maxSnapsEl && s.maxSnapshotsPerGame) maxSnapsEl.value = s.maxSnapshotsPerGame;
      if (maxMbEl && s.maxSaveSizeMB) maxMbEl.value = s.maxSaveSizeMB;

      if (accounts.length > 0) {
        if (statusBadge) {
          statusBadge.textContent = `${accounts.length} Conta(s) Conectada(s)`;
          statusBadge.style.background = 'rgba(34, 197, 94, 0.15)';
          statusBadge.style.color = '#4ade80';
          statusBadge.style.borderColor = 'rgba(34, 197, 94, 0.3)';
        }
        const defAcc = accounts.find(a => a.isDefault) || accounts[0];
        if (statCloud) {
          statCloud.textContent = `${defAcc.email || defAcc.label} (${accounts.length})`;
          statCloud.style.color = '#4ade80';
        }
      } else {
        if (statusBadge) {
          statusBadge.textContent = 'Nenhuma Conta Conectada';
          statusBadge.style.background = 'rgba(255, 255, 255, 0.05)';
          statusBadge.style.color = 'var(--text-muted)';
          statusBadge.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        }
        if (statCloud) {
          statCloud.textContent = 'Local (Offline)';
          statCloud.style.color = 'var(--text-muted)';
        }
      }

      if (listEl) {
        if (accounts.length === 0) {
          listEl.innerHTML = `<div style="padding: 1rem; border: 1px dashed var(--border-medium); border-radius: var(--radius-md); color: var(--text-muted); font-size: 0.84rem; text-align: center;">Nenhuma conta Google Drive ou pasta cloud adicionada ainda. Clique em <strong>+ Conectar Conta Google Drive (OAuth)</strong> ou <strong>+ Adicionar Pasta Cloud Local</strong>.</div>`;
        } else {
          listEl.innerHTML = accounts.map(acc => {
            const isOAuth = acc.provider === 'gdrive_oauth';
            const provLabel = isOAuth ? 'Google Drive OAuth' : 'Pasta Cloud Local';
            const used = typeof acc.quotaUsed === 'number' ? this.formatBytes(acc.quotaUsed) : null;
            const total = typeof acc.quotaTotal === 'number' ? this.formatBytes(acc.quotaTotal) : null;
            const pct = (acc.quotaUsed && acc.quotaTotal) ? Math.min(100, Math.round((acc.quotaUsed / acc.quotaTotal) * 100)) : 0;
            const quotaLine = (used && total) ? `${used} / ${total} (${pct}%)` : (used ? `${used} em snapshots` : 'Pronto para sincronização');
            const syncTime = acc.lastSyncAt ? `Último sync: ${this.formatDate(acc.lastSyncAt)}` : 'Nunca sincronizado';
            const errNote = acc.status === 'reauth_required' ? `<span style="color:#f87171;font-weight:700;">Sessão expirada — reconecte</span>` : '';
            return `
              <div class="cloud-account-card ${acc.isDefault ? 'is-default' : ''}">
                <div class="cloud-account-left">
                  <img class="cloud-account-avatar" src="${this.escapeHtml(acc.avatar || 'icons/icon.png')}" alt="" onerror="this.src='icons/icon.png'">
                  <div class="cloud-account-info">
                    <div class="cloud-account-title-row">
                      <span class="cloud-account-name">${this.escapeHtml(acc.label || acc.name)}</span>
                      <span class="cloud-provider-pill">${provLabel}</span>
                      ${acc.isDefault ? '<span class="cloud-default-pill">Padrão</span>' : ''}
                    </div>
                    <div class="cloud-account-sub">${this.escapeHtml(acc.email || '')} • ${this.escapeHtml(acc.syncFolder || '')}</div>
                    <div class="cloud-account-sub">${quotaLine} • ${syncTime} ${errNote}</div>
                    ${acc.quotaTotal ? `<div class="cloud-quota-bar"><div class="cloud-quota-fill" style="width:${pct}%"></div></div>` : ''}
                  </div>
                </div>
                <div class="cloud-account-actions">
                  ${!acc.isDefault ? `<button type="button" class="btn btn-xs btn-secondary" data-cloud-action="default" data-acc-id="${this.escapeHtml(acc.id)}">Definir Padrão</button>` : ''}
                  <button type="button" class="btn btn-xs btn-primary" data-cloud-action="sync" data-acc-id="${this.escapeHtml(acc.id)}">${azIcon('cloud', 12)} Sincronizar</button>
                  <button type="button" class="btn btn-xs btn-secondary" data-cloud-action="refresh" data-acc-id="${this.escapeHtml(acc.id)}">${azIcon('refresh', 12)} Testar</button>
                  <button type="button" class="btn btn-xs btn-ghost" style="color:#ef4444;border:1px solid rgba(239,68,68,0.3);" data-cloud-action="disconnect" data-acc-id="${this.escapeHtml(acc.id)}">Desconectar</button>
                </div>
              </div>
            `;
          }).join('');

          listEl.querySelectorAll('[data-cloud-action]').forEach(btn => {
            btn.onclick = async () => {
              const action = btn.dataset.cloudAction;
              const accId = btn.dataset.accId;
              if (action === 'default') {
                const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}/default`, { method: 'POST' });
                if (r.ok) {
                  this.showToast('Conta padrão atualizada!', 'success');
                  await this.refreshCloudUI();
                }
              } else if (action === 'refresh') {
                btn.disabled = true;
                try {
                  const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}/refresh`, { method: 'POST' });
                  const d = await r.json();
                  this.showToast(d.success ? 'Ligação verificada com sucesso!' : (d.error || 'Falha ao testar conta.'), d.success ? 'success' : 'error');
                  await this.refreshCloudUI();
                } finally { btn.disabled = false; }
              } else if (action === 'sync') {
                btn.disabled = true;
                btn.textContent = '...';
                const progBox = document.getElementById('cloud-sync-progress-box');
                const progText = document.getElementById('cloud-sync-progress-text');
                if (progBox) progBox.classList.remove('hidden');
                if (progText) progText.textContent = 'A ligar ao Google Drive e a verificar saves em Azmeus/Saves/...';
                try {
                  const r = await apiFetch('/api/saves/cloud/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: 'all', accountId: accId }),
                    timeoutMs: 60000
                  });
                  const d = await r.json();
                  if (progText) progText.textContent = d.success ? (d.message || 'Sincronização concluída!') : (d.error || 'Erro ao sincronizar.');
                  this.showToast(d.success ? (d.message || 'Sincronizado!') : (d.error || 'Erro ao sincronizar.'), d.success ? 'success' : 'error');
                  await this.refreshCloudUI();
                } finally {
                  btn.disabled = false;
                  btn.innerHTML = `${azIcon('cloud', 12)} Sincronizar`;
                  setTimeout(() => { if (progBox) progBox.classList.add('hidden'); }, 1500);
                }
              } else if (action === 'disconnect') {
                const ok = await this.showConfirmModal({
                  title: 'Desconectar Conta Cloud',
                  message: 'Deseja desconectar esta conta do AZMEUS? Os saves já guardados no Google Drive não serão apagados.',
                  confirmText: 'Sim, desconectar',
                  cancelText: 'Cancelar',
                  iconName: 'shield',
                  danger: true
                });
                if (!ok) return;
                const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}`, { method: 'DELETE' });
                const d = await r.json();
                if (d.success) {
                  this.showToast('Conta desconectada com sucesso.', 'info');
                  await this.refreshCloudUI();
                }
              }
            };
          });
        }
      }

      this.populateGameCloudAccountSelector?.();
    } catch (e) {}
  }

GameLinkerApp.prototype.populateGameCloudAccountSelector = function(selectedAccountId = null) {
    const sel = document.getElementById('select-game-cloud-account');
    if (!sel) return;
    const accounts = this.cloudAccountsCache || [];
    const current = selectedAccountId !== null ? (selectedAccountId || 'default') : (sel.value || 'default');
    let opts = `<option value="default">Usar Conta Padrão${accounts.find(a => a.isDefault) ? ` (${this.escapeHtml(accounts.find(a => a.isDefault).email || accounts.find(a => a.isDefault).label)})` : ''}</option>`;
    accounts.forEach(acc => {
      opts += `<option value="${this.escapeHtml(acc.id)}">${this.escapeHtml(acc.label || acc.name)} — ${this.escapeHtml(acc.email || '')}</option>`;
    });
    sel.innerHTML = opts;
    sel.value = accounts.some(a => a.id === current) ? current : 'default';
  }

GameLinkerApp.prototype.renderAchievementsList = async function(options = {}) {
    const gridEl = document.getElementById('achievements-catalog-grid');
    const summaryBadge = document.getElementById('game-ach-summary-badge');
    const gamesCountBadge = document.getElementById('game-ach-games-count-badge');
    const statEl = document.getElementById('stat-achievements');
    const gamesBar = document.getElementById('profile-ach-games-bar');
    const filterPills = document.getElementById('profile-ach-filter-pills');
    const searchInput = document.getElementById('profile-ach-search');
    const scanBtn = document.getElementById('btn-scan-local-achievements');
    if (!gridEl) return;

    // Ligar botão de varredura se ainda não estiver ligado
    if (scanBtn && !scanBtn.dataset.bound) {
      scanBtn.dataset.bound = 'true';
      scanBtn.onclick = async () => {
        const origText = scanBtn.innerHTML;
        scanBtn.disabled = true;
        scanBtn.innerHTML = `${azIcon('refresh', 13)} A verificar emuladores...`;
        try {
          const res = await apiFetch('/api/game-achievements/scan', { method: 'POST' });
          const scanData = await res.json();
          if (scanData.success) {
            if (scanData.newlyUnlocked && scanData.newlyUnlocked.length > 0) {
              this.playAchievementChime();
              this.showToast(`${scanData.newlyUnlocked.length} Nova(s) Conquista(s) Detectada(s)! (+${scanData.totalXpGained} XP)`, 'success');
            } else {
              this.showToast(`Sincronizado: ${scanData.totalUnlocked} conquistas encontradas nos emuladores locais.`, 'info');
            }
            await this.renderAchievementsList({ refresh: true });
            this.updateProfileTopbarUI();
          }
        } catch (e) {
          this.showToast('Erro ao verificar conquistas locais.', 'error');
        } finally {
          scanBtn.disabled = false;
          scanBtn.innerHTML = origText;
        }
      };
    }

    try {
      const qs = options.refresh ? '?refresh=true' : (options.fast ? '?fast=1' : '');
      const res = await apiFetch(`/api/game-achievements/summary${qs}`);
      if (!res.ok) return;
      const data = await res.json();
      
      this.profileGamesList = data.games || [];
      this._achSummaryByTitle = new Map();
      for (const g of this.profileGamesList) {
        if (!g?.title) continue;
        const cleanKey = this.cleanGameTitle ? this.cleanGameTitle(g.title).toLowerCase().trim() : g.title.toLowerCase().trim();
        if (cleanKey) this._achSummaryByTitle.set(cleanKey, g);
      }
      this.profileAllAchievements = data.achievements || [];
      if (Array.isArray(data.detectedEmulators)) this.profileDetectedEmulators = data.detectedEmulators;
      this.profileSelectedGameAppId = this.profileSelectedGameAppId || 'all';
      this.profileAchievementsQuery = '';

      const totalUnlocked = data.totalUnlocked || 0;
      this._cachedAchievementsTotal = totalUnlocked;
      const totalPoints = data.totalPoints || 0;
      const gamesCount = data.gamesCount || (data.games ? data.games.length : 0);

      if (summaryBadge) summaryBadge.textContent = `${totalUnlocked} Desbloqueadas (${totalPoints} XP)`;
      if (gamesCountBadge) gamesCountBadge.textContent = `${gamesCount} Jogo(s) Rastreado(s)`;
      if (statEl) statEl.textContent = `${totalUnlocked} Conquistas`;

      this.renderProfileWeeklyAnalytics(data);

      // Renderizar barra de jogos
      if (gamesBar) {
        let barHtml = `
          <button type="button" class="profile-ach-game-pill ${this.profileSelectedGameAppId === 'all' ? 'active' : ''}" data-appid="all">
            <span>All Games</span>
            <span class="profile-ach-game-pill-count">${totalUnlocked}</span>
          </button>
        `;

        this.profileGamesList.forEach(g => {
          const isAct = this.profileSelectedGameAppId === String(g.appId);
          barHtml += `
            <button type="button" class="profile-ach-game-pill ${isAct ? 'active' : ''}" data-appid="${this.escapeHtml(String(g.appId))}">
              <span>${azIcon('gamepad', 12)} ${this.escapeHtml(g.title)}</span>
              <span class="profile-ach-game-pill-count">${g.unlockedCount} / ${g.totalCount}</span>
            </button>
          `;
        });

        gamesBar.innerHTML = barHtml;

        gamesBar.querySelectorAll('.profile-ach-game-pill').forEach(btn => {
          btn.onclick = () => {
            gamesBar.querySelectorAll('.profile-ach-game-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.profileSelectedGameAppId = btn.dataset.appid;
            this.renderProfileFilteredAchievements();
          };
        });
      }

      // Configurar filtros de estado (Todas / Desbloqueadas / Bloqueadas)
      this.profileAchStatusFilter = this.profileAchStatusFilter || 'all';
      if (filterPills) {
        const isEn = this.currentLang === 'en-US';
        filterPills.innerHTML = `
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'all' ? 'active' : ''}" data-status="all">${isEn ? 'All' : 'Todas'}</button>
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'unlocked' ? 'active' : ''}" data-status="unlocked">${isEn ? 'Unlocked' : 'Desbloqueadas'}</button>
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'locked' ? 'active' : ''}" data-status="locked">${isEn ? 'Locked' : 'Bloqueadas'}</button>
        `;
        filterPills.querySelectorAll('.game-ach-filter-pill').forEach(btn => {
          btn.onclick = () => {
            filterPills.querySelectorAll('.game-ach-filter-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.profileAchStatusFilter = btn.dataset.status || 'all';
            this.renderProfileFilteredAchievements();
          };
        });
      }

      // Configurar pesquisa & Reveal Secret
      const revealChk = document.getElementById('chk-profile-reveal-secret');
      if (revealChk) {
        revealChk.checked = !!this.profileRevealSecret;
        revealChk.onchange = () => {
          this.profileRevealSecret = !!revealChk.checked;
          this.renderProfileFilteredAchievements();
        };
      }
      if (searchInput) {
        searchInput.value = '';
        searchInput.oninput = (e) => {
          this.profileAchievementsQuery = e.target.value.toLowerCase().trim();
          this.renderProfileFilteredAchievements();
        };
      }

      this.renderProfileFilteredAchievements();
    } catch (e) {
      gridEl.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">Não foi possível carregar o histórico de conquistas.</div>';
    }
  };

GameLinkerApp.prototype.renderProfileWeeklyAnalytics = function(achData) {
    const isEn = this.currentLang === 'en-US';
    // 1. Weekly Playtime Bars (MON..SUN from library last_played_at or playtime totals)
    const barsEl = document.getElementById('profile-weekly-bars');
    const titleEl = document.getElementById('weekly-playtime-title');
    const avgEl = document.getElementById('weekly-playtime-avg');
    if (barsEl) {
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const buckets = [0, 0, 0, 0, 0, 0, 0];
      const nowMs = Date.now();
      const weekMs = 7 * 86400 * 1000;
      (this.library || []).forEach(item => {
        const secs = Number(item.total_play_time_seconds) || 0;
        if (secs <= 0) return;
        const dt = item.last_played_at ? new Date(item.last_played_at).getTime() : 0;
        const dIdx = dt ? ((new Date(dt).getDay() + 6) % 7) : 5;
        if (dt && nowMs - dt <= weekMs * 4) {
          buckets[dIdx] += secs / 3600;
        } else {
          buckets[dIdx] += (secs / 3600) * 0.15;
        }
      });
      const totalHrs = buckets.reduce((a, b) => a + b, 0);
      const maxVal = Math.max(0.5, ...buckets);
      const avgHrs = totalHrs / 7;
      if (titleEl) titleEl.textContent = `${isEn ? 'WEEKLY PLAYTIME' : 'TEMPO SEMANAL'} (${totalHrs.toFixed(1)} HRS)`;
      if (avgEl) avgEl.textContent = `AVG ${avgHrs.toFixed(1)}h / ${isEn ? 'DAY' : 'DIA'}`;
      let peakIdx = 0;
      buckets.forEach((v, i) => { if (v > buckets[peakIdx]) peakIdx = i; });
      barsEl.innerHTML = days.map((lbl, idx) => {
        const hPct = totalHrs > 0 ? Math.max(8, Math.round((buckets[idx] / maxVal) * 100)) : 8;
        const isPeak = totalHrs > 0 && idx === peakIdx;
        return `
          <div class="weekly-bar-col" title="${lbl}: ${buckets[idx].toFixed(1)}h">
            <div class="weekly-bar-track">
              <div class="weekly-bar-fill ${isPeak ? 'peak' : ''}" style="height: ${hPct}%;"></div>
            </div>
            <span class="weekly-bar-day">${lbl}</span>
          </div>
        `;
      }).join('');
    }

    // 2. Completion Milestones
    const ratioEl = document.getElementById('milestones-ratio');
    const subEl = document.getElementById('milestones-sub');
    const fillEl = document.getElementById('milestones-fill');
    const xpEl = document.getElementById('milestones-xp-badge');
    const games = achData?.games || this.profileGamesList || [];
    const unlocked = achData?.totalUnlocked || 0;
    const total = games.reduce((s, g) => s + (Number(g.totalCount) || 0), 0) || (this.profileAllAchievements?.length || 0);
    const points = achData?.totalPoints || 0;
    const pct = total > 0 ? Math.min(100, (unlocked / total) * 100) : 0;
    if (ratioEl) ratioEl.textContent = `${unlocked} / ${total}`;
    if (subEl) subEl.textContent = `${pct.toFixed(1)}% ${isEn ? 'Global Completion' : 'Conclusão Global'}`;
    if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
    if (xpEl) xpEl.textContent = `${points.toLocaleString()} XP`;
  };

  GameLinkerApp.prototype.renderProfileFilteredAchievements = function() {
    const gridEl = document.getElementById('achievements-catalog-grid');
    if (!gridEl) return;

    const selectedAppId = this.profileSelectedGameAppId || 'all';
    const statusFilter = this.profileAchStatusFilter || 'all';
    const query = this.profileAchievementsQuery || '';

    let list = [];
    if (selectedAppId === 'all') {
      list = this.profileAllAchievements || [];
    } else {
      const selectedGame = (this.profileGamesList || []).find(g => String(g.appId) === selectedAppId);
      list = selectedGame ? selectedGame.achievements : [];
    }

    if (statusFilter === 'unlocked') {
      list = list.filter(a => !!a.unlocked);
    } else if (statusFilter === 'locked') {
      list = list.filter(a => !a.unlocked);
    }

    if (query) {
      list = list.filter(a => {
        const titleMatch = (a.displayName || a.title || '').toLowerCase().includes(query);
        const descMatch = (a.description || '').toLowerCase().includes(query);
        const gameMatch = (a.gameTitle || '').toLowerCase().includes(query);
        return titleMatch || descMatch || gameMatch;
      });
    }

    if (list.length === 0) {
      gridEl.innerHTML = '<div style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.85rem; padding: 2rem; text-align: center;">Nenhuma conquista encontrada para o filtro selecionado.</div>';
      return;
    }

    let html = '';
    list.forEach(a => {
      const isUnlocked = !!a.unlocked;
      const rarityClass = a.rarity ? `rarity-${a.rarity}` : 'rarity-comum';
      const rarityLabel = typeof a.globalUnlockPercentage === 'number'
        ? `${a.globalUnlockPercentage}% DOS JOGADORES`
        : (a.rarity ? a.rarity.toUpperCase() : 'COMUM');

      const iconSrc = isUnlocked ? a.icon : (a.icongray || a.icon);
      const hasValidImg = typeof iconSrc === 'string' && /^(https?:\/\/|data:|\/)/i.test(iconSrc.trim());
      const sourceTag = a.source ? `<span class="game-achievement-source-pill">${this.escapeHtml(a.source)}</span>` : '';
      const dateStr = a.unlockDate ? `${this.escapeHtml(a.unlockDate)}` : (isUnlocked ? 'Unlocked' : 'Locked');
      const isHiddenMasked = !isUnlocked && !this.profileRevealSecret && (a.hidden === 1 || a.hidden === true);
      const achTitle = isHiddenMasked ? 'Hidden Achievement' : this.escapeHtml(a.displayName || a.title || 'Conquista');
      const achDesc = isHiddenMasked ? 'Enable Reveal Secret to view details.' : this.escapeHtml(a.description || '');

      html += `
        <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
          <div class="achievement-icon-wrap">
            ${hasValidImg ? `<img class="achievement-icon-img" src="${this.escapeHtml(iconSrc)}" alt="${this.escapeHtml(a.displayName || 'Conquista')}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
            <div class="achievement-icon" style="display:${hasValidImg ? 'none' : 'flex'};">${isUnlocked ? azIcon('trophy', 20) : azIcon('lock', 18)}</div>
          </div>
          <div class="achievement-meta">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
              <span class="achievement-game-tag" style="font-size: 0.68rem; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;">${this.escapeHtml(a.gameTitle || 'Jogo')}</span>
              <span class="game-achievement-rarity ${rarityClass}">${rarityLabel}</span>
            </div>
            <div class="achievement-title" style="margin-top: 2px;">${achTitle}</div>
            <div class="achievement-desc">${achDesc}</div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px;">
              <span class="achievement-xp">+${a.xp || a.points || 50} XP</span>
              <div style="display: flex; align-items: center; gap: 0.4rem;">
                ${sourceTag}
                <span class="game-achievement-status ${isUnlocked ? 'unlocked' : 'locked'}">${dateStr}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    gridEl.innerHTML = html;
  };

GameLinkerApp.prototype.playAchievementChime = function() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const now = ctx.currentTime;
      // Nota 1: C6 (1046.50 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1046.5, now);
      gain1.gain.setValueAtTime(0.15, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);

      // Nota 2: E6 (1318.51 Hz) - Efeito melódico de vitória
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1318.51, now + 0.12);
      gain2.gain.setValueAtTime(0.2, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.45);
    } catch (e) {}
  }

GameLinkerApp.prototype.triggerAchievement = async function(achievementId) {
    try {
      const res = await apiFetch('/api/achievements/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievementId })
      });
      const data = await res.json();
      if (data.success && (data.newlyUnlocked || data.unlocked)) {
        this.playAchievementChime();
        this.showToast(`Conquista Desbloqueada: ${data.achievement.title}! (+${data.achievement.xp} XP)`, 'success');
        this.renderAchievementsList();
        this.updateProfileTopbarUI();
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.refreshSavesList = async function(gameId) {
    const container = document.getElementById('saves-snapshots-container');
    if (!container) return;
    let latestSnapshot = null;

    if (!this.cloudAccountsCache) {
      try {
        const accRes = await apiFetch('/api/cloud/accounts');
        if (accRes.ok) {
          const accData = await accRes.json();
          this.cloudAccountsCache = accData.accounts || [];
          this.cloudSettingsCache = accData.settings || {};
        }
      } catch {}
    }

    const isStillActiveGame = () => {
      if (!this.activeModalGame) return false;
      const instId = this.getGameInLibrary ? this.getGameInLibrary(this.activeModalGame)?.id : null;
      return String(this.activeModalGame.id) === String(gameId) || (instId && String(instId) === String(gameId));
    };

    try {
      const res = await apiFetch(`/api/saves/list?id=${encodeURIComponent(gameId)}`);
      if (!isStillActiveGame()) return;
      if (res.ok) {
        const data = await res.json();
        const snapshots = data.snapshots || [];
        latestSnapshot = snapshots[0] || null;
        this.populateGameCloudAccountSelector?.(data.assignedAccountId || 'default');

        if (snapshots.length === 0) {
          container.innerHTML = '<span style="font-size: 0.74rem; color: var(--text-muted);">Nenhum snapshot de save guardado ainda.</span>';
        } else {
          let html = '';
          snapshots.forEach(s => {
            const dt = s.created_at || (s.time ? new Date(s.time).toISOString() : '');
            const sz = typeof s.size === 'number' ? this.formatBytes(s.size) : (s.size || 'ZIP');
            const shaShort = s.sha256 ? `<span class="snapshot-sha-pill" title="SHA-256: ${this.escapeHtml(s.sha256)}">${this.escapeHtml(s.sha256.slice(0, 7))}</span>` : '';
            html += `
              <div class="snapshot-item">
                <div class="snapshot-item-meta">
                  <span>${s.pinned ? azIcon('star', 12) : azIcon('save', 12)} ${this.escapeHtml(s.file || 'Snapshot')} • ${dt ? this.formatDate(dt) : ''}</span>
                  ${shaShort}
                </div>
                <div class="snapshot-item-actions">
                  <span style="font-family: var(--font-mono); color: var(--accent-cyan); font-size: 0.7rem;">${sz}</span>
                  <button type="button" class="btn btn-xs btn-secondary" data-restore-file="${this.escapeHtml(s.file)}" title="Restaurar este snapshot">${azIcon('refresh', 11)}</button>
                  <button type="button" class="snapshot-pin-btn ${s.pinned ? 'pinned' : ''}" data-pin-file="${this.escapeHtml(s.file)}" data-pinned="${s.pinned ? '1' : '0'}" title="${s.pinned ? 'Desafixar' : 'Fixar marco (protegido da rotação)'}">${azIcon('star', 12)}</button>
                </div>
              </div>
            `;
          });
          container.innerHTML = html;
          container.querySelectorAll('[data-pin-file]').forEach(btn => {
            btn.onclick = async () => {
              const pinned = btn.dataset.pinned !== '1';
              await apiFetch('/api/saves/pin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: gameId, backupFile: btn.dataset.pinFile, pinned })
              });
              this.refreshSavesList(gameId);
            };
          });
        }
      }
    } catch (e) {}

    // Também carregar ficheiros reais guardados no Google Drive (Azmeus/Saves/<Jogo>/)
    try {
      const chosenAcc = document.getElementById('select-game-cloud-account')?.value || '';
      const gameTitle = this.activeModalGame?.title || gameId;
      const cfRes = await apiFetch(`/api/saves/cloud/files?id=${encodeURIComponent(gameId)}&title=${encodeURIComponent(gameTitle)}${chosenAcc && chosenAcc !== 'default' ? `&accountId=${encodeURIComponent(chosenAcc)}` : ''}`);
      if (!isStillActiveGame()) return;
      if (cfRes.ok) {
        const cfData = await cfRes.json();
        const cloudContainer = document.getElementById('modal-saves-list') || document.getElementById('saves-snapshots-container');
        if (cloudContainer && cfData.success && cfData.connected) {
          cloudContainer.querySelectorAll('.cloud-saves-files-block').forEach(el => el.remove());
          const files = Array.isArray(cfData.files) ? cfData.files : [];
          const cleanTitle = this.activeModalGame?.title || gameId;
          let cloudHtml = `
            <div class="cloud-saves-files-block" style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px dashed rgba(255,255,255,0.12);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.55rem; flex-wrap:wrap;">
                <span style="font-size:0.78rem; font-weight:700; color:var(--accent-cyan); display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('cloud', 13)} Saves no Google Drive (${this.escapeHtml(cleanTitle)})</span>
                ${files.length > 0 ? `<button type="button" class="btn btn-xs btn-outline-cyan" id="btn-restore-from-cloud-files">${azIcon('download', 12)} Restaurar da Nuvem</button>` : ''}
              </div>
          `;
          if (files.length === 0) {
            cloudHtml += `<div style="font-size:0.76rem; color:var(--text-muted);">Ainda sem saves sincronizados na nuvem para este jogo.</div>`;
          } else {
            // Agrupar por slot/pasta amigável (ex: Save 1, Save 2...)
            const groupsMap = new Map();
            files.forEach(f => {
              const rel = String(f.relPath || f.name || '');
              const parts = rel.split('/').filter(Boolean);
              const slotMatch = rel.match(/slot[_-]?0*(\d+)/i);
              let groupKey = 'root';
              let friendlyLabel = `${cleanTitle} — Save 1`;
              if (slotMatch) {
                const slotNum = Number(slotMatch[1]);
                groupKey = `slot_${slotNum}`;
                friendlyLabel = `${cleanTitle} — Save ${slotNum === 0 ? 1 : slotNum}`;
              } else if (parts.length > 1) {
                const parent = parts[parts.length - 2];
                const isHexId = /^[0-9a-f]{16,}$/i.test(parent);
                groupKey = parent;
                friendlyLabel = isHexId ? `${cleanTitle} — Save Principal` : `${cleanTitle} — ${parent}`;
              }
              if (!groupsMap.has(groupKey)) {
                groupsMap.set(groupKey, { label: friendlyLabel, items: [], totalSize: 0, latestMs: 0 });
              }
              const g = groupsMap.get(groupKey);
              g.items.push(f);
              g.totalSize += Number(f.size) || 0;
              const t = f.modifiedTime ? new Date(f.modifiedTime).getTime() : 0;
              if (t > g.latestMs) g.latestMs = t;
            });

            const fmtDateTime = (msOrIso) => {
              if (!msOrIso) return '';
              try {
                return new Date(msOrIso).toLocaleString(this.currentLang === 'en-US' ? 'en-US' : 'pt-PT', {
                  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                });
              } catch { return this.formatDate(msOrIso); }
            };
            const groups = Array.from(groupsMap.values()).sort((a, b) => b.latestMs - a.latestMs);
            groups.forEach((g, idx) => {
              const sz = g.totalSize > 1024 * 1024 ? `${(g.totalSize / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round(g.totalSize / 1024))} KB`;
              const dt = g.latestMs ? fmtDateTime(g.latestMs) : '';
              cloudHtml += `
                <details style="margin-bottom:0.45rem; background:rgba(255,255,255,0.025); border:1px solid var(--border-subtle); border-radius:8px; padding:0.45rem 0.65rem;">
                  <summary style="cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:0.5rem; list-style:none;">
                    <span style="font-size:0.8rem; font-weight:600; color:var(--text-primary); display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('save', 13)} ${this.escapeHtml(g.label || `Save ${idx + 1}`)}</span>
                    <span style="font-size:0.72rem; color:var(--text-muted);">${dt ? `${this.currentLang === 'en-US' ? 'Updated' : 'Atualizado'} ${dt} • ` : ''}${g.items.length} ${this.currentLang === 'en-US' ? 'file(s)' : 'ficheiro(s)'} • <strong style="color:var(--accent-cyan);">${sz}</strong></span>
                  </summary>
                  <div style="margin-top:0.5rem; padding-top:0.45rem; border-top:1px solid rgba(255,255,255,0.06); display:flex; flex-direction:column; gap:0.3rem;">
                    ${g.items.map(f => {
                      const fsz = f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round((f.size || 0) / 1024))} KB`;
                      const fdt = f.modifiedTime ? fmtDateTime(f.modifiedTime) : '';
                      return `<div style="display:flex; justify-content:space-between; font-size:0.74rem; color:var(--text-secondary);"><span>${this.escapeHtml(f.name || f.relPath)}${fdt ? ` • ${fdt}` : ''}</span><span style="font-family:var(--font-mono); color:var(--accent-cyan);">${fsz}</span></div>`;
                    }).join('')}
                  </div>
                </details>
              `;
            });
          }
          cloudHtml += `</div>`;
          cloudContainer.insertAdjacentHTML('beforeend', cloudHtml);
        }
      }
    } catch {}

    const accSel = document.getElementById('select-game-cloud-account');
    if (accSel) {
      accSel.onchange = async () => {
        try {
          await apiFetch('/api/cloud/game-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId, accountId: accSel.value })
          });
          this.showToast('Conta Google Drive deste jogo atualizada!', 'success');
        } catch {}
      };
    }

    const resolveSavePath = async (forcePick = false) => {
      if (!forcePick && this.activeModalSavePath) return this.activeModalSavePath;
      const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select game save folder' : 'Selecione a pasta de saves do jogo');
      if (picked) {
        this.activeModalSavePath = picked;
        const pathEl = document.getElementById('saves-detected-path');
        if (pathEl) pathEl.textContent = picked;
        const tagEl = document.getElementById('saves-status-tag');
        if (tagEl) {
          tagEl.textContent = 'Pasta Configurada';
          tagEl.style.background = 'rgba(34, 197, 94, 0.15)';
          tagEl.style.color = '#4ade80';
        }
        await apiFetch('/api/cloud/game-account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId, savePath: picked, title: this.activeModalGame?.title || gameId })
        }).catch(() => {});
      }
      return picked;
    };

    const changePathBtn = document.getElementById('btn-change-save-path');
    if (changePathBtn) {
      changePathBtn.onclick = () => resolveSavePath(true);
    }

    const backupBtn = document.getElementById('btn-create-save-snapshot');
    if (backupBtn) {
      backupBtn.onclick = async () => {
        if (this.runningSessions && this.runningSessions.has(gameId)) {
          this.showToast('Encerre o jogo antes de criar um snapshot para evitar corrupção do save.', 'warning');
          return;
        }
        const savePath = await resolveSavePath(false);
        if (!savePath) {
          this.showToast('Selecione a pasta de saves para criar o snapshot.', 'warning');
          return;
        }
        this.showToast('A criar snapshot de save...', 'info');
        try {
          const res = await apiFetch('/api/saves/backup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: gameId, title: this.activeModalGame?.title || gameId, savePath })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast('Snapshot de save criado com sucesso!', 'success');
            if (data.sizeWarning) this.showToast(data.sizeWarning, 'warning');
            this.refreshSavesList(gameId);
          } else {
            this.showToast(data.error || 'Falha ao criar snapshot.', 'error');
          }
        } catch (err) {
          this.showToast(`Erro ao criar snapshot: ${err.message}`, 'error');
        }
      };
    }

    const syncCloudBtn = document.getElementById('btn-sync-save-cloud');
    let performSyncFn = null;
    if (syncCloudBtn) {
      const performSync = async (resolution = 'auto') => {
        const orig = syncCloudBtn.innerHTML;
        const progBox = document.getElementById('modal-cloud-sync-progress');
        const progText = document.getElementById('modal-cloud-sync-progress-text');
        if (progBox) progBox.classList.remove('hidden');
        if (progText) progText.textContent = `A sincronizar "${this.activeModalGame?.title || gameId}" com o Google Drive...`;
        syncCloudBtn.disabled = true;
        syncCloudBtn.innerHTML = `${azIcon('refresh', 13)} A sincronizar...`;
        try {
          const chosenAcc = document.getElementById('select-game-cloud-account')?.value;
          const payload = {
            id: gameId,
            title: this.activeModalGame?.title || gameId,
            savePath: this.activeModalSavePath || '',
            resolution
          };
          if (chosenAcc && chosenAcc !== 'default') payload.accountId = chosenAcc;
          const res = await apiFetch('/api/saves/cloud/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            timeoutMs: 60000
          });
          const data = await res.json();
          if (res.status === 409 && data.conflict) {
            const useCloud = await this.showConfirmModal({
              title: 'Conflito de Save Detetado',
              message: `O save local (${this.formatDate(data.localSnapshot?.updatedAt)}) e o do Google Drive (${this.formatDate(data.remoteSnapshot?.updatedAt)}) foram modificados em separado. Deseja manter ambos os snapshots ou usar o local?`,
              confirmText: 'Manter Ambos (Seguro)',
              cancelText: 'Enviar Local (Substituir Nuvem)',
              iconName: 'alert'
            });
            await performSync(useCloud ? 'keep_both' : 'use_local');
            return;
          }
          if (data.success) {
            this.showToast(data.message || `${data.syncedFiles || 0} snapshot(s) sincronizado(s)!`, 'success');
            if (Array.isArray(data.warnings) && data.warnings.length > 0) this.showToast(data.warnings[0], 'warning');
            this.refreshSavesList(gameId);
          } else {
            this.showToast(data.error || 'Erro ao sincronizar save na nuvem.', 'error');
          }
        } catch (err) {
          this.showToast(`Erro na sincronização: ${err.message}`, 'error');
        } finally {
          syncCloudBtn.disabled = false;
          syncCloudBtn.innerHTML = orig;
          const progBox = document.getElementById('modal-cloud-sync-progress');
          setTimeout(() => { if (progBox) progBox.classList.add('hidden'); }, 1500);
        }
      };
      performSyncFn = performSync;
      syncCloudBtn.onclick = () => performSync('auto');
    }

    const restoreCloudBtn = document.getElementById('btn-restore-from-cloud-files');
    if (restoreCloudBtn && performSyncFn) {
      restoreCloudBtn.onclick = async () => {
        const ok = await this.showConfirmModal({
          title: 'Restaurar Save da Nuvem',
          message: 'Deseja transferir e aplicar o save do Google Drive nesta máquina? Será criado um snapshot de segurança local antes de substituir.',
          confirmText: 'Sim, restaurar da nuvem',
          cancelText: 'Cancelar',
          iconName: 'cloud'
        });
        if (ok) await performSyncFn('use_cloud');
      };
    }

    const restoreSnapshotFile = async (backupFile) => {
      if (this.runningSessions && this.runningSessions.has(gameId)) {
        this.showToast('Encerre o jogo antes de restaurar o save.', 'warning');
        return;
      }
      if (!backupFile) {
        this.showToast('Nenhum snapshot disponível para restaurar.', 'warning');
        return;
      }
      const targetPath = await resolveSavePath(false);
      if (!targetPath) return;
      const okRestore = await this.showConfirmModal({
        title: 'Restaurar Snapshot de Save',
        message: `Deseja restaurar o snapshot "${backupFile}"? Um backup de segurança do estado atual (pre_restore) será criado automaticamente antes.`,
        confirmText: 'Sim, restaurar',
        cancelText: 'Não',
        iconName: 'refresh'
      });
      if (!okRestore) return;
      try {
        const res = await apiFetch('/api/saves/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: gameId, backupFile, targetPath })
        });
        const data = await res.json();
        if (data.success) {
          this.showToast(data.safetyBackup ? `Save restaurado! Backup de segurança: ${data.safetyBackup}` : 'Save restaurado com sucesso!', 'success');
          this.refreshSavesList(gameId);
        } else {
          this.showToast(data.error || 'Nenhum snapshot para restaurar', 'error');
        }
      } catch (err) {
        this.showToast(`Erro ao restaurar: ${err.message}`, 'error');
      }
    };

    container.querySelectorAll('[data-restore-file]').forEach(btn => {
      btn.onclick = () => restoreSnapshotFile(btn.dataset.restoreFile);
    });

    const restoreBtn = document.getElementById('btn-restore-save-snapshot');
    if (restoreBtn) {
      restoreBtn.onclick = () => restoreSnapshotFile(latestSnapshot?.file || null);
    }
  }

// ==========================================================================
// Module: js/modals/scan-games.js
// ==========================================================================
/**
 * AZMEUS - PC Installed Games Scanner Modal
 */

GameLinkerApp.prototype.openScanModal = async function() {
    const modal = document.getElementById('scan-games-modal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const loading = document.getElementById('scan-loading-indicator');
    const results = document.getElementById('scan-results-container');
    const list = document.getElementById('scan-games-list');
    const countLabel = document.getElementById('scan-count-label');
    const importBtn = document.getElementById('btn-import-scanned-games');
    const toggleBtn = document.getElementById('btn-scan-toggle-all');
    const addFolderBtn = document.getElementById('btn-scan-add-folder');
    const rescanBtn = document.getElementById('btn-scan-rescan');

    if (loading) loading.classList.remove('hidden');
    if (results) results.classList.add('hidden');
    if (list) list.innerHTML = '';
    if (importBtn) importBtn.disabled = true;

    const isEn = this.currentLang === 'en-US';

    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);

    let scanned = [];
    if (tauriInvoke) {
      try {
        scanned = await tauriInvoke('scan_installed_games', { customPath: null });
      } catch (err) {
        console.warn('Tauri scan_installed_games error, falling back to server API:', err);
      }
    }

    if (!scanned || scanned.length === 0) {
      try {
        const resp = await apiFetch('/api/games/scan');
        if (resp.ok) {
          const data = await resp.json();
          if (data.success && Array.isArray(data.games)) {
            scanned = data.games;
          }
        }
      } catch (e) {
        console.error('Scan error:', e);
      }
    }

    this.scannedGamesData = scanned || [];

    if (loading) loading.classList.add('hidden');
    if (results) results.classList.remove('hidden');

    this.renderScannedGamesList();

    // Conectar botão de Adicionar Pasta Customizada para Escanear
    if (addFolderBtn) {
      addFolderBtn.onclick = async () => {
        const folder = await this.pickFolder(isEn ? 'Select folder to scan for games' : 'Selecione a pasta para escanear jogos');
        if (!folder) return;

        if (loading) loading.classList.remove('hidden');
        if (results) results.classList.add('hidden');

        let newScanned = [];
        if (tauriInvoke) {
          try {
            newScanned = await tauriInvoke('scan_installed_games', { customPath: folder });
          } catch (e) {
            console.warn('Tauri custom scan error, falling back to server API:', e);
          }
        }
        if (!newScanned || newScanned.length === 0) {
          try {
            const resp = await apiFetch(`/api/games/scan?customFolder=${encodeURIComponent(folder)}`);
            if (resp.ok) {
              const data = await resp.json();
              if (data.success && Array.isArray(data.games)) newScanned = data.games;
            }
          } catch {}
        }

        if (loading) loading.classList.add('hidden');
        if (results) results.classList.remove('hidden');

        if (newScanned && newScanned.length > 0) {
          const seen = new Set((this.scannedGamesData || []).map(g => (g.executable_path || '').toLowerCase()));
          for (const g of newScanned) {
            const norm = (g.executable_path || '').toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              this.scannedGamesData.push(g);
            }
          }
          this.renderScannedGamesList();
          this.showToast(isEn ? `Discovered ${newScanned.length} games in folder!` : `Encontrados ${newScanned.length} jogos na pasta!`, 'success');
        } else {
          this.showToast(isEn ? 'No game executables found in that folder.' : 'Nenhum executável de jogo encontrado nessa pasta.', 'warning');
        }
      };
    }

    if (rescanBtn) {
      rescanBtn.onclick = () => this.openScanModal();
    }
  }

GameLinkerApp.prototype.renderScannedGamesList = function() {
    const list = document.getElementById('scan-games-list');
    const countLabel = document.getElementById('scan-count-label');
    const toggleBtn = document.getElementById('btn-scan-toggle-all');
    const isEn = this.currentLang === 'en-US';
    const scanned = this.scannedGamesData || [];

    if (countLabel) {
      countLabel.textContent = isEn ? `${scanned.length} games discovered on your PC` : `${scanned.length} jogos encontrados no seu PC`;
    }

    if (scanned.length === 0) {
      if (list) {
        list.innerHTML = `
          <div style="padding: 2.5rem 1rem; text-align: center; color: var(--text-secondary);">
            <p style="font-size: 1.05rem; font-weight: 600; color: var(--text-primary); margin-bottom: 0.5rem;">
              ${isEn ? 'No installed games detected' : 'Nenhum jogo instalado detectado'}
            </p>
            <p style="font-size: 0.85rem;">
              ${isEn ? 'Click "Add Folder to Scan" above to choose custom folders (e.g. D:\\ZG, D:\\Games) or add manually.' : 'Clique em "Adicionar Pasta para Escanear" acima para escolher pastas manuais (ex: D:\\ZG, D:\\Jogos).'}
            </p>
          </div>
        `;
      }
      return;
    }

    let html = '';
    scanned.forEach((g, idx) => {
      const alreadyInstalled = this.library.some(lib =>
        lib.executable_path && g.executable_path && lib.executable_path.toLowerCase() === g.executable_path.toLowerCase()
      );
      const isChecked = !alreadyInstalled;
      html += `
        <label class="scanned-game-item" for="scan-chk-${idx}">
          <input type="checkbox" id="scan-chk-${idx}" data-idx="${idx}" ${isChecked ? 'checked' : ''} ${alreadyInstalled ? 'disabled' : ''}>
          <div class="scanned-game-info">
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span class="scanned-game-title">${this.escapeHtml(g.title)}</span>
              ${alreadyInstalled ? `<span style="font-size:0.72rem; color:var(--accent-green); font-weight:600; display:inline-flex; align-items:center; gap:0.25rem;">${azIcon('check', 12)} ${isEn ? 'In Library' : 'Já na biblioteca'}</span>` : ''}
            </div>
            <span class="scanned-game-path" title="${this.escapeHtml(g.executable_path)}">${this.escapeHtml(g.executable_path)}</span>
          </div>
          <span class="scanned-game-badge">${this.escapeHtml(g.source || 'PC')}</span>
        </label>
      `;
    });

    if (list) list.innerHTML = html;
    this.updateScanImportButtonState();

    list.querySelectorAll('input[type="checkbox"]').forEach(chk => {
      chk.addEventListener('change', () => this.updateScanImportButtonState());
    });

    if (toggleBtn) {
      let allSelected = true;
      toggleBtn.onclick = () => {
        allSelected = !allSelected;
        list.querySelectorAll('input[type="checkbox"]:not(:disabled)').forEach(chk => {
          chk.checked = allSelected;
        });
        toggleBtn.textContent = allSelected ? (isEn ? 'Deselect All' : 'Desmarcar Todos') : (isEn ? 'Select All' : 'Selecionar Todos');
        this.updateScanImportButtonState();
      };
    }
  }

GameLinkerApp.prototype.updateScanImportButtonState = function() {
    const list = document.getElementById('scan-games-list');
    const importBtn = document.getElementById('btn-import-scanned-games');
    if (!list || !importBtn) return;
    const checked = list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)');
    importBtn.disabled = checked.length === 0;
    const isEn = this.currentLang === 'en-US';
    importBtn.innerHTML = `${azIcon('download', 14)} <span>${isEn ? `Add Selected (${checked.length}) to Library` : `Adicionar Selecionados (${checked.length}) à Biblioteca`}</span>`;
  }

GameLinkerApp.prototype.importSelectedScannedGames = async function() {
    const list = document.getElementById('scan-games-list');
    if (!list || !this.scannedGamesData) return;
    const checkedBoxes = Array.from(list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)'));
    if (checkedBoxes.length === 0) return;

    const modal = document.getElementById('scan-games-modal');
    const isEn = this.currentLang === 'en-US';
    const importBtn = document.getElementById('btn-import-scanned-games');
    if (importBtn) {
      importBtn.disabled = true;
      importBtn.innerHTML = `<span>⏳ ${isEn ? 'Importing games...' : 'Importando jogos...'}</span>`;
    }

    let addedCount = 0;
    for (const chk of checkedBoxes) {
      const idx = parseInt(chk.dataset.idx, 10);
      const g = this.scannedGamesData[idx];
      if (!g) continue;

      const nowIso = new Date().toISOString();
      const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
      const rawTitle = (g.title || '').toLowerCase().trim();
      const coverUrl = g.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || '';

      const inst = {
        id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        title: g.title,
        platform: g.platform || 'pc',
        executable_path: g.executable_path,
        working_dir: g.working_dir || '',
        launch_arguments: '',
        cover_url: coverUrl,
        banner_url: '',
        added_at: nowIso,
        installed_at: nowIso,
        total_play_time_seconds: 0,
        last_played_at: null,
        status: 'ready'
      };

      await this.saveInstallation(inst, { silent: true });
      addedCount++;

      // Se a capa ainda não existir, busca online em segundo plano e persiste
      if (!coverUrl) {
        apiFetch(`/api/cover?title=${encodeURIComponent(g.title)}`)
          .then(r => r.json())
          .then(j => {
            const fetched = j.url || j.coverUrl;
            if (fetched) {
              inst.cover_url = fetched;
              this.clientCoverCache.set(cleanTitle, fetched);
              this.saveInstallation(inst, { silent: true });
            }
          })
          .catch(() => {});
      }
    }

    if (window.__TAURI__ && window.__TAURI__.core) {
      await this.loadLibrary();
    } else {
      this.updateLibraryBadge();
      if (this.currentView === 'library') this.renderLibraryView();
    }

    if (modal) modal.classList.add('hidden');
    this.showToast(isEn ? `Successfully added ${addedCount} games to your library!` : `${addedCount} jogos adicionados à sua biblioteca com sucesso!`, 'success');
  }

// ==========================================================================
// Module: js/modals/recomp-modal.js
// ==========================================================================
/**
 * AZMEUS - Recompilation Setup & ROM Picker Modal
 */

GameLinkerApp.prototype.openRecompSetupModal = async function(game, customInstallDir = null) {
    if (!game) return;
    this.activeRecompGame = game;
    const isEn = this.currentLang === 'en-US';

    const modal = document.getElementById('recomp-setup-modal');
    if (!modal) return;

    const titleEl = document.getElementById('recomp-modal-gamename');
    if (titleEl) titleEl.textContent = game.title;

    const descEl = document.getElementById('recomp-modal-desc');
    if (descEl) {
      descEl.textContent = game.descriptionHtml 
        ? game.descriptionHtml.replace(/<[^>]+>/g, '') 
        : (isEn 
            ? 'This native PC recompilation runs at full 60+ FPS without emulation, using game assets extracted directly from your original legally dumped game ROM or disc image.'
            : 'Esta recompilação nativa de PC roda a 60+ FPS sem emulação, utilizando arquivos de jogo extraídos diretamente da sua ROM ou imagem original legalmente adquirida.');
    }

    const reqEl = document.getElementById('recomp-rom-requirements');
    if (reqEl) {
      reqEl.textContent = game.rom_requirements || (isEn 
        ? 'Requires your original game file (.z64, .n64, .v64, .nsp, .nup, .xci, or .iso).'
        : 'Requer o ficheiro/ROM original do seu jogo (.z64, .n64, .v64, .nsp, .nup, .xci ou .iso).');
    }

    const romInput = document.getElementById('recomp-rom-path');
    if (romInput) romInput.value = isEn ? 'Searching local disks...' : 'Buscando nos discos locais...';

    const slug = (game.id || game.title || 'recomp').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const destInput = document.getElementById('recomp-install-path');
    const defaultDest = customInstallDir || ((game.id === 'src_recomp_longshot' || /longshot|ocarina/i.test(game.title)) ? 'D:\\Games\\Longshot' : `D:\\Games\\${slug}`);
    if (destInput) destInput.value = defaultDest;

    const progSec = document.getElementById('recomp-progress-section');
    if (progSec) progSec.classList.add('hidden');

    const startBtn = document.getElementById('recomp-modal-start-btn');
    if (startBtn) {
      startBtn.classList.remove('hidden');
      startBtn.disabled = false;
      startBtn.innerHTML = `${azIcon('cpu', 14)} <span>${isEn ? 'Start Automated Recomp Installation' : 'Iniciar Instalação Automatizada do Recomp'}</span>`;
    }

    const playBtn = document.getElementById('recomp-modal-play-btn');
    if (playBtn) playBtn.classList.add('hidden');

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.initPkgUnpackerUI?.();

    // Auto-detect ROM
    try {
      const detectRes = await apiFetch(`/api/recomp/detect-rom?title=${encodeURIComponent(game.title)}&gameId=${encodeURIComponent(game.id)}`);
      const detectData = await detectRes.json();
      if (detectData && detectData.found && detectData.romPath) {
        if (romInput) romInput.value = detectData.romPath;
      } else {
        if (romInput) romInput.value = '';
      }
    } catch {
      if (romInput) romInput.value = '';
    }

    // Check status
    try {
      const stRes = await apiFetch(`/api/recomp/status?gameId=${encodeURIComponent(game.id)}&installDir=${encodeURIComponent(destInput.value)}`);
      const stData = await stRes.json();
      if (stData && (stData.status === 'completed' || stData.done) && stData.status !== 'idle' && stData.percent === 100) {
        if (progSec) progSec.classList.remove('hidden');
        const phaseEl = document.getElementById('recomp-status-phase');
        const detailsEl = document.getElementById('recomp-status-details');
        const pctEl = document.getElementById('recomp-status-percent');
        const fillEl = document.getElementById('recomp-progress-fill');
        const etaEl = document.getElementById('recomp-status-eta');
        const terminalEl = document.getElementById('recomp-terminal-box');
        const spinnerEl = document.getElementById('recomp-spinner');

        if (spinnerEl) {
          spinnerEl.classList.remove('recomp-spinner');
          spinnerEl.innerHTML = azIcon('check', 18);
        }
        if (phaseEl) phaseEl.textContent = isEn ? 'Recomp Ready!' : 'Recomp Pronto para Jogar!';
        if (detailsEl) detailsEl.textContent = isEn ? 'Installation and recompilation complete. Game image is ready.' : 'Recompilação e ficheiros gerados com sucesso. Imagem pronta!';
        if (pctEl) pctEl.textContent = '100%';
        if (fillEl) fillEl.style.width = '100%';
        if (etaEl) etaEl.textContent = '';
        if (terminalEl) {
          terminalEl.textContent = Array.isArray(stData.recentLogs) ? stData.recentLogs.join('\n') : (stData.lastLog || 'Build completed.');
        }

        if (startBtn) startBtn.classList.add('hidden');
        if (playBtn) {
          playBtn.classList.remove('hidden');
          playBtn.onclick = () => {
            this.closeRecompSetupModal();
            const gTitle = (game.title || '').toLowerCase();
            const inst = this.library.find(i => i.game_id === String(game.id) || (gTitle && i.title && i.title.toLowerCase() === gTitle));
            if (inst) this.launchGame(inst.id);
          };
        }
      } else if (stData && stData.status === 'building') {
        this.trackRecompProgress(game, destInput.value);
      }
    } catch {}
  }

GameLinkerApp.prototype.trackRecompProgress = function(game, installDir) {
    const isEn = this.currentLang === 'en-US';
    const progSec = document.getElementById('recomp-progress-section');
    const phaseEl = document.getElementById('recomp-status-phase');
    const detailsEl = document.getElementById('recomp-status-details');
    const pctEl = document.getElementById('recomp-status-percent');
    const fillEl = document.getElementById('recomp-progress-fill');
    const etaEl = document.getElementById('recomp-status-eta');
    const terminalEl = document.getElementById('recomp-terminal-box');
    const spinnerEl = document.getElementById('recomp-spinner');
    const startBtn = document.getElementById('recomp-modal-start-btn');
    const playBtn = document.getElementById('recomp-modal-play-btn');

    if (progSec) progSec.classList.remove('hidden');
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.innerHTML = `⏳ <span>${isEn ? 'Compiling in Background...' : 'A Compilar em Segundo Plano...'}</span>`;
    }

    if (this._recompPollTimer) clearInterval(this._recompPollTimer);
    this._recompPollTimer = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/recomp/status?gameId=${encodeURIComponent(game.id)}&installDir=${encodeURIComponent(installDir)}`);
        const data = await res.json();
        if (!data || !data.success) return;

        const pct = data.percent !== undefined ? data.percent : Math.round((data.progress || 0) * 100);
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (phaseEl) phaseEl.textContent = data.phase || (isEn ? 'Processing...' : 'A processar...');
        if (detailsEl) detailsEl.textContent = data.details || data.lastLog || '';
        if (etaEl) etaEl.textContent = data.etaFormatted || (data.eta ? `~${Math.round(data.eta / 60)} min` : '');

        if (terminalEl && Array.isArray(data.recentLogs) && data.recentLogs.length > 0) {
          terminalEl.textContent = data.recentLogs.join('\n');
          terminalEl.scrollTop = terminalEl.scrollHeight;
        } else if (terminalEl && data.lastLog) {
          terminalEl.textContent = data.lastLog;
        }

        if (data.status === 'completed' || data.done) {
          clearInterval(this._recompPollTimer);
          if (spinnerEl) {
            spinnerEl.classList.remove('recomp-spinner');
            spinnerEl.innerHTML = azIcon('check', 18);
          }
          if (phaseEl) phaseEl.textContent = isEn ? 'Ready to Play!' : 'Pronto para Jogar!';
          if (detailsEl) detailsEl.textContent = isEn ? 'Build completed successfully.' : 'Compilação concluída com sucesso!';
          if (pctEl) pctEl.textContent = '100%';
          if (fillEl) fillEl.style.width = '100%';
          if (etaEl) etaEl.textContent = '';
          if (startBtn) startBtn.classList.add('hidden');
          if (playBtn) {
            playBtn.classList.remove('hidden');
            playBtn.onclick = () => {
              this.closeRecompSetupModal();
              const inst = this.library.find(i => i.game_id === String(game.id) || (i.title && i.title.toLowerCase() === (game.title || '').toLowerCase()));
              if (inst) this.launchGame(inst.id);
            };
          }
          await this.loadLibrary();
        } else if (data && data.status === 'error') {
          clearInterval(this._recompPollTimer);
          if (spinnerEl) {
            spinnerEl.classList.remove('recomp-spinner');
            spinnerEl.innerHTML = azIcon('alert', 18);
          }
          if (phaseEl) phaseEl.textContent = isEn ? 'Error' : 'Erro na Compilação';
          if (detailsEl) detailsEl.textContent = data.error || (isEn ? 'Build process failed.' : 'O processo de compilação falhou.');
          if (startBtn) {
            startBtn.disabled = false;
            startBtn.innerHTML = `${azIcon('refresh', 14)} <span>${isEn ? 'Retry' : 'Tentar Novamente'}</span>`;
          }
        }
      } catch (err) {
        console.warn('Recomp poll error:', err);
      }
    }, 1500);
  }

GameLinkerApp.prototype.initPkgUnpackerUI = function() {
    if (this._pkgUnpackerBound) return;
    this._pkgUnpackerBound = true;

    const toggleBtn = document.getElementById('btn-recomp-toggle-pkg-unpacker');
    const panel = document.getElementById('recomp-pkg-panel');
    const pkgInput = document.getElementById('recomp-pkg-path');
    const browsePkgBtn = document.getElementById('btn-recomp-browse-pkg');
    const infoEl = document.getElementById('recomp-pkg-info');
    const destInput = document.getElementById('recomp-pkg-dest');
    const browseDestBtn = document.getElementById('btn-recomp-browse-pkg-dest');
    const startBtn = document.getElementById('btn-recomp-start-pkg-unpack');
    const useBtn = document.getElementById('btn-recomp-use-unpacked');
    const openBtn = document.getElementById('btn-recomp-open-unpacked');
    const progBox = document.getElementById('recomp-pkg-progress-box');
    const progBar = document.getElementById('recomp-pkg-progress-bar');
    const progPct = document.getElementById('recomp-pkg-progress-pct');
    const statusText = document.getElementById('recomp-pkg-status-text');

    if (toggleBtn && panel) {
      toggleBtn.onclick = () => {
        panel.classList.toggle('hidden');
      };
    }

    if (browsePkgBtn) {
      browsePkgBtn.onclick = async () => {
        const picked = await this.pickFile(
          this.currentLang === 'en-US' ? 'Select PS4 .PKG file' : 'Selecione o ficheiro .PKG PS4',
          'PS4 Package (*.pkg)|*.pkg|All Files (*.*)|*.*'
        );
        if (!picked) return;
        if (pkgInput) pkgInput.value = picked;
        if (destInput && !destInput.value.trim()) {
          const lastSlash = Math.max(picked.lastIndexOf('\\'), picked.lastIndexOf('/'));
          const parent = lastSlash > 0 ? picked.slice(0, lastSlash) : '';
          destInput.value = parent ? `${parent}\\Unpacked` : 'D:\\Games\\Unpacked';
        }
        if (useBtn) useBtn.classList.add('hidden');
        if (openBtn) openBtn.classList.add('hidden');

        if (infoEl) {
          const isEn = this.currentLang === 'en-US';
          infoEl.classList.remove('hidden');
          infoEl.textContent = isEn ? '⏳ Inspecting .PKG header...' : '⏳ A analisar cabeçalho .PKG...';
          try {
            const res = await apiFetch('/api/pkg/inspect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pkgPath: picked })
            });
            const data = await res.json();
            if (res.ok && data.success && data.info) {
              const inf = data.info;
              const sizeStr = this.formatBytes ? this.formatBytes(inf.pkgSize || inf.fileSize || 0) : `${Math.round((inf.fileSize || 0) / (1024 * 1024))} MB`;
              const flagsStr = Array.isArray(inf.flags) && inf.flags.length ? ` · ${inf.flags.join(', ')}` : '';
              infoEl.innerHTML = `<span>${azIcon('gamepad', 13)} <strong>${this.escapeHtml(inf.title || inf.titleId)}</strong></span><span>${this.escapeHtml(inf.titleId)}</span><span>v${this.escapeHtml(inf.version || '1.00')}</span><span>${sizeStr}${this.escapeHtml(flagsStr)}</span>`;
            } else {
              infoEl.textContent = data.error || (isEn ? 'Could not read .PKG metadata' : 'Não foi possível ler metadados deste .PKG');
            }
          } catch (e) {
            infoEl.textContent = e.message;
          }
        }
      };
    }

    if (browseDestBtn) {
      browseDestBtn.onclick = async () => {
        const folder = await this.pickFolder(
          this.currentLang === 'en-US' ? 'Select PKG output folder' : 'Selecione a pasta de destino para descompactar'
        );
        if (folder && destInput) destInput.value = folder;
      };
    }

    if (startBtn) {
      startBtn.onclick = async () => {
        const isEn = this.currentLang === 'en-US';
        const pkgPath = pkgInput?.value?.trim();
        const outputDir = destInput?.value?.trim();
        if (!pkgPath) {
          this.showToast(isEn ? 'Select a .PKG file first.' : 'Selecione primeiro um ficheiro .PKG.', 'warning');
          return;
        }
        startBtn.disabled = true;
        if (useBtn) useBtn.classList.add('hidden');
        if (openBtn) openBtn.classList.add('hidden');
        if (progBox) progBox.classList.remove('hidden');
        if (progBar) progBar.style.width = '2%';
        if (progPct) progPct.textContent = '2%';
        if (statusText) statusText.textContent = isEn ? 'Starting extraction...' : 'A iniciar descompactação...';

        try {
          const res = await apiFetch('/api/pkg/unpack', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pkgPath, outputDir })
          });
          const data = await res.json();
          if (!res.ok || !data.success || !data.taskId) {
            throw new Error(data.error || (isEn ? 'Failed to start extraction' : 'Falha ao iniciar descompactação'));
          }
          if (this._pkgPollInterval) clearInterval(this._pkgPollInterval);
          this._pkgPollInterval = setInterval(async () => {
            try {
              const stRes = await apiFetch(`/api/pkg/status?taskId=${encodeURIComponent(data.taskId)}`);
              const stData = await stRes.json();
              if (!stRes.ok || !stData.success || !stData.task) return;
              const t = stData.task;
              const pct = Math.max(0, Math.min(100, Number(t.progress) || 0));
              if (progBar) progBar.style.width = `${pct}%`;
              if (progPct) progPct.textContent = `${pct}%`;
              if (statusText) statusText.textContent = t.message || (isEn ? 'Extracting...' : 'A descompactar...');

              if (t.status === 'completed') {
                clearInterval(this._pkgPollInterval);
                this._pkgPollInterval = null;
                startBtn.disabled = false;
                this._lastPkgExtractPath = t.extractPath;
                if (useBtn) useBtn.classList.remove('hidden');
                if (openBtn) openBtn.classList.remove('hidden');
                this.showToast(isEn ? `.PKG unpacked to ${t.extractPath}` : `.PKG descompactado em ${t.extractPath}`, 'success');
              } else if (t.status === 'error') {
                clearInterval(this._pkgPollInterval);
                this._pkgPollInterval = null;
                startBtn.disabled = false;
                this.showToast(isEn ? `Error unpacking .PKG: ${t.error || 'failed'}` : `Erro ao descompactar .PKG: ${t.error || 'falha'}`, 'error');
              }
            } catch {}
          }, 500);
        } catch (err) {
          startBtn.disabled = false;
          if (statusText) statusText.textContent = err.message;
          this.showToast(`${isEn ? '.PKG error' : 'Erro .PKG'}: ${err.message}`, 'error');
        }
      };
    }

    if (useBtn) {
      useBtn.onclick = () => {
        if (!this._lastPkgExtractPath) return;
        const isEn = this.currentLang === 'en-US';
        const romInput = document.getElementById('recomp-rom-path');
        const recompStart = document.getElementById('recomp-modal-start-btn');
        if (romInput) romInput.value = this._lastPkgExtractPath;
        if (recompStart) recompStart.disabled = false;
        if (panel) panel.classList.add('hidden');
        this.showToast(isEn ? 'Unpacked folder selected for Recomp!' : 'Pasta descompactada selecionada para o Recomp!', 'success');
      };
    }

    if (openBtn) {
      openBtn.onclick = () => {
        if (this._lastPkgExtractPath) this.openFolder?.(this._lastPkgExtractPath);
      };
    }
  }

GameLinkerApp.prototype.closeRecompSetupModal = function() {
    if (this._recompPollTimer) clearInterval(this._recompPollTimer);
    if (this._pkgPollInterval) {
      clearInterval(this._pkgPollInterval);
      this._pkgPollInterval = null;
    }
    const modal = document.getElementById('recomp-setup-modal');
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

// ==========================================================================
// Module: js/modals/local-game-modal.js
// ==========================================================================
/**
 * AZMEUS - Add Local Game & File Dialogs Modal
 */

GameLinkerApp.prototype.openAddGameModal = function(editId = null, fromGame = null) {
    if (editId) {
      const item = this.library.find(i => i.id === editId);
      if (item) {
        this.dom.editGameId.value = item.id;
        this.dom.addGameTitle.value = item.title || '';
        this.dom.addGamePlatform.value = item.platform || 'pc';
        this.dom.addGameExecutable.value = item.executable_path || '';
        this.dom.addGameWorkdir.value = item.working_dir || '';
        this.dom.addGameArgs.value = item.launch_arguments || '';
        this.dom.addGameCover.value = item.cover_url || '';
        const isEn = this.currentLang === 'en-US';
        document.getElementById('add-game-modal-title').textContent = isEn ? 'Edit Local Game' : 'Editar Jogo Local';
      }
    } else if (fromGame) {
      this.dom.editGameId.value = '';
      this.dom.addGameTitle.value = fromGame.title || '';
      this.dom.addGamePlatform.value = fromGame.platform || 'pc';
      this.dom.addGameExecutable.value = '';
      this.dom.addGameWorkdir.value = '';
      this.dom.addGameArgs.value = '';
      const cached = this.clientCoverCache.get(fromGame.title.toLowerCase().trim());
      this.dom.addGameCover.value = (cached && cached.url) ? cached.url : '';
      const isEn = this.currentLang === 'en-US';
      document.getElementById('add-game-modal-title').textContent = isEn ? 'Add to Library' : 'Adicionar à Biblioteca';
    } else {
      const isEn = this.currentLang === 'en-US';
      this.dom.editGameId.value = '';
      this.dom.addGameTitle.value = '';
      this.dom.addGamePlatform.value = 'pc';
      this.dom.addGameExecutable.value = '';
      this.dom.addGameWorkdir.value = '';
      this.dom.addGameArgs.value = '';
      this.dom.addGameCover.value = '';
      document.getElementById('add-game-modal-title').textContent = isEn ? 'Add Local Game' : 'Adicionar Jogo Local';
    }
    this.dom.addGameModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeAddGameModal = function() {
    this.dom.addGameModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.handleSaveGameForm = async function() {
    const title = this.dom.addGameTitle.value.trim();
    const exePath = this.dom.addGameExecutable.value.trim();
    const platform = this.dom.addGamePlatform.value;
    const workDir = this.dom.addGameWorkdir.value.trim();
    const launchArgs = this.dom.addGameArgs.value.trim();
    const coverUrl = this.dom.addGameCover.value.trim();
    const editId = this.dom.editGameId.value.trim();

    const isEn = this.currentLang === 'en-US';
    if (!title) {
      this.showToast(isEn ? 'Please provide the game title.' : 'Informe o título do jogo.', 'error');
      this.dom.addGameTitle.focus();
      return;
    }
    if (!exePath) {
      this.showToast(isEn ? 'Please provide the executable path (.exe).' : 'Informe o caminho do executável (.exe).', 'error');
      this.dom.addGameExecutable.focus();
      return;
    }

    const installation = {
      id: editId || `inst_${Date.now()}`,
      title,
      platform,
      executable_path: exePath,
      working_dir: workDir || null,
      launch_arguments: launchArgs || null,
      cover_url: coverUrl || null,
      added_at: new Date().toISOString(),
      total_play_time_seconds: 0,
      status: 'ready',
      user_tags: []
    };

    if (editId) {
      const existing = this.library.find(i => i.id === editId);
      if (existing) {
        installation.game_id = existing.game_id || installation.game_id;
        installation.banner_url = existing.banner_url || null;
        installation.logo_url = existing.logo_url || null;
        installation.uris = existing.uris || [];
        installation.file_size = existing.file_size || '';
        installation.added_at = existing.added_at;
        installation.total_play_time_seconds = existing.total_play_time_seconds || 0;
        installation.last_played_at = existing.last_played_at;
      }
    }

    await this.saveInstallation(installation);
    this.closeAddGameModal();
    if (this.activeModalGame && this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
      this.renderModalGameInfo?.(this.activeModalGame, this.activeModalSource || this.activeModalGame);
      this.renderModalGameSettingsSection?.(this.activeModalGame);
    }
  }

GameLinkerApp.prototype.pickFile = async function(title = 'Select executable or game file', filter = null) {
    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);
    if (tauriInvoke) {
      try {
        const res = await tauriInvoke('pick_file', { title: title || 'Select executable or file', filter: filter || null });
        if (typeof res === 'string' && res.trim()) return res.trim();
        if (res === null) return null; // Usuário cancelou no diálogo nativo
      } catch (err) {
        console.warn('Tauri pick_file error, falling back to server API:', err);
      }
    }

    try {
      const url = `/api/dialog/pick-file?title=${encodeURIComponent(title)}${filter ? `&filter=${encodeURIComponent(filter)}` : ''}`;
      const resp = await apiFetch(url);
      if (resp.ok) {
        const json = await resp.json();
        if (json.success && json.path && !json.canceled) {
          return json.path;
        }
        if (json.canceled) return null;
      }
    } catch (e) {
      console.warn('Server pick-file dialog error:', e);
    }

    // Fallback gracioso para navegador WEB
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.exe,.bat,.cmd,.iso,.bin,.chd,.cso,.zip,.7z,*.*';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        document.body.removeChild(input);
        if (file) {
          resolve(file.path || file.name || null);
        } else {
          resolve(null);
        }
      };
      input.oncancel = () => {
        document.body.removeChild(input);
        resolve(null);
      };
      input.click();
    });
  }

GameLinkerApp.prototype.pickFolder = async function(title = 'Select folder') {
    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);
    if (tauriInvoke) {
      try {
        const res = await tauriInvoke('pick_directory', { title: title || 'Select folder' });
        if (typeof res === 'string' && res.trim()) return res.trim();
        if (res === null) return null; // Usuário cancelou
      } catch (err) {
        console.warn('Tauri pick_directory error, falling back to server API:', err);
      }
    }

    try {
      const resp = await apiFetch(`/api/dialog/pick-folder?title=${encodeURIComponent(title)}`);
      if (resp.ok) {
        const json = await resp.json();
        if (json.success && json.path && !json.canceled) {
          return json.path;
        }
        if (json.canceled) return null;
      }
    } catch (e) {
      console.warn('Server pick-folder dialog error:', e);
    }

    // Fallback gracioso para navegador WEB
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        document.body.removeChild(input);
        if (file) {
          const fullPath = file.path || (file.webkitRelativePath ? file.webkitRelativePath.split('/')[0] : file.name);
          resolve(fullPath || null);
        } else {
          resolve(null);
        }
      };
      input.oncancel = () => {
        document.body.removeChild(input);
        resolve(null);
      };
      input.click();
    });
  }

// ==========================================================================
// Application Bootstrap
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  window.app = new GameLinkerApp();
});
