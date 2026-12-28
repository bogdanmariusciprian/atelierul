// =========================================================
// Community hub (logged-in only). A single app-shell with a fixed left
// sidebar and a content pane on the right. Sections:
//   forum       – public community feed (default)
//   pagina-mea  – my personal wall
//   activitate  – comments received / given / followed
//   exercitii   – community-proposed exercises (per lesson)
//   lectii      – my favorite lessons
//   caiet       – my notebook
//   puncte      – points log
//   profil      – editable profile
//
// Posts (shared by forum + wall, DRY) support: a type with an icon, a
// chosen background tint, image uploads (object URLs), a YouTube video
// that only plays on click, likes (no self-like), reshare (self allowed),
// follow, and threaded comments (shared thread.js engine) revealed on
// clicking the comment icon.
//
// Everything is mock (local state + mock session) for preview.
// =========================================================
import { CURRENT_USER, isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { getGateOff, setGateOff } from "../../shared/scripts/site-gate.js";
import { deschide as deschideChat, scrieLui as scrieInChat, stare as stareChat } from "../../shared/components/mesagerie.js";
import { fetchFeed, fetchMembers, adminFetchUsers, fetchPublicProfile, uuidForSurrogate, surrogateForPostUuid, createPost, createComment, mapComment, mapPostSurrogate, togglePostLike, toggleSave, updatePost, deletePost, updateComment, deleteComment, toggleCommentLike, toggleCommentReaction, markCommentCorrect, fetchMyFriends, sendFriendRequest, cancelFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend, fetchMyProfile, updateMyProfile, fetchEventAccessUsers, fetchContentReports, resolveReport, fetchProfanityTerms, addProfanityTerm, removeProfanityTerm, fetchHeldContent, moderateContent, fetchMyBlocks, blockUser, unblockUser, fetchPointsHistory, fetchFavorites, addFavorite, removeFavorite, fetchMyLessonProgress, pinGroupPost, reportPostBySurrogate, reportCommentBySurrogate, resolveTestReport } from "../../shared/scripts/forum-repo.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { isOnlineSince } from "../../shared/scripts/presence.js";
import { MY_PROFILE, COMMUNITY_USERS, userById, avatarColor, publicProfileOf, slugForUser, userBySlug, awardPoints } from "../../shared/scripts/community-data.js";
import { clapsFor, hasClapped, giveClap, hasPoked, givePoke, loadKudos } from "../../shared/scripts/kudos-repo.js";
import {
  findProfanity, FILTER_MESSAGE, setCustomProfanity,
} from "../../shared/scripts/moderation.js";
import {
  adminFetchTestItem, adminFetchBonusQuestions, saveBonusQuestion, deleteBonusQuestion,
  pendingExplanations, approveExplanation, rejectExplanation,
  adminFetchTestDownloads, setTestDownloadSolved,
  listDriveFolder, driveFileId, fetchAppSettings, saveAppSetting,
  addTestDownloads, updateTestDownloads, deleteTestDownloads, guessFromFileName,
} from "../../shared/scripts/test-repo.js";
// Shared with the Teste pages: one source for the category colours.
import { TEST_CAT_BY_SLUG } from "../../site/scripts/test-categories.js";
import {
  wordOfToday, GROUP_ICONS, groupIcon, groupColor, BADGES,
} from "../../shared/scripts/discover-data.js";
import { grantEventAccess, revokeEventAccess } from "../../shared/scripts/events-repo.js";
import { cancelFutureSlotsFor } from "../../shared/scripts/planner-repo.js";
/* Lecțiile scrise de elevi (0089): deocamdată dreptul și aducerea cozii.
   Hotărârile profesorului (`publishLesson`, `rejectLesson`) se aduc aici când
   se face ecranul cozii; aduse mai devreme, ar fi importuri care nu cheamă
   nimic, iar paznicul de arhitectură le numără drept fișiere uitate. */
import {
  fetchLessonAuthors, setLessonAccess, pendingLessons, canProposeLesson,
} from "../../shared/scripts/lesson-proposals-repo.js";
/* Cele două ecrane de lecții propuse sunt COMPONENTE DE SINE STĂTĂTOARE, nu
   bucăți din hub: au un câmp editabil, iar hubul se redesenează întreg la orice
   apăsare, ceea ce ar fi șters ce scria omul în clipa aceea. Hubul le lasă un
   loc gol și le așază acolo după desen. Vezi `lesson-writer.js`. */
import { mountLessonWriter, lessonWriterSlot } from "./lesson-writer.js";
import { mountLessonQueue, lessonQueueSlot, citesteLectia } from "./lesson-queue.js";
import { mountChallengeQueue, challengeQueueSlot } from "./challenge-queue.js";
import {
  // aliased: a LOCAL function createGroup() (the composer handler) already
  // exists below — without the alias it would shadow this import and recurse.
  listGroups, fetchGroupPosts, postToGroup, createGroup as createGroupRow, joinGroup,
  leaveGroup, addGroupMember, kickGroupMember, updateGroup, deleteGroup,
} from "../../shared/scripts/groups-repo.js";
import {
  fetchTodayChallenge, fetchMyChallengeSolve, solveChallenge, fetchChallengeAnswer,
  listChallenges, createChallenge, updateChallenge, deleteChallenge, slotNow,
} from "../../shared/scripts/challenges-repo.js";
import {
  POST_TYPES, postType,
  POST_BACKGROUNDS, postBackground, topPost, nextId, relTime,
} from "../../shared/scripts/forum-data.js";
import {
  EXERCISE_KINDS, exerciseKind, fetchPendingExercises, fetchExerciseHistory,
  proposeExercise, voteExercise, approveExercise, rejectExercise,
  updateExercise, deleteExercise, fetchMyApprovedExerciseCount,
} from "../../shared/scripts/exercises-repo.js";
import {
  ACTIVITY_KINDS, receivedActivity, fetchGivenActivity, fetchMyContributionCounts,
  fetchMyLessonSlugs, unreadActivityCount, markActivityRead, notifyMention,
} from "../../shared/scripts/activity-repo.js";
import { AVATAR_GIFS, CHAMPION_GIF, CHAMPION_UNLOCK_LEVEL, avatarForUser } from "../../shared/scripts/avatars.js";
import {
  renderThread, handleThreadClick, countComments, makeUserComment, escapeHtml,
  CORRECT_REWARD, EDIT_WINDOW_MS,
} from "../../shared/scripts/thread.js";
import { pointsFx, burstAt } from "../../shared/scripts/points-fx.js";
import { showToast } from "../../shared/scripts/toast.js";
import { initMentions, invalidMentions, linkifyMentions, mentionsIn } from "../../shared/scripts/mentions.js";
import { exerciseFormFields, readExerciseForm, exerciseEditFormHtml, exercisePreviewHtml } from "../../shared/scripts/exercise-form.js";
import { touchStreak, getStreakInfo } from "../../shared/scripts/streak.js";
import { store } from "../../shared/scripts/store.js";
import { getNotes, loadNotes, addNote, updateNote, deleteNote } from "../../shared/scripts/notebook.js";
import { mascotSvg } from "../../shared/scripts/mascot.js";
import { asteptare } from "../../shared/components/semne.js";
import { loadNotifications } from "../../shared/scripts/notif.js";
import { MAX_LEVEL, xpSkin, levelInfo, setPreview, xpBarMarkup, applyBar } from "../../shared/scripts/xp-bar.js";
import { userMeta, badgeHtml } from "../../shared/scripts/badges.js";
import { lessonHrefBySlug, lessonBySlug, LESSONS } from "../../shared/scripts/lessons-index.js";
import { countNoun, plural, localDayStr } from "../../shared/scripts/format.js";

import { fetchDashboard } from "../../shared/scripts/dashboard-repo.js";
import { statisticiHtml, serieValida, durata } from "./admin-dashboard.js";
import { conturiHtml, stareInitiala as conturiInitiale, tineMinte as tineMinteConturi, notezTrecerea, vazutScurt,
         schimbaSortarea, comutaColoana, filtruValid, PE_PAGINA, PRAGURI } from "./admin-conturi.js";
import { tablouHtml, lasaCeIncape, decizieRand, felulTabloului, tineFelul, FELURI, I as iconita } from "./admin-tablou.js";
import { adunaHotararile, hotarateHtml } from "./admin-hotarat.js";
import { lectiiHtml, parteLectiei, testeHtml, examenHtml, aduDinDrive, provocariHtml, programul, faraLoc, primulLocLiber, ORELE, fileProvocari,
         bonusHtml, setariHtml, notiteHtml, fisaHtml } from "./admin-unelte.js";
import { listTodos, addTodo, setTodoDone, removeTodo, cheiaPaginii } from "../../shared/scripts/todo-repo.js";
import { liceuDeschisStiut, aduLiceuDeschis, puneLiceuDeschis } from "../../shared/scripts/liceu-gate.js";
import { tutoringPupils, setPupilPermission } from "../../shared/scripts/pupils-repo.js";
import { punctajeSlot, mountPunctaje } from "./punctaje-jocuri.js";
import { bifeSlot, mountBife } from "./bife-elev.js";
import { raspundeSemnalarii } from "../../shared/scripts/runda-repo.js";
import { citesteRuta, scrieRuta, PARTI_LECTIE } from "./admin-nav.js";
import { boardPanelHtml, randuriDinLista, socoteala, cuDe } from "./admin-board.js";
import { materialulLectiei, felulMaterialului, areTabla } from "../../shared/scripts/board-material.js";
import { listAll as bankListAll, addRows as bankAddRows, deleteItem as bankDeleteItem,
  updateItem as bankUpdateItem, countByLesson as bankCountByLesson,
  cheia as bankCheia } from "../../shared/scripts/bank-repo.js";
// --- Small inline icons for the sidebar (single source, DRY) ----------
const NAV_ICONS = {
  forum: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 20l1.4-4.2A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>`,
  "pagina-mea": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>`,
  activitate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>`,
  exercitii: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h6v4a2 2 0 1 0 4 0V7h2a2 2 0 1 1 0 4h-1v6H5a1 1 0 0 1-1-1v-3a2 2 0 1 0 0-4z"/></svg>`,
  lectii: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/></svg>`,
  // „Scriu o lecție": creionul peste o foaie – scrisul, nu citirea.
  "scrie-lectie": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L13 14l-4 1 1-4z"/></svg>`,
  caiet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M13 8h3M13 12h3"/></svg>`,
  salvate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`,
  mesaje: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,
  jocuri: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 7h9a5.5 5.5 0 0 1 5.4 6.6l-.4 2a2.9 2.9 0 0 1-5.1 1.2L14.5 15h-5l-1.9 1.8a2.9 2.9 0 0 1-5.1-1.2l-.4-2A5.5 5.5 0 0 1 7.5 7z"/><path d="M8 9.8v3M6.5 11.3h3M15.3 12.3h.01M17.6 10.4h.01"/></svg>`,
  puncte: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M9 14l-1.5 7L12 18l4.5 3L15 14"/></svg>`,
  profil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.3-1.3L13.7 2h-3.4l-.3 2.5a7 7 0 0 0-2.3 1.3l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.3l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.3 1.3l.3 2.5h3.4l.3-2.5a7 7 0 0 0 2.3-1.3l2.3 1 2-3.4-2-1.5A7 7 0 0 0 19 12z"/></svg>`,
  provocare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
  clasament: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>`,
  grupuri: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5.5M21 20a6 6 0 0 0-4-5.7"/></svg>`,
  membri: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M19 8v6M22 11h-6"/></svg>`,
  insigne: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M9 14l-1.5 7L12 18l4.5 3L15 14"/></svg>`,
  admin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>`,
};

// ONE navigation, grouped — the old top tabs + sidebar were two competing
// systems and made wayfinding confusing. Everything now lives in the
// sidebar; a breadcrumb above the content always says where you are.
const NAV_GROUPS = [
  {
    title: "Comunitate",
    items: [
      { id: "forum", label: "Forum" },
      { id: "pagina-mea", label: "Pagina mea" },
      { id: "activitate", label: "Activitatea mea" },
      { id: "mesaje", label: "Mesaje" },
      { id: "exercitii", label: "Exerciții" },
    ],
  },
  {
    title: "Descoperă",
    items: [
      { id: "provocare", label: "Provocarea zilei" },
      { id: "clasament", label: "Clasament" },
      { id: "membri", label: "Membri" },
      { id: "grupuri", label: "Grupuri de studiu" },
      { id: "insigne", label: "Insigne" },
    ],
  },
  {
    title: "Spațiul meu",
    items: [
      { id: "lectii", label: "Lecțiile mele" },
      /* Se vede NUMAI la elevii cu dreptul „Lecții" (0089). Un buton pe care
         scrie ceva ce n-ai voie să faci e mai rău decât niciun buton. */
      { id: "scrie-lectie", label: "Scriu o lecție" },
      { id: "salvate", label: "Salvate" },
      { id: "caiet", label: "Caietul meu" },
      { id: "jocuri", label: "Jocuri" },
      { id: "puncte", label: "Puncte" },
      { id: "profil", label: "Profil" },
    ],
  },
];

// Flat list of every section id (for hash validation) + label lookup.
const ALL_SECTIONS = [...NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id)), "admin"];
/* Ce NU vede profesorul în bara din stânga. Două feluri de intrări:
   1. Cele ale JOCULUI, în care el nu intră: peretele lui, punctele, insignele,
      provocarea zilei (el o programează, n-o rezolvă), lecțiile lui terminate.
   2. Cele care au locul lor în tablou și aici s-ar repeta: „Exerciții" (le
      aprobă la „De hotărât”) și „Membri" (îi vede la Conturi, unde are și
      e-mailul, și data înscrierii).
   Elevii le văd pe toate mai departe: lista de față e numai a profesorului. */
const ADMIN_HIDDEN_SECTIONS = new Set([
  "pagina-mea", "puncte", "insigne", "provocare", "lectii", "exercitii", "membri",
  /* Punctajele tuturor sunt la el în tablou, la Jocuri. */
  "jocuri",
  /* Profesorul nu propune lecții, le publică: pentru el sunt la „De hotărât”,
     în tablou. */
  "scrie-lectie",
]);
// Every lesson in the "morfologie" domain — the "all of morphology" badge is
// earned only when ALL of them are really completed (lesson_progress).
const MORFOLOGIE_SLUGS = LESSONS.filter((l) => l.domain === "morfologie").map((l) => l.slug);

// What a GUEST may open: the public forum (read-only), the leaderboard,
// the daily challenge (a real taste, no points) and public profiles.
// Everything else invites them to join.
const GUEST_SECTIONS = new Set(["forum", "clasament", "provocare", "profil"]);

// Actions a guest may perform (read/view-only + the demo challenge).
// Anything else shows a friendly "join us" toast instead of failing silently.
const GUEST_ALLOWED_ACTIONS = new Set([
  "go", "nav-back", "feed-type", "feed-sort", "feed-more", "toggle-comments",
  "play-yt", "open-image", "lb-close", "lb-copy", "lb-save", "dismiss-notice",
  "challenge", "copy-profile-link", "date-iar",
]);

// A stand-in identity for guests, so "is this mine?" checks in the thread
// engine never match a real member's content.
const GUEST_USER = { id: -999, name: "Vizitator", initials: "?", color: "#94a3b8" };
const SECTION_LABELS = {
  ...Object.fromEntries(NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.id, i.label]))),
  admin: "Tablou",
};

const ACTION_ICONS = {
  like: `♥`,
  save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`,
  flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4c4-2 8 2 12 0v9c-4 2-8-2-12 0"/></svg>`,
  comment: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 20l1.4-4.2A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 15V3M8 7l4-4 4 4"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>`,
};

function parseYouTubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/)([\w-]{6,})/);
  return m ? m[1] : /^[\w-]{6,}$/.test(url) ? url : null;
}

function freshComposer() {
  return {
    type: "discutie", bg: "none", media: null, text: "",
    audience: "public", // "public" | "members" | "friends" | "private"
    ytOpen: false, typeOpen: false, bgOpen: false,
    // Group-creation fields (used when type === "grup")
    groupName: "", iconId: 0, iconOpen: false,
  };
}

export function renderCommunity(basePath = "") {
  const mount = document.getElementById("community");
  if (!mount) return;

  // The daily challenge is REAL now (Supabase `challenges` + the
  // solve_challenge RPC): it loads in loadFeed (state.challenge /
  // state.challengeSolve) and the SERVER decides correctness + points.
  const todayStr = () => new Date().toISOString().slice(0, 10);
  // Lifetime count of solved daily challenges (drives a badge — still local
  // until badges are derived from real data in a later batch).
  const SOLVED_KEY = "atelier_challenges_solved";
  const challengesSolved = () => Number(store.get(SOLVED_KEY, 0)) || 0;

  const state = {
    section: location.hash.slice(1) || "forum",
    // ONE unified post list (Facebook model): the forum shows every public
    // post; "Pagina mea" is just the filter of your own. Sorted newest-first.
    posts: [], // real posts load from Supabase (loadFeed) on first render
    members: [], // real member directory (surrogate ids, points desc) — leaderboard
    blockedIds: new Set(), // members I've blocked (their content is hidden)
    pointsHistory: [], // real points ledger (Puncte section)
    favorites: [], // real favorite lessons [{slug,title,href}]
    _feedLoaded: false,
    notes: [], // persistent notebook (Supabase; loaded in loadFeed)
    noteQuery: "",
    memberQuery: "", // "Membri" (discover) search
    editingNote: null, // note id being edited
    saved: new Set(), // real: populated from Supabase (saved_posts) in loadFeed
    feedLimit: 6, // forum pagination ("Încarcă mai mult")
    groupCreateOpen: false, // the "create group" composer in Grupuri
    proposed: [], // real exercises (pending + admin history) — loaded in loadFeed
    myApprovedEx: 0, // how many of my proposals were approved (badge)
    openComments: new Set(),
    playing: new Set(),
    composer: freshComposer(),
    exComposer: { open: false, lesson: LESSONS[0]?.title || "", kind: "choice" },
    thread: { openReplyId: null, openReactId: null, openEditId: null, warnId: null, warnMsg: null },
    activityTab: "primite",
    given: [], // "Oferite" — derived from my REAL posts/comments/likes/kudos
    myCounts: { posts: 0, comments: 0, likes: 0, given: 0 }, // real counts (badges)
    myLessons: new Set(), // lesson slugs I actually completed (lesson_progress)
    challengeAnswer: null, // revealed only after you answer (or to the teacher)
    exTab: "pending", // exercises section: "pending" | "history" (admin)
    exEditId: null, // proposal being edited by the admin (checked & polished)
    exEditWarn: null,
    histSort: { key: "date", dir: "desc" }, // history table sort
    histFilter: "all", // history table: "all" | "approved" | "rejected"
    challenge: null, // today's REAL challenge (loaded in loadFeed)
    challengeSolve: null, // my answer to it: { choice, correct } or null
    challengePending: false, // waiting for the server's verdict
    adminChallenges: [], // real challenges list (admin scheduling)
    groups: [], // real study groups (Supabase) — loaded (with posts) in loadFeed
    openGroup: null, // id of the group topic being viewed
    addMemberOpen: false,
    editingPost: null, // post id being edited (author or admin)
    editingGroup: false, // editing the open group's details (admin/creator)
    simLevel: null, // admin: simulate a level to preview the bar/frame
    simPrestige: 0, // admin: simulate prestige stars
    editingProfile: false, // profile edit mode
    needsName: false, // member must set first+last name before using the hub
    pickAvatar: undefined, // avatar chosen while editing (path or null)
    viewUser: null, // when set, the profile section shows this user's profile
    viewUserProfile: null, // { sid, loaded, data } — the viewed member's REAL profile (get_public_profile)
    // Forum discovery toolbar.
    feedQuery: "", // free-text search
    feedType: "all", // "all" | a POST_TYPES key
    feedSort: "new", // "new" | "top"
    // Inline notices/warnings (profanity filter & co).
    notice: null, // message shown under the post composer
    commentWarn: null, // { postId, msg } under a post's comment box
    exWarn: null, // under the exercise proposal composer
    groupWarn: null, // under the group post composer
    profileWarn: null, // in the profile edit form
    // Admin dashboard.
    adminTab: "acasa", // vezi INTRARI din admin-nav.js
    adminLesson: null, // lecția deschisă, cu partea ei („tabla" | „exercitii")
    adminPart: null,
    adminExam: null,   // examenul deschis la Teste
    adminPupil: null,  // elevul din fișă (uuid)
    adminGata: false,  // au venit datele tabloului? până atunci scrie „Se încarcă…”, nu „Nimic de hotărât”
    tabFel: felulTabloului() || "mozaic", // înfățișarea: „mozaic" | „usi"
    tabFelAles: false, // a umblat acum la comutator? atunci nu i-o mai schimbă ce e ținut pe server
    hotAleasa: null,   // hotărârea deschisă („fel:id")
    hotCiorne: new Map(), // cheia hotărârii → { nota, text }, cât nu s-au salvat
    exCiorne: new Map(), // id-ul exercițiului → îndreptarea care nu s-a salvat
    hotAscunse: new Set(), // cele abia hotărâte, cât mai merge „Anulează”
    hotIstoric: false,
    drepturiMed: new Map(), // uuid → { explicatii, explicatiiDrept, etichetare }, la cei de la meditații
    todos: { note: [], motiv: null, gata: false },
    liceu: liceuDeschisStiut(),
    dashSerie: "sessions", // ce arată graficul din Statistici
    chForm: null,      // provocarea care se scrie acum
    chSapt: 0,         // săptămâna din program: 0 = asta, 1 = următoarea
    bankCounts: {},  // slug de lecție → câte intrări are în bancă
    // Panoul „Tablă": tot ce e nesalvat stă AICI, nu în pagină, fiindcă panoul
    // se redesenează întreg la fiecare bifă.
    bk: { lectie: null, kind: null, text: "", staged: [], banca: [], incarc: false,
          nota: "", notaBuna: false,
          // Filtrele tabelului băncii de acum (cel de sub „Importă").
          q: "", fFel: null, fEt: "", fNiv: "", sort: { key: "nou", dir: "desc" } },
    dash: null,           // dashboard aggregates (server-side), null until loaded
    // Tabelul din Conturi (admin-conturi.js): sortarea, filtrul, câți pe pagină,
    // coloanele și pragul de inactivitate. Se citesc din browser la prima
    // deschidere a filei, când contul e sigur cunoscut.
    conturi: null,
    adminUsers: [], // REAL members (Supabase) for the admin „Utilizatori" list
    contentReports: [], // REAL open reports (posts/comments/test items/exercises)
    reportItems: {},    // id → full test item behind a flagged-item report
    explanationQueue: [],  // explicații propuse de elevii de la meditații, în așteptare
    bonusQs: [],        // flying bonus questions (teacher-authored)
    downloads: [],      // downloadable tests (files on the teacher's Drive)
    settings: {},       // private settings: Drive key + folder per category
    driveFiles: {},     // slug → { loading, error, files } after a „Încarcă"
    profanityTerms: [], // admin-managed custom filtered words
    heldContent: [], // posts/comments held by the profanity filter (admin review)
    gateOff: false, // pre-launch gate kill-switch (app_flags.gate_off)
    chWarn: null,
    lightbox: null, // { postId, i } — the enlarged post image
    prevNav: null, // one-step "←" snapshot (section/group/profile)
    postMenu: null, // post id with the "⋯" menu open
    composerOpen: false, // collapsed by default — expands on focus/click
    exPreview: false, // live preview of the exercise being proposed (hub)
    pendingPostUuid: null, // #post/<uuid> deep link → open that post after the feed loads
    eventAccessUuids: new Set(), // members the teacher marked for the PLANNER
    /* Cine are voie să scrie lecții (0089). Mulțime adusă SEPARAT de lista de
       conturi, ca pagina să meargă și înainte ca migrarea să fie aplicată: pe
       o bază veche, cererea cade singură și mulțimea rămâne goală, adică doar
       butoanele sunt stinse. */
    lessonAuthorUuids: new Set(),
    lessonQueue: [],       // propunerile de lecții în așteptare
    canLesson: false,      // am eu dreptul de a propune lecții? (întrebat de bază)
  };
  // Mesajele stau din 1 dec. 2026 în chat (mesagerie.js): „Mesaje” din bara laterală îl
  // deschide, iar numărul de lângă el e al chatului (ținut la zi mai jos, fără redesenare).
  const unreadMsgCount = () => stareChat().necitite || 0;
  window.addEventListener("atelier:mesaje", () => {
    const b = document.querySelector('.cx-side__item[data-id="mesaje"]');
    if (!b) return;
    b.querySelector(".cx-side__badge")?.remove();
    const n = unreadMsgCount();
    if (n) b.insertAdjacentHTML("beforeend", `<span class="cx-side__badge" title="Mesaje necitite">${n}</span>`);
  });
  // Deep links into the admin panel: #admin/moderare, #admin/lectii/<slug>/tabla…
  // Citirea și scrierea adresei stau în admin-nav.js; aici rămâne legătura cu starea.
  function applyAdminHash() {
    const ruta = citesteRuta(location.hash);
    if (!ruta) return false;
    if (!isAdmin()) {
      state.section = "forum";
      return true;
    }
    state.section = "admin";
    state.adminTab = ruta.tab;
    state.adminLesson = ruta.lectie;
    state.adminPart = ruta.parte;
    state.adminExam = ruta.examen;
    state.adminPupil = ruta.elev;
    return true;
  }

  if (!applyAdminHash()) {
    if (!ALL_SECTIONS.includes(state.section)) state.section = "forum";
    if (state.section === "admin" && !isAdmin()) state.section = "forum";
  }

  // Shareable deep link: ...#u/<slug> opens that member's profile directly.
  applyUserHash();
  function applyUserHash() {
    const h = location.hash.slice(1);
    if (!h.startsWith("u/")) return false;
    const u = userBySlug(decodeURIComponent(h.slice(2)));
    state.section = "profil";
    state.viewUser = u && u.id !== CURRENT_USER.id ? u.id : null;
    loadViewUser(state.viewUser); // fetch their REAL profile (get_public_profile)
    return true;
  }

  // Legăturile vechi spre mesaje (#mesaje, #msg/<uuid>, din e-mailuri ori semne de carte)
  // deschid chatul; pagina rămâne pe Forum.
  applyMsgHash();
  function applyMsgHash() {
    const h = location.hash.slice(1);
    if (h !== "mesaje" && !h.startsWith("msg/")) return false;
    let uuid = null;
    try { uuid = h.startsWith("msg/") ? decodeURIComponent(h.slice(4)) : null; } catch { /* legătură stricată */ }
    if (state.section === "mesaje" || !ALL_SECTIONS.includes(state.section)) state.section = "forum";
    history.replaceState(null, "", `#${state.section}`);
    if (uuid && isLoggedIn()) scrieInChat(uuid, { de: "semn" });
    else deschideChat({ de: "semn" });
    return true;
  }

  // Notification deep link: ...#post/<post-uuid> → open the EXACT post once the
  // feed has loaded (resolved to its numeric surrogate id).
  applyPostHash();
  function applyPostHash() {
    const h = location.hash.slice(1);
    if (!h.startsWith("post/")) return false;
    state.section = "forum";
    state.pendingPostUuid = decodeURIComponent(h.slice(5));
    return true;
  }

  // findPost searches the unified feed and every group topic's posts, so
  // the shared like/comment/share/thread handlers work everywhere.
  const allPosts = () => [...state.posts, ...state.groups.flatMap((g) => g.posts)];
  const findPost = (id) => allPosts().find((p) => p.id === id);
  const findGroup = (id) => state.groups.find((g) => g.id === id);
  const canAddMembers = (g) =>
    isAdmin() || g.creatorId === CURRENT_USER.id || g.adderIds.includes(CURRENT_USER.id) ||
    (g.allowMembersAdd && g.memberIds.includes(CURRENT_USER.id));

  // Whether I'm allowed to see this post (audience gate, used everywhere a
  // post could surface: feed, spotlight, urmărite, profiles — no leaks).
  // Guests see ONLY public posts — so "🌐 Public" finally means public.
  const canSeePost = (p) => {
    if (!isLoggedIn()) return p.audience === "public";
    if (isAdmin() || p.authorId === CURRENT_USER.id) return true;
    if (p.audience === "private") return false;
    if (p.audience === "friends") return isFriend(p.authorId);
    return true; // public + members (and I'm logged in)
  };

  // A user's wall = their posts from the unified feed that I may see.
  // Group posts stay INSIDE their group (they never leak onto walls).
  const wallPostsOf = (id) => state.posts.filter((p) => p.authorId === id && p.surface === "wall" && canSeePost(p));

  // Remove a post from wherever it lives; reshares of it disappear too
  // (a share without its original is meaningless).
  function removePost(id) {
    for (const coll of [state.posts, ...state.groups.map((g) => g.posts)]) {
      const i = coll.findIndex((p) => p.id === id);
      if (i >= 0) {
        coll.splice(i, 1);
        state.posts = state.posts.filter((p) => p.shareOf !== id);
        return true;
      }
    }
    return false;
  }
  // The author (or admin) manages a post; members may report others'.
  // Guests manage nothing (they only borrow the id-0 mock identity).
  const canManagePost = (p) => isLoggedIn() && (isAdmin() || p.authorId === CURRENT_USER.id);
  // The creator of the OPEN group may moderate (delete) posts inside it — but not
  // EDIT them (canEditPost stays author/admin only). RLS enforces it server-side (0039).
  const isOpenGroupMine = () => { const g = findGroup(state.openGroup); return !!g && g.creatorId === CURRENT_USER.id; };
  // In a group topic I created, every post shown belongs to that group → I can moderate it.
  const canModeratePost = (p) => canManagePost(p) || (isLoggedIn() && state.section === "grupuri" && !!state.openGroup && isOpenGroupMine());
  const canPinHere = () => state.section === "grupuri" && !!state.openGroup && isOpenGroupMine();
  // The author may EDIT only in the 5-minute typo window (then delete-only);
  // admin edits anytime. Same rule as comments (Marius's rule).
  // A game-made capture is never editable — not even by the teacher. Its whole
  // value is that it shows the item exactly as it was solved; an editable copy
  // could be doctored and would still wear the „item" framing. Deleting it
  // stays allowed, and the server enforces the same rule (migration 0046).
  const canEditPost = (p) =>
    !p.generated && (isAdmin() || (canManagePost(p) && Date.now() - (p.createdAt || 0) < EDIT_WINDOW_MS));

  // Profanity gate for one text field: returns the offending words.
  const moderate = (text) => findProfanity(text || "");

  // The teacher marks a reply correct → the SERVER flips the flag AND awards
  // (or takes back) the author's points via mark_comment_correct (cheat-safe,
  // idempotent, persisted). Only the admin can mark; his OWN replies earn
  // nothing (he isn't in the game).
  function awardCorrect(c, nowCorrect) {
    if (!isAdmin()) return;
    markCommentCorrect(c.id, nowCorrect); // REAL: persisted + points on the server
    const mine = c.authorId === CURRENT_USER.id; // the teacher's own reply
    showToast(
      mine
        ? nowCorrect ? "✓ Marcat corect (răspunsul tău — fără puncte)" : "Marcaj retras"
        : nowCorrect
          ? `✓ Marcat corect — ${c.name} primește +${CORRECT_REWARD} puncte`
          : `Marcaj retras — ${CORRECT_REWARD} puncte retrase de la ${c.name}`,
      { kind: nowCorrect ? "success" : "info" }
    );
  }

  // Tiny audit trail: the admin's last actions, so "Prezentare" can show
  // the community's pulse at a glance. (Mock: store.js, capped at 20.)
  function logAdmin(text) {
    const log = store.get("atelier_admin_log", []);
    log.unshift({ t: Date.now(), text });
    store.set("atelier_admin_log", log.slice(0, 20));
  }

  // Resolve an activity entry to its source post: live entries carry a
  // postId; seeds carry a distinctive text fragment (postMatch).
  function resolveActivityPostId(a) {
    if (a.postId && findPost(a.postId)) return a.postId;
    if (a.postMatch) {
      const p = allPosts().find((x) => String(x.text).includes(a.postMatch));
      if (p) return p.id;
    }
    return null;
  }

  // Jump to a post from anywhere (activity rows): opens the right section
  // (forum or its group), expands the comments, scrolls and flashes it.
  function goToPost(id) {
    const inFeed = state.posts.some((p) => p.id === id);
    const group = inFeed ? null : state.groups.find((g) => g.posts.some((p) => p.id === id));
    if (!inFeed && !group) return;
    remember();
    if (group) {
      state.section = "grupuri";
      state.openGroup = group.id;
    } else {
      state.section = "forum";
      // The post must actually be visible: reset any filters hiding it.
      state.feedQuery = "";
      state.feedType = "all";
    }
    state.openComments.add(id);
    history.replaceState(null, "", `#${state.section}`);
    render();
    const card = mount.querySelector(`article[data-post-id="${id}"]`);
    if (card) {
      card.scrollIntoView({ block: "center", behavior: "smooth" });
      card.classList.add("post--flash");
      setTimeout(() => card.classList.remove("post--flash"), 1600);
    }
  }

  // Reshare toggle — used by the post footer AND the image lightbox (DRY).
  // Creates/removes the wrapper post on my wall and confirms with a toast.
  function toggleShare(p) {
    if (!p || p.shareOf || p.inGroup || p.audience !== "public") return; // only public posts travel
    p.sharedByMe = !p.sharedByMe;
    p.shares += p.sharedByMe ? 1 : -1;
    if (p.sharedByMe) {
      // A REAL reshare: a wrapper post lands on my wall (and the feed).
      state.posts.unshift({
        id: nextId(),
        authorId: CURRENT_USER.id,
        name: CURRENT_USER.name,
        initials: CURRENT_USER.initials,
        color: CURRENT_USER.color,
        createdAt: Date.now(),
        time: "acum",
        type: p.type,
        bg: "none",
        audience: "public",
        text: "",
        media: null,
        likes: 0,
        likedByMe: false,
        shares: 0,
        sharedByMe: false,
        followed: false,
        comments: [],
        surface: "forum",
        shareOf: p.id,
      });
      showToast("↪ Redistribuit — postarea apare acum pe Pagina ta", { kind: "success" });
    } else {
      // Un-share removes my wrapper.
      state.posts = state.posts.filter((x) => !(x.shareOf === p.id && x.authorId === CURRENT_USER.id));
      showToast("Redistribuirea a fost anulată");
    }
  }

  // "Raportează" on a post/comment → the admin's moderation queue. The
  // flag is remembered on the item so the button turns inert.
  function reportPost(p) {
    if (p.authorId === CURRENT_USER.id || p.reportedByMe) return;
    p.reportedByMe = true;
    reportPostBySurrogate(p.id); // REAL: persisted to the `reports` table for the profesor
  }
  function reportComment(c) {
    if (c.reportedByMe) return;
    confirmDialog("Comentariul va fi trimis profesorului spre verificare.", { title: "Raportezi comentariul?", okLabel: "Raportează" }).then((ok) => {
      if (!ok) return;
      c.reportedByMe = true;
      reportCommentBySurrogate(c.id); // REAL: persisted to the `reports` table
      showToast("⚑ Semnalat — profesorul va arunca o privire", { kind: "success" });
      render();
    });
  }

  const avatar = (init, color, cls = "") =>
    `<span class="cx-av ${cls}" style="--a:${color}">${init}</span>`;

  // Wrap an avatar in a level-styled ring with level + streak badges — used
  // everywhere a user's name & avatar appear (global consistency). Both the
  // data (userMeta) and the badge markup (badgeHtml) come from the shared
  // badges.js, so the leaderboard, hub and threads never drift apart.
  // Presence: green dot = active now, red = offline. "Me" is always here.
  const isUserOnline = (id) =>
    id === CURRENT_USER.id ? true : isOnlineSince((userById(id) || {}).lastSeen);
  const presenceDot = (id) =>
    isProfessor(id)
      ? "" // the teacher isn't part of presence — no online/offline dot
      : `<span class="cx-presence${isUserOnline(id) ? " is-on" : ""}" title="${isUserOnline(id) ? "activ acum" : "offline"}" aria-hidden="true"></span>`;

  const badged = (id, inner) => {
    // The teacher wears no level ring / badges — he's not in the game.
    if (isAdmin() && id === CURRENT_USER.id) return `<span class="cx-avwrap">${inner}${presenceDot(id)}</span>`;
    const m = userMeta(id);
    return `<span class="cx-avwrap">
        <span class="cx-ring" style="--ring:${m.fill}">${inner}</span>
        ${badgeHtml(m, "cx-bdg")}
        ${presenceDot(id)}
      </span>`;
  };

  // The current user's avatar — the chosen gif if set, else the initials.
  const meAvatar = (cls = "") => {
    const inner = MY_PROFILE.avatar
      ? `<span class="cx-av cx-av--gif ${cls}" style="background-image:url('${basePath}${MY_PROFILE.avatar}')" role="img" aria-label="Avatarul meu"></span>`
      : `<span class="cx-av ${cls}" style="--a:${CURRENT_USER.color}">${CURRENT_USER.initials}</span>`;
    return badged(CURRENT_USER.id, inner);
  };

  // Any user's avatar: the current user's chosen one, or a stable mock gif
  // for the other (seed) members — always ringed + badged.
  const userAvatar = (id, cls = "") => {
    if (id === CURRENT_USER.id) return meAvatar(cls);
    const u = userById(id) || {};
    // Real (Supabase) users show their CHOSEN gif if they picked one, else
    // initials in their colour. Seed users use a stable mock gif.
    const inner = u.real
      ? (u.avatar
          ? `<span class="cx-av cx-av--gif ${cls}" style="background-image:url('${basePath}${u.avatar}')" role="img" aria-label="${escapeHtml(u.name || "")}"></span>`
          : `<span class="cx-av ${cls}" style="--a:${u.color || "#7c5cff"}">${escapeHtml(u.initials || "?")}</span>`)
      : `<span class="cx-av cx-av--gif ${cls}" style="background-image:url('${basePath}${avatarForUser(id)}')" role="img" aria-label="${escapeHtml(u.name || "")}"></span>`;
    return badged(id, inner);
  };

  // Avatar URL for a thread comment's author (used by renderThread).
  // Real users → their chosen gif (or null = initials); seed → a mock gif.
  const avatarUrlFor = (id) => {
    if (id === CURRENT_USER.id) return MY_PROFILE.avatar ? `${basePath}${MY_PROFILE.avatar}` : null;
    const u = userById(id) || {};
    if (u.real) return u.avatar ? `${basePath}${u.avatar}` : null;
    return `${basePath}${avatarForUser(id)}`;
  };

  // A clickable label linking a proposal back to its source lesson page.
  // Falls back to plain text if the proposal has no known lesson slug.
  const lessonLink = (e) =>
    e.lessonSlug
      ? `<a class="cx-lessonlink" href="${basePath}${lessonHrefBySlug(e.lessonSlug)}" title="Mergi la lecția „${escapeHtml(e.lessonTitle)}”">📘 ${escapeHtml(e.lessonTitle)}</a>`
      : `<span class="cx-muted">${escapeHtml(e.lessonTitle)}</span>`;

  // ---- Friend graph helpers (mock, read/write MY_PROFILE arrays) ----
  const isFriend = (id) => MY_PROFILE.friendIds.includes(id);
  const reqIncoming = (id) => MY_PROFILE.friendReqIncoming.includes(id);
  const reqOutgoing = (id) => MY_PROFILE.friendReqOutgoing.includes(id);

  // The teacher/admin account. Their name & avatar are shown with a
  // "Profesor" tag and are NOT clickable — students must never be routed to
  // an admin surface. (Real role check still happens in the handlers.)
  // The professor = the ADMIN (by role), NOT "whoever is logged in". For me
  // (id 0) that's only true when I'm the admin; for other users it's their
  // real role. (Fixes a regular member showing up tagged "Profesor".)
  const isProfessor = (id) =>
    id === CURRENT_USER.id ? isAdmin() : (userById(id) || {}).role === "admin";
  const teacherTag = `<span class="cx-teacher" title="Profesor · cadru didactic">🎓 Profesor</span>`;

  // A user still exists (0 = me/professor; otherwise must be in the user
  // table). Deleted accounts keep their content, but every link to their
  // profile degrades to plain text.
  const userExists = (id) => id === CURRENT_USER.id || !!userById(id);

  // Every user link points to the shareable profile deep link (same page on
  // the hub → just the hash). The professor is never linkable; neither is a
  // deleted account.
  const profileHref = (id) => `#u/${slugForUser(id)}`;
  const userProfileHref = (id) => (isProfessor(id) || !userExists(id) ? null : profileHref(id));

  // Wrap an avatar in a real link to that user's profile — except the
  // professor's (inert) and deleted accounts' (inert too).
  const avatarLink = (id, cls = "") =>
    isProfessor(id)
      ? `<span class="cx-avteacher" title="Profesor">${userAvatar(id, cls)}</span>`
      : !userExists(id)
        ? `<span title="Cont șters">${userAvatar(id, cls)}</span>`
        : `<a class="cx-avlink" href="${profileHref(id)}" title="Vezi profilul">${userAvatar(id, cls)}</a>`;

  // A user name as a real link to their profile — except the professor's
  // (inert text + "Profesor" tag) and deleted accounts' (plain text).
  const userNameLink = (id, name, extraCls = "") =>
    isProfessor(id)
      ? `<span class="cx-username ${extraCls}">${teacherTag}</span>`
      : !userExists(id)
        ? `<span class="cx-username ${extraCls}" title="Cont șters">${escapeHtml(name)}</span>`
        : `<a class="cx-userlink ${extraCls}" href="${profileHref(id)}">${escapeHtml(name)}</a>`;

  // ---- @mentions plumbing ----
  // Render-time: "@Nume Prenume" in post/comment text becomes a real
  // profile link (professor & deleted accounts stay plain highlights).
  const decorateText = (text) => linkifyMentions(text, (u) => userProfileHref(u.id));

  // Can this friend SEE the post the mention lives on? (audience gate)
  const mentionEligibleForPost = (post) => (u) => {
    if (post.inGroup) {
      const g = state.groups.find((x) => x.posts.some((p) => p.id === post.id));
      return g && g.memberIds.includes(u.id) ? true : "nu e membru al acestui grup";
    }
    if (post.audience === "private")
      return "postarea e privată — n-o vede nimeni altcineva";
    if (post.audience === "friends" && post.authorId !== CURRENT_USER.id)
      return "postarea e doar pentru prietenii autorului, iar el/ea s-ar putea să n-o vadă";
    return true;
  };
  const mentionMsg = (bad) =>
    `Nu-l poți menționa pe @${bad[0].user.name}: ${bad[0].reason}.`;

  // A published text with @mentions sends each mentioned friend a REAL
  // notification (notify_mention RPC — the server forces the actor to be you
  // and enforces the friends-only rule).
  function notifyMentions(text, context) {
    for (const u of mentionsIn(text)) {
      notifyMention(u.id, String(text).slice(0, 90), context);
    }
  }

  // The four audience levels. Server-side RLS is what actually enforces them
  // (migration 0042); this is the label + picker the pupil sees.
  const AUD_META = {
    public: { icon: "🌐", label: "Public", title: "Vizibilă tuturor, chiar și vizitatorilor" },
    members: { icon: "🎓", label: "Elevii cu cont", title: "Vizibilă doar celor conectați" },
    friends: { icon: "👥", label: "Prieteni", title: "Vizibilă doar prietenilor tăi" },
    private: { icon: "🔒", label: "Doar eu", title: "Vizibilă doar ție" },
  };
  const audienceBadge = (a) => {
    const m = AUD_META[a] || AUD_META.public;
    return `<span class="post__aud" title="${m.title}">${m.icon} ${m.label}</span>`;
  };
  const audiencePicker = (a) => {
    const opt = (key) => {
      const m = AUD_META[key];
      return `<button type="button" class="cx-audopt${a === key ? " on" : ""}" data-action="set-audience" data-key="${key}" title="${m.title}">${m.icon} ${m.label}</button>`;
    };
    return `<div class="cx-audience" title="Cine vede postarea">${opt("public")}${opt("members")}${opt("friends")}${opt("private")}</div>`;
  };

  // ---------- Guest bits ----------
  // Instead of a wall, guests get the real (read-only) forum plus friendly
  // invitations exactly where an account would unlock something.
  function guestComposerInvite() {
    return `
      <div class="cx-guestinvite">
        <span>👋 Citești forumul ca vizitator. Cu un cont poți posta, comenta, câștiga puncte și streak.</span>
        <a class="btn btn--primary btn--sm" href="${basePath}comunitate/login/">Creează cont / Conectează-te</a>
      </div>`;
  }
  function guestGateCard(title, sub) {
    return `
      ${sectionHead(title, sub)}
      <div class="cx-gate">
        <div class="cx-gate__glow" aria-hidden="true"></div>
        <div class="cx-gate__mascot" aria-hidden="true">${mascotSvg("hello", 110)}</div>
        <h2>Zona asta e doar a membrilor</h2>
        <p>Fă-ți cont gratuit și primești pagina ta, caietul, punctele, streak-ul — tot tacâmul.</p>
        <div class="cx-gate__actions">
          <a class="btn btn--primary" href="${basePath}comunitate/login/">Conectează-te cu Google</a>
        </div>
      </div>`;
  }

  // ---------- Sidebar ----------
  function sidebar() {
    // Profesorul are, sus, un buton spre tabloul lui, cu câte lucruri îl așteaptă.
    // "Activitatea mea" shows unread notifications.
    // GUESTS get a slim, read-only navigation + a join card.
    const guest = !isLoggedIn();
    const attention = isAdmin() ? hotararile().length : 0;
    const unread = guest ? 0 : unreadActivityCount();
    const friendReqs = guest || isAdmin() ? 0 : MY_PROFILE.friendReqIncoming.length;
    const groupNews = guest ? 0 : state.groups.filter(groupHasNews).length;
    const badgeFor = (id) =>
      id === "activitate" && unread
        ? `<span class="cx-side__badge" title="Notificări necitite">${unread}</span>`
        : id === "profil" && friendReqs
          ? `<span class="cx-side__badge" title="Cereri de prietenie în așteptare">${friendReqs}</span>`
          : id === "grupuri" && groupNews
            ? `<span class="cx-side__badge" title="Grupuri cu activitate nouă">${groupNews}</span>`
            : id === "mesaje" && !guest && unreadMsgCount()
              ? `<span class="cx-side__badge" title="Mesaje necitite">${unreadMsgCount()}</span>`
              : id === "admin" && attention
                ? `<span class="cx-side__badge" title="De hotărât">${attention}</span>`
                : "";
    const navGroups = [
      ...(isAdmin() ? [{ title: "Administrare", items: [{ id: "admin", label: "Tablou" }] }] : []),
      ...NAV_GROUPS.map((g) => ({
        ...g,
        // The teacher's sidebar hides the member-only, gamified sections;
        // a guest's shows only what guests may open.
        items: g.items.filter((i) => {
          /* Dreptul de a scrie lecții se dă pe cont, deci intrarea lui apare
             numai la cine îl are. Îl spune baza (`poate_propune_lectie`), nu
             ghicim din profil. */
          if (i.id === "scrie-lectie" && !state.canLesson) return false;
          return guest ? GUEST_SECTIONS.has(i.id) && i.id !== "profil" : !isAdmin() || !ADMIN_HIDDEN_SECTIONS.has(i.id);
        }),
      })).filter((g) => g.items.length),
    ];
    const groups = navGroups
      .map(
        (g) => `<div class="cx-side__group${g.title === "Administrare" ? " cx-side__group--admin" : ""}">
          <p class="cx-side__title">${g.title}</p>
          ${g.items
            .map(
              (s) => `<button class="cx-side__item${s.id === state.section ? " on" : ""}"${s.id === state.section ? ' aria-current="page"' : ""} data-action="go" data-id="${s.id}">
                <span class="cx-side__icon">${NAV_ICONS[s.id]}</span>
                <span class="cx-side__label">${s.label}</span>
                ${badgeFor(s.id)}
              </button>`
            )
            .join("")}
        </div>`
      )
      .join("");

    // (The role preview switch moved to the discreet global 🎭 button.)
    const meBox = guest
      ? `<div class="cx-side__me cx-side__me--guest">
           <span class="cx-av" style="--a:#94a3b8">?</span>
           <div class="cx-side__meid">
             <b>Vizitator</b>
             <a class="cx-side__join" href="${basePath}comunitate/login/">Creează cont →</a>
           </div>
         </div>
         <div class="cx-side__sell">
           <p class="cx-side__selltitle">Cu un cont primești:</p>
           <span class="cx-side__sellrow">🏅 puncte, niveluri și insigne</span>
           <span class="cx-side__sellrow">🔥 streak zilnic + provocări</span>
           <span class="cx-side__sellrow">🐌 loc în clasament (și poke!)</span>
           <span class="cx-side__sellrow">📓 caiet personal + progres salvat</span>
         </div>`
      : `<div class="cx-side__me">
           ${meAvatar("cx-av--lg")}
           <div class="cx-side__meid">
             <b>${isAdmin() ? "🎓 Profesor" : escapeHtml(CURRENT_USER.name)}${isAdmin() ? ' <span class="cx-adminchip">admin</span>' : ""}</b>
             <span class="cx-side__mini">
               ${isAdmin()
                 ? `<span>🎓 profesor · fără puncte</span>`
                 : `<span class="cx-flame">🔥 ${MY_PROFILE.streak}</span> · <span>${MY_PROFILE.points} pct</span>`}
             </span>
           </div>
         </div>`;

    return `
      <aside class="cx-side">
        ${meBox}
        <nav class="cx-side__nav">${groups}</nav>
      </aside>`;
  }

  // ---------- Post composer (forum + wall). Choosing the "Grup" type turns
  // it into a group-topic creator (name + one of 30 animated icons). -------
  function composer() {
    const c = state.composer;
    const isGroup = c.type === "grup";

    // Collapsed by default — one friendly line; the full toolkit (type,
    // background, media, audience) unfolds only when you actually write.
    if (!state.composerOpen && !isGroup && !c.text && !c.media) {
      return `
        <button type="button" class="cx-composer cx-composer--collapsed" data-action="composer-open">
          ${meAvatar()}
          <span class="cx-composer__hint">La ce te gândești? Scrie, întreabă, laudă-te…</span>
        </button>`;
    }

    const types =
      POST_TYPES.map(
        (t) => `<button type="button" class="cx-type${c.type === t.key ? " on" : ""}" data-action="set-type" data-key="${t.key}"
            style="--t:${t.color}" title="${t.hint}"><span class="cx-type__ic">${t.icon}</span><span>${t.label}</span></button>`
      ).join("") +
      `<button type="button" class="cx-type cx-type--group${isGroup ? " on" : ""}" data-action="set-type" data-key="grup"
          style="--t:#0891b2" title="Creează un topic de grup"><span class="cx-type__ic">${NAV_ICONS.grupuri}</span><span>Grup</span></button>`;

    // Group-creation extras
    const gi = groupIcon(c.iconId);
    const groupUI = isGroup
      ? `<div class="cx-grouprow">
           <button type="button" class="cx-iconpick" data-action="toggle-icon" title="Alege un icon pentru grup">
             <span class="gi gi--${gi.anim}">${gi.char}</span>
           </button>
           <input class="cx-input" id="cx-group-name" placeholder="Numele grupului…" value="${escapeHtml(c.groupName)}" />
         </div>
         ${c.iconOpen
           ? `<div class="cx-icongrid">${GROUP_ICONS.map(
               (ic) => `<button type="button" class="cx-iconopt${ic.id === c.iconId ? " on" : ""}" data-action="set-icon" data-id="${ic.id}"><span class="gi gi--${ic.anim}">${ic.char}</span></button>`
             ).join("")}</div>`
           : ""}`
      : "";

    const swatches = POST_BACKGROUNDS.map(
      (b) => `<button type="button" class="cx-swatch${c.bg === b.key ? " on" : ""}" data-action="set-bg" data-key="${b.key}"
          style="--sw:${b.swatch}" title="${b.label}" aria-label="${b.label}"></button>`
    ).join("");

    const media = isGroup ? "" : mediaPreview(c.media, true);
    const ytRow =
      !isGroup && c.ytOpen
        ? `<div class="cx-ytrow">
             <input class="cx-input" id="cx-yt-url" placeholder="Lipește linkul YouTube (se redă doar la click)…" />
             <button type="button" class="btn-mini" data-action="add-yt">Adaugă</button>
           </div>`
        : "";

    const tint = postBackground(c.bg);
    const tintStyle =
      isGroup || c.bg === "none" ? "" : `style="background:linear-gradient(135deg,${tint.from},${tint.to})"`;

    const tools = isGroup
      ? ""
      : `<div class="cx-composer__tools">
            <button type="button" class="cx-tool${c.ytOpen ? " on" : ""}" data-action="toggle-yt" title="Adaugă un clip YouTube">▶️ YouTube</button>
            <span class="cx-swatches" title="Culoare de fundal">${swatches}</span>
          </div>`;

    return `
      <div class="cx-composer" ${tintStyle}>
        <div class="cx-composer__top">
          ${meAvatar()}
          <textarea class="cx-input cx-composer__text" id="cx-post-text" rows="2"
            placeholder="${isGroup ? "Descrie pe scurt grupul (opțional)…" : "Împarte o idee, o întrebare sau o reușită cu comunitatea…"}">${escapeHtml(c.text)}</textarea>
        </div>
        ${groupUI}
        ${media}
        ${ytRow}
        <div class="cx-composer__types">${types}</div>
        <div class="cx-composer__bar">
          ${tools || "<span></span>"}
          <div class="cx-composer__send">
            ${isGroup ? "" : audiencePicker(c.audience)}
            <button type="button" class="btn btn--primary btn--sm" data-action="publish">${isGroup ? "Creează grupul" : "Publică"}</button>
          </div>
        </div>
      </div>`;
  }

  function mediaPreview(media, editable) {
    if (!media) return "";
    if (media.kind === "youtube") {
      return `<div class="cx-mediaprev">
          <span class="cx-mediaprev__yt">▶ YouTube: ${escapeHtml(media.title || media.videoId)}</span>
          ${editable ? `<button type="button" class="cx-x" data-action="clear-media" aria-label="Elimină">×</button>` : ""}
        </div>`;
    }
    return "";
  }

  // ---------- One post card (shared) ----------
  function postMedia(post) {
    if (!post.media) return "";
    if (post.media.kind === "youtube") {
      const id = post.media.videoId;
      if (state.playing.has(post.id)) {
        return `<div class="post__yt post__yt--live">
            <iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"
              title="${escapeHtml(post.media.title || "YouTube")}" allow="autoplay; encrypted-media" allowfullscreen loading="lazy"></iframe>
          </div>`;
      }
      return `<button type="button" class="post__yt post__yt--facade" data-action="play-yt" data-id="${post.id}" aria-label="Redă clipul">
          <img class="post__yt__thumb" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.style.display='none'" />
          <span class="post__yt__play" aria-hidden="true">▶</span>
          <span class="post__yt__title">${escapeHtml(post.media.title || "Clip YouTube")}</span>
        </button>`;
    }
    return "";
  }

  // ---------- Image lightbox ----------
  // Click a post image → it grows to (near) full screen with floating
  // actions: copy, save, share (the post), reply (about that image).
  // A click on the image or outside it closes; Esc works too.
  function lightboxHtml() {
    if (!state.lightbox) return "";
    const p = findPost(state.lightbox.postId);
    const im = p?.media?.images?.[state.lightbox.i];
    if (!p || !im) return "";
    const real = !!im.src;
    // Resharing is off until the author-consent flow (needs notifications):
    // a post can't be pushed to the forum without its author's approval.
    const canShare = false;
    const visual = real
      ? `style="background-image:url('${im.src}')"`
      : `style="background:${im.gradient}"`;
    // Arrows between the post's images (keyboard ←/→ works too).
    const total = p.media.images.length;
    const arrows = total > 1
      ? `<button type="button" class="cx-lightbox__arrow cx-lightbox__arrow--prev" data-action="lb-prev" aria-label="Imaginea anterioară">‹</button>
         <button type="button" class="cx-lightbox__arrow cx-lightbox__arrow--next" data-action="lb-next" aria-label="Imaginea următoare">›</button>
         <span class="cx-lightbox__count">${state.lightbox.i + 1} / ${total}</span>`
      : "";
    return `
      <div class="cx-lightbox" data-action="lb-close" role="dialog" aria-modal="true" aria-label="Imagine mărită">
        ${arrows}
        <figure class="cx-lightbox__fig">
          <div class="cx-lightbox__img${real ? "" : " cx-lightbox__img--ph"}" ${visual} data-action="lb-close">
            ${real ? "" : `<span>${escapeHtml(im.label || "")}</span>`}
          </div>
          <figcaption class="cx-lightbox__bar" aria-label="Acțiuni imagine">
            ${real ? `<button type="button" class="cx-lbbtn" data-action="lb-copy">📋 Copiază</button>
            <a class="cx-lbbtn" data-action="lb-save" href="${im.src}" download="atelierul-imagine-${p.id}-${state.lightbox.i + 1}.png">💾 Salvează</a>` : ""}
            ${canShare ? `<button type="button" class="cx-lbbtn" data-action="lb-share">↪ Distribuie postarea</button>` : ""}
            <button type="button" class="cx-lbbtn" data-action="lb-reply">💬 Răspunde la imagine</button>
          </figcaption>
        </figure>
      </div>`;
  }

  // A reshare renders as a slim wrapper: "X a redistribuit" + the original
  // embedded read-only. If the original vanished, the share explains itself.
  function shareCard(post) {
    const orig = findPost(post.shareOf);
    const inner = orig
      ? `<div class="post__embed">
           <header class="post__head post__head--embed">
             ${avatarLink(orig.authorId)}
             <div class="post__id">
               ${userNameLink(orig.authorId, orig.name, "post__name")}
               <span class="post__sub">${orig.time} · ${audienceBadge(orig.audience)}</span>
             </div>
           </header>
           <p class="post__text">${decorateText(orig.text)}</p>${postMedia(orig)}
         </div>`
      : `<p class="cx-muted post__embed post__embed--gone">Postarea originală nu mai există.</p>`;
    return { inner };
  }

  function postCard(post) {
    const t = postType(post.type);
    const bg = postBackground(post.bg);
    // A game capture is framed in ITS game's colour (amber for Drept, and so on
    // as the other categories go live).
    const frameCol = post.generated
      ? (TEST_CAT_BY_SLUG[post.generatedFrom]?.color || "#b45309")
      : null;
    const styleBits = [
      post.bg === "none" ? null : `--postfrom:${bg.from};--postto:${bg.to}`,
      frameCol ? `--post-frame:${frameCol}` : null,
    ].filter(Boolean).join(";");
    const tintStyle = styleBits ? `style="${styleBits}"` : "";
    const isMine = isLoggedIn() && post.authorId === CURRENT_USER.id;
    const isShare = !!post.shareOf;
    // Own posts: no like BUTTON (you can't like yourself), but the count of
    // likes you RECEIVED stays visible as a static (non-clickable) indicator.
    // Others — and guests (clicking invites them to join) — get the button.
    // The teacher likes others' content and sees his own received likes too.
    const likeBtn = isMine
      ? `<span class="post__act post__act--static" title="Aprecieri primite — nu-ți poți aprecia propria postare" aria-label="${post.likes} aprecieri primite">
            <span class="post__act__ic">${ACTION_ICONS.like}</span><span>${post.likes}</span>
          </span>`
      : `<button type="button" class="post__act${post.likedByMe ? " is-liked" : ""}" data-action="like" data-id="${post.id}">
            <span class="post__act__ic">${ACTION_ICONS.like}</span><span>${post.likes}</span>
          </button>`;
    const commentsCount = countComments(post.comments);
    const open = state.openComments.has(post.id);

    // Sharing: only PUBLIC posts travel. Anything narrower (members, friends,
    // private) or inside a group would leak past its intended audience once
    // the resharer picks their own.
    const shareBtn =
      isShare || post.audience !== "public" || post.inGroup
        ? ""
        : `<button type="button" class="post__act${post.sharedByMe ? " is-shared" : ""}" data-action="share" data-id="${post.id}"
             title="${post.sharedByMe ? "Anulează redistribuirea" : "Redistribuie pe pagina ta"}">
             <span class="post__act__ic">${ACTION_ICONS.share}</span><span>${post.shares}</span>
           </button>`;

    // Bookmark ("Salvate") — a primary action, stays in the footer.
    const savedNow = state.saved.has(post.id);
    const saveBtn = isLoggedIn()
      ? `<button type="button" class="post__act${savedNow ? " is-saved" : ""}" data-action="save-post" data-id="${post.id}"
          title="${savedNow ? "Scoate de la Salvate" : "Salvează postarea"}"><span class="post__act__ic">${ACTION_ICONS.save}</span></button>`
      : "";

    // Secondary actions (follow, report) fold into a "⋯" menu — the footer
    // stays breathable, everything stays one tap away. (Design critique M1.)
    const menuOpen = state.postMenu === post.id;
    const menuBtn = !isMine && isLoggedIn()
      ? `<span class="post__more">
           <button type="button" class="post__act${menuOpen ? " on" : ""}" data-action="post-menu" data-id="${post.id}" title="Mai multe" aria-expanded="${menuOpen}">⋯</button>
           ${menuOpen
             ? `<span class="post__menu">
                  <button type="button" class="post__menu__item" data-action="follow" data-id="${post.id}">
                    <span class="post__act__ic">${ACTION_ICONS.bell}</span>${post.followed ? "Nu mai urmări" : "Urmărește postarea"}
                  </button>
                  ${post.reportedByMe
                    ? `<span class="post__menu__item is-done"><span class="post__act__ic">${ACTION_ICONS.flag}</span>Raportat profesorului ✓</span>`
                    : `<button type="button" class="post__menu__item" data-action="post-report" data-id="${post.id}">
                        <span class="post__act__ic">${ACTION_ICONS.flag}</span>Raportează profesorului
                      </button>`}
                </span>`
             : ""}
         </span>`
      : "";
    const followedDot = post.followed && !isMine && isLoggedIn()
      ? `<span class="post__followdot" title="Urmărești postarea">${ACTION_ICONS.bell}</span>`
      : "";

    // Manage toolbar: the author EDITS only in the 5-minute window (admin
    // anytime); DELETING your own stays available forever.
    const manageBar = canModeratePost(post)
      ? `<span class="post__admin">
           ${canPinHere() ? `<button type="button" class="post__adminbtn" data-action="post-pin" data-id="${post.id}" title="${post.pinned ? "Anulează fixarea" : "Fixează în grup"}">${post.pinned ? "📌" : "📍"}</button>` : ""}
           ${isShare || !canEditPost(post) ? "" : `<button type="button" class="post__adminbtn" data-action="post-edit" data-id="${post.id}" title="Editează (5 min)">✎</button>`}
           <button type="button" class="post__adminbtn post__adminbtn--del" data-action="post-del" data-id="${post.id}" title="Șterge">🗑</button>
         </span>`
      : "";

    const editing = state.editingPost === post.id;
    const bodyInner = isShare
      ? shareCard(post).inner
      : editing
        ? `<div class="post__edit">
             <textarea class="cx-input" data-role="edit-post" rows="3">${post.text}</textarea>
             <div class="post__editactions">
               <button type="button" class="btn-mini" data-action="post-save" data-id="${post.id}">Salvează</button>
               <button type="button" class="btn-mini btn-mini--ghost" data-action="post-cancel-edit">Renunță</button>
             </div>
           </div>`
        : `<p class="post__text">${highlightQuery(decorateText(post.text))}</p>${postMedia(post)}`;

    const warn =
      state.commentWarn && state.commentWarn.postId === post.id
        ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.commentWarn.msg)}</p>`
        : "";
    const composeRow = isLoggedIn()
      ? `<div class="cx-postcompose">
           ${meAvatar()}
           <textarea class="cx-input" placeholder="Scrie un comentariu…" data-role="post-comment-input"></textarea>
           <button type="button" class="btn-mini" data-action="post-comment" data-id="${post.id}">Trimite</button>
         </div>`
      : `<p class="cx-guestline">🔒 <a href="${basePath}comunitate/login/">Conectează-te</a> ca să comentezi, să apreciezi și să reacționezi.</p>`;
    const commentsBlock = open
      ? `<div class="post__comments" data-post-id="${post.id}">
           ${composeRow}
           ${warn}
           ${renderThread(post.comments, state.thread, isLoggedIn() ? CURRENT_USER : GUEST_USER, {
             isAdmin: isAdmin(),
             avatarUrl: (c) => avatarUrlFor(c.authorId),
             userMeta: (c) => (isAdmin() && c.authorId === CURRENT_USER.id ? null : userMeta(c.authorId)),
             userHref: (c) => userProfileHref(c.authorId),
             isProfessor: (authorId) => isProfessor(authorId),
             onReport: isLoggedIn() ? reportComment : undefined,
             isOnline: (authorId) => (isProfessor(authorId) ? null : isUserOnline(authorId)),
             decorateText: (t) => highlightQuery(decorateText(t)),
           })}
         </div>`
      : "";

    const edited = post.edited ? " · editat" : "";
    const sub = isShare
      ? `${post.time}${edited} · <span class="post__shared">↪ redistribuire</span> · ${audienceBadge(post.audience)}`
      : `${post.time}${edited} · ${audienceBadge(post.audience)}`;

    return `
      <article class="post ${post.bg !== "none" ? "post--tinted" : ""}${isShare ? " post--share" : ""}${post.generated ? " post--framed" : ""}" data-post-id="${post.id}" ${tintStyle}>
        <header class="post__head">
          ${avatarLink(post.authorId)}
          <div class="post__id">
            ${userNameLink(post.authorId, post.name, "post__name")}
            <span class="post__sub">${sub}</span>
          </div>
          <span class="post__type" style="--t:${t.color}"><span class="post__type__ic">${t.icon}</span>${t.label}</span>
          ${followedDot}
          ${manageBar}
        </header>
        <div class="post__body">
          ${bodyInner}
        </div>
        <footer class="post__foot${isLoggedIn() ? "" : " post__foot--ghost"}">
          ${likeBtn}
          <button type="button" class="post__act${open ? " on" : ""}" data-action="toggle-comments" data-id="${post.id}">
            <span class="post__act__ic">${ACTION_ICONS.comment}</span><span>${commentsCount}</span>
          </button>
          ${shareBtn}
          ${saveBtn}
          ${menuBtn}
        </footer>
        ${commentsBlock}
      </article>`;
  }

  // ---------- Sections ----------
  // The forum's discovery toolbar: search + type chips + Noi/Populare.
  function feedToolbar() {
    const typeChips = [{ key: "all", label: "Toate", color: "#64748b" }, ...POST_TYPES]
      .map(
        (t) => `<button type="button" class="cx-fchip${state.feedType === t.key ? " on" : ""}" style="--t:${t.color}"
            data-action="feed-type" data-key="${t.key}">${t.label}</button>`
      )
      .join("");
    const sortBtn = (key, label) =>
      `<button type="button" class="cx-fchip cx-fchip--sort${state.feedSort === key ? " on" : ""}" data-action="feed-sort" data-key="${key}">${label}</button>`;
    return `
      <div class="cx-feedbar">
        <input class="cx-input cx-feedbar__search" id="cx-feed-search" type="search"
          placeholder="Caută în forum…" value="${escapeHtml(state.feedQuery)}" />
        <span class="cx-feedbar__chips">${typeChips}</span>
        <span class="cx-feedbar__sort">${sortBtn("new", "Noi")}${sortBtn("top", "Populare")}</span>
      </div>`;
  }

  // Does any comment (at any depth) contain the query?
  function commentsMatch(list, q) {
    return (list || []).some(
      (c) => String(c.text).toLowerCase().includes(q) || commentsMatch(c.replies, q)
    );
  }

  // The forum feed everyone may see, with the toolbar's filters applied.
  // Search covers the post text, the author AND the comments underneath.
  function visibleForumPosts() {
    const q = state.feedQuery.trim().toLowerCase();
    let list = state.posts.filter((p) => p.surface === "forum" && canSeePost(p));
    if (state.feedType !== "all") list = list.filter((p) => p.type === state.feedType);
    if (q)
      list = list.filter(
        (p) =>
          String(p.text).toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          commentsMatch(p.comments, q)
      );
    return state.feedSort === "top"
      ? [...list].sort((a, b) => b.likes - a.likes)
      : [...list].sort((a, b) => b.createdAt - a.createdAt);
  }

  // Highlight the search term in rendered text (safe: input is already
  // escaped; we only wrap plain-text matches in <mark>).
  function highlightQuery(html) {
    const q = state.feedQuery.trim();
    if (q.length < 2 || state.section !== "forum") return html;
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(${safe})`, "gi");
    // Touch only the TEXT between tags — never hrefs/attributes.
    return String(html)
      .split(/(<[^>]*>)/)
      .map((part) => (part.startsWith("<") ? part : part.replace(re, `<mark class="cx-mark">$1</mark>`)))
      .join("");
  }

  function sectionForum() {
    // Spotlight only over posts everyone can actually see (a friends-only
    // post must never be quoted publicly) and never over reshares.
    const spot = topPost(state.posts.filter((p) => p.surface === "forum" && canSeePost(p) && !p.shareOf && p.audience === "public"));
    const st = spot
      ? `<div class="cx-spotlight">
           <span class="cx-spotlight__badge">⭐ Postarea săptămânii</span>
           <p class="cx-spotlight__text">„${spot.text.replace(/<[^>]*>/g, "").slice(0, 120)}${spot.text.length > 120 ? "…" : ""}”</p>
           <span class="cx-spotlight__by">— ${userNameLink(spot.authorId, spot.name)} · ${spot.likes} aprecieri</span>
         </div>`
      : "";
    const visible = visibleForumPosts();
    // Pagination: show a slice + "Încarcă mai mult" (no endless wall).
    const shown = visible.slice(0, state.feedLimit);
    const remaining = visible.length - shown.length;
    const cauta = !!state.feedQuery.trim() || state.feedType !== "all";
    const feed = shown.length
      ? shown.map(postCard).join("")
      : cauta
        ? emptyState("Nimic aici", "Niciun rezultat pentru filtrele alese. Încearcă altă căutare.")
        : emptyState("Încă n-a scris nimeni în forum", isLoggedIn()
          ? "Începe tu: pune o întrebare ori spune ce ai reușit azi."
          : "Intră în cont și începe tu prima discuție.");
    const more = remaining > 0
      ? `<button type="button" class="cx-loadmore" data-action="feed-more">Încarcă mai mult <span class="cx-muted">(încă ${remaining})</span></button>`
      : "";
    return `
      ${sectionHead("Forum", "Întreabă, răspunde, laudă-te cu ce-ai învățat. Aici e agitația.")}
      ${isLoggedIn() ? composer() + composerNotice() : guestComposerInvite()}
      ${cuDate(["postari", "prieteni"], "Se aduc postările…",
        // Căutarea și filtrele vin odată cu postările: cât nu e ce căuta, n-au rost.
        `${shown.length || cauta ? feedToolbar() : ""}${cauta ? "" : st}<div class="cx-feed">${feed}</div>${more}`)}`;
  }

  // The friendly note shown when the filter held a post for review.
  function composerNotice() {
    return state.notice
      ? `<div class="cx-notice" role="status">
           <span>🛡️ ${escapeHtml(state.notice)}</span>
           <button type="button" class="cx-x" data-action="dismiss-notice" aria-label="Închide">×</button>
         </div>`
      : "";
  }

  function sectionWall() {
    const mine = wallPostsOf(CURRENT_USER.id);
    const feed = mine.length
      ? mine.map(postCard).join("")
      : emptyState("Nicio postare încă", "Ce ai învățat azi? Spune-le prietenilor tăi.");
    return `
      ${sectionHead("Pagina mea", "Peretele tău personal. Ce publici aici NU apare în forum — rămâne pe pagina ta, vizibil publicului sau doar prietenilor, cum alegi.")}
      ${composer()}
      ${composerNotice()}
      ${cuDate(["postari"], "Se aduc postările…", `<div class="cx-feed">${feed}</div>`)}`;
  }

  function sectionActivity() {
    const TAB_ICONS = {
      primite: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/><path d="M8 11l4 4 4-4M12 3v12"/></svg>`,
      oferite: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>`,
      urmarite: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>`,
    };
    // Followed posts: from the feed + from groups I'm actually a member of.
    const followedPosts = [
      ...state.posts.filter((p) => p.followed && canSeePost(p)),
      ...state.groups
        .filter((g) => g.memberIds.includes(CURRENT_USER.id) || isAdmin())
        .flatMap((g) => g.posts.filter((p) => p.followed)),
    ];
    const received = receivedActivity(); // REAL notifications (shared with the 🔔 tray)
    const tabs = [
      { id: "primite", label: "Primite", count: received.length },
      { id: "oferite", label: "Oferite", count: state.given.length },
      { id: "urmarite", label: "Urmărite", count: followedPosts.length },
    ];
    const tabBar = `<div class="cx-tabs">${tabs
      .map(
        (t) => `<button class="cx-tabbtn${state.activityTab === t.id ? " on" : ""}" data-action="act-tab" data-id="${t.id}">
          <span class="cx-tabbtn__ic">${TAB_ICONS[t.id]}</span>${t.label}
          <span class="cx-tabbtn__n">${t.count}</span>
        </button>`
      )
      .join("")}</div>`;

    const actIcon = (kind) => {
      const k = ACTIVITY_KINDS[kind] || ACTIVITY_KINDS.comment;
      return `<span class="cx-actkind" style="--k:${k.color}" title="${k.label}">${k.icon}</span>`;
    };

    let body = "";
    if (state.activityTab === "primite" || state.activityTab === "oferite") {
      const list = state.activityTab === "primite" ? received : state.given;
      body = list
        .map((a) => {
          // Resolvable rows link to the post (or hub section) behind them.
          const srcId = resolveActivityPostId(a);
          const link = srcId
            ? { action: "act-open", id: srcId, label: "Vezi →" }
            : a.goSection
              ? { action: "go", id: a.goSection, label: "Deschide →" }
              : null;
          const openBtn = link
            ? `<button type="button" class="cx-actrow__go" data-action="${link.action}" data-id="${link.id}">${link.label}</button>`
            : "";
          const k = ACTIVITY_KINDS[a.kind] || ACTIVITY_KINDS.comment;
          return `<div class="cx-actrow cx-actrow--${a.kind}${a.read ? "" : " is-unread"}${link ? " cx-actrow--link" : ""}"${link ? ` data-action="${link.action}" data-id="${link.id}" role="link" tabindex="0"` : ""}>
            <span class="cx-actrow__avatar">
              ${a.authorId != null ? avatarLink(a.authorId) : `<span class="cx-av" style="--a:#94a3b8">🎓</span>`}
              ${actIcon(a.kind)}
            </span>
            <div class="cx-actrow__body">
              <span class="cx-actrow__kind" style="--k:${k.color}">${k.label}${a.read ? "" : ' · <b>nou</b>'}</span>
              <p class="cx-actrow__what"><b>${a.authorId === CURRENT_USER.id ? "Tu" : a.authorId != null ? userNameLink(a.authorId, a.name) : escapeHtml(a.name)}</b> ${escapeHtml(a.action)} <span class="cx-muted">· ${a.time}</span></p>
              <p class="cx-actrow__snip">„${escapeHtml(a.snippet)}”</p>
              <span class="cx-actrow__ctx">${escapeHtml(a.context)}</span>
            </div>
            ${openBtn}
          </div>`;
        })
        .join("");
    } else {
      body = followedPosts.length
        ? `<div class="cx-feed">${followedPosts.map(postCard).join("")}</div>`
        : emptyState("Nicio postare urmărită", "Apasă pe clopoțel la o postare din forum ca s-o urmărești aici.");
    }

    // Everything shown is now seen — the badge clears on the NEXT render,
    // so the "Nou" dots stay visible for this visit.
    const nevoi = ["activitate", "postari", "prieteni", "grupuri"];
    if (cumStau(nevoi) === "gata") markActivityRead();

    return `${sectionHead("Activitatea mea", "Cine te-a apreciat, cui i-ai răspuns, ce urmărești — pe scurt, viața ta de aici.")}${
      cuDate(nevoi, "Se aduce activitatea ta…", `${tabBar}<div class="cx-actlist">${body}</div>`)}`;
  }

  // "Așa va arăta exercițiul tău" — read the form live and show a simple
  // rendition, so nobody submits a broken grilă by accident.
  function exPreviewHtml() {
    const prompt = mount.querySelector("#cx-ex-prompt")?.value.trim() || "(enunțul tău)";
    const form = readExerciseForm(mount, state.exComposer.kind);
    // The SAME renderer as everywhere else, so the preview is exactly what your
    // proposal will look like. Your own answer is shown (it's yours).
    const body = form.ok && form.data
      ? exercisePreviewHtml({ prompt, kind: state.exComposer.kind, data: form.data }, { showAnswer: true })
      : `<p class="cx-warn">⚠️ ${escapeHtml(form.error || "Completează câmpurile ca să vezi previzualizarea.")}</p>`;
    return `<div class="cx-expreview">
        <p class="cx-expreview__label">Așa va arăta:</p>
        ${body}
      </div>`;
  }

  function sectionExercises() {
    const kinds = EXERCISE_KINDS.map(
      (k) => `<button type="button" class="cx-kind${state.exComposer.kind === k.key ? " on" : ""}" data-action="ex-kind" data-key="${k.key}" title="${k.hint}">${k.label}</button>`
    ).join("");
    const lessonOpts = LESSONS
      .map((l) => `<option value="${escapeHtml(l.title)}"${state.exComposer.lesson === l.title ? " selected" : ""}>${escapeHtml(l.title)}</option>`)
      .join("");

    const composerBox = state.exComposer.open
      ? `<div class="cx-excompose">
           <label class="cx-label">Lecția</label>
           <select class="cx-input" id="cx-ex-lesson">${lessonOpts}</select>
           <label class="cx-label">Tipul exercițiului</label>
           <div class="cx-kinds">${kinds}</div>
           <label class="cx-label">Enunțul propus</label>
           <textarea class="cx-input" id="cx-ex-prompt" rows="3" placeholder="Scrie enunțul exercițiului tău…"></textarea>
           ${exerciseFormFields(state.exComposer.kind)}
           <div class="cx-excompose__actions">
             <button type="button" class="btn btn--primary btn--sm" data-action="ex-submit">Trimite propunerea</button>
             <button type="button" class="btn-mini" data-action="ex-preview">${state.exPreview ? "Ascunde previzualizarea" : "👁 Previzualizează"}</button>
             <button type="button" class="btn-mini btn-mini--ghost" data-action="ex-toggle">Renunță</button>
           </div>
           ${state.exPreview ? exPreviewHtml() : ""}
           ${state.exWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.exWarn)}</p>` : ""}
         </div>`
      : `<button type="button" class="cx-propose" data-action="ex-toggle">+ Propune un exercițiu</button>`;

    // Only proposals still awaiting a decision live in the "pending" tab; once
    // the admin approves/rejects, they move to the "history" tab.
    const pending = state.proposed.filter((e) => e.status === "pending").sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const pendingList = pending.length
      ? pending
          .map((e) => {
            const k = exerciseKind(e.kind);
            // Admin edit mode: the proposal becomes a prefilled form —
            // check it, polish it, THEN approve it.
            if (isAdmin() && state.exEditId === e.id) {
              return `<div class="cx-excompose cx-excompose--edit">
                  ${exerciseEditFormHtml(e)}
                  <div class="cx-excompose__actions">
                    <button type="button" class="btn btn--primary btn--sm" data-action="ex-admin-save" data-id="${e.id}">Salvează modificările</button>
                    <button type="button" class="btn-mini btn-mini--ghost" data-action="ex-admin-cancel">Renunță</button>
                  </div>
                  ${state.exEditWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.exEditWarn)}</p>` : ""}
                </div>`;
            }
            const adminBar = isAdmin()
              ? `<div class="cx-ex__admin">
                   <button type="button" class="btn-mini" data-action="ex-admin-edit" data-id="${e.id}">✎ Editează</button>
                   <button type="button" class="btn-mini btn-mini--ok" data-action="admin-approve-ex" data-id="${e.id}">✓ Aprobă</button>
                   <button type="button" class="btn-mini btn-mini--no" data-action="admin-reject-ex" data-id="${e.id}">✕ Respinge</button>
                 </div>`
              : "";
            // You can't vote for your own proposal (same rule as self-like).
            const voteUi =
              e.authorId === CURRENT_USER.id
                ? `<span class="cx-ex__up cx-ex__up--own" title="Propunerea ta — colegii o votează">—</span>`
                : `<button type="button" class="cx-ex__up${e.votedByMe ? " on" : ""}" data-action="ex-vote" data-id="${e.id}" aria-label="Votează">▲</button>`;
            return `<div class="cx-ex">
                <div class="cx-ex__vote">
                  ${voteUi}
                  <b>${e.votes}</b>
                </div>
                <div class="cx-ex__body">
                  <div class="exprev-wrap is-pending" aria-disabled="true">
                    ${exercisePreviewHtml(e, { showAnswer: isAdmin() || e.authorId === CURRENT_USER.id })}
                  </div>
                  <div class="cx-ex__meta">
                    <span class="cx-tag cx-tag--${e.kind}">${k.label}</span>
                    <span class="cx-tag cx-tag--wait">în așteptare</span>
                    ${e.editedByAdmin ? `<span class="cx-tag" title="Verificată și ajustată de profesor">✎ verificată</span>` : ""}
                    ${lessonLink(e)}
                    <span class="cx-muted">· ${userNameLink(e.authorId, e.name)} · ${e.time}</span>
                  </div>
                  ${adminBar}
                </div>
              </div>`;
          })
          .join("")
      : `<p class="cx-muted cx-ex__empty">Nicio propunere în așteptare. Cele aprobate ajung la lecția lor.</p>`;

    // Tabs (admin only — regular users have no history to see).
    const showHistory = isAdmin();
    const activeTab = showHistory ? state.exTab || "pending" : "pending";
    let tabBar = "";
    let body = `<div class="cx-exlist">${pendingList}</div>`;
    if (showHistory) {
      const tabs = [
        { id: "pending", label: "În așteptare", count: pending.length },
        { id: "history", label: "Istoric", count: state.proposed.filter((e) => e.status !== "pending").sort((a, b) => (b.decidedAt || 0) - (a.decidedAt || 0)).length },
      ];
      tabBar = `<div class="cx-tabs cx-tabs--sub">${tabs
        .map(
          (t) => `<button class="cx-tabbtn${activeTab === t.id ? " on" : ""}" data-action="ex-tab" data-id="${t.id}">
            ${t.label}<span class="cx-tabbtn__n">${t.count}</span>
          </button>`
        )
        .join("")}</div>`;
      body =
        activeTab === "history"
          ? proposalHistoryTable()
          : `<div class="cx-exlist">${pendingList}</div>`;
    }

    return `
      ${sectionHead("Exerciții propuse", "Propune exerciții pentru lecții și votează-le pe cele mai bune. Adminul le aprobă sau le respinge; cele aprobate apar la lecția respectivă.")}
      ${composerBox}
      ${cuDate(["exercitii"], "Se aduc propunerile…", tabBar + body)}`;
  }

  const lessonTitleByHref = (href) => (LESSONS.find((l) => lessonHrefBySlug(l.slug) === href) || {}).title || "lecția";

  function sectionLessons() {
    const items = state.favorites
      .map(
        (f) => `<div class="cx-fav">
          <a class="cx-fav__link" href="${basePath}${f.href}">
            <span class="cx-fav__star" aria-hidden="true">⭐</span>
            <span class="cx-fav__title">${escapeHtml(f.title)}</span>
          </a>
          <button type="button" class="cx-fav__rm" data-action="fav-remove" data-slug="${escapeHtml(f.slug)}" title="Scoate de la favorite">×</button>
        </div>`
      )
      .join("");
    const body = state.favorites.length
      ? `<div class="cx-favs">${items}</div>`
      : emptyState("Nicio lecție favorită încă", "Deschide o lecție și apasă „⭐ Adaugă la favorite” — apare aici.");
    return `${sectionHead("Lecțiile mele", "Lecțiile pe care le-ai marcat ca preferate.")}${cuDate(["favorite"], "Se aduc lecțiile…", body)}`;
  }

  function sectionNotebook() {
    const q = state.noteQuery.trim().toLowerCase();
    const list = q
      ? state.notes.filter((n) => (n.title + " " + n.text).toLowerCase().includes(q))
      : state.notes;

    const noteCard = (n) => {
      if (state.editingNote === n.id) {
        return `<div class="cx-note cx-note--edit" data-note-id="${n.id}">
            <input class="cx-input" data-role="note-title" value="${escapeHtml(n.title)}" />
            <textarea class="cx-input" data-role="note-text" rows="3">${escapeHtml(n.text)}</textarea>
            <div class="cx-note__actions">
              <button type="button" class="btn-mini" data-action="note-save" data-id="${n.id}">Salvează</button>
              <button type="button" class="btn-mini btn-mini--ghost" data-action="note-cancel">Renunță</button>
            </div>
          </div>`;
      }
      const lesson = n.lessonHref
        ? `<a class="cx-lessonlink" href="${basePath}${n.lessonHref}">📘 ${escapeHtml(lessonTitleByHref(n.lessonHref))}</a>`
        : "";
      return `<div class="cx-note" data-note-id="${n.id}">
          <div class="cx-note__head">
            <b>${escapeHtml(n.title)}</b>
            <span class="cx-note__tools">
              <span class="cx-muted">${n.when}</span>
              <button type="button" class="post__adminbtn" data-action="note-edit" data-id="${n.id}" title="Editează">✎</button>
              <button type="button" class="post__adminbtn post__adminbtn--del" data-action="note-del" data-id="${n.id}" title="Șterge">🗑</button>
            </span>
          </div>
          <p class="cx-note__text">${escapeHtml(n.text)}</p>
          ${lesson}
        </div>`;
    };

    const notes = list.length
      ? list.map(noteCard).join("")
      : q
        ? emptyState("Niciun rezultat", "Nicio notiță nu conține ce ai căutat.")
        : emptyState("Caiet gol", "Notează o regulă sau un truc ca să nu-l uiți.");

    const lessonOpts = [`<option value="">— fără lecție —</option>`]
      .concat(LESSONS.map((l) => `<option value="${escapeHtml(lessonHrefBySlug(l.slug))}">${escapeHtml(l.title)}</option>`))
      .join("");

    return `
      ${sectionHead("Caietul meu", "Notițe personale, doar pentru tine — cu editare, ștergere și legătură la lecție.")}
      <div class="cx-box cx-writer">
        <input class="cx-input" id="cx-note-title" placeholder="Titlu…" />
        <input class="cx-input" id="cx-note-text" placeholder="O notiță pentru tine…" />
        <select class="cx-input cx-writer__lesson" id="cx-note-lesson" title="Leagă notița de o lecție (opțional)">${lessonOpts}</select>
        <button type="button" class="btn-mini" data-action="add-note">Adaugă</button>
      </div>
      <input class="cx-input cx-notes__search" id="cx-note-search" type="search" placeholder="Caută în caiet…" value="${escapeHtml(state.noteQuery)}" />
      ${cuDate(["notite"], "Se aduc notițele…", `<div class="cx-notes">${notes}</div>`)}`;
  }

  // ---------- Section: saved posts ("Salvate") ----------
  function sectionSaved() {
    const posts = [...state.saved].map((id) => findPost(id)).filter((p) => p && canSeePost(p));
    const feed = posts.length
      ? posts.map(postCard).join("")
      : emptyState("Nimic salvat încă", "Apasă 🔖 pe o postare din forum ca s-o regăsești aici.");
    return `
      ${sectionHead("Salvate", "Postările pe care ți le-ai pus deoparte.")}
      ${cuDate(["postari", "prieteni"], "Se aduc postările…", `<div class="cx-feed">${feed}</div>`)}`;
  }

  function pointsReasonLabel(reason) {
    const r = reason || "";
    if (r.startsWith("lesson:")) { const l = lessonBySlug(r.slice(7)); return l ? `Lecția «${l.title}»` : "Lecție finalizată"; }
    if (r.startsWith("exercise-solved:")) return "Exercițiu rezolvat";
    if (r.startsWith("exercise:")) return "Exercițiu propus, aprobat";
    if (r.startsWith("challenge")) return "Provocarea zilei";
    if (r.startsWith("test")) return "Răspuns corect la un test";
    if (r.includes("correct")) return "Răspuns marcat corect";
    return r || "Puncte";
  }

  function sectionPoints() {
    const rows = state.pointsHistory
      .map(
        (e) => `<li class="cx-plog">
          <span class="cx-plog__label">${escapeHtml(pointsReasonLabel(e.reason))}</span>
          <span class="cx-plog__when">${relTime(Math.max(0, Date.now() - e.when))}</span>
          <span class="cx-plog__pts${e.points < 0 ? " cx-plog__pts--neg" : ""}">${e.points > 0 ? "+" : ""}${e.points}</span>
        </li>`
      )
      .join("") || `<li class="cx-muted" style="padding:.5rem 0">Încă niciun punct — termină o lecție ca să începi!</li>`;
    // Level context — the page finally talks to the XP bar above it.
    const info = levelInfo(MY_PROFILE.points);
    const toNext = Math.max(0, Math.round(info.next - info.pointsInRun));
    const levelCard = `
      <div class="cx-box cx-levelcard">
        <div class="cx-levelcard__head">
          <b>Nivel ${info.level}</b>
          <span class="cx-muted">încă ${toNext.toLocaleString("ro-RO")} puncte până la nivelul ${Math.min(info.level + 1, MAX_LEVEL)}</span>
        </div>
        <div class="cx-levelcard__track"><span style="width:${Math.round(info.pct)}%"></span></div>
      </div>`;

    return `
      ${sectionHead("Puncte", "Fiecare lecție, exercițiu și zi de streak îți aduce puncte.")}
      ${cuDate(["puncte"], "Se aduc punctele…", `${levelCard}
      <div class="cx-box">
        <div class="cx-total"><b>${MY_PROFILE.points}</b><span>puncte în total</span></div>
        <ul class="cx-plist">${rows}</ul>
      </div>`)}`;
  }

  const VIS_LABELS = {
    members: "Membri conectați",
    friends: "Doar prietenii",
    everyone: "Toată lumea (inclusiv nelogați)",
  };

  function profileBadges() {
    // The teacher's profile shows his role, not gamification stats.
    const items = isAdmin()
      ? [
          { icon: "🎓", label: "Profesor" },
          { icon: "🛡️", label: "Administrator" },
        ]
      : [
          { icon: "🔥", label: `Streak ${MY_PROFILE.streak} ${plural(MY_PROFILE.streak, "zi", "zile")}` },
          { icon: "🏅", label: `${MY_PROFILE.points} ${plural(MY_PROFILE.points, "punct", "puncte")}` },
          { icon: "📚", label: `${MY_PROFILE.lessons} ${plural(MY_PROFILE.lessons, "lecție", "lecții")}` },
          { icon: "✍️", label: "Primul comentariu" },
        ];
    return items
      .map((b) => `<span class="cx-badge"><span aria-hidden="true">${b.icon}</span> ${b.label}</span>`)
      .join("");
  }

  // Dispatcher: your own profile, or another member's (respecting privacy).
  // Fetch a member's REAL public profile (get_public_profile RPC — visibility
  // enforced server-side) when their profile opens. Seed users (no real uuid)
  // fall back to the transitional mock until their module goes real.
  function loadViewUser(sid) {
    state.viewUserProfile = null;
    const uuid = sid != null && sid !== CURRENT_USER.id ? uuidForSurrogate(sid) : null;
    if (!uuid) return;
    fetchPublicProfile(uuid).then((data) => {
      state.viewUserProfile = { sid, loaded: true, data: data || null };
      if (state.section === "profil" && state.viewUser === sid) render();
    });
  }

  // Another member's profile — REAL data. The RPC returns a row only if the
  // target's visibility lets me see it; otherwise a "locked" card. Seed users
  // (no uuid) use the transitional mock renderer.
  function otherProfile(id) {
    const uuid = uuidForSurrogate(id);
    if (!uuid) return otherProfileMock(id); // seed user (transitional)

    const back = `<div class="cx-profiletools">
        <button type="button" class="btn-mini cx-sharebtn" data-action="copy-profile-link" data-slug="${slugForUser(id)}">🔗 Copiază link</button>
      </div>`;
    const u = userById(id) || {};
    const nameGuess = u.name || "Membru";
    const vp = state.viewUserProfile;

    // Still fetching this member's real profile.
    if (!vp || vp.sid !== id || !vp.loaded) {
      return `
        ${sectionHead("Profil", "Cum îi vezi pe ceilalți în comunitate.")}
        ${back}
        <div class="cx-box cx-profile">
          <div class="cx-profile__row">
            ${avatarLink(id, "cx-av--xl")}
            <div class="cx-profile__id"><h3>${escapeHtml(nameGuess)}</h3></div>
          </div>
          ${asteptare("Se aduce profilul…")}
        </div>`;
    }

    const p = vp.data;
    // No row → the target's visibility forbids me → locked card.
    if (!p) {
      return `
        ${sectionHead("Profil", "Cum îi vezi pe ceilalți în comunitate.")}
        ${back}
        <div class="cx-box cx-profile cx-profile--locked">
          <div class="cx-profile__row">
            ${avatarLink(id, "cx-av--xl")}
            <div class="cx-profile__id"><h3>${escapeHtml(nameGuess)}</h3></div>
            ${isLoggedIn() && !isAdmin() ? friendButton(id) : ""}
          </div>
          <div class="cx-locked">
            <span class="cx-locked__ic" aria-hidden="true">🔒</span>
            <p>Acest profil este vizibil doar prietenilor. Trimite o cerere de prietenie ca să-l poți vedea.</p>
          </div>
        </div>`;
    }

    const fullName = [p.first_name, p.last_name].filter(Boolean).join(" ").trim() || p.display_name || nameGuess;
    const status = p.status_line || "";
    const firstName = fullName.split(" ")[0] || "El/ea";
    const head = `<div class="cx-profile__row">
        ${avatarLink(id, "cx-av--xl")}
        <div class="cx-profile__id">
          <h3>${escapeHtml(fullName)}</h3>
          ${status ? `<p class="cx-muted">„${escapeHtml(status)}”</p>` : ""}
          <span class="cx-vis"><span aria-hidden="true">👁️</span> ${VIS_LABELS[p.visibility] || VIS_LABELS.members}</span>
        </div>
        <div class="cx-profileacts">
          ${isLoggedIn() && id !== CURRENT_USER.id ? `<button type="button" class="btn-mini cx-msgbtn" data-action="msg-to" data-uid="${id}">✉️ Mesaj</button>` : ""}
          ${isLoggedIn() && !isAdmin() ? friendButton(id) : ""}
        </div>
      </div>`;

    const badges = [
      { icon: "🏅", label: `${(p.points || 0).toLocaleString("ro-RO")} puncte` },
      { icon: "📈", label: `Nivel ${levelInfo(p.points || 0).level}` },
    ].map((b) => `<span class="cx-badge"><span aria-hidden="true">${b.icon}</span> ${b.label}</span>`).join("");

    const rows = [
      ["Nume complet", fullName],
      ["Clasa", p.grade],
      ["Localitate", p.locality],
      ["Școală", p.school],
      ["Pasiuni", p.passions],
    ].map(([k, v]) => `<div class="cx-inforow"><span class="cx-inforow__k">${k}</span><span class="cx-inforow__v">${v ? escapeHtml(v) : "—"}</span></div>`).join("");

    const theirPosts = wallPostsOf(id);
    const wall = theirPosts.length
      ? `<div class="cx-feed">${theirPosts.map(postCard).join("")}</div>`
      : `<p class="cx-muted cx-profile__empty">${escapeHtml(firstName)} n-a postat încă nimic vizibil pentru tine.</p>`;

    return `
      ${sectionHead("Profil", "Cum îi vezi pe ceilalți în comunitate.")}
      ${back}
      <div class="cx-box cx-profile">
        ${head}
        <div class="cx-badges">${badges}</div>
        <div class="cx-info">${rows}</div>
      </div>
      ${isAdmin() ? `<h3 class="cx-profile__ph">Punctajele la jocuri</h3>${punctajeSlot(uuid)}` : ""}
      <h3 class="cx-profile__ph">Postările lui ${escapeHtml(firstName)}</h3>
      ${cuDate(["postari", "prieteni"], "Se aduc postările…", wall)}`;
  }

  // Mandatory-name onboarding — a member with a Google nickname must set a real
  // first + last name before entering the community (so only that name shows).
  function nameGateScreen() {
    return `
      <div class="cx-namegate">
        <div class="cx-namegate__card">
          <span class="cx-namegate__ic" aria-hidden="true">👋</span>
          <h2>Bun venit! Cum te cheamă?</h2>
          <p>Ca să te recunoască colegii și profesorul, pune-ți numele real. Așa vei apărea peste tot cu numele tău — nu cu cel de la contul de Google.</p>
          <div class="cx-fieldgrid">
            <div><label class="cx-label">Prenume</label><input class="cx-input" id="ng-first" value="${escapeHtml(MY_PROFILE.firstName || "")}" placeholder="ex: Andrei" /></div>
            <div><label class="cx-label">Nume</label><input class="cx-input" id="ng-last" value="${escapeHtml(MY_PROFILE.lastName || "")}" placeholder="ex: Popescu" /></div>
          </div>
          ${state.profileWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.profileWarn)}</p>` : ""}
          <button type="button" class="btn btn--primary" data-action="save-name">Continuă →</button>
        </div>
      </div>`;
  }

  function sectionProfile() {
    if (state.viewUser && state.viewUser !== CURRENT_USER.id) return otherProfile(state.viewUser);
    // A guest has no own profile — invite them to make one.
    if (!isLoggedIn()) return guestGateCard("Profil", "Pagina ta din comunitate.");
    return ownProfile();
  }

  // The friend button for another user's profile — its label/action depends
  // on the current relationship (friend, requested, incoming, or none).
  function friendButton(id) {
    // The teacher isn't in the social game — no friend requests to the admin,
    // and you can't friend yourself.
    if (id === CURRENT_USER.id || (userById(id) || {}).role === "admin") return "";
    if (isFriend(id))
      return `<div class="cx-friendbtns">
          <span class="cx-friendtag">✓ Prieteni</span>
          <button type="button" class="btn-mini btn-mini--no" data-action="friend-remove" data-uid="${id}">Elimină</button>
        </div>`;
    if (reqIncoming(id))
      return `<div class="cx-friendbtns">
          <button type="button" class="btn-mini btn-mini--ok" data-action="friend-accept" data-uid="${id}">✓ Acceptă cererea</button>
          <button type="button" class="btn-mini btn-mini--ghost" data-action="friend-decline" data-uid="${id}">Refuză</button>
        </div>`;
    if (reqOutgoing(id))
      return `<button type="button" class="btn-mini" data-action="friend-cancel" data-uid="${id}">⏳ Cerere trimisă · anulează</button>`;
    return `<button type="button" class="btn btn--primary btn--sm" data-action="friend-add" data-uid="${id}">+ Adaugă prieten</button>`;
  }

  // Block/mute a member: you stop seeing their posts. Teacher isn't blockable
  // (handled by only showing this for non-admin targets, like friendButton).
  function blockButton(id) {
    const blocked = state.blockedIds.has(id);
    return `<button type="button" class="btn-mini btn-mini--ghost" data-action="${blocked ? "unblock" : "block"}" data-uid="${id}" title="${blocked ? "Deblochează" : "Nu-i mai vezi postările"}">${blocked ? "🚫 Deblochează" : "🚫 Blochează"}</button>`;
  }

  // TRANSITIONAL mock profile — used ONLY for seed users (from modules not yet
  // wired to Supabase, e.g. groups). Real members go through otherProfile()
  // below → real data via get_public_profile. Removed entirely in Batch 6.
  function otherProfileMock(id) {
    const pp = publicProfileOf(id);
    if (!pp) {
      state.viewUser = null;
      return ownProfile();
    }
    // Wayfinding lives in the breadcrumb now (Atelier › Profil › nume + ←).
    const back = `<div class="cx-profiletools">
        <button type="button" class="btn-mini cx-sharebtn" data-action="copy-profile-link" data-slug="${slugForUser(id)}">🔗 Copiază link</button>
      </div>`;
    const canView =
      pp.visibility === "everyone" ||
      (pp.visibility === "members" && isLoggedIn()) ||
      (pp.visibility === "friends" && isFriend(id)) ||
      isAdmin();

    const head = `<div class="cx-profile__row">
        ${avatarLink(id, "cx-av--xl")}
        <div class="cx-profile__id">
          <h3>${escapeHtml(pp.fullName)}</h3>
          <p class="cx-muted">„${escapeHtml(pp.status)}”</p>
          <span class="cx-vis"><span aria-hidden="true">👁️</span> ${VIS_LABELS[pp.visibility]}</span>
        </div>
        ${isLoggedIn() && !isAdmin() ? friendButton(id) + blockButton(id) : ""}
      </div>`;

    if (!canView) {
      return `
        ${sectionHead("Profil", "Cum îi vezi pe ceilalți în comunitate.")}
        ${back}
        <div class="cx-box cx-profile cx-profile--locked">
          ${head}
          <div class="cx-locked">
            <span class="cx-locked__ic" aria-hidden="true">🔒</span>
            <p>Acest profil este vizibil doar prietenilor. Trimite o cerere de prietenie ca să-l poți vedea.</p>
          </div>
        </div>`;
    }

    const badges = [
      { icon: "🏅", label: `${pp.points.toLocaleString("ro-RO")} ${plural(pp.points, "punct", "puncte")}` },
      { icon: "📈", label: `Nivel ${levelInfo(pp.points).level}` },
      { icon: "🔥", label: `Streak ${pp.streak} ${plural(pp.streak, "zi", "zile")}` },
      { icon: "📚", label: `${pp.lessons} ${plural(pp.lessons, "lecție", "lecții")}` },
      { icon: "🤝", label: `${pp.friendsCount} prieteni` },
    ]
      .map((b) => `<span class="cx-badge"><span aria-hidden="true">${b.icon}</span> ${b.label}</span>`)
      .join("");
    const rows = [
      ["Nume complet", pp.fullName],
      ["Clasa", pp.grade],
      ["Localitate", pp.locality],
      ["Pasiuni", pp.passions],
    ]
      .map(([k, v]) => `<div class="cx-inforow"><span class="cx-inforow__k">${k}</span><span class="cx-inforow__v">${v ? escapeHtml(v) : "—"}</span></div>`)
      .join("");

    // Their wall: only their FEED posts I'm allowed to see. Posts made
    // inside groups stay in those groups — they never leak onto the wall.
    const firstName = pp.fullName.split(" ")[0];
    const theirPosts = wallPostsOf(id);
    const wall = theirPosts.length
      ? `<div class="cx-feed">${theirPosts.map(postCard).join("")}</div>`
      : `<p class="cx-muted cx-profile__empty">${escapeHtml(firstName)} n-a postat încă nimic vizibil pentru tine.</p>`;

    return `
      ${sectionHead("Profil", "Cum îi vezi pe ceilalți în comunitate.")}
      ${back}
      <div class="cx-box cx-profile">
        ${head}
        <div class="cx-badges">${badges}</div>
        <div class="cx-info">${rows}</div>
      </div>
      <h3 class="cx-profile__ph">Postările lui ${escapeHtml(firstName)}</h3>
      ${wall}`;
  }

  function ownProfile() {
    const P = MY_PROFILE;
    const level = levelInfo(P.points).level;
    const champUnlocked = level >= CHAMPION_UNLOCK_LEVEL || isAdmin();

    // ---- Edit mode ----
    if (state.editingProfile) {
      const initialsOpt = `<button type="button" class="cx-gifopt cx-gifopt--initials${!state.pickAvatar ? " on" : ""}" data-action="profile-pick" data-gif="" title="Inițiale">
          <span class="cx-av" style="--a:${CURRENT_USER.color}">${CURRENT_USER.initials}</span></button>`;
      const gifs = AVATAR_GIFS.map(
        (g) => `<button type="button" class="cx-gifopt${state.pickAvatar === g ? " on" : ""}" data-action="profile-pick" data-gif="${g}"><img src="${basePath}${g}" alt="" loading="lazy" /></button>`
      ).join("");
      const champ = champUnlocked
        ? `<button type="button" class="cx-gifopt cx-gifopt--champ${state.pickAvatar === CHAMPION_GIF ? " on" : ""}" data-action="profile-pick" data-gif="${CHAMPION_GIF}" title="Champion — deblocat!"><img src="${basePath}${CHAMPION_GIF}" alt="" loading="lazy" /><span class="cx-gifopt__crown" aria-hidden="true">🏆</span></button>`
        : `<div class="cx-gifopt cx-gifopt--locked" title="Se deblochează la nivelul ${CHAMPION_UNLOCK_LEVEL}"><span class="cx-gifopt__lock" aria-hidden="true">🔒</span><span class="cx-gifopt__lvl">Champion · Nv ${CHAMPION_UNLOCK_LEVEL}</span></div>`;

      return `
        ${sectionHead("Editează profilul", "Completează-ți datele și alege-ți imaginea de profil.")}
        <div class="cx-box cx-profileform">
          <label class="cx-label">Imagine de profil</label>
          <div class="cx-gifgrid">${initialsOpt}${gifs}${champ}</div>

          <div class="cx-fieldgrid">
            <div><label class="cx-label">Prenume</label><input class="cx-input" id="pf-first" value="${escapeHtml(P.firstName)}" /></div>
            <div><label class="cx-label">Nume</label><input class="cx-input" id="pf-last" value="${escapeHtml(P.lastName)}" /></div>
            ${isAdmin() ? "" : `
            <div><label class="cx-label">Clasa</label><input class="cx-input" id="pf-grade" value="${escapeHtml(P.grade)}" placeholder="ex: clasa a X-a" /></div>
            <div><label class="cx-label">Localitate</label><input class="cx-input" id="pf-locality" value="${escapeHtml(P.locality)}" /></div>`}
          </div>
          ${isAdmin() ? "" : `
          <label class="cx-label">Școală <span class="cx-muted">(opțional)</span></label>
          <input class="cx-input" id="pf-school" value="${escapeHtml(P.school)}" />
          <label class="cx-label">Pasiuni</label>
          <textarea class="cx-input" id="pf-passions" rows="2">${escapeHtml(P.passions)}</textarea>
          <label class="cx-label">Provocări / dificultăți</label>
          <textarea class="cx-input" id="pf-challenges" rows="2">${escapeHtml(P.challenges)}</textarea>

          <label class="cx-label">Cine îmi poate vedea profilul</label>
          <select class="cx-input" id="pf-vis">
            ${Object.entries(VIS_LABELS).map(([k, v]) => `<option value="${k}"${P.visibility === k ? " selected" : ""}>${v}</option>`).join("")}
          </select>`}

          ${state.profileWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.profileWarn)}</p>` : ""}
          <div class="cx-excompose__actions">
            <button type="button" class="btn btn--primary btn--sm" data-action="save-profile">Salvează profilul</button>
            <button type="button" class="btn-mini btn-mini--ghost" data-action="cancel-profile">Renunță</button>
          </div>
        </div>`;
    }

    // ---- View mode ----
    const fullName = isAdmin() ? "Profesor" : ([P.firstName, P.lastName].filter(Boolean).join(" ") || CURRENT_USER.name);
    // The teacher's profile is just an identity — no student fields.
    const rows = (isAdmin()
      ? []
      : [
          ["Nume complet", fullName],
          ["Clasa", P.grade],
          ["Școală", P.school],
          ["Localitate", P.locality],
          ["Pasiuni", P.passions],
          // Personal struggles are between you and the teacher — never public.
          ["Provocări 🔒", P.challenges, "doar tu și profesorul vedeți asta"],
        ])
      .map(([k, v, hint]) => `<div class="cx-inforow"><span class="cx-inforow__k">${k}${hint ? ` <span class="cx-inforow__hint" title="${hint}">privat</span>` : ""}</span><span class="cx-inforow__v">${v ? escapeHtml(v) : "—"}</span></div>`)
      .join("");

    return `
      ${sectionHead("Profil", "Cum te văd ceilalți în comunitate.")}
      ${cuDate(["profil", "prieteni"], "Se aduce profilul…", `<div class="cx-box cx-profile cx-profile--cover">
        <div class="cx-profile__cover" aria-hidden="true"></div>
        <div class="cx-profile__row">
          ${meAvatar("cx-av--xl")}
          <div class="cx-profile__id">
            <h3>${isAdmin() ? teacherTag : escapeHtml(fullName)}</h3>
            <p class="cx-muted">„${escapeHtml(P.status)}” · ${isAdmin() ? "profesor · cont de administrare" : `membru din ${P.joined}`}</p>
            <span class="cx-vis"><span aria-hidden="true">👁️</span> ${VIS_LABELS[P.visibility]}</span>
          </div>
          <span class="cx-profiletools">
            <button type="button" class="btn-mini" data-action="edit-profile">✎ Editează profilul</button>
            <button type="button" class="btn-mini cx-sharebtn" data-action="copy-profile-link" data-slug="${slugForUser(CURRENT_USER.id)}">🔗 Copiază link</button>
          </span>
        </div>
        <div class="cx-badges">${profileBadges()}</div>
        <div class="cx-info">${rows}</div>
        <label class="cx-label" for="cx-status">Starea ta <span class="cx-muted">(max 10 cuvinte)</span></label>
        <div class="cx-statusedit">
          <input class="cx-input" id="cx-status" maxlength="90" value="${escapeHtml(P.status)}" />
          <button type="button" class="btn-mini" data-action="save-status">Salvează</button>
        </div>
        ${state.profileWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.profileWarn)}</p>` : ""}
        <p class="cx-muted" id="cx-wordcount">${P.status.trim().split(/\s+/).filter(Boolean).length}/10 cuvinte</p>
      </div>
      ${isAdmin() ? "" : friendsBox()}`)}`;
  }

  // Incoming friend requests (accept/decline) + my friends list (own profile).
  function friendsBox() {
    const incoming = MY_PROFILE.friendReqIncoming;
    const friends = MY_PROFILE.friendIds;
    const reqRows = incoming.length
      ? incoming
          .map((id) => {
            const u = userById(id);
            if (!u) return "";
            return `<div class="cx-friendrow">
                ${avatarLink(id, "cx-av--sm")}
                ${userNameLink(id, u.name, "cx-friendrow__name")}
                <span class="cx-friendrow__act">
                  <button type="button" class="btn-mini btn-mini--ok" data-action="friend-accept" data-uid="${id}">Acceptă</button>
                  <button type="button" class="btn-mini btn-mini--ghost" data-action="friend-decline" data-uid="${id}">Refuză</button>
                </span>
              </div>`;
          })
          .join("")
      : `<p class="cx-muted">Nicio cerere nouă.</p>`;
    const friendCards = friends.length
      ? friends
          .map((id) => {
            const u = userById(id);
            if (!u) return "";
            return `<a class="cx-friendchip" href="${profileHref(id)}" title="Vezi profilul">
                ${userAvatar(id, "cx-av--sm")}<span>${escapeHtml(u.name.split(" ")[0])}</span>
              </a>`;
          })
          .join("")
      : `<p class="cx-muted">Încă n-ai prieteni adăugați.</p>`;
    return `
      <div class="cx-box">
        <div class="cx-admin__head"><h3>Cereri de prietenie${incoming.length ? ` · ${incoming.length}` : ""}</h3></div>
        <div class="cx-friendreqs">${reqRows}</div>
      </div>
      <div class="cx-box">
        <div class="cx-admin__head"><h3>Prietenii mei · ${friends.length}</h3></div>
        <div class="cx-friendgrid">${friendCards}</div>
      </div>`;
  }

  // ---------- Section: daily challenge + word of the day ----------
  function sectionChallenge() {
    const w = wordOfToday();
    const c = state.challenge; // today's REAL challenge (Supabase) or null
    const solve = state.challengeSolve; // { choice, correct } or null
    const answered = !!solve;
    const pending = state.challengePending;
    const myChoice = solve ? solve.choice : null;
    const wasCorrect = solve ? solve.correct : false;
    // The ANSWER is not in the browser (0024). It arrives only once you've used
    // your attempt (from solve_challenge) — or straight away for the teacher.
    const answer = state.challengeAnswer;
    const opts = c
      ? c.options
          .map((o, i) => {
            let cls = "cx-ch__opt";
            if (answered)
              cls += answer != null && i === answer
                ? " is-correct"
                : i === myChoice
                  ? " is-wrong"
                  : " is-dim";
            return `<button type="button" class="${cls}" data-action="challenge" data-i="${i}" ${answered || pending ? "disabled" : ""}>${escapeHtml(o)}</button>`;
          })
          .join("")
      : "";
    const okLabel = !isLoggedIn()
      ? `✓ Corect! Cu un cont primeai +${c ? c.reward : 15} puncte și streak 😉`
      : isAdmin()
        ? "✓ Corect!"
        : `✓ Corect! +${c ? c.reward : 15} puncte`;
    const feedback = pending
      ? `<div class="cx-ch__feedback">⏳ Se verifică…</div>`
      : answered
        ? `<div class="cx-ch__feedback ${wasCorrect ? "ok" : "no"}">
             <b>${wasCorrect ? okLabel : "✗ Aproape! Uite de ce:"}</b>
             <p>${escapeHtml(c ? c.explanation : "")}</p>
           </div>`
        : "";
    // The streak calendar: the last 14 days, active ones lit — the visual
    // memory that makes daily streaks addictive (in the healthy way).
    const cal = (() => {
      if (!isLoggedIn() || isAdmin()) return "";
      const { count, lastDay } = getStreakInfo();
      const last = lastDay ? new Date(lastDay + "T12:00") : null;
      const days = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * 864e5);
        const diff = last ? Math.round((last - d) / 864e5) : -1;
        // Active = within the current run of `count` days ending lastDay.
        const active = last && diff >= 0 && diff < count;
        const label = d.toLocaleDateString("ro-RO", { weekday: "narrow" });
        days.push(`<span class="cx-cal__day${active ? " on" : ""}${i === 0 ? " today" : ""}" title="${d.toLocaleDateString("ro-RO")}">${label}</span>`);
      }
      return `<div class="cx-cal">
          <span class="cx-cal__flame">🔥 ${MY_PROFILE.streak} ${MY_PROFILE.streak === 1 ? "zi" : "zile"}</span>
          <div class="cx-cal__strip">${days.join("")}</div>
        </div>`;
    })();

    return `
      ${sectionHead("Provocarea zilei", "Un cuvânt nou și o întrebare rapidă — revino zilnic pentru puncte și streak.")}
      ${cal}
      <div class="cx-bento">
        <div class="cx-word">
          <span class="cx-word__badge">Cuvântul zilei</span>
          <h3 class="cx-word__w">${escapeHtml(w.word)} <span class="cx-word__type">${w.type}</span></h3>
          <p class="cx-word__def">${escapeHtml(w.definition)}</p>
          <p class="cx-word__ex">„${escapeHtml(w.example)}”</p>
          <div class="cx-word__syn">
            ${w.synonyms.map((s) => `<span class="cx-chip cx-chip--syn">= ${escapeHtml(s)}</span>`).join("")}
            ${w.antonyms.map((s) => `<span class="cx-chip cx-chip--ant">≠ ${escapeHtml(s)}</span>`).join("")}
          </div>
        </div>
        <div class="cx-ch">
          <span class="cx-ch__badge">Provocare</span>
          ${cuDate(["provocare"], "Se aduce provocarea…", c
            ? `<p class="cx-ch__q">${escapeHtml(c.prompt)}</p>
          <div class="cx-ch__opts">${opts}</div>
          ${feedback}`
            : `<p class="cx-ch__q cx-muted">Nicio provocare azi. Revino mâine — profesorul pregătește una nouă.</p>`)}
        </div>
      </div>`;
  }

  // ---------- Section: leaderboard ----------
  // Alive, not a list: podium with auras + applause (the top feels SEEN),
  // a "🚀 în formă" chip for the week's biggest climber, and "Zona ta" —
  // your neighbours, progress toward the one above, a daily 👉 Poke and a
  // snail 🐌 that starts climbing after you poke. (By design, names here
  // stay non-clickable; right-click still offers "copiază numele".)
  function clapBtnCx(u) {
    const done = hasClapped(u.id);
    return `<button type="button" class="cx-clap${done ? " is-done" : ""}" data-action="clap" data-uid="${u.id}"
        title="${done ? "Ai aplaudat azi" : `Aplaudă-l pe ${escapeHtml(u.name.split(" ")[0])}`}">
        👏 <span>${clapsFor(u.id)}</span>
      </button>`;
  }

  const CLASAMENT = "Cei mai activi membri ai comunității. Aplaudă-i pe cei din top — și ia-le locul.";
  function sectionLeaderboard() {
    // REAL members from Supabase (points desc), me included as id 0. No more
    // invented colleagues — this is the actual community.
    const memberRow = (id) =>
      id === CURRENT_USER.id
        ? { id, name: CURRENT_USER.name, points: MY_PROFILE.points, lessons: MY_PROFILE.lessons, streak: MY_PROFILE.streak }
        : userById(id);
    const rows = state.members
      .map(memberRow)
      .filter(Boolean)
      .sort((a, b) => (b.points || 0) - (a.points || 0));

    // Honest low/empty state — we NEVER invent people to fill the board.
    if (rows.length < 3) {
      return `
        ${sectionHead("Clasament", CLASAMENT)}
        ${cuDate(["membri", "aplauze"], "Se aduce clasamentul…", emptyState("Clasamentul prinde viață în curând", "Pe măsură ce membrii termină lecții și adună puncte, urcă aici — iar primii din top primesc aplauze."))}`;
    }

    const top = rows.slice(0, 10);
    const myIndex = rows.findIndex((r) => r.id === CURRENT_USER.id);
    const myRank = myIndex >= 0 ? myIndex + 1 : null;

    // Podium (top 3) — crowned, with animated auras + applause. You can't
    // applaud yourself (same spirit as no self-like).
    const CROWNS = ["👑", "🥈", "🥉"];
    const pod = (u, i) =>
      u
        ? `<div class="cx-pod cx-pod--${i + 1}">
            <span class="cx-pod__aura" aria-hidden="true"></span>
            <span class="cx-pod__crown" aria-hidden="true">${CROWNS[i]}</span>
            ${userAvatar(u.id, "cx-av--lg")}
            <b class="cx-pod__name" data-user-name>${escapeHtml((u.name || "Membru").split(" ")[0])}</b>
            <span class="cx-pod__pts">${(u.points || 0).toLocaleString("ro-RO")}</span>
            ${u.id === CURRENT_USER.id ? "" : clapBtnCx(u)}
            <span class="cx-pod__base">${i + 1}</span>
          </div>`
        : "";
    const podium = `<div class="cx-podium">${pod(top[1], 1)}${pod(top[0], 0)}${pod(top[2], 2)}</div>`;

    // Ranks 4–10.
    const list = top
      .slice(3)
      .map((u, i) => {
        const meta = [u.lessons ? `${u.lessons} ${plural(u.lessons, "lecție", "lecții")}` : "", u.streak ? `🔥 ${u.streak}` : ""].filter(Boolean).join(" · ");
        return `<div class="cx-lb__row">
          <span class="cx-lb__rank">${i + 4}</span>
          ${userAvatar(u.id)}
          <div class="cx-lb__id"><b data-user-name>${escapeHtml(u.name || "Membru")}</b>${meta ? `<span class="cx-muted">${meta}</span>` : ""}</div>
          ${u.id === CURRENT_USER.id ? "" : clapBtnCx(u)}
          <span class="cx-lb__pts">${(u.points || 0).toLocaleString("ro-RO")}</span>
        </div>`;
      })
      .join("");

    // ---- "Zona ta": my neighbours + progress + Poke + snail. Members only
    // (the teacher and guests have no rank). ----
    let zone = "";
    if (isLoggedIn() && !isAdmin() && myIndex >= 0) {
      const above = rows[myIndex - 1] || null;
      const below = rows[myIndex + 1] || null;
      if (above) {
        const gap = Math.max(0, (above.points || 0) - MY_PROFILE.points);
        const pct = Math.max(4, Math.min(96, above.points ? (MY_PROFILE.points / above.points) * 100 : 100));
        const poked = hasPoked(above.id);
        const pokeUi = poked
          ? `<span class="cx-poke is-done" title="Poke trimis azi">👉 Poke trimis ✓</span>`
          : `<button type="button" class="cx-poke" data-action="poke" data-uid="${above.id}" title="Dă-i de știre că te apropii">👉 Poke</button>`;
        const snail = poked
          ? `<span class="cx-zone__snail" style="--from:${pct}%" title="Melcul tău urcă spre ${escapeHtml((above.name || "").split(" ")[0])}…">🐌</span>`
          : "";
        zone = `
          <div class="cx-zone">
            <div class="cx-zone__head"><h3>Zona ta</h3><span class="cx-muted">locul <b>#${myRank}</b> din ${rows.length}</span></div>
            <div class="cx-zone__row cx-zone__row--target">
              ${userAvatar(above.id, "cx-av--sm")}
              <span class="cx-zone__who"><b data-user-name>${escapeHtml(above.name || "Membru")}</b> <span class="cx-muted">· #${myRank - 1} · ${(above.points || 0).toLocaleString("ro-RO")} pct</span></span>
              ${pokeUi}
            </div>
            <div class="cx-zone__trackwrap">
              <div class="cx-zone__track"><span class="cx-zone__fill" style="width:${pct}%"></span>${snail}</div>
              <span class="cx-zone__gap">îți mai trebuie <b>${gap.toLocaleString("ro-RO")}</b> puncte ca să-l întreci</span>
            </div>
            <div class="cx-zone__row cx-zone__row--me">
              ${meAvatar("cx-av--sm")}
              <span class="cx-zone__who"><b>Tu</b> <span class="cx-muted">· #${myRank} · ${MY_PROFILE.points.toLocaleString("ro-RO")} pct</span></span>
            </div>
            ${below
              ? `<div class="cx-zone__row cx-zone__row--chaser">
                  ${userAvatar(below.id, "cx-av--sm")}
                  <span class="cx-zone__who"><b data-user-name>${escapeHtml(below.name || "Membru")}</b> <span class="cx-muted">· e la ${Math.max(0, MY_PROFILE.points - (below.points || 0)).toLocaleString("ro-RO")} puncte în spatele tău — nu te lăsa!</span></span>
                </div>`
              : ""}
          </div>`;
      } else {
        zone = `<div class="cx-zone"><div class="cx-zone__head"><h3>Zona ta</h3><span class="cx-muted">locul <b>#1</b> — ești în vârf! 👑</span></div></div>`;
      }
    }

    return `
      ${sectionHead("Clasament", CLASAMENT)}
      ${cuDate(["membri", "aplauze"], "Se aduce clasamentul…", `${podium}
      <div class="cx-lb">${list}</div>
      ${zone}`)}`;
  }

  // ---------- Section: members directory (discover REAL people) ----------
  function sectionMembers() {
    const q = state.memberQuery.trim().toLowerCase();
    const list = state.members
      .filter((id) => id !== CURRENT_USER.id && !state.blockedIds.has(id))
      .map((id) => userById(id))
      .filter(Boolean);
    const filtered = q ? list.filter((u) => (u.name || "").toLowerCase().includes(q)) : list;
    const card = (u) => `
      <div class="cx-membercard">
        ${avatarLink(u.id)}
        <div class="cx-membercard__id">
          ${userNameLink(u.id, u.name)}
          <span class="cx-muted">${u.status ? `„${escapeHtml(u.status)}”` : `${(u.points || 0).toLocaleString("ro-RO")} pct · Nivel ${levelInfo(u.points || 0).level}`}</span>
        </div>
        ${isLoggedIn() && !isAdmin() ? friendButton(u.id) : ""}
      </div>`;
    const grid = filtered.length
      ? `<div class="cx-membergrid">${filtered.map(card).join("")}</div>`
      : emptyState(q ? "Niciun membru găsit" : "Încă nu sunt membri de descoperit", q ? "Încearcă alt nume." : "Pe măsură ce se alătură colegi, apar aici.");
    return `
      ${sectionHead("Membri", "Descoperă colegi din comunitate și adaugă-i ca prieteni.")}
      <input class="cx-input cx-members__search" id="cx-member-search" type="search" placeholder="Caută un membru după nume…" value="${escapeHtml(state.memberQuery)}" />
      ${cuDate(["membri", "blocari", "prieteni"], "Se aduc membrii…", grid)}`;
  }

  // ---------- Section: study groups (list) + group topic (detail) ----------
  // When did I last open each group? Anything newer earns a "nou" pulse.
  const groupSeen = () => store.get("atelier_group_seen", {});
  const groupLatest = (g) => Math.max(0, ...g.posts.map((p) => p.createdAt || 0));
  const groupHasNews = (g) =>
    isLoggedIn() && g.memberIds.includes(CURRENT_USER.id) && groupLatest(g) > (groupSeen()[g.id] || 0);

  function sectionGroups() {
    if (state.openGroup) return sectionGroupTopic(findGroup(state.openGroup));
    // Create a group right where you'd look for it (not only from Forum).
    const createUi = !isLoggedIn()
      ? ""
      : state.groupCreateOpen
        ? `${composer()}${composerNotice()}`
        : `<button type="button" class="cx-propose" data-action="group-create-toggle">+ Creează un grup de studiu</button>`;
    const cards = state.groups
      .map((g) => {
        const gi = groupIcon(g.iconId);
        const joined = isLoggedIn() && g.memberIds.includes(CURRENT_USER.id);
        const latest = groupLatest(g);
        const pulse = latest
          ? `· ultima activitate ${relTime(Math.max(0, Date.now() - latest))}`
          : "· încă liniște";
        const news = groupHasNews(g)
          ? `<span class="cx-group__new" title="Postări noi de la ultima vizită">nou</span>`
          : "";
        return `<button type="button" class="cx-group" style="--g:${g.color}" data-action="open-group" data-id="${g.id}">
          <span class="cx-group__badge" style="background:${g.color}"><span class="gi gi--${gi.anim}">${gi.char}</span></span>
          <span class="cx-group__body">
            <b class="cx-group__name">${escapeHtml(g.name)} ${news}</b>
            <span class="cx-group__topic">${escapeHtml(g.description)}</span>
            <span class="cx-muted">👥 ${countNoun(g.memberIds.length, "membru", "membri")} · 💬 ${countNoun(g.posts.length, "postare", "postări")} ${pulse}${joined ? " · membru ✓" : ""}</span>
          </span>
          <span class="cx-group__go" aria-hidden="true">→</span>
        </button>`;
      })
      .join("");
    return `
      ${sectionHead("Grupuri de studiu", "Fiecare grup are propriul topic, membri și discuții.")}
      ${createUi}
      ${cuDate(["grupuri"], "Se aduc grupurile…", `<div class="cx-groups">${cards}</div>`)}`;
  }

  // Group topic detail: members, membership, add-member permissions, and
  // its own posts with the shared threading engine.
  function sectionGroupTopic(g) {
    if (!g) {
      state.openGroup = null;
      return sectionGroups();
    }
    const gi = groupIcon(g.iconId);
    const joined = g.memberIds.includes(CURRENT_USER.id);
    const isCreator = g.creatorId === CURRENT_USER.id || isAdmin();
    const canAdd = canAddMembers(g);
    const creatorName = (userById(g.creatorId) || CURRENT_USER).name;

    const members = g.memberIds
      .map((mid) => {
        const name = mid === CURRENT_USER.id ? CURRENT_USER.name : (userById(mid) || {}).name || "Membru";
        // Creator/admin can remove any member except the creator and themselves.
        const kick = isCreator && mid !== g.creatorId && mid !== CURRENT_USER.id
          ? `<button type="button" class="cx-member__kick" data-action="group-kick" data-uid="${mid}" title="Scoate din grup">×</button>`
          : "";
        return `<span class="cx-member" title="${escapeHtml(name)}">${avatarLink(mid)}${kick}</span>`;
      })
      .join("");

    // REAL members (not seed): those not already in the group. uuidForSurrogate
    // then resolves each so addGroupMember actually persists.
    const candidates = state.members
      .filter((id) => id !== CURRENT_USER.id && !g.memberIds.includes(id))
      .map((id) => userById(id))
      .filter(Boolean)
      .slice(0, 12);
    const addPanel =
      canAdd && state.addMemberOpen
        ? `<div class="cx-addmember">
             <p class="cx-label">Adaugă un membru</p>
             <div class="cx-addmember__list">${candidates
               .map((u) => `<button type="button" class="cx-addmember__opt" data-action="add-member" data-uid="${u.id}">${userAvatar(u.id)} ${escapeHtml(u.name.split(" ")[0])}</button>`)
               .join("")}</div>
           </div>`
        : "";

    const posts = g.posts.length
      ? [...g.posts].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)).map(postCard).join("")
      : emptyState("Niciun mesaj în grup încă", "Pornește prima discuție a grupului.");

    const composerBox =
      joined || isAdmin()
        ? `<div class="cx-box cx-groupcompose">
             ${meAvatar()}
             <textarea class="cx-input" id="cx-group-post" rows="2" placeholder="Scrie o postare în grup…"></textarea>
             <button type="button" class="btn btn--primary btn--sm" data-action="group-post" data-id="${g.id}">Postează</button>
           </div>${state.groupWarn ? `<p class="cx-warn" role="alert">⚠️ ${escapeHtml(state.groupWarn)}</p>` : ""}`
        : `<div class="cx-groupjoinbar">Alătură-te grupului ca să poți posta.</div>`;

    // Admin/creator can edit (name/description/icon) or delete the group.
    const editForm =
      isCreator && state.editingGroup
        ? `<div class="cx-box cx-groupedit">
             <label class="cx-label">Icon</label>
             <div class="cx-icongrid">${GROUP_ICONS.map(
               (ic) => `<button type="button" class="cx-iconopt${ic.id === g.iconId ? " on" : ""}" data-action="group-set-icon" data-id="${ic.id}"><span class="gi gi--${ic.anim}">${ic.char}</span></button>`
             ).join("")}</div>
             <label class="cx-label">Nume</label>
             <input class="cx-input" id="cx-editgroup-name" value="${escapeHtml(g.name)}" />
             <label class="cx-label">Descriere</label>
             <textarea class="cx-input" id="cx-editgroup-desc" rows="2">${escapeHtml(g.description)}</textarea>
             <div class="cx-excompose__actions">
               <button type="button" class="btn btn--primary btn--sm" data-action="group-save" data-id="${g.id}">Salvează</button>
               <button type="button" class="btn-mini btn-mini--ghost" data-action="group-edit-cancel">Renunță</button>
             </div>
           </div>`
        : "";

    const adminBar = isCreator
      ? `<span class="cx-grouphead__admin">
           <button type="button" class="post__adminbtn" data-action="group-edit" data-id="${g.id}" title="Editează grupul">✎</button>
           <button type="button" class="post__adminbtn post__adminbtn--del" data-action="group-del" data-id="${g.id}" title="Șterge grupul">🗑</button>
         </span>`
      : "";

    return `
      <div class="cx-grouphead" style="--g:${g.color}">
        <span class="cx-grouphead__ic"><span class="gi gi--${gi.anim}">${gi.char}</span></span>
        <div class="cx-grouphead__id">
          <h1>${escapeHtml(g.name)}</h1>
          <p>${escapeHtml(g.description)}</p>
          <span class="cx-muted">Creat de ${escapeHtml(creatorName)} · 👥 ${countNoun(g.memberIds.length, "membru", "membri")}</span>
        </div>
        <button type="button" class="cx-group__join${joined ? " on" : ""}" data-action="group-toggle" data-id="${g.id}">${joined ? "Membru ✓" : "Alătură-te"}</button>
        ${adminBar}
      </div>
      ${editForm}
      <div class="cx-groupbar">
        <div class="cx-members">${members}</div>
        <div class="cx-groupbar__actions">
          ${canAdd ? `<button type="button" class="btn-mini${state.addMemberOpen ? " on" : ""}" data-action="toggle-addmember">+ Adaugă membru</button>` : ""}
          ${isCreator ? `<button type="button" class="btn-mini${g.allowMembersAdd ? " on" : ""}" data-action="toggle-members-add" data-id="${g.id}">${g.allowMembersAdd ? "Membrii pot invita ✓" : "Permite membrilor să invite"}</button>` : ""}
        </div>
      </div>
      ${addPanel}
      ${composerBox}
      <div class="cx-feed">${posts}</div>`;
  }

  // Admin proposal history as a sortable, filterable table. Reused in the
  // "Exerciții" tab AND wrapped in a box for the admin panel (DRY).
  function proposalHistoryTable(doarLectia = null) {
    const filter = state.histFilter || "all";
    const sort = state.histSort || { key: "date", dir: "desc" };

    let rows = state.proposed
      .filter((e) => e.status !== "pending" && (!doarLectia || e.lessonSlug === doarLectia))
      .sort((a, b) => (b.decidedAt || 0) - (a.decidedAt || 0));
    if (filter !== "all") rows = rows.filter((e) => e.status === filter);

    const cmp = {
      user: (a, b) => a.name.localeCompare(b.name, "ro"),
      date: (a, b) => (a.decidedAt || 0) - (b.decidedAt || 0),
      status: (a, b) => a.status.localeCompare(b.status),
    }[sort.key] || ((a, b) => (a.decidedAt || 0) - (b.decidedAt || 0));
    rows = [...rows].sort(cmp);
    if (sort.dir === "desc") rows.reverse();

    const arrow = (key) => (sort.key === key ? (sort.dir === "asc" ? " ▲" : " ▼") : "");
    const th = (key, label) =>
      `<th><button type="button" class="cx-th${sort.key === key ? " on" : ""}" data-action="hist-sort" data-id="${key}">${label}${arrow(key)}</button></th>`;

    const chips = [
      { id: "all", label: "Toate" },
      { id: "approved", label: "Aprobate" },
      { id: "rejected", label: "Respinse" },
    ]
      .map((c) => `<button type="button" class="cx-fchip${filter === c.id ? " on" : ""}" data-action="hist-filter" data-id="${c.id}">${c.label}</button>`)
      .join("");

    const body = rows.length
      ? rows
          .map((e, i) => {
            const ok = e.status === "approved";
            const k = exerciseKind(e.kind);
            const date = e.decidedAt ? new Date(e.decidedAt).toLocaleDateString("ro-RO") : "—";
            return `<tr>
                <td class="cx-histt__n">${i + 1}</td>
                <td>${userNameLink(e.authorId, e.name)}</td>
                <td class="cx-histt__prompt"><span class="cx-tag cx-tag--${e.kind}">${k.label}</span>
                  <div class="exprev-wrap exprev-wrap--compact">${exercisePreviewHtml(e, { showAnswer: true })}</div>
                  <div class="cx-histt__lesson">${lessonLink(e)}</div></td>
                <td title="decis ${e.decidedTime || ""}">${date}</td>
                <td class="cx-histt__status"><span class="cx-dot cx-dot--${ok ? "ok" : "no"}" title="${ok ? "aprobat" : "respins"}"></span></td>
                <td class="cx-histt__act"><button type="button" class="post__adminbtn post__adminbtn--del" data-action="admin-del-ex" data-id="${e.id}" title="Șterge din istoric">🗑</button></td>
              </tr>`;
          })
          .join("")
      : `<tr><td colspan="6" class="cx-histt__empty cx-muted">Nicio propunere ${filter === "approved" ? "aprobată" : filter === "rejected" ? "respinsă" : "decisă"} încă.</td></tr>`;

    return `<div class="cx-histfilter">Filtru: ${chips}</div>
      <div class="cx-histtable-wrap">
        <table class="cx-histtable">
          <thead><tr>
            <th class="cx-histt__n">#</th>
            ${th("user", "Propunător")}
            <th>Propunere</th>
            ${th("date", "Data")}
            ${th("status", "Status")}
            <th></th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }
  function proposalHistory(doarLectia = null) {
    const cate = state.proposed
      .filter((e) => e.status !== "pending" && (!doarLectia || e.lessonSlug === doarLectia)).length;
    if (!cate) return "";
    return `<div class="cx-box">
        <div class="cx-admin__head"><h3>Hotărâte până acum · ${cate}</h3></div>
        ${proposalHistoryTable(doarLectia)}
      </div>`;
  }

  /* =========================================================
     TABLOUL PROFESORULUI (#admin)
     Desenul: admin-tablou.js. „De hotărât”: admin-hotarat.js. Conturi:
     admin-conturi.js. Statistici: admin-dashboard.js. Celelalte unelte:
     admin-unelte.js. Aici rămân datele și ce se întâmplă la apăsare.
     ========================================================= */

  /** Tot ce așteaptă un răspuns de la profesor, fără cele abia hotărâte (vezi `hotaraste`). */
  const hotararile = () => adunaHotararile({
    semnalari: state.contentReports, itemi: state.reportItems, oprite: state.heldContent,
    exercitii: state.proposed, explicatii: state.explanationQueue, lectii: state.lessonQueue,
  }, state.hotAscunse);

  /** Elevii cu cont, cu tot ce se știe despre fiecare. Cifrele de activitate vin
      din Statistici, care se aduc separat: până vin, sunt `null`. */
  function membrii() {
    const activ = new Map((state.dash?.members || []).map((m) => [m.id, m]));
    return state.adminUsers.map((u) => {
      const uuid = uuidForSurrogate(u.id), a = activ.get(uuid);
      const meditatii = state.eventAccessUuids.has(uuid), can = state.drepturiMed.get(uuid);
      return {
        id: u.id, uuid, nume: u.name, email: u.email, puncte: u.points || 0,
        inscris: u.joinedAt, vazut: u.lastSeen, clasa: a?.grade || "", localitate: a?.locality || "",
        meditatii, lectii: state.lessonAuthorUuids.has(uuid),
        explicatii: meditatii && !!can?.explicatii, explicatiiDrept: meditatii && !!can?.explicatiiDrept, etichetare: meditatii && !!can?.etichetare,
        zile: a ? a.activeDays : null, vizite: a ? a.sessions : null,
        timp: a ? a.minutesTotal : null, medie: a ? a.minutesAvg : null,
        terminate: a ? a.lessons : null, postari: a ? a.posts : null,
        avatar: userAvatar(u.id), href: profileHref(u.id),
      };
    });
  }
  const pentruFisa = (m) => ({
    ...m, vazut: vazutScurt(m.vazut), nivel: levelInfo(m.puncte).level,
    timp: m.medie == null ? "" : `cam ${durata(m.medie)} fiecare`, avatarMare: userAvatar(m.id, "cx-av--lg"),
  });

  /** Provocarea de acum și locurile goale din cele șapte zile de pe placă. */
  /** O întrebare nouă, începută la alt loc, se mută la cel ales acum cu tot ce ai scris
   *  în ea; dacă te uiți între timp la una pusă deja, te așteaptă la următorul „+”. */
  function tineInceputa() {
    const f = state.chForm, din = (s) => mount.querySelector(s)?.value || "";
    if (!f || f.id || f.pleaca) return;
    state.chCiorna = {
      prompt: din("#chf-prompt"), explanation: din("#chf-explanation"), options: [0, 1, 2, 3].map((i) => din(`#chf-opt-${i}`)),
      correct: Number(din('input[name="chf-correct"]:checked')), reward: Number(din("#chf-reward")) || 15,
    };
  }

  function provocarilePePlaca() {
    const [zi, tura] = slotNow(), zile = programul(state.adminChallenges || [], zi);
    const c = zile[0].locuri[tura];
    return {
      acum: c ? { prompt: c.prompt, ora: ORELE[c.slot ?? tura] } : null, zile,
      libere: zile.reduce((s, z, i) => s + z.locuri.filter((l, k) => !l && (i > 0 || k >= tura)).length, 0),
    };
  }

  /** Spre lucrul administrat (lecția, tabla, examenul): în filă nouă, ca tabloul să rămână deschis. */
  const legatura = (href, text) => `<a class="tab-lk" href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(text)}${iconita("afara")}</a>`;
  const inapoiLa = (tab, text) => `<button type="button" class="tab-lk" data-action="admin-go" data-tab="${tab}">${iconita("stanga")}${text}</button>`;

  /** Uneltele: fiecare spune cum se cheamă ecranul ei și ce are înăuntru. */
  const UNELTELE = {
    moderation() {
      const lista = hotararile();
      const aleasa = lista.find((x) => x.cheie === state.hotAleasa) || lista[0];
      if (aleasa && state.adminGata) state.hotAleasa = aleasa.cheie; // cât vin datele, prima din listă încă se schimbă
      const istoric = state.proposed.some((e) => e.status !== "pending");
      const cont = aleasa && (aleasa.uuid || (aleasa.surogat != null ? uuidForSurrogate(aleasa.surogat) : null));
      return {
        titlu: state.hotIstoric ? "Exercițiile hotărâte" : "De hotărât",
        dreapta: istoric || state.hotIstoric ? `<button type="button" class="tab-lk" data-action="hot-istoric">${state.hotIstoric ? "Înapoi la De hotărât" : "Exercițiile hotărâte până acum"}</button>` : "",
        corp: state.hotIstoric ? proposalHistoryTable() : hotarateHtml(lista, aleasa, {
          baza: basePath, seEditeaza: !!aleasa && aleasa.cheie === `exercitiu:${state.exEditId}`, avertisment: state.exEditWarn,
          ciorna: aleasa && state.hotCiorne.get(aleasa.cheie), exCiorna: state.exCiorne.get(state.exEditId),
          fisa: cont && state.adminUsers.some((u) => uuidForSurrogate(u.id) === cont) ? cont : null,
        }),
      };
    },
    /* Numai locul gol: coada se așază după desen, ca ecranul elevului. */
    lessonQueue: () => ({ titlu: "Lecții propuse", dreapta: inapoiLa("moderation", "De hotărât"), corp: lessonQueueSlot() }),
    todos: () => ({ titlu: "De făcut", corp: notiteHtml(state.todos) }),
    lessons() {
      const lectie = state.adminLesson ? lessonBySlug(state.adminLesson) : null;
      const propuneri = {};
      for (const e of state.proposed) if (e.status === "pending" && e.lessonSlug) propuneri[e.lessonSlug] = (propuneri[e.lessonSlug] || 0) + 1;
      if (!lectie) return { titlu: "Lecții", sub: "Cuvintele din bancă ajung în temele de la Tablă.", corp: lectiiHtml({ material: state.bankCounts, propuneri }) };
      const deHotarat = hotararile().filter((x) => x.cheie.startsWith("exercitiu:") && x.sursa.lessonSlug === lectie.slug);
      return {
        sus: inapoiLa("lessons", "Lecții"), titlu: lectie.title,
        dreapta: parteLectiei(lectie, PARTI_LECTIE, state.adminPart, propuneri[lectie.slug])
          + legaturileLectiei(lectie).filter((l) => l?.href).map((l) => legatura(l.href, l.eticheta)).join(""),
        corp: state.adminPart === "exercitii"
          ? `${deHotarat.length ? `<div class="tab-drs">${deHotarat.map(decizieRand).join("")}</div>` : `<p class="tab-mut">Nicio propunere de hotărât la lecția asta.</p>`}${proposalHistory(lectie.slug)}`
          : boardPanelHtml(lectie, state.bk),
      };
    },
    tests() {
      const cat = state.adminExam ? TEST_CAT_BY_SLUG[state.adminExam] : null, d = { fisiere: state.downloads, cfg: state.settings, stari: state.driveFiles, baza: basePath };
      if (!cat) return { titlu: "Teste", sub: "Subiectele din Drive, pe examene.", corp: testeHtml(d) };
      return {
        sus: inapoiLa("tests", "Teste"), titlu: cat.title, sub: "Apasă pe numele unui fișier ca să-i copiezi legătura.",
        dreapta: aduDinDrive(cat.slug, state.settings, state.driveFiles[cat.slug]) + legatura(`${basePath}teste/${cat.adresa}/`, "Pagina examenului"),
        corp: examenHtml(cat, d),
      };
    },
    challenges() {
      const [zi, tura] = slotNow(), deLa = new Date(`${zi}T12:00:00`);
      deLa.setDate(deLa.getDate() + state.chSapt * 7);
      const lista = state.adminChallenges || [];
      return {
        titlu: "Provocări", sub: "Trei pe zi: de la 6:00, de la 14:00 și de la 19:00.", dreapta: fileProvocari("challenges"),
        corp: provocariHtml({ zile: programul(lista, localDayStr(deLa)), acum: [zi, tura], deschis: state.chForm, avertisment: state.chWarn, faraData: lista.filter((c) => !c.date), faraLoc: faraLoc(lista, zi), inceput: state.chSapt !== 0 }),
      };
    },
    challengeQueue: () => ({ titlu: "Provocări", dreapta: fileProvocari("challengeQueue"), corp: challengeQueueSlot() }),
    bonus: () => ({ titlu: "Întrebări bonus", sub: "Trec prin ecran la grila de Drept, în modul clasic.", corp: bonusHtml(state.bonusQs) }),
    users() {
      if (!state.conturi) state.conturi = conturiInitiale();
      // „De la ultima ta trecere pe aici": se notează abia după ce a venit lista.
      if (state.adminUsers.length) notezTrecerea(state.conturi);
      return { titlu: "Conturi", corp: conturiHtml(membrii(), state.conturi, { areActivitate: !!state.dash }) };
    },
    pupil() {
      const m = membrii().find((x) => x.uuid === state.adminPupil), sus = inapoiLa("users", "Conturi");
      if (!m) return { sus, titlu: "Fișa elevului", corp: `<p class="tab-mut">Contul acesta nu mai există.</p>` };
      const ale = hotararile().filter((x) => (x.uuid || (x.surogat != null ? uuidForSurrogate(x.surogat) : null)) === m.uuid);
      return { sus, titlu: "Fișa elevului", corp: fisaHtml(pentruFisa(m), { hotarari: ale, bife: m.meditatii ? bifeSlot(m.uuid) : "", runde: punctajeSlot(m.uuid), baza: basePath }) };
    },
    games: () => ({ titlu: "Jocuri", sub: "Rundele elevilor, la FlashGame și VerbGame.", corp: punctajeSlot() }),
    overview() {
      const dupa = new Map(membrii().map((m) => [m.uuid, m]));
      return { titlu: "Statistici", sub: "Numai cifre. Mesajele elevilor nu se citesc.", corp: statisticiHtml(state.dash, state.dashSerie, (uuid) => dupa.get(uuid)) };
    },
    site: () => ({ titlu: "Setările site-ului", corp: setariHtml({ sitePublic: state.gateOff, liceu: state.liceu, cuvinte: state.profanityTerms, cfg: state.settings, baza: basePath, nivel: state.simLevel || 1, prestigiu: state.simPrestige || 0, bara: xpBarMarkup(false), simulat: state.simLevel != null }) }),
    gamification: () => ({ sus: inapoiLa("site", "Setările site-ului"), titlu: "Bara cu puncte, pe niveluri", corp: `<div class="xp-prev-list">${barPreviews()}</div>` }),
  };
  /* Ce se poate arăta înainte să vină datele: ecranele care și le aduc singure. */
  const FARA_DATE = new Set(["todos", "games", "gamification", "challengeQueue", "overview"]);

  function dateleTabloului() {
    const acasa = state.adminTab === "acasa", unealta = UNELTELE[state.adminTab];
    const gata = state.adminGata || FARA_DATE.has(state.adminTab);
    const d = {
      baza: basePath, fel: state.tabFel, tab: acasa || unealta ? state.adminTab : "acasa", gata: state.adminGata,
      decizii: hotararile(), necitite: unreadMsgCount(), deFacut: state.todos.gata ? state.todos.note.filter((t) => !t.done).length : null,
      dash: state.dash, sitePublic: state.gateOff, liceu: state.liceu,
    };
    if (acasa || !unealta) {
      return {
        ...d, provocari: provocarilePePlaca(), nrElevi: state.adminUsers.length, nrBonus: state.bonusQs.length, nrFisiere: state.downloads.length,
        nrLectii: LESSONS.filter((l) => l.ready).length,
        recenti: membrii().filter((m) => m.vazut).sort((a, b) => b.vazut - a.vazut).slice(0, 6).map(pentruFisa),
      };
    }
    // Un singur ecran stricat nu trebuie să ia cu el tot tabloul: rămân filele și drumul înapoi.
    let u;
    try { u = unealta(); } catch (e) {
      console.error("[tablou]", state.adminTab, e);
      u = { titlu: "Ecranul acesta nu s-a putut deschide.", corp: `<p class="tab-mut">Reîncarcă pagina și mai încearcă o dată.</p>` };
    }
    return { ...d, ...u, corp: gata ? u.corp : `<p class="tab-asteapta">Se încarcă…</p>` };
  }

  /* CE ERA SUB MÂNA PROFESORULUI RĂMÂNE UNDE ERA.
     Tabloul se redesenează întreg la orice schimbare, inclusiv când vin date de
     pe server în timp ce el scrie. De aceea, înainte de redesenare se țin minte
     sulul, câmpul în care e cursorul și ce s-a scris fără să se fi salvat; apoi
     se pun la loc. Scrisul se pune la loc numai pe același ecran, la același
     lucru deschis: altfel ai găsi răspunsul de la un elev sub altul. */
  const tablou = { vedere: null, unealta: null, masor: false, hotaratLa: -1e9, tine: null, acelasi: false, rand: null, ruta: null, y: 0 };
  const vederea = () => [state.adminTab, state.adminLesson, state.adminPart, state.adminExam, state.adminPupil, state.hotIstoric,
    state.adminTab === "moderation" ? state.hotAleasa : "", state.exEditId, state.chForm && `${state.chForm.id}|${state.chForm.date}|${state.chForm.slot}`].join("~");
  const CAMPURI = "input[id]:not([type=range]), input[data-tine], textarea[id], select[id], input[type=radio][name]";
  const numeCamp = (el) => (el.type === "radio" ? `r:${el.name}:${el.value}` : el.id ? `i:${el.id}` : `t:${el.dataset.tine}`);
  const alTablei = (el) => el.id === "cx-admin-usearch" || /^(bk|hot-)/.test(el.id); // își țin textul în stare
  const semnul = (el) => (el.id ? `#${CSS.escape(el.id)}` : el.dataset.action || el.dataset.tine || el.dataset.f
    ? el.tagName.toLowerCase() + Object.entries(el.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}="${CSS.escape(v)}"]`).join("") : null);

  /* Ce se derulează: corpul uneltei și, la banca de cuvinte, tabelul dinăuntrul lui. */
  const derulatele = (radacina) => [...radacina.querySelectorAll("[data-sul], .cxbk__sul")].map((s, i) => [s.dataset.sul || `sul${i}`, s]);
  function tineLocul(radacina) {
    const t = { sul: new Map(), scris: new Map(), deschise: new Set(), focus: null };
    if (!radacina) return t;
    for (const [cheie, s] of derulatele(radacina)) t.sul.set(cheie, [s.scrollTop, s.scrollLeft]);
    for (const el of radacina.querySelectorAll(CAMPURI)) {
      if (alTablei(el)) continue;
      const schimbat = el.type === "radio" ? el.checked && !el.defaultChecked
        : el.tagName === "SELECT" ? el.selectedOptions[0] !== ([...el.options].find((o) => o.defaultSelected) || el.options[0]) : el.value !== el.defaultValue;
      if (schimbat) t.scris.set(numeCamp(el), el.value);
    }
    for (const d of radacina.querySelectorAll("details[data-tinedeschis][open]")) t.deschise.add(d.dataset.tinedeschis);
    const a = document.activeElement;
    if (a && radacina.contains(a) && semnul(a)) t.focus = { semn: semnul(a), de: a.selectionStart ?? null, pana: a.selectionEnd ?? null };
    return t;
  }
  /** Lista de la „De hotărât” rămâne unde era și când deschizi alta din ea. */
  const goleste = (...ale) => { for (const s of ale) { const el = mount.querySelector(s); if (el) el.value = ""; } };
  function puneSulul(radacina, t, acelasi) {
    for (const [cheie, s] of derulatele(radacina)) {
      const era = t.sul.get(cheie);
      if (era && (acelasi || (cheie === "hot-lista" && tablou.unealta === state.adminTab))) [s.scrollTop, s.scrollLeft] = era;
    }
  }
  function puneLaLoc(radacina, t, acelasi) {
    puneSulul(radacina, t, acelasi);
    for (const d of radacina.querySelectorAll("details[data-tinedeschis]")) if (t.deschise.has(d.dataset.tinedeschis)) d.open = true;
    if (acelasi) {
      for (const el of radacina.querySelectorAll(CAMPURI)) {
        if (alTablei(el) || !t.scris.has(numeCamp(el))) continue;
        if (el.type === "radio") el.checked = true; else el.value = t.scris.get(numeCamp(el));
      }
    }
    const el = t.focus && radacina.querySelector(t.focus.semn);
    if (!el) return false;
    el.focus({ preventScroll: true });
    if (t.focus.de != null && el.setSelectionRange) { try { el.setSelectionRange(t.focus.de, t.focus.pana); } catch { /* câmp fără cursor */ } }
    return true;
  }

  /* Lecțiile propuse, provocările propuse și jocurile își țin singure nodul: hubul
     doar îl mută în locul nou. Mutarea ia cursorul din câmp; aici se pune înapoi. */
  function tineCursorul() {
    const el = document.activeElement;
    if (!el || el === document.body || !mount.contains(el)) return null;
    const s = el.isContentEditable ? getSelection() : null, r = s?.rangeCount ? s.getRangeAt(0) : null;
    return { el, de: el.selectionStart ?? null, pana: el.selectionEnd ?? null, ales: r && [r.startContainer, r.startOffset, r.endContainer, r.endOffset] };
  }
  function puneCursorul(t) {
    if (!t?.el.isConnected || document.activeElement === t.el) return;
    t.el.focus({ preventScroll: true });
    try {
      if (t.ales) getSelection().setBaseAndExtent(...t.ales);
      else if (t.de != null) t.el.setSelectionRange(t.de, t.pana);
    } catch { /* câmp fără cursor */ }
  }

  /** Redesenarea pornită din fundal (date sosite, o hotărâre scrisă târziu). În afara
   *  tabloului, câmpurile nu-și țin minte scrisul, deci nu se calcă peste ce scrii. */
  function redeseneaza() {
    const scrie = state.section !== "admin" && [...mount.querySelectorAll("textarea, input:not([type=checkbox], [type=radio], [type=range]), [contenteditable]")]
      .some((el) => el === document.activeElement || (el.defaultValue !== undefined && el.value !== el.defaultValue));
    if (!scrie) render();
  }

  function deseneazaTabloul() {
    const vechi = mount.querySelector("#tablou"), vedere = vederea(), alta = tablou.unealta !== state.adminTab || tablou.fel !== state.tabFel;
    const tine = tineLocul(vechi), acelasi = vedere === tablou.vedere, ruta = rutaTabloului();
    /* Altă unealtă, altă lecție ori alt examen se văd de la început, și când ai
       apăsat de jos, de lângă footer. Pe același ecran, pagina rămâne unde era:
       locul îl pune înapoi render(), după ce uneltele își așază cuprinsul. */
    const noua = alta || ruta !== tablou.ruta;
    if (!tablou.masor) tablou.y = noua ? 0 : window.scrollY;
    mount.innerHTML = tablouHtml(dateleTabloului());
    const t = mount.querySelector("#tablou");
    t.classList.toggle("intra", alta && !!vechi);
    if (noua && window.scrollY) window.scrollTo({ top: 0, behavior: "instant" });
    const areFocus = puneLaLoc(t, tine, acelasi);
    lasaCeIncape(t);
    /* Ecran nou: cititorul de ecran și tastatura pornesc de la numele lui, nu
       de la un buton care nu mai există. */
    if (vechi && !areFocus && (!acelasi || document.activeElement === document.body)) t.querySelector("h1[tabindex]")?.focus({ preventScroll: true });
    if (!acelasi && state.adminTab === "moderation") t.querySelector(".tab-ha.on")?.scrollIntoView({ block: "nearest" });
    Object.assign(tablou, { vedere: vederea(), unealta: state.adminTab, fel: state.tabFel, ruta, tine, acelasi });
    masoaraRandurile(t);
  }
  /* Conturi, „câți încap”: se numără rândurile care au loc, după ce tabelul e pe
     ecran. Se socotește cu CEL MAI ÎNALT rând văzut la mărimea și coloanele de acum:
     dacă fiecare pagină și-ar face socoteala ei, dând pagina ai sări peste elevi. */
  function masoaraRandurile(t) {
    const w = t.querySelector(".ct-wrap[data-randuri]"), randuri = [...(w?.querySelectorAll("tbody .ct-r") || [])], s = state.conturi;
    // Sub 1000 px tabelul crește cu rândurile lui, deci n-are ce măsura: rămâne la câte erau.
    if (innerWidth < 1000 || !randuri.length || tablou.masor) return;
    const h = (el) => el.getBoundingClientRect().height, cheie = [innerWidth, innerHeight, state.tabFel, s.ascunse].join("|");
    const inalt = Math.max(...randuri.map(h), tablou.rand?.cheie === cheie ? tablou.rand.inalt : 0);
    tablou.rand = { cheie, inalt };
    const n = Math.max(3, Math.floor((h(w) - h(w.querySelector("thead"))) / inalt));
    if (n === s.incap) return;
    s.pagina = Math.floor(((s.pagina - 1) * (s.incap || 8)) / n) + 1; // primul elev de pe pagină rămâne pe ecran
    s.incap = n;
    tablou.masor = true;
    try { deseneazaTabloul(); } finally { tablou.masor = false; }
  }
  let peMarime = 0;
  window.addEventListener("resize", () => {
    if (!mount.querySelector("#tablou")) return;
    cancelAnimationFrame(peMarime);
    peMarime = requestAnimationFrame(render);
  });
  // Cu pagina derulată, rândul de sus nu mai e pe ecran: veștile coboară jos (vezi admin-tablou.css).
  window.addEventListener("scroll", () => document.body.classList.toggle("is-derulat", window.scrollY > 40), { passive: true });

  /* RĂGAZUL PENTRU „ANULEAZĂ”.
     O hotărâre pleacă la elev (îi vine un răspuns, puncte, o notificare), deci nu
     se mai poate lua înapoi după ce a fost scrisă. De aceea se scrie abia după
     câteva secunde: cât se vede vestea cu „Anulează”, în bază nu s-a schimbat
     nimic. Dacă pleci de pe pagină mai repede, se scrie atunci, nu se pierde
     (vezi `keepalive` din supabase-client.js). Trecutul pe altă filă nu e plecare:
     ceasul merge mai departe, iar „Anulează” rămâne bun.
     Dacă scrisul nu reușește, hotărârea se întoarce în listă, cu tot cu ce ai scris. */
  const RAGAZ = 6600;
  const amanate = new Map(); // cheie → { scrie }

  async function scrieHotararea(x, da, { nota, text }) {
    const s = x.sursa, fel = x.cheie.split(":")[0];
    if (fel === "semnalare") {
      const bine = x.joc ? await raspundeSemnalarii(s.id, da, nota) : s.targetType === "test_item" ? await resolveTestReport(s.id, da, nota) : await resolveReport(s.id);
      if (bine) state.contentReports = state.contentReports.filter((r) => r.id !== s.id);
      return bine;
    }
    if (fel === "filtru") {
      const bine = await moderateContent(s.kind, s.id, da ? "visible" : "blocked");
      if (bine) {
        state.heldContent = state.heldContent.filter((h) => h !== s && !(h.id === s.id && h.kind === s.kind));
        if (da) aduPostarile().then(redeseneaza).catch(() => {}); // să fie deja în forum când te întorci acolo
      }
      return bine;
    }
    if (fel === "exercitiu") {
      // Serverul aprobă și dă punctele autorului (approve_exercise), nu clientul.
      const r = await (da ? approveExercise(s.id) : rejectExercise(s.id));
      if (r == null) return false;
      logAdmin(`${da ? "✓ ai aprobat" : "✕ ai respins"} exercițiul lui ${s.name}`);
      await aduExercitiile().catch(() => {});
      return true;
    }
    if (fel === "explicatie") {
      const r = await (da ? approveExplanation(s.id, text) : rejectExplanation(s.id));
      if (r?.error) return r.error;
      state.explanationQueue = state.explanationQueue.filter((p) => p.id !== s.id);
      return true;
    }
    return false;
  }

  const VESTI = {
    semnalare: (x, da) => (!x.nu ? "Rezolvat." : !x.poateNota ? (da ? "Notat: era o greșeală." : "Notat: nu era o greșeală.") : da ? (x.joc ? "Elevul află că are dreptate." : "Elevul află că are dreptate și primește puncte.") : "Elevul află că e bine așa cum este."),
    filtru: (x, da) => (da ? "Publicat pe forum." : "Rămâne ascuns."),
    exercitiu: (x, da) => (da ? "Exercițiul intră în lecție." : "Exercițiul a fost respins."),
    explicatie: (x, da) => (da ? "Explicația apare la item." : "Explicația a fost respinsă."),
  };

  /** Rândul hotărât pleacă la vedere: se face verde (ori roșu), spune ce s-a întâmplat, apoi se strânge,
   *  iar cele de sub el urcă. Fără asta, următorul îi ia locul pe loc și pare că n-a dispărut nimic. */
  function pleacaDinLista(rand, loc, vorba, da) {
    const lista = mount.querySelector(".tab-hl");
    if (!rand || !lista || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rand.className = `tab-ha pleaca ${da ? "da" : "nu"}`;
    rand.removeAttribute("aria-current");
    rand.setAttribute("aria-hidden", "true");
    rand.inert = true;
    for (const k of Object.keys(rand.dataset)) delete rand.dataset[k];
    rand.querySelector("svg")?.replaceWith(document.createRange().createContextualFragment(iconita(da ? "bifa" : "x")));
    const mic = rand.querySelector("small");
    if (mic) mic.textContent = vorba;
    lista.insertBefore(rand, lista.children[loc] || null);
    const h = rand.offsetHeight;
    rand.animate([
      { height: `${h}px`, minHeight: `${h}px`, opacity: 1, transform: "none", marginBottom: "0", offset: 0 },
      { height: `${h}px`, minHeight: `${h}px`, opacity: 1, transform: "none", marginBottom: "0", offset: 0.55, easing: "cubic-bezier(.5,0,.3,1)" },
      { height: "0px", minHeight: "0px", opacity: 0, transform: "translateX(36px)", paddingBlock: "0", marginBottom: "-3px", offset: 1 },
    ], { duration: 1000 }).finished.catch(() => {}).then(() => rand.remove());
  }

  function hotaraste(cheie, da) {
    const lista = hotararile(), loc = lista.findIndex((x) => x.cheie === cheie), x = lista[loc];
    if (!x || amanate.has(cheie)) return;
    const ciorna = state.hotCiorne.get(cheie) || {}, nota = (ciorna.nota || "").trim(), text = (ciorna.text ?? x.sursa.text ?? "").trim();
    if (cheie.startsWith("explicatie:") && da && !text) return showToast("Explicația e goală.", { kind: "error" });
    const rand = mount.querySelector(`.tab-hl .tab-ha[data-cheie="${CSS.escape(cheie)}"]`)?.cloneNode(true);
    state.hotAscunse.add(cheie);
    tablou.hotaratLa = performance.now();
    // Rămâi în același loc din listă: se deschide cea care i-a luat locul.
    if (state.hotAleasa === cheie) state.hotAleasa = (lista[loc + 1] || lista[loc - 1])?.cheie || null;
    const scrie = async () => {
      if (!amanate.delete(cheie)) return;
      clearTimeout(ceas);
      const r = await scrieHotararea(x, da, { nota, text }).catch((e) => { console.warn("hotărâre:", e?.message || e); return false; });
      state.hotAscunse.delete(cheie);
      if (r !== true) {
        showToast(typeof r === "string" ? `Nu s-a salvat: ${r}` : "Nu s-a salvat. Verifică internetul și mai încearcă o dată.", { kind: "error", duration: 6000 });
      } else state.hotCiorne.delete(cheie);
      redeseneaza();
    };
    const ceas = setTimeout(scrie, RAGAZ);
    amanate.set(cheie, { scrie });
    showToast(VESTI[cheie.split(":")[0]](x, da), { kind: "success", duration: RAGAZ - 600, action: { label: "Anulează", onClick() {
      if (!amanate.delete(cheie)) return showToast("S-a scris deja, nu se mai poate anula.", { kind: "error", duration: 5000 });
      clearTimeout(ceas);
      tablou.hotaratLa = -1e9; // te-ai răzgândit: poți apăsa mai departe fără să aștepți
      state.hotAscunse.delete(cheie);
      if (!state.exEditId) state.hotAleasa = cheie; // cât îndrepți un exercițiu, rămâi la el
      redeseneaza();
    } } });
    render();
    pleacaDinLista(rand, loc, { "Publică": "Publicat", "Aprobă": "Aprobat", "Respinge": "Respins", "Ascunde": "Rămâne ascuns", "Are dreptate": "Are dreptate", "Nu are dreptate": "Nu are dreptate" }[da ? x.da : x.nu] || "Rezolvat", da);
  }
  const scrieTotAcum = () => Promise.allSettled([...amanate.values()].map((a) => a.scrie()));
  window.addEventListener("pagehide", scrieTotAcum);

  /* DREPTURILE UNUI ELEV. Întrerupătorul se mută pe loc, ca apăsarea să se simtă,
     dar scrierea e așteptată, iar un refuz îl mută înapoi și spune de ce: un
     drept care pare dat și nu e lasă elevul pe dinafară fără să știi. */
  async function schimbaDreptul(uuid, drept) {
    const m = membrii().find((x) => x.uuid === uuid);
    if (!m) return showToast("Nu am găsit contul. Reîncarcă pagina.");
    const da = !m[drept];
    if (drept === "meditatii" && !da) {
      const sigur = await confirmDialog("Orele viitoare se anulează, iar Meditațiile nu se mai deschid din contul acesta. Orele trecute rămân.", { title: `${m.nume} nu mai vine la meditații?`, okLabel: "Da, scoate", cancelLabel: "Renunță", danger: true });
      if (!sigur) return;
    }
    const pune = (val) => {
      if (drept === "meditatii") state.eventAccessUuids[val ? "add" : "delete"](uuid);
      else if (drept === "lectii") state.lessonAuthorUuids[val ? "add" : "delete"](uuid);
      else state.drepturiMed.set(uuid, { ...state.drepturiMed.get(uuid), [drept]: val });
      render();
    };
    pune(da);
    let r;
    if (drept === "meditatii") r = await (da ? grantEventAccess(uuid) : revokeEventAccess(uuid));
    else if (drept === "lectii") r = await setLessonAccess(uuid, da);
    else r = { ok: await setPupilPermission(uuid, drept, da) };
    if (!r.ok) {
      pune(!da);
      return showToast(r.message || "Nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
    }
    if (drept === "meditatii") {
      if (!da) {
        window.dispatchEvent(new CustomEvent("atelier:drepturi")); // și din butoanele plutitoare
        const c = await cancelFutureSlotsFor(uuid);
        return showToast(`${m.nume} nu mai vine la meditații.${c.cancelled ? ` ${countNoun(c.cancelled, "oră viitoare anulată", "ore viitoare anulate")}.` : ""}`);
      }
      // Rândul din planificator e nou: explicațiile și etichetele lui pornesc de la ce scrie acolo.
      await aduDrepturileMeditatiilor();
      render();
      window.dispatchEvent(new CustomEvent("atelier:drepturi")); // și în butoanele plutitoare
    }
    const VORBE = { meditatii: "vine la meditații", lectii: "poate scrie lecții", explicatii: "îți poate trimite explicații la Câmpina", explicatiiDrept: "îți poate trimite explicații la Drept", etichetare: "poate pune etichete la Tablă" };
    showToast(da ? `${m.nume} ${VORBE[drept]}.` : `${m.nume}: dreptul a fost scos.`, { kind: da ? "success" : "info" });
  }
  async function aduDrepturileMeditatiilor() {
    try { state.drepturiMed = new Map((await tutoringPupils()).map((p) => [p.userId, p.can])); } catch (e) { console.warn("drepturile de la meditații:", e.message); }
  }

  /** Formularele pornite într-o unealtă nu te urmează în alta. */
  function inchideCeEDeschis() {
    state.exEditId = state.exEditWarn = state.chForm = state.chWarn = null;
    state.hotIstoric = false;
    state.chSapt = 0;
  }
  /** Ce are nevoie de datele ei abia când o deschizi. */
  function intraInUnealta() {
    if (!isAdmin() || state.section !== "admin") return;
    if (state.adminTab === "lessons" && state.adminLesson && state.adminPart === "tabla") deschideTabla();
  }
  async function aduNotitele() {
    const { note, motiv } = await listTodos();
    state.todos = { note, motiv, gata: true };
    // Lista proaspătă ajunge și la butonul TO-DO: poate s-a scris ceva din altă filă.
    if (!motiv) window.dispatchEvent(new CustomEvent("atelier:todo", { detail: { din: "tablou", note: note.map((t) => ({ ...t })) } }));
  }

  /* CE SCHIMBI DIN BUTOANELE PLUTITOARE se vede pe loc și în tablou: notițele,
     Liceul și drepturile elevilor. Drumul invers pleacă de aici, prin aceleași vești. */
  const inTablouAcum = () => { if (state.section === "admin") render(); };
  window.addEventListener("atelier:todo", (e) => {
    const { din, id, nota } = e.detail || {};
    if (din !== "buton" || !state.todos.gata) return;
    const lista = state.todos.note;
    if (!nota) state.todos.note = lista.filter((t) => t.id !== id);
    else if (lista.some((t) => t.id === id)) state.todos.note = lista.map((t) => (t.id === id ? nota : t));
    else state.todos.note = [nota, ...lista];
    inTablouAcum();
  });
  window.addEventListener("atelier:liceu-deschis", (e) => {
    if (typeof e.detail !== "boolean" || e.detail === state.liceu) return;
    state.liceu = e.detail;
    inTablouAcum();
  });
  window.addEventListener("atelier:drepturi", (e) => {
    const { userId, ingaduinta, pornit } = e.detail || {};
    if (!userId || !!state.drepturiMed.get(userId)?.[ingaduinta] === pornit) return;
    state.drepturiMed.set(userId, { ...state.drepturiMed.get(userId), [ingaduinta]: pornit });
    inTablouAcum();
  });

  /* TOATE DATELE TABLOULUI, DEODATĂ.
     Înainte se cereau una după alta, după tot forumul: tabloul stătea gol câteva
     secunde. Acum pleacă toate odată și fiecare cade singură: dacă una nu vine
     (o migrare neaplicată, de pildă), restul tabloului merge. */
  async function aduAdministrarea() {
    const ia = (p, pune) => p.then(pune).catch((e) => console.warn("tablou:", e?.message || e));
    fetchDashboard(30).then((d) => { state.dash = d; if (state.section === "admin") render(); }).catch((e) => console.warn("statistici:", e?.message || e));
    aduNotitele().then(() => { if (state.section === "admin") render(); });
    await Promise.all([
      ia(adminFetchUsers(), (v) => { state.adminUsers = v; }), // și îi înregistrează, ca să le poți scrie
      ia(fetchContentReports().then(async (v) => {
        // Itemii semnalați se arată ÎNTREGI (enunț, variante, răspuns), ca să hotărăști fără să pleci de aici.
        const itemi = {};
        await Promise.all([...new Set(v.filter((r) => r.targetType === "test_item").map((r) => r.targetId))]
          .map(async (id) => { const it = await adminFetchTestItem(id); if (it) itemi[id] = it; }));
        state.reportItems = itemi;
        return v;
      }), (v) => { state.contentReports = v; }),
      ia(fetchHeldContent(), (v) => { state.heldContent = v; }),
      adu("exercitii"),
      ia(adminFetchBonusQuestions(), (v) => { state.bonusQs = v; }),
      ia(pendingExplanations(), (v) => { state.explanationQueue = v; }),
      ia(adminFetchTestDownloads(), (v) => { state.downloads = v; }),
      ia(listChallenges(), (v) => { state.adminChallenges = v; }),
      ia(fetchAppSettings(), (v) => {
        state.settings = v;
        // Înfățișarea aleasă pe celălalt calculator, dacă aici n-ai umblat la comutator.
        if (!state.tabFelAles && FELURI[v.admin_tablou]) { state.tabFel = v.admin_tablou; tineFelul(v.admin_tablou); }
      }),
      ia(getGateOff(), (v) => { state.gateOff = v; }),
      ia(aduLiceuDeschis(), (v) => { state.liceu = v; }),
      ia(fetchEventAccessUsers(), (v) => { state.eventAccessUuids = v; }),
      ia(fetchLessonAuthors(), (v) => { state.lessonAuthorUuids = v; }),
      ia(pendingLessons(), (v) => { state.lessonQueue = v; }),
      adu("cuvinte"),
      ia(bankCountByLesson(), (v) => { state.bankCounts = v; }),
      aduDrepturileMeditatiilor(),
    ]);
    state.adminGata = true;
    intraInUnealta();
    redeseneaza();
  }

  /* Rândul de jos al tabelului: socoteala, butonul „bifează tot" și importul.
     Se rescrie de mână, fără redesenarea panoului, ca sulul și bifa de sub deget
     să rămână la locul lor. Textele sunt aceleași cu cele din `admin-board.js`;
     dacă se schimbă acolo, se schimbă și aici. */
  function improspateazaJosul() {
    const s = socoteala(state.bk.staged);
    const vorbe = [cuDe(s.pleaca, "de trimis", "de trimis")];
    if (s.gata) vorbe.push(`${s.gata} deja în bancă`);
    if (s.fara) vorbe.push(cuDe(s.fara, "fără bifă", "fără bifă"));

    const jos = mount.querySelector(".cxbk__jos .cx-muted");
    if (jos) jos.textContent = vorbe.join(" · ");

    const imp = mount.querySelector('[data-action="bk-importa"]');
    if (imp) imp.disabled = s.pleaca === 0;

    const cols = (felulMaterialului(state.adminLesson, state.bk.kind)
      || materialulLectiei(state.adminLesson)?.feluri[0])?.etichete || [];
    const deTrimis = state.bk.staged.filter((r) => !r.gata);
    const totBifat = deTrimis.length > 0
      && deTrimis.every((r) => cols.every((c) => r.tags.includes(c.slug)));
    const tot = mount.querySelector('[data-action="bk-tot"]');
    if (tot) tot.textContent = totBifat ? "Scoate toate bifele" : "Bifează tot";
  }

  /* Banca lecției, adusă de la server. O cerem când intri pe „Tablă" și după
     fiecare schimbare, ca lista de jos și semnele „e în bancă" din tabel să
     spună același lucru. */
  async function incarcaBanca(slug) {
    if (!slug) return;
    state.bk.banca = await bankListAll(slug);
    const inBanca = new Set(state.bk.banca.map((x) => bankCheia(x.body)));
    state.bk.staged = state.bk.staged.map((r) => ({ ...r, gata: inBanca.has(bankCheia(r.body)) }));
    state.bankCounts = { ...state.bankCounts, [slug]: state.bk.banca.length };
  }

  /* Intrarea pe „Tablă". Dacă e altă lecție decât cea de dinainte, tabelul
     nesalvat se golește: rândurile lui poartă felul și etichetele lecției de
     unde au venit, iar a le târî mai departe ar însemna să pui cuvinte de
     fonetică în banca altei lecții. */
  function deschideTabla() {
    const slug = state.adminLesson;
    if (state.bk.lectie !== slug) {
      const felDintai = materialulLectiei(slug)?.feluri[0].kind || null;
      state.bk = {
        lectie: slug, kind: felDintai,
        text: "", staged: [], banca: [], incarc: true, nota: "", notaBuna: false,
        q: "", fFel: felDintai, fEt: "", fNiv: "", sort: { key: "nou", dir: "desc" },
      };
    }
    incarcaBanca(slug).then(() => { state.bk.incarc = false; render(); });
  }

  // 20 mini XP-bar skins so the admin can see every level at a glance.
  function barPreviews() {
    return Array.from({ length: MAX_LEVEL }, (_, i) => {
      const L = i + 1;
      const s = xpSkin(L);
      const width = 100; // each bar is shown fully filled (its completed look)
      const flags = [33, 66].map((p) => `<span class="xp__flag is-passed" style="left:${p}%"></span>`).join("");
      return `<div class="xp-prev-row">
          <span class="xp-prev-lbl">Nivel ${L}</span>
          <div class="xp xp--preview ${s.classes}" data-level="${L}" style="--xp-fill:${s.fill};--lvl:${L};--seg:${s.segCount}">
            <div class="xp__inner">
              <span class="xp__emblem"><span class="xp__ring"></span><span class="xp__emblem-ic">${s.emblem}</span></span>
              <span class="xp__badge"><b class="xp__lvl">${L}</b></span>
              <div class="xp__wrap">
                <div class="xp__stars"></div>
                <div class="xp__track">${flags}<div class="xp__fill" style="width:${width}%"><span class="xp__seg"></span><span class="xp__wave"></span><span class="xp__shine"></span><span class="xp__spark"></span></div></div>
              </div>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  // ---------- Section: badges ----------
  // Earned states are DERIVED from real data (they used to be static flags,
  // so "Streak 7 zile" showed as earned while the actual streak was 2).
  function badgeEarned(b) {
    // My rank in the REAL leaderboard (state.members is points-desc).
    const myRank = state.members.indexOf(CURRENT_USER.id); // -1 when unknown
    switch (b.id) {
      case 1: return state.myCounts.comments > 0; // first comment (real)
      case 2: return MY_PROFILE.streak >= 7;
      case 3: return state.myLessons.size >= 10; // real lesson_progress
      case 4: return state.myCounts.given >= 50; // real contributions
      case 5: return myRank >= 0 && myRank < 10; // real top-10
      case 6: // every morphology lesson actually completed
        return MORFOLOGIE_SLUGS.length > 0 && MORFOLOGIE_SLUGS.every((s) => state.myLessons.has(s));
      case 7: return state.myApprovedEx > 0;
      case 8: return challengesSolved() >= 30;
      default: return false;
    }
  }
  function sectionBadges() {
    const cards = BADGES.map((b) => {
      const earned = badgeEarned(b);
      return `<div class="cx-badgecard${earned ? " is-earned" : " is-locked"}">
        <span class="cx-badgecard__ic">${earned ? b.icon : "🔒"}</span>
        <b>${escapeHtml(b.name)}</b>
        <p>${escapeHtml(b.desc)}</p>
      </div>`;
    }).join("");
    const earnedCount = BADGES.filter(badgeEarned).length;
    const nevoi = ["insigne", "membri"];
    const sub = cumStau(nevoi) === "gata"
      ? `Ai câștigat ${earnedCount} din ${BADGES.length}. Continuă și le deblochezi pe toate!`
      : "Ce ai câștigat până acum și ce te mai așteaptă.";
    return `${sectionHead("Insigne", sub)}${cuDate(nevoi, "Se aduc insignele…", `<div class="cx-badges-grid">${cards}</div>`)}`;
  }

  /** Adresa unei lecții și, dacă are, a tablei ei. */
  function legaturileLectiei(lectie) {
    const href = lectie.href ? `${basePath}${lectie.href}` : "";
    return [
      { href, eticheta: "Deschide lecția", icon: "📄" },
      areTabla(lectie.slug) ? { href: `${href}tabla/`, eticheta: "Deschide tabla", icon: "🔤" } : null,
    ];
  }

  function sectionHead(title, sub) {
    return `<div class="cx-head"><h1 class="cx-head__title">${title}</h1><p class="cx-head__sub">${sub}</p></div>`;
  }

  function emptyState(title, sub) {
    return `<div class="cx-empty"><div class="cx-empty__mascot" aria-hidden="true">${mascotSvg("lost", 96)}</div><b>${title}</b><p>${sub}</p></div>`;
  }

  /* ---------- LOCUL DATELOR ----------
     Rama secțiunii (titlul, căutarea, casetele de scris) se vede de la început. Ce vine din bază stă în
     locul lui, `.cx-date`: întâi animația, apoi datele, iar dacă n-au putut fi aduse, un mesaj cu butonul
     „Încearcă din nou”. Ce date îi trebuie spune fiecare secțiune; felurile lor sunt în PACHETE. */
  const date = {}; // felul → "vine" | "gata" | "cazut"
  const cumStau = (nevoi) => nevoi.some((n) => date[n] === "cazut") ? "cazut" : nevoi.every((n) => date[n] === "gata") ? "gata" : "vine";
  let vineDin = 0; // de când se vede așteptarea de acum

  function cuDate(nevoi, ce, cuprins) {
    const cum = cumStau(nevoi);
    if (cum !== "gata") {
      const era = mount.querySelector(".cx-date--vine .asteptare");
      cuprins = cum === "cazut" ? dateCazute() : asteptare(ce);
      if (cum === "vine" && !era) vineDin = performance.now() + (cuprins.includes("asteptare--deja") ? 0 : 500); // atât întârzie desenul (layout.css)
    }
    return `<div class="cx-date cx-date--${cum}" data-nevoi="${nevoi.join(" ")}" aria-busy="${cum === "vine"}">${cuprins}</div>`;
  }
  const dateCazute = () => `<div class="cx-empty" role="alert">
      <b>Datele n-au putut fi aduse</b>
      <p>De obicei e un necaz de câteva clipe. Verifică și internetul.</p>
      <button type="button" class="btn btn--primary btn--sm" data-action="date-iar">Încearcă din nou</button>
    </div>`;

  /** Au venit date: dacă secțiunea de pe ecran le aștepta, intră în locul animației. Numai acolo: ce ai
   *  început să scrii alături nu se pierde. */
  let deschisa = document.documentElement.classList.contains("se-deschide") ? Infinity : 0; // clipa în care s-a arătat pagina
  window.addEventListener("atelier:deschis", () => { deschisa = performance.now(); }, { once: true });
  function aseazaDatele() {
    const loc = mount.querySelector(".cx-date--vine, .cx-date--cazut");
    if (!loc || loc.classList.contains(`cx-date--${cumStau(loc.dataset.nevoi.split(" "))}`)) return;
    const vazuta = performance.now() - Math.max(vineDin, deschisa);
    if (vazuta > 0 && vazuta < 600) return void setTimeout(aseazaDatele, 600 - vazuta); // odată ivită, animația nu clipește
    const nou = document.createElement("template");
    nou.innerHTML = (SECTION_RENDER[state.section] || sectionForum)();
    const pune = (sel) => {
      const vechi = mount.querySelector(sel), alta = nou.content.querySelector(sel);
      if (vechi && alta && vechi.outerHTML !== alta.outerHTML) vechi.replaceWith(alta);
      return alta;
    };
    pune(".cx-head");
    pune(".cx-date")?.classList.add("cx-date--soseste");
    sarbatorestePodiumul();
  }

  const SECTION_RENDER = {
    forum: sectionForum,
    "pagina-mea": sectionWall,
    activitate: sectionActivity,
    exercitii: sectionExercises,
    provocare: sectionChallenge,
    clasament: sectionLeaderboard,
    membri: sectionMembers,
    grupuri: sectionGroups,
    insigne: sectionBadges,
    lectii: sectionLessons,
    /* Numai locul gol: ecranul se așază după desen (vezi `lesson-writer.js`). */
    "scrie-lectie": lessonWriterSlot,
    salvate: sectionSaved,
    caiet: sectionNotebook,
    jocuri: () => sectionHead("Jocuri", "Punctajul fiecărei runde terminate. Îl vedeți doar tu și profesorul.")
      + punctajeSlot(CURRENT_USER.authId, true),
    puncte: sectionPoints,
    profil: sectionProfile,
  };

  // ---------- Wayfinding ----------
  // Snapshot the current place before navigating, so "←" always returns
  // exactly one step — no more getting lost between sections.
  function remember() {
    state.prevNav = {
      section: state.section,
      openGroup: state.openGroup,
      viewUser: state.viewUser,
      adminTab: state.adminTab,
      adminLesson: state.adminLesson,
      adminPart: state.adminPart,
      adminExam: state.adminExam,
      adminPupil: state.adminPupil,
    };
  }

  // The breadcrumb above the content: Atelier › secțiune [› subpagină],
  // plus a "←" that undoes the last jump. Every segment is clickable.
  function crumbs() {
    const sep = `<span class="cx-crumbs__sep" aria-hidden="true">›</span>`;
    const parts = [
      `<button type="button" class="cx-crumbs__seg cx-crumbs__root" data-action="go" data-id="forum">Atelier</button>`,
    ];
    // Current section.
    const label = SECTION_LABELS[state.section] || "Forum";
    // Sub-page (a group topic / someone's profile) → the section segment
    // stays clickable and the sub-page is the current, bold crumb.
    let sub = null;
    if (state.section === "grupuri" && state.openGroup) {
      const g = findGroup(state.openGroup);
      if (g) sub = g.name;
    } else if (state.section === "profil" && state.viewUser) {
      const u = userById(state.viewUser);
      if (u) sub = u.name;
    }
    parts.push(sep, sub
      ? `<button type="button" class="cx-crumbs__seg" data-action="go" data-id="${state.section}">${label}</button>`
      : `<b class="cx-crumbs__here">${label}</b>`);
    if (sub) parts.push(sep, `<b class="cx-crumbs__here">${escapeHtml(sub)}</b>`);

    const back = state.prevNav
      ? `<button type="button" class="cx-crumbs__back" data-action="nav-back" title="Înapoi unde erai">←</button>`
      : "";
    return `<nav class="cx-crumbs" aria-label="Unde te afli">${back}${parts.join("")}</nav>`;
  }

  let podiumCelebrated = false;
  function sarbatorestePodiumul() {
    const crown = state.section === "clasament" && !podiumCelebrated && mount.querySelector(".cx-pod--1 .cx-pod__crown");
    if (!crown) return;
    podiumCelebrated = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = crown.getBoundingClientRect();
    burstAt(r.left + r.width / 2, r.top + r.height / 2, 20);
  }
  // Reload the challenge data after the teacher schedules/edits/deletes one,
  // so both the admin list and today's card reflect it right away.
  async function reloadChallenges() {
    if (isAdmin()) state.adminChallenges = await listChallenges();
    await aduProvocarea().catch(() => {});
    render();
  }
  async function aduProvocarea() {
    state.challenge = bune(await fetchTodayChallenge());
    state.challengeSolve = state.challenge ? await fetchMyChallengeSolve(state.challenge.id) : null;
    state.challengeAnswer = await revealAnswerIfAllowed(); // only if allowed
  }
  const rutaTabloului = () => scrieRuta({ tab: state.adminTab, lectie: state.adminLesson, parte: state.adminPart, examen: state.adminExam, elev: state.adminPupil });

  // The answer is fetched ONLY when you may see it: the teacher always, a pupil
  // only after they've used their one attempt (enforced by get_challenge_answer).
  async function revealAnswerIfAllowed() {
    if (!state.challenge || !isLoggedIn()) return null;
    if (!isAdmin() && !state.challengeSolve) return null; // no peeking
    return await fetchChallengeAnswer(state.challenge.id);
  }


  // Reload study groups (+ walls) after create/join/leave/post/edit/delete.
  async function reloadGroups() {
    await aduGrupurile().catch(() => {});
    render();
  }
  async function aduGrupurile() {
    const grupuri = bune(await listGroups());
    await Promise.all(grupuri.map(async (g) => {
      g.posts = bune(await fetchGroupPosts(g.id));
      g.color = groupColor(g.iconId);
    }));
    state.groups = grupuri;
  }

  // Reload just ONE group's wall (after posting), keeping the rest untouched.
  async function reloadGroupPosts(groupId) {
    const g = state.groups.find((x) => x.id === groupId);
    if (g) g.posts = await fetchGroupPosts(groupId);
    render();
  }

  // Reload proposed exercises after propose/vote/approve/reject/delete.
  async function aduExercitiile() {
    // pending (everyone) + decided history (admin only)
    const [asteapta, hotarate] = await Promise.all([fetchPendingExercises(), isAdmin() ? fetchExerciseHistory() : []]);
    state.proposed = [...bune(asteapta), ...bune(hotarate)];
    for (const e of state.proposed) e.lessonTitle = lessonBySlug(e.lessonSlug)?.title || e.lessonSlug;
  }
  async function reloadExercises() {
    await aduExercitiile().catch(() => {});
    state.myApprovedEx = await fetchMyApprovedExerciseCount();
    render();
  }

  async function aduPostarile() {
    const [forum, pagini] = await Promise.all([fetchFeed({ surface: "forum" }), fetchFeed({ surface: "wall" }), adu("blocari")]);
    state.posts = [...bune(forum), ...bune(pagini)].filter((p) => !state.blockedIds.has(p.authorId)); // members I've blocked → hide their posts
    state.saved = new Set(state.posts.filter((p) => p.savedByMe).map((p) => p.id));
  }

  // My own editable profile (settings) → the real, persisted values.
  async function aduProfilul() {
    const prof = await fetchMyProfile();
    if (!prof) {
      if (isLoggedIn()) throw new Error("profilul n-a venit");
      return;
    }
    MY_PROFILE.firstName = prof.first_name || "";
    MY_PROFILE.lastName = prof.last_name || "";
    MY_PROFILE.grade = prof.grade || "";
    MY_PROFILE.locality = prof.locality || "";
    MY_PROFILE.school = prof.school || "";
    MY_PROFILE.passions = prof.passions || "";
    MY_PROFILE.challenges = prof.challenges || "";
    MY_PROFILE.visibility = prof.visibility || "members";
    MY_PROFILE.avatar = prof.avatar || null;
    if (prof.status_line != null) MY_PROFILE.status = prof.status_line;
    if (prof.points != null) MY_PROFILE.points = prof.points;
    if (prof.created_at)
      MY_PROFILE.joined = new Date(prof.created_at).toLocaleDateString("ro-RO", { month: "long", year: "numeric" });
    if (prof.avatar_color) CURRENT_USER.color = prof.avatar_color;
    // The admin stays "Profesor" (set in session.js) — never their name.
    if (!isAdmin()) {
      const dn = (prof.display_name || CURRENT_USER.name || "").replace(/[<>]/g, "");
      if (dn) {
        CURRENT_USER.name = dn;
        CURRENT_USER.initials = dn.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
      }
    }
    // Mandatory name: a member with no first+last name must set it before
    // using the community, so the Google nickname never shows to others.
    state.needsName = !isAdmin() && (!prof.first_name || !prof.last_name);
    if (state.needsName) render();
  }

  /* CE SE ADUCE DIN BAZĂ, pe feluri. Pornesc toate deodată, iar fiecare secțiune se umple când au venit ale
     ei: înainte veneau una după alta și pagina aștepta să se termine toate. Fiecare cade singură. */
  const bune = (r) => { if (r === undefined || r?.cazut) throw new Error("n-au venit"); return r; };
  const PACHETE = {
    postari: aduPostarile,
    prieteni: async () => {
      const fr = bune(await fetchMyFriends()); // real friend graph
      MY_PROFILE.friendIds = fr.friendIds;
      MY_PROFILE.friendReqIncoming = fr.incoming;
      MY_PROFILE.friendReqOutgoing = fr.outgoing;
    },
    blocari: async () => { state.blockedIds = await fetchMyBlocks(); },
    membri: async () => { state.members = bune(await fetchMembers()); }, // real leaderboard directory (points desc)
    aplauze: loadKudos, // real claps/pokes
    puncte: async () => { state.pointsHistory = bune(await fetchPointsHistory()); }, // real points ledger
    favorite: async () => { // real favorite lessons
      state.favorites = bune(await fetchFavorites())
        .map((slug) => { const l = lessonBySlug(slug); return l ? { slug, title: l.title, href: lessonHrefBySlug(slug) } : null; })
        .filter(Boolean);
    },
    notite: async () => { state.notes = bune(await loadNotes()); }, // real notebook (Supabase)
    provocare: aduProvocarea, // today's REAL challenge + whether I've already answered it
    exercitii: aduExercitiile,
    // "Activitatea mea": OFERITE derived from what I really did; PRIMITE from the shared notification cache.
    activitate: async () => { [state.given] = await Promise.all([fetchGivenActivity(), loadNotifications()]); },
    // Real counts + real progress → badges.
    insigne: async () => {
      [state.myCounts, state.myLessons, state.myApprovedEx] =
        await Promise.all([fetchMyContributionCounts(), fetchMyLessonSlugs(), fetchMyApprovedExerciseCount()]);
    },
    grupuri: aduGrupurile, // real study groups + each group's wall (posts tagged with group_id)
    profil: aduProfilul,
    cuvinte: async () => { // admin's custom filtered words → the client filter
      if (!isLoggedIn()) return; // vizitatorul nu scrie, iar baza nu i le dă
      state.profanityTerms = await fetchProfanityTerms();
      setCustomProfanity(state.profanityTerms);
    },
    /* Dreptul de a scrie lecții (0089). Cade singur pe o bază fără migrare
       și atunci intrarea rămâne ascunsă, fără să oprească restul hubului. */
    drept: async () => { if (isLoggedIn() && !isAdmin()) state.canLesson = await canProposeLesson(); },
  };
  const RABDARE = 15000; // peste atât, secțiunea spune că datele întârzie; dacă vin totuși, se așază
  const drumuri = {};    // felul → promisiunea lui, care nu cade niciodată

  /** Cere un fel de date, o singură dată; din nou numai dacă a căzut. */
  function adu(fel) {
    if (date[fel] && date[fel] !== "cazut") return drumuri[fel];
    date[fel] = "vine";
    const pune = (cum) => { date[fel] = cum; aseazaDatele(); };
    const ceas = setTimeout(() => pune("cazut"), RABDARE);
    drumuri[fel] = PACHETE[fel]().then(() => "gata", (e) => { console.warn(`${fel}:`, e?.message || e); return "cazut"; })
      .then((cum) => { clearTimeout(ceas); pune(cum); });
    return drumuri[fel];
  }

  // Load the REAL data once (on first paint); each section fills in as its own arrives.
  async function loadFeed() {
    const toate = Object.keys(PACHETE).map(adu);
    if (isAdmin()) aduAdministrarea();
    // Notification deep-link to a post → open it as soon as the posts are here.
    Promise.all([adu("postari"), adu("prieteni"), adu("grupuri")]).then(() => {
      if (!state.pendingPostUuid) return;
      const sid = surrogateForPostUuid(state.pendingPostUuid);
      state.pendingPostUuid = null;
      if (sid) goToPost(sid);
    });
    await Promise.all(toate);
    // Bara din stânga: cererile de prietenie, noutățile grupurilor, dreptul de a scrie lecții, numele.
    const bara = mount.querySelector(".cx-side"), nou = document.createElement("template");
    nou.innerHTML = sidebar().trim();
    if (bara && bara.outerHTML !== nou.content.firstElementChild.outerHTML) bara.replaceWith(nou.content);
  }

  function render() {
    const inTablou = state.section === "admin" && isAdmin();
    // Notițele se scriu și din alte pagini ori de pe alt calculator: la intrarea în tablou se aduc din nou.
    if (inTablou && state.todos.gata && !document.body.classList.contains("is-tablou")) {
      aduNotitele().then(() => { if (state.section === "admin") render(); });
    }
    if (document.body.classList.contains("is-tablou") !== inTablou) {
      document.body.classList.toggle("is-tablou", inTablou);
      // Intrat ori ieșit din tablou: pagina începe de sus, nu de unde era derulată cealaltă.
      if (window.scrollY) window.scrollTo({ top: 0, behavior: "instant" });
      window.dispatchEvent(new Event("atelier:antet")); // pe laptop, antetul e mai scund cât lucrezi în tablou
    }
    if (!state._feedLoaded) {
      state._feedLoaded = true;
      loadFeed();
    }
    // Member-only sections don't exist for the teacher; guests get the
    // read-only subset (everything else lands on the public forum).
    if (isAdmin() && ADMIN_HIDDEN_SECTIONS.has(state.section)) state.section = "forum";
    if (!isLoggedIn() && !GUEST_SECTIONS.has(state.section)) state.section = "forum";
    // Mandatory name gate: a member with no real name sets it before anything.
    if (state.needsName && isLoggedIn() && !isAdmin()) {
      mount.innerHTML = `<div class="cx-shell cx-shell--gate">${nameGateScreen()}</div>`;
      const f = mount.querySelector("#ng-first");
      if (f && document.activeElement !== f) f.focus();
      return;
    }
    // Fault isolation: a throw in ONE piece (a section, the sidebar…) must not
    // blank the whole hub — the sidebar carries navigation + logout. Each piece
    // is guarded; failures log which one broke and show an inline notice.
    const guard = (fn, label, fallback = "") => {
      try {
        return fn();
      } catch (e) {
        console.error(`[community] ${label} failed:`, e);
        return fallback;
      }
    };
    const cursor = inTablou ? tineCursorul() : null;
    if (inTablou) deseneazaTabloul();
    else {
      const sectionHtml = guard(
        () => (SECTION_RENDER[state.section] || sectionForum)(),
        `section "${state.section}"`,
        `<div class="cx-emptybox"><h2>Această secțiune n-a putut fi afișată.</h2>
         <p class="cx-muted">Reîncarcă pagina; dacă problema persistă, anunță profesorul.</p></div>`
      );
      mount.innerHTML = `
        <div class="cx-shell">
          ${guard(sidebar, "sidebar", `<aside class="cx-side"><a class="cx-side__join" href="${basePath}">← Înapoi la site</a></aside>`)}
          <div class="cx-main">
            ${guard(crumbs, "crumbs")}
            ${sectionHtml}
          </div>
        </div>
        ${guard(lightboxHtml, "lightbox")}`;
    }

    /* CELE DOUĂ ECRANE DE LECȚII PROPUSE se așază ACUM, după ce desenul a intrat
       în pagină: ele își fac singure cuprinsul, ca să nu le șteargă redesenarea
       hubului câmpul editabil de sub degetul omului. */
    mountLessonWriter(mount.querySelector("#cx-lesson-writer"), basePath);
    mountLessonQueue(mount.querySelector("#cx-lesson-queue"), {
      lista: state.lessonQueue,
      /* Doar ținem minte noua listă; NU redesenăm hubul de aici. Coada își
         desenează singură lista, iar numărul de la „De hotărât” se potrivește la
         următoarea redesenare. */
      onSchimbare: (lista) => { state.lessonQueue = lista; },
    });
    /* Provocările propuse: tot un ecran care își face singur cuprinsul. */
    mountChallengeQueue(mount.querySelector("#cx-challenge-queue"), {
      /* Ce ai acceptat ori scos și-a schimbat locul din program: „Programul” și placa le arată de acum. */
      onSchimbare: async () => {
        state.adminChallenges = await listChallenges();
        if (state.section === "admin" && state.adminTab !== "challengeQueue") render();
      },
    });
    mountBife(mount.querySelector("#cx-bife")); // itemii lucrați, în fișa elevului
    /* Punctajele la jocuri: ale mele, ale unui elev ori ale tuturor. */
    const locPunctaje = mount.querySelector("#cx-punctaje");
    if (locPunctaje) {
      const conturi = new Map(state.adminUsers.map((u) => [uuidForSurrogate(u.id), u]));
      mountPunctaje(locPunctaje, (uuid) => {
        const u = conturi.get(uuid);
        return u ? { nume: u.name, html: `<a class="tab-el" href="#admin/elev/${uuid}">${userAvatar(u.id)}<span><b>${escapeHtml(u.name)}</b></span></a>` } : null;
      });
    }

    // Componentele și-au pus abia acum cuprinsul: sulul și cursorul lor se întorc la loc.
    if (inTablou) {
      const t = mount.querySelector("#tablou");
      if (t && tablou.acelasi) puneSulul(t, tablou.tine, true);
      if (tablou.y && Math.abs(window.scrollY - tablou.y) > 1) window.scrollTo({ top: tablou.y, behavior: "instant" });
      puneCursorul(cursor);
    }

    // The gamification simulator's local preview mirrors the current sim.
    if (inTablou && state.adminTab === "site") {
      const local = mount.querySelector("#cx-simpreview");
      if (local) applyBar(local, state.simLevel || 1, 62, state.simPrestige || 0);
    }

    // First time the Clasament opens: confetti over the champion's crown —
    // the top of the top should feel like an event.
    sarbatorestePodiumul();

    // Auto-focus a freshly revealed input so the user can type immediately
    // (reply box, edit box, or anything flagged via state.pendingFocus). The
    // "typing" guard avoids stealing focus if the user is already in a field.
    const focusSel =
      state.pendingFocus ||
      (state.thread.openReplyId ? ".thr__reply .thr__input" : null) ||
      (state.thread.openEditId ? ".thr__edit .thr__input" : null);
    state.pendingFocus = null;
    if (focusSel) {
      const el = mount.querySelector(focusSel);
      const a = document.activeElement;
      const typing = a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT");
      if (el && !typing) {
        el.focus();
        if (el.setSelectionRange) {
          const n = el.value.length;
          el.setSelectionRange(n, n);
        }
      }
    }
  }

  // Keep the composer textarea across re-renders triggered by its own controls.
  function syncComposer() {
    const box = mount.querySelector("#cx-post-text");
    if (box) state.composer.text = box.value;
    const gn = mount.querySelector("#cx-group-name");
    if (gn) state.composer.groupName = gn.value;
  }

  // Build a fresh post from the composer (not yet published — the publish
  // handler decides: into the feed, or held for moderation).
  function buildPost() {
    const c = state.composer;
    const text = (c.text || "").trim();
    if (!text && !c.media) return null;
    return {
      id: nextId(),
      authorId: CURRENT_USER.id,
      name: CURRENT_USER.name,
      initials: CURRENT_USER.initials,
      color: CURRENT_USER.color,
      createdAt: Date.now(),
      time: "acum",
      type: c.type,
      bg: c.bg,
      audience: c.audience || "public",
      // Where you post decides the surface: your page → wall, else the forum.
      surface: state.section === "pagina-mea" ? "wall" : "forum",
      text: escapeHtml(text),
      media: c.media,
      likes: 0,
      likedByMe: false,
      shares: 0,
      sharedByMe: false,
      followed: false,
      comments: [],
    };
  }

  function createGroup() {
    const c = state.composer;
    const name = (c.groupName || "").trim();
    if (!name) return; // a group needs a name
    // The group's name & description pass through the same language filter.
    const bad = moderate(`${name} ${c.text || ""}`);
    if (bad.length) {
      state.notice = FILTER_MESSAGE; // inline filter: warn + block (server also holds profane content)
      return;
    }
    const badM = invalidMentions(`${name} ${c.text || ""}`);
    if (badM.length) {
      state.notice = mentionMsg(badM);
      return;
    }
    // Real group: create it (name/description stored RAW, escaped at render),
    // then reload and jump straight into the new topic.
    createGroupRow({ name, iconId: c.iconId, description: (c.text || "").trim() }).then((row) => {
      if (row) state.openGroup = row.id;
      reloadGroups();
    });
    state.composer = freshComposer();
    state.groupCreateOpen = false;
    state.section = "grupuri";
    history.replaceState(null, "", "#grupuri");
  }

  // ---------- Events ----------
  mount.addEventListener("click", (e) => {
    /* După o hotărâre, sub maus ajung butoanele următoarei: al doilea clic al unui
       dublu-clic ar hotărî-o și pe ea, necitită. Clicurile de imediat după nu se iau în seamă. */
    if (performance.now() - tablou.hotaratLa < 500 && e.target.closest("[data-action]")) return e.preventDefault();
    // Lista „Coloane" din Conturi se închide la un clic în altă parte, ca orice meniu.
    for (const d of mount.querySelectorAll("details.ct-coloane[open]")) {
      if (!d.contains(e.target)) d.open = false;
    }
    // 1) Thread controls, scoped to the post whose comments were clicked.
    const postScope = e.target.closest("[data-post-id]");
    if (postScope) {
      const post = findPost(Number(postScope.dataset.postId));
      if (post) {
        const consumed = handleThreadClick(e, {
          comments: post.comments,
          state: state.thread,
          user: isLoggedIn() ? CURRENT_USER : GUEST_USER,
          nextId,
          canInteract: isLoggedIn,
          onGuard: () => showToast("Conectează-te ca să interacționezi cu comunitatea 🔑"),
          isAdmin: isAdmin(),
          onCorrect: awardCorrect,
          moderate,
          warnMsg: "Răspunsul conține limbaj nepotrivit. Reformulează, te rog — profesorul a fost anunțat.",
          onReport: reportComment,
          // REAL: persist comment interactions to Supabase.
          onLike: (c, liked) => toggleCommentLike(c.id, liked),
          onReact: (c, emoji, added) => toggleCommentReaction(c.id, emoji, added),
          onEdit: (c, text) => updateComment(c.id, text),
          onDelete: (c) => deleteComment(c.id),
          decorateText,
          validate: (text) => {
            const bad = invalidMentions(text, mentionEligibleForPost(post));
            return bad.length ? mentionMsg(bad) : null;
          },
          onReply: (parent, text) => {
            // REAL: persist the reply; map the new reply's id to its uuid.
            const newReply = parent.replies[parent.replies.length - 1];
            createComment({ postSurrogate: post.id, parentSurrogate: parent.id, text }).then((row) => {
              if (row && newReply) mapComment(newReply.id, row.id);
            });
            touchStreak(); // replying counts as today's activity
            notifyMentions(text, "Într-un răspuns");
            // ("Oferite" is derived from your real comments — nothing to log.)
          },
          rerender: render,
        });
        if (consumed) return;
      }
    }

    // Real links (profiles, lessons) navigate on their own — don't let a
    // clickable ancestor row (e.g. an activity row) hijack the click.
    const anchor = e.target.closest("a[href]");
    if (anchor && !anchor.dataset.action) {
      // Pleci de pe pagină cu o hotărâre încă în răgaz: întâi se scrie, apoi pleci.
      const peLoc = e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && anchor.target !== "_blank";
      if (amanate.size && peLoc && !anchor.getAttribute("href").startsWith("#")) {
        e.preventDefault();
        scrieTotAcum().then(() => { location.href = anchor.href; });
      }
      return;
    }

    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;

    // Guests may browse (go, filters, lightbox, the demo challenge…);
    // anything that WRITES invites them to join — but only ONCE per visit
    // (after that the ghost styling speaks for itself, no toast spam).
    if (!isLoggedIn() && !GUEST_ALLOWED_ACTIONS.has(action)) {
      if (!state.guestNudged) {
        state.guestNudged = true;
        showToast("Conectează-te ca să interacționezi cu comunitatea 🔑");
      }
      return;
    }

    const id = Number(btn.dataset.id);
    const rawId = btn.dataset.id; // string ids (exercises = Supabase UUIDs)

    switch (action) {
      case "date-iar": {
        const nevoi = btn.closest(".cx-date").dataset.nevoi.split(" ");
        nevoi.filter((n) => date[n] === "cazut").forEach(adu);
        return render();
      }

      case "go":
        // „Mesaje” nu mai e o secțiune: deschide fereastra chatului, peste pagină.
        if (btn.dataset.id === "mesaje") { deschideChat({ de: "semn", deschizator: btn }); return; }
        remember();
        state.section = btn.dataset.id;
        // „Tablou” din bară pornește mereu de la toate uneltele, ca legătura #admin.
        if (state.section === "admin") {
          state.adminTab = "acasa";
          state.adminLesson = state.adminPart = state.adminExam = state.adminPupil = null;
        }
        state.openComments.clear();
        state.openGroup = null;
        state.addMemberOpen = false;
        state.viewUser = null;
        state.editingProfile = false;
        state.feedLimit = 6;
        state.groupCreateOpen = false;
        state.postMenu = null;
        state.exPreview = false;
        // Section-local notices don't follow you around.
        state.commentWarn = state.exWarn = state.groupWarn = state.profileWarn = null;
        history.replaceState(null, "", `#${state.section}`);
        return render();

      case "nav-back": {
        const p = state.prevNav;
        if (!p) return;
        state.prevNav = null;
        state.section = p.section;
        state.openGroup = p.openGroup;
        state.viewUser = p.viewUser;
        state.adminTab = p.adminTab;
        state.adminLesson = p.adminLesson ?? null;
        state.adminPart = p.adminPart ?? null;
        state.adminExam = p.adminExam ?? null;
        state.adminPupil = p.adminPupil ?? null;
        state.editingProfile = false;
        history.replaceState(null, "", p.section === "admin" ? rutaTabloului() : `#${p.section}`);
        return render();
      }

      // ---- profiles & friends ----
      case "view-user": {
        remember();
        const uid = Number(btn.dataset.uid);
        state.viewUser = uid === CURRENT_USER.id ? null : uid;
        state.editingProfile = false;
        state.section = "profil";
        loadViewUser(state.viewUser); // fetch their REAL profile
        // Shareable URL for this profile (deep link).
        history.replaceState(null, "", `#u/${slugForUser(uid)}`);
        return render();
      }
      case "copy-profile-link": {
        const slug = btn.dataset.slug;
        // In production, profiles have PRETTY addresses on the community
        // subdomain (comunitate.atelierulderomana.ro/vasile-ion — routed
        // by 404.html). Locally we fall back to the hash deep-link.
        const url = location.hostname.endsWith("atelierulderomana.ro")
          ? `https://comunitate.atelierulderomana.ro/${slug}`
          : `${location.origin}${location.pathname}#u/${slug}`;
        const done = () => {
          const old = btn.textContent;
          btn.textContent = "✓ Link copiat";
          setTimeout(() => { btn.textContent = old; }, 1500);
        };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done).catch(done);
        else done();
        return;
      }
      case "friend-add": {
        const uid = Number(btn.dataset.uid);
        if (!isFriend(uid) && !reqOutgoing(uid) && !reqIncoming(uid)) {
          MY_PROFILE.friendReqOutgoing.push(uid);
          sendFriendRequest(uid); // REAL
        }
        return render();
      }
      case "friend-cancel": {
        const uid = Number(btn.dataset.uid);
        MY_PROFILE.friendReqOutgoing = MY_PROFILE.friendReqOutgoing.filter((x) => x !== uid);
        cancelFriendRequest(uid); // REAL
        return render();
      }
      case "friend-accept": {
        const uid = Number(btn.dataset.uid);
        MY_PROFILE.friendReqIncoming = MY_PROFILE.friendReqIncoming.filter((x) => x !== uid);
        if (!isFriend(uid)) MY_PROFILE.friendIds.push(uid);
        acceptFriendRequest(uid); // REAL
        return render();
      }
      case "friend-decline": {
        const uid = Number(btn.dataset.uid);
        MY_PROFILE.friendReqIncoming = MY_PROFILE.friendReqIncoming.filter((x) => x !== uid);
        declineFriendRequest(uid); // REAL
        return render();
      }
      case "friend-remove": {
        const uid = Number(btn.dataset.uid);
        MY_PROFILE.friendIds = MY_PROFILE.friendIds.filter((x) => x !== uid);
        removeFriend(uid); // REAL
        return render();
      }
      case "set-audience":
        syncComposer();
        state.composer.audience = btn.dataset.key;
        return render();

      // ---- composer ----
      case "set-type":
        syncComposer();
        state.composer.type = btn.dataset.key;
        return render();
      case "set-bg":
        syncComposer();
        state.composer.bg = btn.dataset.key;
        return render();
      case "toggle-icon":
        syncComposer();
        state.composer.iconOpen = !state.composer.iconOpen;
        return render();
      case "set-icon":
        syncComposer();
        state.composer.iconId = Number(btn.dataset.id);
        state.composer.iconOpen = false;
        return render();
      case "toggle-yt":
        syncComposer();
        state.composer.ytOpen = !state.composer.ytOpen;
        return render();
      case "add-yt": {
        const url = mount.querySelector("#cx-yt-url")?.value.trim();
        const vid = parseYouTubeId(url);
        syncComposer();
        if (vid) state.composer.media = { kind: "youtube", videoId: vid, title: "Clip YouTube" };
        state.composer.ytOpen = false;
        return render();
      }
      case "clear-media":
        syncComposer();
        state.composer.media = null;
        return render();
      case "publish": {
        syncComposer();
        if (state.composer.type === "grup") {
          createGroup();
          return render();
        }
        const post = buildPost();
        if (!post) return;
        // Profanity gate (inline): a flagged post is blocked with a friendly
        // heads-up. Anything that reaches the server is also held by the
        // `hold_if_profane` trigger for the teacher to review.
        const bad = moderate(state.composer.text);
        if (bad.length) {
          state.notice = FILTER_MESSAGE;
          state.composer = freshComposer();
          return render();
        }
        // @mentions: only friends can be mentioned (any audience I choose
        // is visible to my friends, so no further gate needed here).
        const badM = invalidMentions(state.composer.text);
        if (badM.length) {
          state.notice = mentionMsg(badM);
          return render();
        }
        state.posts.unshift(post);
        // REAL: persist to Supabase (raw composer text, not the escaped copy).
        createPost({
          type: post.type,
          bg: post.bg,
          audience: post.audience,
          text: state.composer.text,
          media: post.media,
          surface: post.surface,
        }).then((row) => {
          if (row) mapPostSurrogate(post.id, row.id);
        });
        state.notice = null;
        notifyMentions(state.composer.text, "Într-o postare din forum");
        state.composer = freshComposer();
        state.composerOpen = false; // fold back after publishing
        touchStreak(); // posting counts as today's activity
        return render();
      }
      case "dismiss-notice":
        state.notice = null;
        return render();
      case "composer-open": {
        state.composerOpen = true;
        render();
        const box = mount.querySelector("#cx-post-text");
        box?.focus();
        return;
      }

      // ---- forum discovery toolbar ----
      case "feed-type":
        state.feedType = btn.dataset.key;
        state.feedLimit = 6; // filters changed → start the page fresh
        return render();
      case "feed-sort":
        state.feedSort = btn.dataset.key;
        state.feedLimit = 6;
        return render();
      case "feed-more":
        state.feedLimit += 6;
        return render();

      // ---- bookmarks ("Salvate") ----
      case "save-post": {
        const p = findPost(id);
        if (!p) return;
        if (state.saved.has(id)) {
          state.saved.delete(id);
          showToast("Scos de la Salvate");
        } else {
          state.saved.add(id);
          showToast("🔖 Salvat — îl găsești în „Salvate”", { kind: "success" });
        }
        toggleSave(id, state.saved.has(id)); // REAL: persist to saved_posts
        return render();
      }

      // ---- post actions ----
      case "like": {
        const p = findPost(id);
        if (p && p.authorId !== CURRENT_USER.id) {
          p.likedByMe = !p.likedByMe;
          p.likes += p.likedByMe ? 1 : -1;
          togglePostLike(p.id, p.likedByMe); // REAL: persist to post_reactions
        }
        return render();
      }
      case "share": {
        const p = findPost(id);
        toggleShare(p);
        return render();
      }
      case "follow": {
        const p = findPost(id);
        if (p) {
          p.followed = !p.followed;
          showToast(p.followed ? "🔔 Urmărești postarea — o găsești la Activitate › Urmărite" : "Nu mai urmărești postarea");
        }
        state.postMenu = null;
        return render();
      }
      case "post-menu":
        state.postMenu = state.postMenu === id ? null : id;
        return render();
      case "toggle-comments": {
        const opening = !state.openComments.has(id);
        opening ? state.openComments.add(id) : state.openComments.delete(id);
        if (opening) state.pendingFocus = `[data-post-id="${id}"] [data-role="post-comment-input"]`;
        state.commentWarn = null;
        return render();
      }
      case "play-yt":
        state.playing.add(id);
        return render();
      case "post-comment": {
        const area = btn.closest(".post__comments");
        const box = area?.querySelector('[data-role="post-comment-input"]');
        const text = box?.value.trim();
        if (!text) return;
        const p = findPost(id);
        if (!p) return;
        const bad = moderate(text);
        if (bad.length) {
          state.commentWarn = { postId: id, msg: "Comentariul conține limbaj nepotrivit. Reformulează, te rog — profesorul a fost anunțat." };
          return render();
        }
        const badM = invalidMentions(text, mentionEligibleForPost(p));
        if (badM.length) {
          state.commentWarn = { postId: id, msg: mentionMsg(badM) };
          return render();
        }
        state.commentWarn = null;
        p.comments.push(makeUserComment(text, CURRENT_USER, nextId));
        // REAL: persist the comment to Supabase, then map its id to the uuid.
        const newC = p.comments[p.comments.length - 1];
        createComment({ postSurrogate: p.id, text }).then((row) => {
          if (row) mapComment(newC.id, row.id);
        });
        notifyMentions(text, "Într-un comentariu");
        touchStreak(); // commenting counts as today's activity
        // ("Oferite" is derived from your real comments — nothing to log.)
        return render();
      }
      case "post-report": {
        const p = findPost(id);
        if (!p) return;
        state.postMenu = null;
        confirmDialog("Postarea va fi trimisă profesorului spre verificare.", { title: "Raportezi postarea?", okLabel: "Raportează" }).then((ok) => {
          if (ok) {
            reportPost(p);
            showToast("⚑ Semnalat — profesorul va arunca o privire", { kind: "success" });
          }
          render();
        });
        return;
      }

      // ---- image lightbox ----
      case "open-image":
        state.lightbox = { postId: id, i: Number(btn.dataset.i) };
        return render();
      case "lb-close":
        state.lightbox = null;
        return render();
      case "lb-prev":
      case "lb-next": {
        const p = findPost(state.lightbox?.postId);
        const n = p?.media?.images?.length || 0;
        if (!n) return;
        const dir = action === "lb-next" ? 1 : -1;
        state.lightbox.i = (state.lightbox.i + dir + n) % n;
        return render();
      }
      case "lb-copy": {
        const p = findPost(state.lightbox?.postId);
        const im = p?.media?.images?.[state.lightbox?.i];
        if (!im?.src) return;
        // Copy the actual pixels to the clipboard (falls back gracefully).
        fetch(im.src)
          .then((r) => r.blob())
          .then((blob) => navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]))
          .then(() => showToast("📋 Imagine copiată în clipboard", { kind: "success" }))
          .catch(() => showToast("Nu s-a putut copia imaginea în acest browser", { kind: "error" }));
        return;
      }
      case "lb-save":
        // The <a download> does the job natively; just confirm it.
        showToast("💾 Descărcarea a pornit", { kind: "success" });
        return;
      case "lb-share": {
        const p = findPost(state.lightbox?.postId);
        toggleShare(p); // its own toast; the lightbox stays open
        return render();
      }
      case "lb-reply": {
        const lb = state.lightbox;
        if (!lb) return;
        state.lightbox = null;
        state.openComments.add(lb.postId);
        render();
        // Prefill a comment about THAT image and put the caret ready to type.
        const box = mount.querySelector(`[data-post-id="${lb.postId}"] [data-role="post-comment-input"]`);
        if (box) {
          box.value = `Referitor la imaginea ${lb.i + 1}: `;
          box.focus();
          box.setSelectionRange(box.value.length, box.value.length);
          box.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        return;
      }

      // ---- manage own posts (author) / any post (admin) ----
      case "post-edit": {
        const p = findPost(id);
        if (!p || !canEditPost(p)) return;
        state.editingPost = id;
        state.pendingFocus = `[data-post-id="${id}"] [data-role="edit-post"]`;
        return render();
      }
      case "post-cancel-edit":
        state.editingPost = null;
        return render();
      case "post-save": {
        const p = findPost(id);
        if (!p || !canEditPost(p)) return;
        const box = btn.closest("[data-post-id]")?.querySelector('[data-role="edit-post"]');
        const text = box?.value.trim();
        if (!text) return;
        const bad = moderate(text);
        if (bad.length) {
          state.notice = FILTER_MESSAGE;
          state.editingPost = null;
          return render();
        }
        p.text = escapeHtml(text);
        p.edited = true;
        updatePost(p.id, text); // REAL: persist the edit
        state.editingPost = null;
        return render();
      }
      case "post-del": {
        const p = findPost(id);
        if (!p || !canManagePost(p)) return;
        confirmDialog("Postarea va fi ștearsă definitiv — nu se poate anula.", { title: "Ștergi postarea?", okLabel: "Șterge", danger: true }).then((ok) => {
          if (!ok) return;
          deletePost(p.id); // REAL: persist the deletion
          removePost(id);
          if (isAdmin() && p.authorId !== CURRENT_USER.id) logAdmin(`🗑 ai șters o postare a lui ${p.name}`);
          render();
        });
        return;
      }

      // ---- activity ----
      case "act-tab":
        state.activityTab = btn.dataset.id;
        return render();
      case "act-open":
        return goToPost(id);

      // ---- leaderboard: applause + poke ----
      case "clap": {
        const uid = Number(btn.dataset.uid);
        const u = userById(uid);
        if (u && giveClap(uid)) showToast(`👏 Aplauze trimise lui ${u.name.split(" ")[0]}!`, { kind: "success" });
        return render();
      }
      case "poke": {
        const uid = Number(btn.dataset.uid);
        const u = userById(uid);
        if (u && givePoke(uid)) {
          showToast(`👉 Poke trimis lui ${u.name.split(" ")[0]} — știe acum că te apropii!`, { kind: "success" });
        }
        return render();
      }

      // ---- exercises: pending / history tabs ----
      case "ex-tab":
        state.exTab = btn.dataset.id;
        return render();
      case "hist-sort": {
        const key = btn.dataset.id;
        const s = state.histSort;
        // Same column → flip direction; new column → sensible default.
        state.histSort = s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "date" ? "desc" : "asc" };
        return render();
      }
      case "hist-filter":
        state.histFilter = btn.dataset.id;
        return render();

      // ---- discover: challenge — the SERVER decides + awards (cheat-safe) ----
      case "challenge": {
        if (!state.challenge || state.challengeSolve || state.challengePending) return;
        const choice = Number(btn.dataset.i);
        // A GUEST no longer gets a local verdict — the answer isn't in the page
        // any more. That's honest AND the best moment to invite them in.
        if (!isLoggedIn()) {
          showToast("Conectează-te ca să afli dacă e corect — și să primești puncte 🔑");
          return;
        }
        // The teacher previews locally (he already holds the answer) — no
        // points, no server write: he isn't in the game.
        if (isAdmin()) {
          const ans = state.challengeAnswer;
          state.challengeSolve = { choice, correct: ans != null && choice === ans };
          return render();
        }
        // Members: solve_challenge decides correctness + awards points ONCE,
        // and returns the answer so we can reveal it.
        state.challengePending = true;
        render();
        solveChallenge(state.challenge.id, choice).then((res) => {
          state.challengePending = false;
          if (!res || res.error) return render();
          state.challengeSolve = { choice, correct: !!res.correct };
          if (res.answer != null) state.challengeAnswer = Number(res.answer); // reveal now
          touchStreak(); // showing up for the challenge keeps the flame
          if (res.correct && res.awarded) {
            awardPoints("Provocarea zilei rezolvată", res.awarded); // sync total + history
            pointsFx(res.awarded);
          }
          render();
        });
        return;
      }

      // ---- groups (topics) ----
      case "group-create-toggle":
        syncComposer();
        state.groupCreateOpen = !state.groupCreateOpen;
        state.composer.type = state.groupCreateOpen ? "grup" : "discutie";
        return render();
      case "open-group": {
        remember();
        state.openGroup = rawId;
        state.addMemberOpen = false;
        state.openComments.clear();
        // Visiting clears this group's "nou" pulse.
        const seen = groupSeen();
        seen[rawId] = Date.now();
        store.set("atelier_group_seen", seen);
        return render();
      }
      case "group-toggle": {
        const g = findGroup(rawId);
        if (g) {
          const i = g.memberIds.indexOf(CURRENT_USER.id);
          const wasMember = i >= 0;
          if (wasMember) g.memberIds.splice(i, 1);
          else g.memberIds.push(CURRENT_USER.id);
          (wasMember ? leaveGroup(rawId) : joinGroup(rawId)); // persist (real)
        }
        return render();
      }
      case "toggle-addmember":
        state.addMemberOpen = !state.addMemberOpen;
        return render();
      case "add-member": {
        const g = findGroup(state.openGroup);
        const uid = Number(btn.dataset.uid);
        if (g && canAddMembers(g) && !g.memberIds.includes(uid)) {
          g.memberIds.push(uid);
          const uuid = uuidForSurrogate(uid);
          if (uuid) addGroupMember(state.openGroup, uuid); // persist (RLS checks the rule)
        }
        return render();
      }
      case "group-kick": {
        const g = findGroup(state.openGroup);
        const uid = Number(btn.dataset.uid);
        const uuid = uuidForSurrogate(uid);
        if (g && (g.creatorId === CURRENT_USER.id || isAdmin()) && uuid) {
          g.memberIds = g.memberIds.filter((m) => m !== uid);
          kickGroupMember(state.openGroup, uuid); // persist (RLS: creator/admin)
        }
        return render();
      }
      case "toggle-members-add": {
        const g = findGroup(rawId);
        if (g && (g.creatorId === CURRENT_USER.id || isAdmin())) {
          g.allowMembersAdd = !g.allowMembersAdd;
          updateGroup(rawId, { allowMembersAdd: g.allowMembersAdd }); // persist
        }
        return render();
      }
      case "group-post": {
        const g = findGroup(rawId);
        const box = mount.querySelector("#cx-group-post");
        const text = box?.value.trim();
        if (!g || !text) return;
        const bad = moderate(text);
        if (bad.length) {
          state.groupWarn = "Postarea conține limbaj nepotrivit. Reformulează, te rog — profesorul a fost anunțat.";
          return render();
        }
        const badM = invalidMentions(text, (u) =>
          g.memberIds.includes(u.id) ? true : "nu e membru al acestui grup"
        );
        if (badM.length) {
          state.groupWarn = mentionMsg(badM);
          return render();
        }
        state.groupWarn = null;
        // Real group post (raw body; escaped at render). Reload this wall after.
        postToGroup(rawId, { text }).then(() => reloadGroupPosts(rawId));
        if (box) box.value = "";
        touchStreak(); // group activity counts too
        return render();
      }
      case "group-edit":
        state.editingGroup = true;
        return render();
      case "group-edit-cancel":
        state.editingGroup = false;
        return render();
      case "group-set-icon": {
        const g = findGroup(state.openGroup);
        if (g) {
          g.iconId = Number(btn.dataset.id);
          g.color = groupColor(g.iconId);
        }
        return render();
      }
      case "group-save": {
        const g = findGroup(rawId);
        const name = mount.querySelector("#cx-editgroup-name")?.value.trim();
        const desc = mount.querySelector("#cx-editgroup-desc")?.value.trim();
        if (g && name) {
          const bad = moderate(`${name} ${desc || ""}`);
          if (bad.length) {
            state.groupWarn = "Numele sau descrierea conțin limbaj nepotrivit.";
            return render();
          }
          state.groupWarn = null;
          g.name = name; // raw; escaped at render
          g.description = desc || "";
          updateGroup(rawId, { name, description: desc || "", iconId: g.iconId }); // persist
        }
        state.editingGroup = false;
        return render();
      }
      case "group-del": {
        const g = findGroup(rawId);
        if (!g || !(g.creatorId === CURRENT_USER.id || isAdmin())) return;
        confirmDialog(`Grupul „${g.name}” va fi șters, cu tot cu postările lui.`, { title: "Ștergi grupul?", okLabel: "Șterge", danger: true }).then((ok) => {
          if (!ok) return;
          state.openGroup = null;
          state.editingGroup = false;
          if (isAdmin()) logAdmin(`🗑 ai șters grupul „${g.name}”`);
          deleteGroup(rawId).then(reloadGroups); // real delete (cascades group posts)
        });
        return;
      }

      // ---- admin ----
      case "drept":
        if (isAdmin()) schimbaDreptul(btn.dataset.elev, btn.dataset.drept);
        return;
      case "sim-reset":
        state.simLevel = null;
        state.simPrestige = 0;
        setPreview(null, 0);
        return render();
      /* Toate drumurile din tablou: unelte, lecții cu partea lor, examene, fișa
         unui elev. Fiecare are adresa ei, iar „Înapoi” al browserului te duce la
         ecranul dinainte. */
      case "admin-go": {
        if (!isAdmin()) return;
        state.section = "admin";
        state.adminTab = btn.dataset.tab || "acasa";
        state.adminExam = btn.dataset.examen || null;
        state.adminPupil = btn.dataset.elev || null;
        state.adminLesson = btn.dataset.lectie || null;
        state.adminPart = state.adminLesson ? btn.dataset.parte || "tabla" : null;
        inchideCeEDeschis();
        history.pushState(null, "", rutaTabloului());
        intraInUnealta();
        return render();
      }
      case "tab-fel":
        if (!isAdmin() || !FELURI[btn.dataset.fel] || btn.dataset.fel === state.tabFel) return;
        state.tabFel = btn.dataset.fel;
        state.tabFelAles = true;
        tineFelul(state.tabFel);
        saveAppSetting("admin_tablou", state.tabFel); // ca să fie la fel și pe celălalt calculator
        return render();

      // ---- tabloul: De hotărât ----
      case "hot-da":
      case "hot-nu":
        if (isAdmin()) hotaraste(btn.dataset.cheie, action === "hot-da");
        return;
      case "hot-vezi":
        if (!isAdmin()) return;
        if (state.adminTab !== "moderation") {
          inchideCeEDeschis();
          state.adminTab = "moderation";
          state.adminLesson = state.adminPart = state.adminExam = state.adminPupil = null;
          history.pushState(null, "", rutaTabloului());
        }
        state.hotAleasa = btn.dataset.cheie;
        state.exEditId = state.exEditWarn = null;
        return render();
      case "hot-istoric":
        state.hotIstoric = !state.hotIstoric;
        return render();
      case "hot-lectie": {
        const l = state.lessonQueue.find((x) => String(x.id) === btn.dataset.id);
        if (!isAdmin() || !l) return;
        citesteLectia(l);
        state.adminTab = "lessonQueue";
        history.pushState(null, "", rutaTabloului());
        return render();
      }

      // ---- tabloul: De făcut ----
      case "todo-adauga": {
        const camp = mount.querySelector("#todo-nou"), text = (camp?.value || "").trim();
        if (!isAdmin() || !text) return camp?.focus();
        camp.value = ""; // se golește pe loc: poți scrie următoarea, iar un al doilea Enter n-o mai pune de două ori
        addTodo(text, cheiaPaginii(new URL(`${basePath}comunitate/`, location.href)), "Comunitate").then(({ rand, motiv }) => {
          if (!rand) {
            const c = mount.querySelector("#todo-nou");
            if (c && !c.value) c.value = text;
            return showToast(`Nu s-a salvat: ${motiv}.`, { kind: "error" });
          }
          state.todos.note = [rand, ...state.todos.note];
          window.dispatchEvent(new CustomEvent("atelier:todo"));
          render();
        });
        return;
      }
      case "todo-bifa": {
        const t = state.todos.note.find((x) => x.id === rawId);
        if (!isAdmin() || !t) return;
        const gata = !t.done;
        t.done = gata;
        render();
        setTodoDone(rawId, gata).then((motiv) => {
          if (!motiv) return window.dispatchEvent(new CustomEvent("atelier:todo"));
          const acum = state.todos.note.find((x) => x.id === rawId); // lista s-a putut schimba între timp
          if (acum) acum.done = !gata;
          showToast(`Nu s-a salvat: ${motiv}.`, { kind: "error" });
          render();
        });
        return;
      }
      case "todo-sterge":
        if (!isAdmin()) return;
        removeTodo(rawId).then((motiv) => {
          if (motiv) return showToast(`Nu s-a șters: ${motiv}.`, { kind: "error" });
          state.todos.note = state.todos.note.filter((t) => t.id !== rawId);
          window.dispatchEvent(new CustomEvent("atelier:todo"));
          render();
        });
        return;

      /* ---- Panoul „Tablă": tabelul de dinainte de import ---- */
      case "bk-adauga": {
        const camp = mount.querySelector("#bkText");
        const text = camp ? camp.value : state.bk.text;
        const kind = state.bk.kind || materialulLectiei(state.adminLesson)?.feluri[0].kind;
        const inBanca = new Set((state.bk.banca || []).map((x) => bankCheia(x.body)));
        const { randuri, sarite } = randuriDinLista(text, { kind, inTabel: state.bk.staged, inBanca });
        state.bk.notaBuna = false;
        if (!randuri.length && !sarite) { state.bk.nota = "Scrie măcar un cuvânt."; return render(); }
        state.bk.staged = [...state.bk.staged, ...randuri];
        state.bk.text = "";
        state.bk.nota = sarite
          ? `Am lăsat deoparte ${cuDe(sarite, "rând scris de două ori", "rânduri scrise de două ori")}.`
          : "";
        return render();
      }
      case "bk-coloana": {
        const et = btn.dataset.et;
        const deTrimis = state.bk.staged.filter((r) => !r.gata);
        const scoatem = deTrimis.length > 0 && deTrimis.every((r) => r.tags.includes(et));
        state.bk.staged = state.bk.staged.map((r) => r.gata ? r : {
          ...r, tags: scoatem ? r.tags.filter((t) => t !== et) : [...new Set([...r.tags, et])],
        });
        return render();
      }
      /* Toate etichetele, la toate rândurile. Al doilea click le scoate, ca la
         capul de coloană: același gest, aceeași urmare, la altă întindere. */
      case "bk-tot": {
        const cols = (felulMaterialului(state.adminLesson, state.bk.kind)
          || materialulLectiei(state.adminLesson)?.feluri[0])?.etichete || [];
        const toate = cols.map((c) => c.slug);
        const deTrimis = state.bk.staged.filter((r) => !r.gata);
        const scoatem = deTrimis.length > 0
          && deTrimis.every((r) => toate.every((t) => r.tags.includes(t)));
        state.bk.staged = state.bk.staged.map((r) => r.gata ? r
          : { ...r, tags: scoatem ? [] : [...toate] });
        return render();
      }
      case "bk-scoate":
        state.bk.staged = state.bk.staged.filter((_, i) => i !== Number(btn.dataset.i));
        return render();

      /* ---- Tabelul băncii de acum: filtre, sortare ---- */
      case "bkb-fel":
        // Felul schimbă COLOANELE, deci filtrul de etichetă nu mai are înțeles.
        state.bk.fFel = btn.dataset.val;
        state.bk.fEt = "";
        return render();
      case "bkb-et":
        state.bk.fEt = btn.dataset.val;
        return render();
      case "bkb-niv":
        state.bk.fNiv = btn.dataset.val;
        return render();
      case "bkb-sort": {
        const k = btn.dataset.val;
        const acum = state.bk.sort || {};
        state.bk.sort = acum.key === k
          ? { key: k, dir: acum.dir === "asc" ? "desc" : "asc" }
          : { key: k, dir: "asc" };
        return render();
      }
      case "bkb-curata":
        state.bk.q = ""; state.bk.fEt = ""; state.bk.fNiv = "";
        return render();
      case "bk-goleste":
        state.bk.staged = [];
        state.bk.nota = "";
        return render();
      case "bk-importa": {
        const deTrimis = state.bk.staged.filter((r) => !r.gata && r.tags.length);
        state.bk.notaBuna = false;
        if (!deTrimis.length) { state.bk.nota = "Bifează întâi la ce exerciții se potrivesc."; return render(); }
        state.bk.nota = "Se salvează…";
        render();
        bankAddRows(state.adminLesson, deTrimis.map((r) => ({
          body: r.body, kind: r.kind, tags: r.tags, level: r.level,
        }))).then(async ({ puse, sarite, motiv }) => {
          if (motiv) { state.bk.nota = motiv; return render(); }
          const intrate = new Set(puse.map((p) => bankCheia(p.body)));
          state.bk.staged = state.bk.staged.filter((r) => !intrate.has(bankCheia(r.body)));
          await incarcaBanca(state.adminLesson);
          const faraBifa = state.bk.staged.filter((r) => !r.gata && !r.tags.length).length;
          const vorbe = [`Am pus în bancă ${cuDe(puse.length, "intrare", "intrări")}.`];
          if (sarite) vorbe.push(`${cuDe(sarite, "era deja acolo", "erau deja acolo")}.`);
          if (faraBifa) vorbe.push(`În tabel au rămas ${cuDe(faraBifa, "rând fără bifă", "rânduri fără bifă")}.`);
          state.bk.nota = vorbe.join(" ");
          state.bk.notaBuna = true;   // a mers: verde, nu roșu
          render();
        });
        return;
      }
      case "bk-sterge":
        bankDeleteItem(btn.dataset.id).then(async (ok) => {
          if (!ok) { showToast("N-am putut scoate intrarea.", { kind: "error" }); return; }
          await incarcaBanca(state.adminLesson);
          render();
        });
        return;
      case "gate-toggle": {
        if (!isAdmin()) return;
        const next = !state.gateOff; // „poarta oprită" = site-ul e public
        // Închiderea îi scoate pe toți elevii de pe site: se întreabă întâi.
        (next ? Promise.resolve(true) : confirmDialog("Elevii vor vedea „în curând” până îl deschizi la loc. Intri numai tu și conturile lăsate de tine.", { title: "Închizi site-ul?", okLabel: "Da, îl închid", cancelLabel: "Renunță", danger: true })).then(async (sigur) => {
          if (!sigur) return;
          if (!(await setGateOff(next))) return showToast("Nu s-a schimbat. Mai încearcă o dată.", { kind: "error" });
          state.gateOff = next;
          showToast(next ? "Site-ul e public." : "Site-ul e închis. Intră numai conturile lăsate de tine.", { kind: "success" });
          render();
        });
        return;
      }
      case "liceu-toggle":
        if (!isAdmin()) return;
        puneLiceuDeschis(!state.liceu).then(({ da, mers }) => {
          state.liceu = da;
          if (mers) window.dispatchEvent(new CustomEvent("atelier:liceu-deschis", { detail: da })); // și în butonul „Liceu”
          showToast(!mers ? "Nu s-a schimbat. Mai încearcă o dată." : da ? "Partea de liceu e afișată." : "Partea de liceu e ascunsă. O vezi numai tu.", { kind: mers ? "success" : "error" });
          render();
        });
        return;
      // ---- admin: tabelul din Conturi (admin-conturi.js) ----
      case "ct-sort":
        if (!isAdmin() || !state.conturi) return;
        schimbaSortarea(state.conturi, btn.dataset.key);
        tineMinteConturi(state.conturi);
        return render();
      case "ct-filtru":
        if (!isAdmin() || !state.conturi || !filtruValid(btn.dataset.key)) return;
        state.conturi.filtru = btn.dataset.key;
        state.conturi.pagina = 1;
        tineMinteConturi(state.conturi);
        return render();
      case "ct-pagina":
        if (!isAdmin() || !state.conturi) return;
        state.conturi.pagina = Math.max(1, state.conturi.pagina + Number(btn.dataset.dir));
        return render();
      case "ct-toti":
        if (!isAdmin() || !state.conturi) return;
        state.conturi.filtru = "toti";
        state.conturi.q = "";
        state.conturi.pagina = 1;
        tineMinteConturi(state.conturi);
        return render();

      // ---- admin: scheduled daily challenges ----
      case "ch-new": {
        if (!isAdmin()) return;
        tineInceputa();
        state.chForm = { ...state.chCiorna, id: "", date: btn.dataset.date || "", slot: btn.dataset.slot ? Number(btn.dataset.slot) : null };
        state.chWarn = null;
        state.pendingFocus = "#chf-prompt";
        return render();
      }
      case "ch-edit":
        if (!isAdmin()) return;
        tineInceputa();
        state.chForm = { ...(state.adminChallenges || []).find((c) => c.id === btn.dataset.chid) };
        if (!state.chForm.date) Object.assign(state.chForm, primulLocLiber(state.adminChallenges, slotNow()));
        state.chWarn = null;
        return render();
      case "ch-cancel":
        state.chCiorna = null;
        state.chForm = state.chWarn = null;
        return render();
      case "ch-sapt": {
        const pas = Number(btn.dataset.pas);
        state.chSapt = pas ? state.chSapt + pas : 0;
        return render();
      }
      case "ch-del": {
        if (!isAdmin()) return;
        const chid = btn.dataset.chid;
        confirmDialog("Se șterge definitiv, împreună cu răspunsurile date de elevi la ea.", { title: "Ștergi provocarea?", okLabel: "Șterge", cancelLabel: "Renunță", danger: true }).then(async (sigur) => {
          if (!sigur) return;
          if (!(await deleteChallenge(chid))) return showToast("Nu s-a șters. Mai încearcă o dată.", { kind: "error" });
          state.chForm = state.chWarn = null;
          showToast("Provocarea a fost ștearsă.");
          reloadChallenges();
        });
        return;
      }
      case "ch-save": {
        if (!isAdmin()) return;
        const val = (sel) => mount.querySelector(sel)?.value.trim() || "";
        const prompt = val("#chf-prompt");
        const options = [0, 1, 2, 3].map((i) => val(`#chf-opt-${i}`)).filter(Boolean);
        const picked = Number(mount.querySelector('input[name="chf-correct"]:checked')?.value ?? 0);
        const correctText = val(`#chf-opt-${picked}`);
        const chid = btn.dataset.chid; // "" for a new one, uuid for an edit
        const fields = {
          date: val("#chf-date") || null,
          slot: val("#chf-slot") === "" ? null : Number(val("#chf-slot")),
          prompt,
          options,
          correct: options.indexOf(correctText),
          explanation: val("#chf-explanation"),
          reward: Math.max(5, Math.min(50, Number(val("#chf-reward")) || 15)),
        };
        const ocupat = fields.date && fields.slot != null
          && (state.adminChallenges || []).some((c) => c.id !== chid && c.date === fields.date && c.slot === fields.slot);
        const aleZilei = (state.adminChallenges || []).filter((c) => c.id !== chid && fields.date && c.date === fields.date);
        const ziPlina = fields.slot == null && (aleZilei.some((c) => c.slot == null) || aleZilei.length >= 3);
        state.chWarn = !prompt || options.length < 2 || !correctText ? "Scrie întrebarea și cel puțin două variante, cu răspunsul corect bifat."
          : ocupat ? "La ora aceea e pusă deja o întrebare. Alege alt loc."
            : ziPlina ? "Ziua aceea are deja întrebări, iar una pusă pe toată ziua nu s-ar vedea. Alege o oră liberă ori altă zi." : null;
        if (state.chWarn) return render(); // ce ai scris rămâne în câmpuri
        btn.disabled = true;
        const scrisa = state.chForm; // cât se salvează, poate începi deja alta: a ei nu se închide
        scrisa.pleaca = true;
        if (!chid) state.chCiorna = null;
        (chid ? updateChallenge(chid, fields) : createChallenge(fields)).then((bine) => {
          if (!bine) { btn.disabled = scrisa.pleaca = false; return showToast("Nu s-a salvat. Verifică internetul și mai încearcă o dată.", { kind: "error" }); }
          if (state.chForm === scrisa) state.chForm = null;
          showToast("Provocarea e pusă în program.", { kind: "success" });
          reloadChallenges();
        });
        return;
      }

      case "drive-save-key": {
        const v = (mount.querySelector("#cx-drive-key")?.value || "").trim();
        saveAppSetting("drive_api_key", v).then((ok) => {
          if (!ok) return showToast("Cheia nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          state.settings.drive_api_key = v;
          showToast("Cheia a fost salvată.", { kind: "success" });
          render();
        });
        return;
      }
      case "cheia-arata": {
        const ascunsa = mount.querySelector("#cx-drive-key")?.classList.toggle("tab-ascunsa");
        btn.textContent = ascunsa ? "Arată" : "Ascunde";
        return;
      }
      case "dash-serie":
        if (serieValida(btn.dataset.serie)) state.dashSerie = btn.dataset.serie;
        return render();
      case "drive-save-folder": {
        const slug = btn.dataset.slug;
        const v = (mount.querySelector(`[data-f="folder"][data-slug="${slug}"]`)?.value || "").trim();
        saveAppSetting(`drive_folder_${slug}`, v).then((ok) => {
          if (!ok) return showToast("Folderul nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          state.settings[`drive_folder_${slug}`] = v;
          showToast("Folderul a fost salvat.", { kind: "success" });
          render();
        });
        return;
      }
      // One press does the whole job: ask Drive what's there, publish everything
      // new, and flag anything that has since disappeared from the folder.
      // Nothing is deleted automatically — a network hiccup must never wipe the
      // list; the teacher decides what goes.
      case "drive-load": {
        const slug = btn.dataset.slug;
        state.driveFiles[slug] = { loading: true };
        render();
        listDriveFolder(state.settings[`drive_folder_${slug}`], state.settings.drive_api_key)
          .then(async (res) => {
            if (res.error) { state.driveFiles[slug] = { error: res.error }; return render(); }
            const mine = state.downloads.filter((d) => d.exam === slug);
            const known = new Set(mine.map((d) => driveFileId(d.url)).filter(Boolean));
            const fresh = res.files.filter((f) => !known.has(f.id));
            // Drive hands the folder back ordered by name, and the names start
            // with the year — so the listing's own order IS the order we want
            // on the page. `sort` is that position, for new and old rows alike.
            const orderById = new Map(res.files.map((f, i) => [f.id, i]));
            const rows = fresh.map((f) => {
              const g = guessFromFileName(f.name);
              return {
                exam: slug, year: g.year ? Number(g.year) : null,
                label: g.label, kind: g.kind,
                url: `https://drive.google.com/file/d/${f.id}/view`,
                sort: orderById.get(f.id) ?? 0, active: true,
              };
            });
            const added = await addTestDownloads(rows);

            // Renamed on Drive → renamed here. A rename keeps the file's id, so
            // without this the file counts as „already known" and the old label
            // sticks forever. `sort` comes along: it was frozen at the position
            // the file had under its OLD name, which is why 2022 listed its
            // „Simulare" first while every other year listed „Iulie" first.
            // The teacher's own note and „activ" are never touched.
            const byId = new Map(res.files.map((f) => [f.id, f]));
            const renamed = [];
            for (const d of mine) {
              const fid = driveFileId(d.url);
              const f = byId.get(fid);
              if (!f) continue;
              const g = guessFromFileName(f.name);
              const year = g.year ? Number(g.year) : null;
              const sort = orderById.get(fid) ?? d.sort;
              if (d.label !== g.label || d.year !== year || d.kind !== g.kind || d.sort !== sort) {
                renamed.push({ id: d.id, label: g.label, year, kind: g.kind, sort });
              }
            }
            const updated = await updateTestDownloads(renamed);

            // Gone from Drive → gone from the site. Only the files WE put there
            // are candidates (a hand-pasted link has no Drive id, so it's left
            // alone). One guard: if the listing came back EMPTY while we still
            // have rows, that's far more likely a wrong folder link than a
            // folder someone truly emptied — so we stop and say so instead of
            // wiping the category.
            const there = new Set(res.files.map((f) => f.id));
            const orphans = mine.filter((d) => { const fid = driveFileId(d.url); return fid && !there.has(fid); });
            let removed = 0, blocked = false;
            if (orphans.length && !res.files.length) blocked = true;
            else if (orphans.length) removed = await deleteTestDownloads(orphans.map((d) => d.id));

            state.downloads = await adminFetchTestDownloads();
            state.driveFiles[slug] = { added, updated, removed, blocked, kept: res.files.length - fresh.length - updated };
            render();
            if (blocked) showToast("Folderul pare gol — n-am șters nimic. Verifică linkul folderului.");
            else if (added || updated || removed) {
              showToast(`✓ ${added} adăugate, ${updated} actualizate, ${removed} eliminate.`, { kind: "success" });
            } else showToast("Lista era deja la zi.");
          });
        return;
      }
      case "dl-solved": {
        const did = btn.dataset.id;
        const next = btn.dataset.on !== "1";
        // Flip it on screen first — the teacher gets no lag — then persist,
        // and put it back if the write failed rather than lie about it.
        const row = state.downloads.find((d) => d.id === did);
        if (row) row.solved = next;
        render();
        setTestDownloadSolved(did, next).then((ok) => {
          if (ok) return showToast(next ? "✓ Marcat ca rezolvat integral." : "Semnul a fost scos.", { kind: "success" });
          if (row) row.solved = !next;
          render();
          showToast("N-am putut salva marcajul.");
        });
        return;
      }
      case "dl-copy": {
        const url = btn.dataset.url || "";
        if (!url) { showToast("Fișierul n-are link."); return; }
        // clipboard.writeText needs a secure context; the site is HTTPS, but a
        // denied permission or an old browser still has to say so out loud
        // rather than look like a click that did nothing.
        navigator.clipboard?.writeText(url).then(
          () => showToast("✓ Link copiat.", { kind: "success" }),
          () => showToast("N-am putut copia linkul.")
        ) ?? showToast("Browserul nu permite copierea automată.");
        return;
      }
      case "bonus-add": {
        const p = (mount.querySelector("#cx-bonus-prompt")?.value || "").trim();
        const a = (mount.querySelector("#cx-bonus-answers")?.value || "")
          .split(",").map((s) => s.trim()).filter(Boolean);
        if (!p || !a.length) { showToast("Scrie întrebarea și cel puțin un răspuns."); return; }
        saveBonusQuestion({ prompt: p, answers: a, active: true }).then(async (ok) => {
          if (!ok) return showToast("Întrebarea nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          state.bonusQs = await adminFetchBonusQuestions();
          goleste("#cx-bonus-prompt", "#cx-bonus-answers");
          state.pendingFocus = "#cx-bonus-prompt";
          render();
        });
        return;
      }
      case "bonus-save": {
        const row = btn.closest(".tab-bonus");
        if (!row) return;
        const prompt = row.querySelector('[data-f="prompt"]')?.value.trim() || "";
        const answers = (row.querySelector('[data-f="answers"]')?.value || "")
          .split(",").map((s) => s.trim()).filter(Boolean);
        if (!prompt || !answers.length) { showToast("Întrebarea și răspunsurile nu pot fi goale."); return; }
        const q = state.bonusQs.find((x) => x.id === btn.dataset.id);
        saveBonusQuestion({ id: btn.dataset.id, prompt, answers, active: q ? q.active : true }).then((ok) => {
          if (!ok) return showToast("Nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          if (q) Object.assign(q, { prompt, answers });
          showToast("Salvat.", { kind: "success" });
          render();
        });
        return;
      }
      case "bonus-activ": {
        const q = state.bonusQs.find((x) => x.id === btn.dataset.id);
        if (!q) return;
        q.active = !q.active;
        render();
        saveBonusQuestion(q).then((ok) => {
          if (ok) return;
          q.active = !q.active;
          showToast("Nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          render();
        });
        return;
      }
      case "bonus-del": {
        const bid = btn.dataset.id;
        confirmDialog("Întrebarea nu mai apare în joc și nu se poate aduce înapoi.", { title: "Ștergi întrebarea?", okLabel: "Șterge", cancelLabel: "Renunță", danger: true }).then(async (sigur) => {
          if (!sigur) return;
          await deleteBonusQuestion(bid);
          state.bonusQs = await adminFetchBonusQuestions();
          render();
        });
        return;
      }
      case "prof-add": {
        const inp = mount.querySelector("#cx-prof-term");
        const term = (inp?.value || "").trim().toLowerCase();
        if (term && !state.profanityTerms.some((t) => t.term === term)) {
          addProfanityTerm(term).then((row) => {
            if (!row) return;
            state.profanityTerms = [...state.profanityTerms, row].sort((a, b) => a.term.localeCompare(b.term));
            setCustomProfanity(state.profanityTerms);
            goleste("#cx-prof-term");
            state.pendingFocus = "#cx-prof-term";
            render();
          });
        }
        return;
      }
      case "prof-del": {
        const pid = btn.dataset.id;
        removeProfanityTerm(pid);
        state.profanityTerms = state.profanityTerms.filter((t) => t.id !== pid);
        setCustomProfanity(state.profanityTerms);
        return render();
      }
      case "block": {
        const uid = Number(btn.dataset.uid);
        state.blockedIds.add(uid);
        blockUser(uid);
        state.posts = state.posts.filter((p) => p.authorId !== uid); // hide their content now
        showToast("🚫 Blocat — nu-i mai vezi postările.");
        return render();
      }
      case "unblock": {
        const uid = Number(btn.dataset.uid);
        state.blockedIds.delete(uid);
        unblockUser(uid);
        state._feedLoaded = false; // reload so their posts come back
        return render();
      }
      case "fav-remove": {
        const slug = btn.dataset.slug;
        removeFavorite(slug);
        state.favorites = state.favorites.filter((f) => f.slug !== slug);
        return render();
      }
      case "post-pin": {
        const p = findPost(Number(btn.dataset.id));
        if (p) { p.pinned = !p.pinned; pinGroupPost(p.id, p.pinned); }
        return render();
      }
      // ---- exercises ----
      case "ex-toggle":
        state.exComposer.open = !state.exComposer.open;
        state.exEditId = null; // one exf-* form at a time
        state.exPreview = false;
        return render();
      case "ex-preview": {
        // Keep what's typed: preview re-renders the form with live values.
        const keep = {
          prompt: mount.querySelector("#cx-ex-prompt")?.value || "",
          lesson: mount.querySelector("#cx-ex-lesson")?.value || state.exComposer.lesson,
        };
        state.exPreview = !state.exPreview;
        const form = readExerciseForm(mount, state.exComposer.kind);
        render();
        const pr = mount.querySelector("#cx-ex-prompt");
        if (pr) pr.value = keep.prompt;
        const ls = mount.querySelector("#cx-ex-lesson");
        if (ls) ls.value = keep.lesson;
        // Re-fill the structured fields from what was just read.
        if (form.ok && form.data) {
          const d = form.data;
          if (state.exComposer.kind === "choice")
            d.options.forEach((o, i) => { const el = mount.querySelector(`#exf-opt-${i}`); if (el) el.value = o; });
          if (state.exComposer.kind === "fill") {
            const el = mount.querySelector("#exf-answer");
            if (el) el.value = d.answer.split("|").join(" / ");
          }
          if (state.exComposer.kind === "match")
            d.pairs.forEach(([l, r], i) => {
              const le = mount.querySelector(`#exf-l-${i}`);
              const re2 = mount.querySelector(`#exf-r-${i}`);
              if (le) le.value = l;
              if (re2) re2.value = r;
            });
        }
        return;
      }

      // ---- admin: edit a proposal before approving it ----
      case "ex-admin-edit":
        if (!isAdmin()) return;
        state.exEditId = rawId;
        state.exEditWarn = null;
        state.exComposer.open = false; // one exf-* form at a time
        return render();
      case "ex-admin-cancel":
        state.exCiorne.delete(state.exEditId);
        state.exEditId = null;
        state.exEditWarn = null;
        return render();
      case "ex-admin-save": {
        if (!isAdmin()) return;
        const ex = state.proposed.find((x) => x.id === rawId);
        if (!ex) return;
        const prompt = mount.querySelector("#exf-prompt")?.value.trim();
        if (!prompt) {
          state.exEditWarn = "Enunțul nu poate rămâne gol.";
          return render();
        }
        const form = readExerciseForm(mount, ex.kind);
        if (!form.ok) {
          state.exEditWarn = form.error;
          return render();
        }
        const vechi = { prompt: ex.prompt, data: ex.data };
        ex.prompt = prompt; // stored RAW; escaped at render (no double-escape)
        ex.data = form.data;
        ex.editedByAdmin = true;
        state.exEditId = null;
        state.exEditWarn = null;
        updateExercise(rawId, { prompt, data: form.data }).then((bine) => { // persist (admin, real)
          if (bine !== false) { state.exCiorne.delete(rawId); return showToast("Exercițiul e îndreptat. Îl poți aproba acum.", { kind: "success" }); }
          Object.assign(ex, vechi);
          state.exCiorne.set(rawId, { prompt, data: form.data }); // ce ai îndreptat rămâne în formular
          if (state.hotAleasa === `exercitiu:${rawId}`) state.exEditId = rawId;
          showToast("Nu s-a salvat. Mai încearcă o dată.", { kind: "error" });
          render();
        });
        return render();
      }
      case "ex-kind":
        state.exComposer.kind = btn.dataset.key;
        return render();
      case "ex-vote": {
        const ex = state.proposed.find((x) => x.id === rawId);
        // Same rule as likes: never your own proposal.
        if (ex && ex.authorId !== CURRENT_USER.id) {
          ex.votedByMe = !ex.votedByMe;
          ex.votes += ex.votedByMe ? 1 : -1;
          voteExercise(ex.id, ex.votedByMe); // persist (real)
        }
        return render();
      }
      case "admin-approve-ex":
      case "admin-reject-ex": {
        if (!isAdmin()) return;
        const approved = action === "admin-approve-ex";
        const ex = state.proposed.find((x) => x.id === rawId);
        if (ex) logAdmin(`${approved ? "✓ ai aprobat" : "✕ ai respins"} exercițiul lui ${ex.name}`);
        // The SERVER approves + awards the author (approve_exercise RPC,
        // cheat-safe via points_ledger). No client-side points.
        (approved ? approveExercise(rawId) : rejectExercise(rawId)).then(reloadExercises);
        return;
      }
      case "admin-del-ex": {
        if (!isAdmin()) return;
        confirmDialog("Propunerea de exercițiu va fi ștearsă definitiv.", { title: "Ștergi propunerea?", okLabel: "Șterge", danger: true }).then((ok) => {
          if (!ok) return;
          logAdmin("🗑 ai șters o propunere de exercițiu");
          deleteExercise(rawId).then(reloadExercises); // real delete
        });
        return;
      }
      case "ex-submit": {
        const lesson = mount.querySelector("#cx-ex-lesson")?.value || state.exComposer.lesson;
        const prompt = mount.querySelector("#cx-ex-prompt")?.value.trim();
        if (!prompt) return;
        const badEx = moderate(prompt);
        if (badEx.length) {
          state.exWarn = "Enunțul conține limbaj nepotrivit. Reformulează, te rog — profesorul a fost anunțat.";
          return render();
        }
        // Structured fields → the exercise becomes solvable once approved.
        const form = readExerciseForm(mount, state.exComposer.kind);
        if (!form.ok) {
          state.exWarn = form.error;
          return render();
        }
        state.exWarn = null;
        const slug = LESSONS.find((l) => l.title === lesson)?.slug || "";
        if (!slug) { state.exWarn = "Alege o lecție validă din listă."; return render(); }
        // Store the prompt RAW (escaped at render); status forced 'pending' by RLS.
        proposeExercise({ lessonSlug: slug, kind: state.exComposer.kind, prompt, data: form.data })
          .then(reloadExercises);
        state.exComposer.open = false;
        touchStreak(); // proposing counts as today's activity
        showToast("✅ Propunere trimisă — profesorul o va verifica.", { kind: "success" });
        return render();
      }

      // ---- messages (chat) ----
      case "msg-to": {
        // "✉️ Mesaj" on a member's profile → their conversation, in the chat window.
        const uid = Number(btn.dataset.uid);
        if (!isLoggedIn() || uid === CURRENT_USER.id || !userById(uid)) return;
        const uuid = uuidForSurrogate(uid);
        if (uuid) scrieInChat(uuid, { de: "semn", deschizator: btn });
        return;
      }

      // ---- notebook / status ----
      case "add-note": {
        const t = mount.querySelector("#cx-note-title")?.value.trim();
        const x = mount.querySelector("#cx-note-text")?.value.trim();
        const lessonHref = mount.querySelector("#cx-note-lesson")?.value || null;
        if (!x) return;
        addNote({ title: t, text: x, lessonHref }).then(() => { state.notes = getNotes(); render(); });
        return render();
      }
      case "note-edit":
        state.editingNote = id;
        return render();
      case "note-cancel":
        state.editingNote = null;
        return render();
      case "note-save": {
        const box = btn.closest("[data-note-id]");
        const title = box?.querySelector('[data-role="note-title"]')?.value.trim();
        const text = box?.querySelector('[data-role="note-text"]')?.value.trim();
        if (text) updateNote(id, { title, text }).then(() => { state.notes = getNotes(); render(); });
        state.editingNote = null;
        return render();
      }
      case "note-del":
        deleteNote(id).then(() => { state.notes = getNotes(); render(); });
        return render();
      case "save-status": {
        const box = mount.querySelector("#cx-status");
        const words = box.value.trim().split(/\s+/).filter(Boolean).slice(0, 10);
        const next = words.join(" ");
        if (!next) return render();
        if (moderate(next).length) {
          state.profileWarn = "Starea conține limbaj nepotrivit. Alege altă formulare, te rog.";
          return render();
        }
        state.profileWarn = null;
        MY_PROFILE.status = next; // persists on the profile — others see it
        return render();
      }

      // ---- mandatory name onboarding ----
      case "save-name": {
        const first = mount.querySelector("#ng-first")?.value.trim() || "";
        const last = mount.querySelector("#ng-last")?.value.trim() || "";
        if (first.length < 2 || last.length < 2) {
          state.profileWarn = "Completează prenumele și numele (minim 2 litere fiecare).";
          return render();
        }
        if (moderate(`${first} ${last}`).length) {
          state.profileWarn = "Nume nepotrivit — folosește numele tău real.";
          return render();
        }
        const clean = (s) => s.replace(/[<>]/g, "").trim();
        const displayName = `${clean(first)} ${clean(last)}`;
        MY_PROFILE.firstName = escapeHtml(first);
        MY_PROFILE.lastName = escapeHtml(last);
        CURRENT_USER.name = displayName;
        CURRENT_USER.initials = displayName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
        updateMyProfile({ first_name: clean(first), last_name: clean(last), display_name: displayName }); // REAL → Supabase
        state.needsName = false;
        state.profileWarn = null;
        window.dispatchEvent(new CustomEvent("atelier:role")); // refresh chip/nav + re-cache the name
        showToast(`✓ Bun venit, ${escapeHtml(first)}!`, { kind: "success" });
        return render();
      }

      // ---- profile ----
      case "edit-profile":
        state.editingProfile = true;
        state.pickAvatar = MY_PROFILE.avatar; // path or null
        return render();
      case "cancel-profile":
        state.editingProfile = false;
        return render();
      case "profile-pick":
        state.pickAvatar = btn.dataset.gif || null;
        return render();
      case "save-profile": {
        const val = (id) => mount.querySelector(id)?.value.trim() || "";
        // The whole profile passes through the language filter at once.
        const combined = ["#pf-first", "#pf-last", "#pf-grade", "#pf-school", "#pf-locality", "#pf-passions", "#pf-challenges"]
          .map(val)
          .join(" ");
        if (moderate(combined).length) {
          state.profileWarn = "Unul dintre câmpuri conține limbaj nepotrivit. Corectează-l, te rog.";
          return render();
        }
        state.profileWarn = null;
        MY_PROFILE.firstName = escapeHtml(val("#pf-first"));
        MY_PROFILE.lastName = escapeHtml(val("#pf-last"));
        MY_PROFILE.grade = escapeHtml(val("#pf-grade"));
        MY_PROFILE.school = escapeHtml(val("#pf-school"));
        MY_PROFILE.locality = escapeHtml(val("#pf-locality"));
        MY_PROFILE.passions = escapeHtml(val("#pf-passions"));
        MY_PROFILE.challenges = escapeHtml(val("#pf-challenges"));
        MY_PROFILE.avatar = state.pickAvatar === undefined ? MY_PROFILE.avatar : state.pickAvatar;
        const vis = mount.querySelector("#pf-vis")?.value;
        if (vis) MY_PROFILE.visibility = vis;
        // REAL: persist to Supabase. Store raw (stripped of <> for safety —
        // the UI escapes on render) so it round-trips without double-escaping.
        const clean = (s) => s.replace(/[<>]/g, "").trim();
        const displayName =
          [clean(val("#pf-first")), clean(val("#pf-last"))].filter(Boolean).join(" ") || CURRENT_USER.name;
        updateMyProfile({
          display_name: displayName,
          first_name: clean(val("#pf-first")),
          last_name: clean(val("#pf-last")),
          grade: clean(val("#pf-grade")),
          locality: clean(val("#pf-locality")),
          school: clean(val("#pf-school")),
          passions: clean(val("#pf-passions")),
          challenges: clean(val("#pf-challenges")),
          visibility: MY_PROFILE.visibility,
          avatar: MY_PROFILE.avatar || null,
        });
        CURRENT_USER.name = displayName;
        CURRENT_USER.initials = displayName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
        window.dispatchEvent(new CustomEvent("atelier:role")); // refresh nav/XP name
        showToast("✓ Profil salvat", { kind: "success" });
        state.editingProfile = false;
        return render();
      }
    }
  });


  // Esc închide și lista „Coloane" din Conturi, cu focusul înapoi pe buton.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const d = mount.querySelector("details.ct-coloane[open]");
    if (!d) return;
    d.open = false;
    d.querySelector("summary")?.focus();
  });

  // Esc closes the image lightbox; ←/→ walk between the post's images.
  document.addEventListener("keydown", (e) => {
    if (!state.lightbox) return;
    if (e.key === "Escape") {
      state.lightbox = null;
      render();
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const p = findPost(state.lightbox.postId);
      const n = p?.media?.images?.length || 0;
      if (n > 1) {
        state.lightbox.i = (state.lightbox.i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
        render();
      }
    }
  });

  // @mentions autocomplete — the context decides who's eligible: the post
  // composer accepts any friend; a group box only that group's members;
  // boxes under a post follow the post's audience. Other textareas
  // (profil, caiet, exerciții) have no mentions.
  initMentions(mount, (box) => {
    if (box.id === "cx-post-text") return () => true;
    if (box.id === "cx-group-post") {
      const g = findGroup(state.openGroup);
      if (!g) return null;
      return (u) => (g.memberIds.includes(u.id) ? true : "nu e membru al acestui grup");
    }
    const scope = box.closest("[data-post-id]");
    if (scope) {
      const post = findPost(Number(scope.dataset.postId));
      if (post) return mentionEligibleForPost(post);
    }
    return null;
  });

  // Re-render triggered while typing in a search box: keep the caret where
  // it was so the search feels live, not jumpy.
  function rerenderKeepingFocus(inputId) {
    render();
    const el = mount.querySelector(`#${inputId}`);
    if (el) {
      const end = el.value.length;
      el.focus();
      el.setSelectionRange(end, end);
    }
  }

  /* Selectoarele și bifele din Conturi. „Pe pagină" și pragul de inactivitate
     redesenează tabelul; o coloană ascunsă ori arătată NU: se schimbă doar
     atributul tabelului, iar CSS-ul o ascunde. Așa lista „Coloane" rămâne
     deschisă sub deget și poți bifa mai multe deodată. */
  function schimbareInConturi(el, ce) {
    if (!isAdmin() || !state.conturi) return;
    const ui = state.conturi;
    if (ce === "ct-pepagina") {
      const n = Number(el.value);
      if (!PE_PAGINA.includes(n)) return;
      ui.pePagina = n;
      ui.pagina = 1;
    } else if (ce === "ct-prag") {
      const n = Number(el.value);
      if (!PRAGURI.includes(n)) return;
      ui.pragLuni = n;
    } else if (ce === "ct-col") {
      const ascunse = comutaColoana(ui, el.dataset.key, el.checked);
      tineMinteConturi(ui);
      const t = mount.querySelector(".ct-wrap");
      if (t) t.dataset.fara = ascunse.join(" ");
      return;
    } else return;
    tineMinteConturi(ui);
    render();
  }

  // Live word counter on the profile status, live searches (forum + admin
  // users) and the admin level simulator.
  /* Bifele și selectoarele din tabelul băncii. Un singur ascultător, ca la
     click: câmpurile se nasc și mor la fiecare redesenare, iar unul legat pe
     fiecare ar trebui legat din nou de fiecare dată. */
  mount.addEventListener("change", (e) => {
    const el = e.target;
    const ce = el.dataset ? el.dataset.action : null;
    if (ce && ce.startsWith("ct-")) return schimbareInConturi(el, ce);
    // „bk-": tabelul de dinainte de import. „bkb-": cuvintele aflate deja în bancă.
    if (!ce || !/^bkb?-/.test(ce)) return;
    if (!isAdmin()) return;

    /* O bifă pusă pe un rând NU redesenează panoul.
       Ar fi fost mai simplu să chem `render()`, dar la o sută de rânduri asta
       înseamnă să arunci tot tabelul și să-l faci din nou la fiecare click:
       bifa clipește, iar ochiul pierde rândul. Umblăm doar la ce s-a schimbat
       cu adevărat: bifa e deja pusă de browser, deci rămâne capul coloanei și
       socoteala de jos. */
    if (ce === "bk-bifa") {
      const i = Number(el.dataset.i);
      const et = el.dataset.et;
      state.bk.staged = state.bk.staged.map((r, k) => k !== i ? r : {
        ...r, tags: el.checked ? [...new Set([...r.tags, et])] : r.tags.filter((t) => t !== et),
      });
      const deTrimis = state.bk.staged.filter((x) => !x.gata);
      const capul = mount.querySelector(`.cxbk__cap[data-et="${et}"]`);
      if (capul) capul.classList.toggle("e-plina",
        deTrimis.length > 0 && deTrimis.every((x) => x.tags.includes(et)));
      improspateazaJosul();
      return;
    }
    /* La fel și dificultatea: selectorul arată deja ce ai ales. */
    if (ce === "bk-nivel") {
      const i = Number(el.dataset.i);
      const n = Number(el.value) || 2;
      state.bk.staged = state.bk.staged.map((r, k) => k === i ? { ...r, level: n } : r);
      return;
    }
    /* ---- Tabelul băncii: fiecare bifă e o SCRIERE, nu o intenție ----
       Umblăm întâi în memorie, ca bifa să răspundă pe loc, și trimitem pe urmă.
       Dacă serverul refuză, punem starea înapoi cum era și spunem de ce: o bifă
       care rămâne pusă deși n-a fost salvată e mai rea decât una care sare
       înapoi, fiindcă te minte. */
    if (ce === "bkb-bifa") {
      const id = el.dataset.id;
      const et = el.dataset.et;
      const vechi = state.bk.banca.find((x) => x.id === id);
      if (!vechi) return;
      const inainte = vechi.tags || [];
      const acum = el.checked
        ? [...new Set([...inainte, et])] : inainte.filter((t) => t !== et);
      state.bk.banca = state.bk.banca.map((x) => x.id === id ? { ...x, tags: acum } : x);
      bankUpdateItem(id, { tags: acum }).then((bine) => {
        if (bine) return;
        state.bk.banca = state.bk.banca.map((x) => x.id === id ? { ...x, tags: inainte } : x);
        showToast("N-am putut salva eticheta.", { kind: "error" });
        render();
      });
      return;
    }
    if (ce === "bkb-nivel") {
      const id = el.dataset.id;
      const n = Number(el.value) || 2;
      const vechi = state.bk.banca.find((x) => x.id === id);
      if (!vechi) return;
      const inainte = vechi.level;
      state.bk.banca = state.bk.banca.map((x) => x.id === id ? { ...x, level: n } : x);
      bankUpdateItem(id, { level: n }).then((bine) => {
        if (bine) return;
        state.bk.banca = state.bk.banca.map((x) => x.id === id ? { ...x, level: inainte } : x);
        showToast("N-am putut salva dificultatea.", { kind: "error" });
        render();
      });
      return;
    }
    if (ce === "bk-nivel-tot") {
      const n = Number(el.value);
      if (!n) return;
      state.bk.staged = state.bk.staged.map((r) => r.gata ? r : { ...r, level: n });
      return render();
    }
    if (ce === "bk-fel") {
      // Selectorul e blocat cât timp tabelul are rânduri, deci aici ajungem
      // doar pe tabel gol. Verificarea rămâne: blocarea e podoabă, nu pază.
      if (state.bk.staged.length) return render();
      state.bk.kind = el.value;
      return render();
    }
  });

  // Formularele din tablou: Enter apasă butonul lor (cu `data-action`), pagina nu se trimite.
  mount.addEventListener("submit", (e) => { if (e.target.closest("#tablou")) e.preventDefault(); });

  mount.addEventListener("input", (e) => {
    /* Lista lipită se ține în stare, dar FĂRĂ redesenare: panoul se reface
       întreg la orice schimbare, iar o redesenare la fiecare literă ar arunca
       cursorul afară din câmp. Aici doar ținem minte. */
    if (e.target.id === "bkText") { state.bk.text = e.target.value; return; }
    // Nota și explicația rescrisă țin de hotărârea lor: rămân și dacă te uiți la alta, anulezi ori nu se salvează.
    if (e.target.id === "hot-nota" || e.target.id === "hot-text") {
      const c = e.target.dataset.cheie;
      state.hotCiorne.set(c, { ...state.hotCiorne.get(c), [e.target.id.slice(4)]: e.target.value });
      return;
    }
    if (e.target.id === "bkQ") {
      state.bk.q = e.target.value;
      return rerenderKeepingFocus("bkQ");
    }
    if (e.target.id === "cx-feed-search") {
      state.feedQuery = e.target.value;
      state.feedLimit = 6; // new search → first page
      return rerenderKeepingFocus("cx-feed-search");
    }
    if (e.target.id === "cx-note-search") {
      state.noteQuery = e.target.value;
      return rerenderKeepingFocus("cx-note-search");
    }
    if (e.target.id === "cx-member-search") {
      state.memberQuery = e.target.value;
      return rerenderKeepingFocus("cx-member-search");
    }
    if (e.target.id === "cx-admin-usearch" && state.conturi) {
      state.conturi.q = e.target.value;
      state.conturi.pagina = 1;
      return rerenderKeepingFocus("cx-admin-usearch");
    }
    if (e.target.id === "cx-status") {
      const n = e.target.value.trim().split(/\s+/).filter(Boolean).length;
      const out = mount.querySelector("#cx-wordcount");
      if (out) out.textContent = `${n}/10 cuvinte`;
      return;
    }
    if (!isAdmin()) return;
    const syncSimPreview = () => {
      const local = mount.querySelector("#cx-simpreview");
      if (local) applyBar(local, state.simLevel || 1, 62, state.simPrestige || 0);
    };
    if (e.target.id === "cx-simlevel") {
      const v = Number(e.target.value);
      state.simLevel = v;
      setPreview(v, state.simPrestige || 0); // updates the real top bar live
      const out = mount.querySelector("#cx-simlevel-out");
      if (out) out.textContent = `${v}`;
      syncSimPreview(); // …and the preview RIGHT NEXT to the sliders
    } else if (e.target.id === "cx-simprestige") {
      const v = Number(e.target.value);
      state.simPrestige = v;
      setPreview(state.simLevel || 1, v);
      const out = mount.querySelector("#cx-simprestige-out");
      if (out) out.textContent = `${v}`;
      syncSimPreview();
    }
  });

  // Role changed via the global 🎭 switcher: sections that don't exist for
  // the new role fall back to the forum, then everything re-renders.
  window.addEventListener("atelier:role", () => {
    if (state.section === "admin" && !isAdmin()) state.section = "forum";
    state.thread.openReplyId = state.thread.openEditId = state.thread.openReactId = null;
    render();
  });

  // Shareable links opened directly / pasted / via back-forward: re-sync the
  // view from the URL hash. (replaceState above does NOT fire this.)
  window.addEventListener("hashchange", () => {
    remember(); // real-link navigation (profile anchors) is a jump too
    if (applyUserHash()) return render();
    if (applyMsgHash()) return render();
    if (applyPostHash()) {
      // The feed is already loaded → resolve the uuid and jump to the post.
      const sid = surrogateForPostUuid(state.pendingPostUuid);
      state.pendingPostUuid = null;
      if (sid) { goToPost(sid); return; }
      return render();
    }
    if (applyAdminHash()) {
      inchideCeEDeschis();
      intraInUnealta();
      return render();
    }
    const h = location.hash.slice(1);
    state.viewUser = null;
    if (ALL_SECTIONS.includes(h)) state.section = h;
    render();
  });

  render();
}
