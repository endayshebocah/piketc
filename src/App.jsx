import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, doc, onSnapshot, setDoc, updateDoc,
  arrayUnion, arrayRemove, deleteDoc, writeBatch, enableIndexedDbPersistence, query, where, getDocs
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  Calendar, Users, X, Pencil, Check, AlertCircle, UserPlus,
  CalendarPlus, CheckSquare, Square, MessageCircle, Lock, LogOut, ShieldCheck, ChevronRight,
  UserCog, Trash2, Copy, Sparkles, ArrowDownUp,
  Search, Info, ChevronDown, ChevronUp, Link as LinkIcon,
  Send, ListPlus, FileText, ClipboardList, UserCheck, UserX,
  Sun, Moon, MapPin, Menu, Loader2
} from 'lucide-react';

// Konfigurasi Firebase
const firebaseConfig = {
  apiKey: "AIzaSyB6NiW14iWhlhIRE8ViXYEOS5SMvGd2Yq4",
  authDomain: "database-parfum-fd2f8.firebaseapp.com",
  projectId: "database-parfum-fd2f8",
  storageBucket: "database-parfum-fd2f8.firebasestorage.app",
  messagingSenderId: "461710865000",
  appId: "1:461710865000:web:fb0d043d07997c986c01dd",
  measurementId: "G-0WLM3KC6JW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Mengaktifkan penyimpanan offline lokal
try {
  enableIndexedDbPersistence(db).catch((err) => {
    console.warn("Firebase offline persistence error:", err.code);
  });
} catch (e) {
  console.warn("Could not enable offline persistence", e);
}

const appId = 'hasil-ceking-peserta-kokuo-v2';
const DEFAULT_WA_LINK = 'https://chat.whatsapp.com/D0n7bnMWOtIHBdEi7q3H8v';
const APP_VERSION = '2026.12.02.1';
const DAYS_OF_WEEK = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const TRAINING_MODULES = [
  { key: 'kaki', label: 'Progres Kaki', short: 'Kaki' },
  { key: 'tangan', label: 'Progres Tangan', short: 'Tangan' },
  { key: 'punggung', label: 'Progres Punggung', short: 'Punggung' },
  { key: 'fullbody', label: 'Progres Full body', short: 'Full Body' },
  { key: 'pemantapan_fullbody', label: 'Progres Pemantapan full body', short: 'Pemantapan' }
];

const PUBLIC_SPEAKING_MODULES = [
  { key: 'materi_1', label: 'Materi 1', short: 'Materi 1' },
  { key: 'materi_2', label: 'Materi 2', short: 'Materi 2' },
  { key: 'materi_3', label: 'Materi 3', short: 'Materi 3' }
];

// Helper untuk membuat dan mem-parsing kunci jadwal unik per lokasi
const getScheduleKey = (m) => m ? `${m.name}|${m.location || 'Tc Jakarta'}` : '';
const parseScheduleKey = (key) => {
  if (!key) return { name: '', location: null, isLegacy: true };
  if (key.includes('|')) {
    const parts = key.split('|');
    return { name: parts[0], location: parts[1], isLegacy: false };
  }
  return { name: key, location: null, isLegacy: true };
};

// Komponen Kartu Modul Progres
function ProgressModuleCard({ module, filtered, shift1Filtered, shift2Filtered }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="border-2 border-b-[6px] border-purple-300 bg-purple-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 transform-gpu shadow-sm mb-6">
      <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center space-x-2 bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-purple-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-purple-200 active:scale-95 transition-all"
        >
          <Sparkles size={12} className="text-purple-600 animate-pulse" />
          <span>{module.label}</span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {isExpanded ? (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 space-y-3 pb-2">
          {filtered.length === 0 ? (
            <div className="text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Belum ada peserta di kategori ini</div>
          ) : (
            <div className="space-y-3">
              {shift1Filtered.length > 0 && (
                <div>
                  <p className="text-[9px] font-black uppercase tracking-wider text-amber-800 mb-2 px-1">Shift 1 (Pagi) - {shift1Filtered.length} Orang</p>
                  <div className="space-y-1.5">
                    {shift1Filtered.map((m, idx) => (
                      <div key={m.id} className="text-xs font-black text-slate-700 flex justify-between items-center bg-white px-3 py-2 rounded-2xl border-2 border-b-[4px] border-slate-200 shadow-sm">
                        <span className={m.gender === 'wanita' ? 'text-red-600' : 'text-blue-700'}>{idx + 1}. {m.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shift2Filtered.length > 0 && (
                <div className="mt-3">
                  <p className="text-[9px] font-black uppercase tracking-wider text-indigo-800 mb-2 px-1">Shift 2 (Sore) - {shift2Filtered.length} Orang</p>
                  <div className="space-y-1.5">
                    {shift2Filtered.map((m, idx) => (
                      <div key={m.id} className="text-xs font-black text-slate-700 flex justify-between items-center bg-white px-3 py-2 rounded-2xl border-2 border-b-[4px] border-slate-200 shadow-sm">
                        <span className={m.gender === 'wanita' ? 'text-red-600' : 'text-blue-700'}>{idx + 1}. {m.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div
          onClick={() => setIsExpanded(true)}
          className="text-center py-4 text-[10px] font-bold text-purple-500/70 uppercase tracking-widest border-2 border-dashed border-purple-300/60 rounded-xl cursor-pointer hover:bg-purple-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"
        >
          <span>{filtered.length} Peserta Disembunyikan (Klik Untuk Buka)</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const getInitialAdmin = () => {
    try {
      const saved = localStorage.getItem('piket_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  };

  const getTodayDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [activeAdmin, setActiveAdmin] = useState(getInitialAdmin);
  const [isLoggedIn, setIsLoggedIn] = useState(!!getInitialAdmin());
  const [loginForm, setLoginForm] = useState({ name: '', pin: '' });

  const [view, setView] = useState('absensi');
  const [masterTab, setMasterTab] = useState('admin');

  const [user, setUser] = useState(null);
  const [picketData, setPicketData] = useState({});
  const [masterList, setMasterList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [adminList, setAdminList] = useState([]);
  const [customLocations, setCustomLocations] = useState([]);
  const [removedDefaultLocations, setRemovedDefaultLocations] = useState([]);
  const [newTcName, setNewTcName] = useState('');
  const [editingLocationName, setEditingLocationName] = useState(null);
  const [editingLocationValue, setEditingLocationValue] = useState('');
  const [attendance, setAttendance] = useState({});
  const [settings, setSettings] = useState({ waGroupLink: DEFAULT_WA_LINK });
  const [forceUpdateInfo, setForceUpdateInfo] = useState(null);
  const [isApplyingForceUpdate, setIsApplyingForceUpdate] = useState(false);

  const [loadingPhase, setLoadingPhase] = useState('auth');
  const [downloadProgress, setDownloadProgress] = useState(0);

  const [activeLocation, setActiveLocation] = useState('Tc Jakarta');

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newShiftPref, setNewShiftPref] = useState('pagi');
  const [newGender, setNewGender] = useState('pria');
  const [newType, setNewType] = useState('baru');
  const [newEksOrigin, setNewEksOrigin] = useState('');
  const [newNik, setNewNik] = useState('');
  const [newRefrensi, setNewRefrensi] = useState('');
  const [newLocation, setNewLocation] = useState('Tc Jakarta');
  const [newTrainingStartDate, setNewTrainingStartDate] = useState(getTodayDateString());
  const [tempWaLink, setTempWaLink] = useState(DEFAULT_WA_LINK);

  const [addMode, setAddMode] = useState('single');
  const [bulkInput, setBulkInput] = useState('');

  const [modalState, setModalState] = useState(null);
  const [ppModal, setPpModal] = useState(null);
  const [publicSpeakingModal, setPublicSpeakingModal] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [confirmBranchInput, setConfirmBranchInput] = useState('');
  const [notification, setNotification] = useState(null);

  const [isLocationMenuOpen, setIsLocationMenuOpen] = useState(false);

  const [selectedDay, setSelectedDay] = useState('Senin');
  const [selectedShift, setSelectedShift] = useState('morning');

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [expandedAbsensiGroups, setExpandedAbsensiGroups] = useState({});
  const [expandedCompletedAbsensi, setExpandedCompletedAbsensi] = useState({});
  const [expandedMasterGroups, setExpandedMasterGroups] = useState({});

  const [absensiDate, setAbsensiDate] = useState(getTodayDateString());
  const [draftAttendance, setDraftAttendance] = useState({});
  const [absensiKeteranganModal, setAbsensiKeteranganModal] = useState(null);
  const [progressModal, setProgressModal] = useState(null);
  const [showProgressSummary, setShowProgressSummary] = useState(false);
  const [showProgressCopyOptions, setShowProgressCopyOptions] = useState(false);
  const [isAbsensiActionDropdownOpen, setIsAbsensiActionDropdownOpen] = useState(false);
  const [activeParticipantMenu, setActiveParticipantMenu] = useState(null);
  const [isFloatingScheduleOpen, setIsFloatingScheduleOpen] = useState(false);

  const handleTabChange = (nextView) => {
    setView(nextView);
    setIsAbsensiActionDropdownOpen(false);
    setActiveParticipantMenu(null);
    setIsFloatingScheduleOpen(false);
  };

  // Inisialisasi Firebase Anonymous Auth
  useEffect(() => {
    let isMounted = true;
    const initAnonymousAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.warn("Anonymous sign-in fallback:", err);
        if (isMounted) {
          setUser((prev) => prev || { uid: 'local_session_uid', isAnonymous: true });
        }
      }
    };
    initAnonymousAuth();

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!isMounted) return;
      if (currentUser) {
        setUser(currentUser);
      } else {
        setUser((prev) => prev || { uid: 'local_session_uid', isAnonymous: true });
      }
    });

    return () => {
      isMounted = false;
      unsubAuth();
    };
  }, []);

  // Simulasi indikator progres loading
  useEffect(() => {
    if (loadingPhase !== 'ready') {
      setDownloadProgress(0);
      const interval = setInterval(() => {
        setDownloadProgress((prev) => {
          if (prev >= 99) {
            clearInterval(interval);
            return 99;
          }
          return prev + Math.floor(Math.random() * 10) + 5;
        });
      }, 100);
      return () => clearInterval(interval);
    } else {
      setDownloadProgress(100);
    }
  }, [loadingPhase]);

  // Debounce pencarian
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  // Muat data riwayat saat tab 'riwayat' dibuka
  useEffect(() => {
    if (masterTab === 'riwayat' && historyList.length === 0) {
      const fetchHistory = async () => {
        setIsHistoryLoading(true);
        try {
          const masterCol = collection(db, 'artifacts', appId, 'public', 'data', 'master_list');
          const q = query(masterCol, where('status', 'in', ['lulus', 'resign', 'aktif']));
          const snap = await getDocs(q);
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setHistoryList(list);
        } catch (err) {
          console.error("Failed to load history:", err);
          setHistoryList(masterList);
        } finally {
          setIsHistoryLoading(false);
        }
      };
      fetchHistory();
    }
  }, [masterTab, historyList.length, masterList]);

  const masterLookupMap = useMemo(() => {
    const mapByKey = new Map();
    const mapByName = new Map();
    const combinedList = [...historyList, ...masterList];
    combinedList.forEach(item => {
      const key = `${item.name}|${item.location || 'Tc Jakarta'}`;
      mapByKey.set(key, item);
      mapByName.set(item.name, item);
    });
    return { mapByKey, mapByName };
  }, [masterList, historyList]);

  const findMaster = (keyIdentifier) => {
    if (!keyIdentifier) return null;
    const parsed = parseScheduleKey(keyIdentifier);
    if (parsed.isLegacy) return masterLookupMap.mapByName.get(parsed.name) || null;
    return masterLookupMap.mapByKey.get(`${parsed.name}|${parsed.location}`) || null;
  };

  const availableLocations = useMemo(() => {
    const combinedList = [...masterList, ...historyList];
    const defaultLocs = ['Tc Jakarta', 'Tc Panimbang', 'Tc Cirebon', 'Tc Semarang', 'Tc Bali']
      .filter(loc => !removedDefaultLocations.includes(loc));
    return [...new Set([
      ...defaultLocs,
      ...customLocations,
      ...combinedList.map(m => m.location).filter(Boolean)
    ])].sort();
  }, [masterList, historyList, customLocations, removedDefaultLocations]);

  const attendanceSummary = useMemo(() => {
    const summary = {};
    Object.values(attendance).forEach(record => {
      if (!record.name) return;
      if (!summary[record.name]) {
        summary[record.name] = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
      }
      if (record.status === 'hadir') summary[record.name].hadir++;
      else if (record.status === 'izin') summary[record.name].izin++;
      else if (record.status === 'sakit') summary[record.name].sakit++;
      else if (record.status === 'alpa') summary[record.name].alpa++;
    });
    return summary;
  }, [attendance]);

  const todayDate = getTodayDateString();
  const isMatchingLocation = (loc) => activeLocation === 'Semua Lokasi' || (loc || 'Tc Jakarta') === activeLocation;

  const triggerForceReload = async () => {
    setIsApplyingForceUpdate(true);
    try {
      if ('caches' in window && typeof caches.keys === 'function') {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
      }
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
    } catch (err) {
      console.warn('Cache cleanup error during force update:', err);
    } finally {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('v', forceUpdateInfo?.minVersion || APP_VERSION);
      nextUrl.searchParams.set('t', String(Date.now()));
      window.location.replace(nextUrl.toString());
    }
  };

  const handleBroadcastForceUpdate = async () => {
    askConfirm(
      'Paksa Perbarui Semua Perangkat',
      `Kirim perintah pembaruan paksa ke semua perangkat yang membuka aplikasi dengan versi lebih lama dari ${APP_VERSION}?`,
      async () => {
        try {
          await setDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'app_version'),
            {
              minVersion: APP_VERSION,
              forceUpdate: true,
              message: 'Versi terbaru aplikasi telah dirilis oleh admin. Perangkat akan diperbarui.',
              updatedBy: activeAdmin?.name || 'Admin',
              updatedAt: new Date().toISOString()
            },
            { merge: true }
          );
          showNotification(`Perintah pembaruan versi ${APP_VERSION} dikirim ke semua perangkat`);
        } catch (err) {
          showNotification('Gagal mengirim perintah pembaruan', 'error');
        }
      },
      true
    );
  };

  // Sinkronisasi daftar admin, lokasi, versi aplikasi, dan pengaturan umum
  useEffect(() => {
    if (!user) return;
    const adminCol = collection(db, 'artifacts', appId, 'public', 'data', 'admins');
    const locationsDoc = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'locations');
    const settingsDoc = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'general');
    const versionDoc = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'app_version');

    const unsubAdmins = onSnapshot(adminCol, (snap) => {
      const admins = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAdminList(admins);
    }, (err) => {
      console.warn("Admins sync error:", err);
    });

    const unsubLocations = onSnapshot(locationsDoc, (docSnap) => {
      if (docSnap.exists()) {
        const locData = docSnap.data();
        setCustomLocations(Array.isArray(locData.list) ? locData.list : []);
        setRemovedDefaultLocations(Array.isArray(locData.removedDefaults) ? locData.removedDefaults : []);
      }
    }, (err) => {
      console.warn("Locations sync error:", err);
    });

    const unsubVersion = onSnapshot(versionDoc, (docSnap) => {
      if (!docSnap.exists()) return;
      const vData = docSnap.data();
      const latestVersion = String(vData.minVersion || '').trim();
      const shouldForce = vData.forceUpdate !== false;
      if (shouldForce && latestVersion && latestVersion !== APP_VERSION) {
        setForceUpdateInfo({
          minVersion: latestVersion,
          message: vData.message || 'Tersedia pembaruan aplikasi wajib dari admin.',
          updatedAt: vData.updatedAt || ''
        });
      } else {
        setForceUpdateInfo(null);
      }
    }, () => {});

    const unsubSettings = onSnapshot(settingsDoc, (docSnap) => {
      let currentSettings = { waGroupLink: DEFAULT_WA_LINK };
      if (docSnap.exists()) {
        const data = docSnap.data();
        currentSettings = {
          waGroupLink: data.waGroupLink || DEFAULT_WA_LINK
        };
      }
      setSettings(currentSettings);
      setTempWaLink(currentSettings.waGroupLink);
    }, () => {});

    return () => { unsubAdmins(); unsubLocations(); unsubSettings(); unsubVersion(); };
  }, [user]);

  // Sinkronisasi data peserta aktif, jadwal piket, dan absensi
  useEffect(() => {
    if (!user || !isLoggedIn) return;

    let unsubAttendance, unsubMaster, unsubPicket;

    const attendanceCol = collection(db, 'artifacts', appId, 'public', 'data', 'attendance');
    const masterCol = collection(db, 'artifacts', appId, 'public', 'data', 'master_list');
    const schedulesCol = collection(db, 'artifacts', appId, 'public', 'data', 'schedules');

    let isMasterLoaded = false, isSchedLoaded = false;

    const checkCoreLoaded = () => {
      if (isMasterLoaded && isSchedLoaded) {
        setLoadingPhase('ready');
      }
    };

    setLoadingPhase('master');

    const activeQuery = query(masterCol, where('status', '==', 'aktif'));
    unsubMaster = onSnapshot(activeQuery, (mSnap) => {
      const list = mSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMasterList(list);
      if (!isMasterLoaded) { isMasterLoaded = true; setLoadingPhase('schedules'); checkCoreLoaded(); }
    }, (err) => {
      console.error("Master List sync error:", err);
      if (!isMasterLoaded) { isMasterLoaded = true; checkCoreLoaded(); }
    });

    unsubPicket = onSnapshot(schedulesCol, (sSnap) => {
      const sData = {}; sSnap.docs.forEach(d => { sData[d.id] = d.data(); });
      setPicketData(sData);
      if (!isSchedLoaded) { isSchedLoaded = true; checkCoreLoaded(); }
    }, (err) => {
      console.error("Schedules sync error:", err);
      if (!isSchedLoaded) { isSchedLoaded = true; checkCoreLoaded(); }
    });

    unsubAttendance = onSnapshot(attendanceCol, (snap) => {
      const data = {}; snap.docs.forEach(d => { data[d.id] = d.data(); });
      setAttendance(data);
    }, (err) => {
      console.error("Attendance sync error:", err);
    });

    return () => {
      if (unsubAttendance) unsubAttendance();
      if (unsubMaster) unsubMaster();
      if (unsubPicket) unsubPicket();
    };
  }, [user, isLoggedIn]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const assignedMorningSet = new Set();
  const assignedAfternoonSet = new Set();
  const assignedSet = new Set();

  ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].forEach(day => {
    const d = picketData[day];
    if (!d) return;
    const processKeys = (arr, setRef) => {
      arr.forEach(k => {
        const m = findMaster(k);
        if (m) { assignedSet.add(m.id); setRef.add(m.id); }
      });
    };
    if (d.morning) processKeys(d.morning, assignedMorningSet);
    if (d.afternoon) processKeys(d.afternoon, assignedAfternoonSet);
  });

  const getEffectiveShift = (m) => {
    if (assignedMorningSet.has(m.id)) return 'pagi';
    if (assignedAfternoonSet.has(m.id)) return 'sore';
    return m.shiftPref || 'pagi';
  };

  const getHistoryDate = (m) => {
    if (m.status === 'lulus' || m.status === 'resign') return m.statusDate ? new Date(m.statusDate).getTime() : 0;
    if (m.trainingStartDate) return new Date(m.trainingStartDate).getTime();
    const idTimestamp = parseInt(m.id.split('-')[0]);
    return isNaN(idTimestamp) ? 0 : idTimestamp;
  };

  const targetMasterSource = masterTab === 'riwayat' ? historyList : masterList;

  const filteredMaster = targetMasterSource.filter(m => {
    const matchLocation = masterTab === 'admin' ? true : isMatchingLocation(m.location);
    let matchTab = false;

    if (masterTab === 'aktif') matchTab = m.status === 'aktif';
    else if (masterTab === 'riwayat') matchTab = true;
    else if (masterTab === 'admin') matchTab = false;

    const matchSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTab && matchSearch && matchLocation;
  }).sort((a, b) => {
    if (masterTab === 'riwayat') return getHistoryDate(b) - getHistoryDate(a);

    const aW = a.gender === 'wanita'; const bW = b.gender === 'wanita';
    if (aW && !bW) return -1; if (!aW && bW) return 1;
    return a.name.localeCompare(b.name);
  });

  const unassignedUsersList = masterList.filter(m =>
    m.status === 'aktif' && isMatchingLocation(m.location) && !assignedSet.has(m.id)
  );
  const unassignedMorningUsers = unassignedUsersList.filter(m => m.shiftPref === 'pagi' || !m.shiftPref);
  const unassignedAfternoonUsers = unassignedUsersList.filter(m => m.shiftPref === 'sore');
  const unassignedCount = unassignedUsersList.length;

  const askConfirm = (title, message, actionFn, isDestructive = false, requirePin = false, requireBranchInput = false) => {
    setConfirmPinInput('');
    setConfirmBranchInput('');
    setConfirmDialog({ title, message, onConfirm: actionFn, isDestructive, requirePin, requireBranchInput });
  };

  const handleAutoAssign = (targetShift) => {
    const isMorning = targetShift === 'morning';
    const unassignedUsers = isMorning ? unassignedMorningUsers : unassignedAfternoonUsers;
    const shiftName = isMorning ? 'Shift 1 (Pagi)' : 'Shift 2 (Sore)';

    if (unassignedUsers.length === 0) return showNotification(`Tidak ada Cater ${shiftName} tersisa di ${activeLocation}`, "error");

    askConfirm(`Bagi Rata ${shiftName}`, `Bagi rata ${unassignedUsers.length} Cater ke jadwal ${shiftName} di ${activeLocation}?`, async () => {
      const shuffled = [...unassignedUsers].sort(() => 0.5 - Math.random());
      const currentLoad = [];
      ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].forEach(day => {
        const dData = picketData[day] || {};
        const usersInShift = (dData[targetShift] || []).filter(k => isMatchingLocation(findMaster(k)?.location));
        currentLoad.push({ day, count: usersInShift.length });
      });

      const updates = {}; ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].forEach(day => { updates[day] = []; });
      shuffled.forEach(userItem => {
        currentLoad.sort((a, b) => a.count - b.count);
        const targetSlot = currentLoad[0];
        updates[targetSlot.day].push(getScheduleKey(userItem));
        targetSlot.count++;
      });

      try {
        const promises = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(async (day) => {
          if (updates[day].length > 0) {
            const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
            await setDoc(ref, { [targetShift]: arrayUnion(...updates[day]) }, { merge: true });
          }
        });
        await Promise.all(promises);
        showNotification(`Berhasil menyebar jadwal untuk ${activeLocation}!`);
        setView('master');
      } catch (err) { showNotification("Gagal membagi jadwal", "error"); }
    });
  };

  const handleClearSchedule = () => {
    askConfirm("Peringatan Keras!", `Apakah Anda yakin ingin MENGOSONGKAN jadwal piket KHUSUS untuk ${activeLocation}?`, async () => {
      try {
        const promises = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(async (day) => {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
          const dData = picketData[day] || {};
          const morningToRemove = (dData.morning || []).filter(k => isMatchingLocation(findMaster(k)?.location));
          const afternoonToRemove = (dData.afternoon || []).filter(k => isMatchingLocation(findMaster(k)?.location));

          if (morningToRemove.length > 0 || afternoonToRemove.length > 0) {
            const updates = {};
            if (morningToRemove.length > 0) updates.morning = arrayRemove(...morningToRemove);
            if (afternoonToRemove.length > 0) updates.afternoon = arrayRemove(...afternoonToRemove);
            await updateDoc(ref, updates);
          }
        });
        await Promise.all(promises);
        showNotification(`Jadwal di ${activeLocation} berhasil dikosongkan!`);
        setView('master');
      } catch (err) { showNotification("Gagal mengosongkan jadwal", "error"); }
    }, true, true);
  };

  const handleDeleteAllMaster = () => {
    const toDelete = masterList.filter(m => isMatchingLocation(m.location));
    if (toDelete.length === 0) return showNotification(`Tidak ada Cater untuk dihapus`, "error");

    askConfirm(`Hapus Semua Cater di ${activeLocation}?`, `PERINGATAN KERAS! Tindakan ini akan menghapus SELURUH data Cater secara permanen.`, async () => {
      try {
        const masterPromises = toDelete.map(m => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', m.id)));
        const schedulePromises = DAYS_OF_WEEK.map(async (day) => {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
          const dData = picketData[day] || {};
          const mRemove = (dData.morning || []).filter(k => { const m = findMaster(k); return m && toDelete.some(td => td.id === m.id); });
          const aRemove = (dData.afternoon || []).filter(k => { const m = findMaster(k); return m && toDelete.some(td => td.id === m.id); });
          const updates = {};
          if (mRemove.length > 0) updates.morning = arrayRemove(...mRemove);
          if (aRemove.length > 0) updates.afternoon = arrayRemove(...aRemove);
          if (Object.keys(updates).length > 0) await updateDoc(ref, updates);
        });
        await Promise.all([...masterPromises, ...schedulePromises]);
        showNotification(`Semua Cater di ${activeLocation} berhasil dihapus!`);
        setSearchInput(''); setSearchQuery('');
      } catch (err) { showNotification("Gagal menghapus semua Cater", "error"); }
    }, true, true);
  };

  const handleDeleteBulkStatus = (membersToDelete, groupLabel) => {
    if (membersToDelete.length === 0) return;
    askConfirm(`Hapus Semua ${groupLabel}?`, `PERINGATAN KERAS! Anda akan menghapus SEMUA data di kelompok "${groupLabel}" secara permanen.`, async () => {
      try {
        const masterPromises = membersToDelete.map(m => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', m.id)));
        const schedulePromises = DAYS_OF_WEEK.map(async (day) => {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
          const dData = picketData[day] || {};
          const mRemove = (dData.morning || []).filter(k => { const m = findMaster(k); return m && membersToDelete.some(td => td.id === m.id); });
          const aRemove = (dData.afternoon || []).filter(k => { const m = findMaster(k); return m && membersToDelete.some(td => td.id === m.id); });
          const updates = {};
          if (mRemove.length > 0) updates.morning = arrayRemove(...mRemove);
          if (aRemove.length > 0) updates.afternoon = arrayRemove(...aRemove);
          if (Object.keys(updates).length > 0) await updateDoc(ref, updates);
        });
        await Promise.all([...masterPromises, ...schedulePromises]);
        showNotification(`Data ${groupLabel} berhasil dikosongkan!`);
        setHistoryList(prev => prev.filter(item => !membersToDelete.some(del => del.id === item.id)));
      } catch (err) { showNotification(`Gagal menghapus data`, "error"); }
    }, true, true);
  };

  const moveShift = (day, currentShift, keyIdentifier, displayName) => {
    if (day === 'Minggu') return;
    const targetShift = currentShift === 'morning' ? 'afternoon' : 'morning';
    const shiftNameID = targetShift === 'morning' ? 'Pagi (Shift 1)' : 'Sore (Shift 2)';
    askConfirm("Pindah Shift", `Pindahkan Cater ${displayName} ke shift ${shiftNameID} di hari ${day}?`, async () => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
      await updateDoc(ref, {
        [currentShift]: arrayRemove(keyIdentifier),
        [targetShift]: arrayUnion(keyIdentifier)
      });
      showNotification(`${displayName} dipindah ke shift ${shiftNameID}`);
    });
  };

  const removeFromSchedule = (day, shift, keyIdentifier, displayName) => {
    if (day === 'Minggu') return;
    askConfirm("Keluarkan dari Jadwal", `Apakah Anda yakin ingin mengeluarkan ${displayName} dari jadwal hari ${day}?`, async () => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
      await updateDoc(ref, { [shift]: arrayRemove(keyIdentifier) });
      showNotification(`${displayName} dihapus dari jadwal`);
    }, true);
  };

  const handleCopySchedule = () => {
    const now = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    let text = `---Jadwal Piket ${activeLocation.toUpperCase()}---\n${days[now.getDay()]}.${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}\n\n`;

    const locationsToProcess = activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation];
    const combinedList = [...masterList, ...historyList];

    locationsToProcess.forEach(loc => {
      if (activeLocation === 'Semua Lokasi') text += `\n=== ${loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc.toUpperCase()} ===\n`;

      DAYS_OF_WEEK.forEach(day => {
        text += `*${day}*\n`;
        let morning = [], afternoon = [];

        if (day === 'Minggu') {
          const activeMembers = combinedList.filter(m => m.status === 'aktif' && (m.location || 'Tc Jakarta') === loc).sort((a, b) => {
            const aW = a.gender === 'wanita'; const bW = b.gender === 'wanita';
            if (aW && !bW) return -1; if (!aW && bW) return 1; return a.name.localeCompare(b.name);
          });
          morning = activeMembers.filter(m => m.shiftPref === 'pagi' || !m.shiftPref).map(m => m.name);
          afternoon = activeMembers.filter(m => m.shiftPref === 'sore').map(m => m.name);
          const allSundayNames = [...morning, ...afternoon];

          if (allSundayNames.length === 0) text += `- (Kosong)\n\n`;
          else {
            text += `Piket Bersama\n`;
            allSundayNames.forEach(k => { text += `${parseScheduleKey(k).name}\n`; });
            text += `\n`;
          }
        } else {
          morning = (picketData[day]?.morning || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);
          afternoon = (picketData[day]?.afternoon || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);

          if (morning.length === 0 && afternoon.length === 0) text += `- (Kosong)\n\n`;
          else {
            if (morning.length > 0) { text += `Pagi\n`; morning.forEach(k => { text += `- ${parseScheduleKey(k).name}\n`; }); }
            if (afternoon.length > 0) { text += `Sore\n`; afternoon.forEach(k => { text += `- ${parseScheduleKey(k).name}\n`; }); }
            text += `\n`;
          }
        }
      });
    });

    const textArea = document.createElement("textarea"); textArea.value = text; document.body.appendChild(textArea);
    textArea.select();
    try { document.execCommand('copy'); showNotification(`Jadwal ${activeLocation} disalin ke clipboard!`); }
    catch (err) { showNotification("Gagal menyalin jadwal", "error"); }
    document.body.removeChild(textArea);
  };

  const handleCopyDayReport = (day, reportLoc) => {
    const locationToUse = reportLoc || activeLocation;
    const isLocMatch = (loc) => locationToUse === 'Semua Lokasi' ? true : (loc || 'Tc Jakarta') === locationToUse;
    let morningNames = [], afternoonNames = [];
    const combinedList = [...masterList, ...historyList];

    if (day === 'Minggu') {
      const activeMembers = combinedList.filter(m => m.status === 'aktif' && isLocMatch(m.location)).sort((a, b) => {
        const aW = a.gender === 'wanita'; const bW = b.gender === 'wanita';
        if (aW && !bW) return -1; if (!aW && bW) return 1; return a.name.localeCompare(b.name);
      });
      morningNames = activeMembers.filter(m => m.shiftPref === 'pagi' || !m.shiftPref).map(m => getScheduleKey(m));
      afternoonNames = activeMembers.filter(m => m.shiftPref === 'sore').map(m => getScheduleKey(m));
    } else {
      morningNames = (picketData[day]?.morning || []).filter(k => isLocMatch(findMaster(k)?.location));
      afternoonNames = (picketData[day]?.afternoon || []).filter(k => isLocMatch(findMaster(k)?.location));
    }

    let text = '';
    if (day === 'Minggu') {
      const allNames = [...morningNames, ...afternoonNames];
      if (allNames.length > 0) {
        text += `*Jadwal Piket Bersama*\n`;
        allNames.forEach((k) => { text += `${parseScheduleKey(k).name}\n`; });
      }
    } else {
      if (morningNames.length > 0) {
        text += `*Jadwal Piket*\n*Shift 1 (Pagi)*\n`;
        morningNames.forEach((k, idx) => { text += `${idx + 1}. ${parseScheduleKey(k).name}\n`; });
      }
      if (afternoonNames.length > 0) {
        if (text !== '') text += `\n`;
        text += `*Jadwal Piket*\n*Shift 2 (Sore)*\n`;
        afternoonNames.forEach((k, idx) => { text += `${idx + 1}. ${parseScheduleKey(k).name}\n`; });
      }
    }
    if (text === '') text = `Belum ada jadwal piket untuk hari ${day}`;

    const textArea = document.createElement("textarea"); textArea.value = text; document.body.appendChild(textArea);
    textArea.select();
    try { document.execCommand('copy'); showNotification(`Jadwal hari ${day} disalin!`); }
    catch (err) { showNotification("Gagal menyalin jadwal", "error"); }
    document.body.removeChild(textArea);
  };

  const handleCopyShiftMembers = (shiftLabel, members, loc) => {
    const pria = members.filter(m => m.gender === 'pria' || !m.gender).length;
    const wanita = members.filter(m => m.gender === 'wanita').length;
    let text = `--- ${shiftLabel.toUpperCase()} | ${loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc.toUpperCase()} ---\n`;
    text += `Total: ${members.length} Cater (Pria: ${pria}, Wanita: ${wanita})\n\n`;
    members.forEach((m, idx) => { text += `${idx + 1}. ${m.name}\n`; });

    const textArea = document.createElement("textarea"); textArea.value = text; document.body.appendChild(textArea);
    textArea.select();
    try { document.execCommand('copy'); showNotification(`Data ${shiftLabel} disalin!`); }
    catch (err) { showNotification("Gagal menyalin data", "error"); }
    document.body.removeChild(textArea);
  };

  const handleCopyHistoryGroup = (members, title, type) => {
    if (members.length === 0) return;
    const pria = members.filter(m => m.gender === 'pria' || !m.gender).length;
    const wanita = members.filter(m => m.gender === 'wanita').length;
    let text = `*${title} ${members.length}*\n- Wanita ${wanita}p\n- Pria ${pria}p\n\n`;

    const grouped = {};
    members.forEach(m => {
      let ts = (type === 'baru' || type === 'eks') ? (m.trainingStartDate ? new Date(m.trainingStartDate).getTime() : parseInt(m.id.split('-')[0])) : (m.statusDate ? new Date(m.statusDate).getTime() : 0);
      let dKey = 'Belum Diketahui';
      if (ts && !isNaN(ts)) {
        const d = new Date(ts);
        dKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      if (!grouped[dKey]) grouped[dKey] = [];
      grouped[dKey].push(m);
    });

    const sortedDates = Object.keys(grouped).sort((a, b) => {
      if (a === 'Belum Diketahui') return 1; if (b === 'Belum Diketahui') return -1;
      return new Date(a) - new Date(b);
    });

    const formatHeaderDate = (dStr) => {
      if (dStr === 'Belum Diketahui') return 'Tanggal Tidak Diketahui';
      const d = new Date(dStr);
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
    };

    sortedDates.forEach((dateKey, index) => {
      if (index > 0) text += `\n`;
      text += `*${formatHeaderDate(dateKey)}*\n`;
      grouped[dateKey].forEach(m => { text += `- ${m.name}\n`; });
    });

    const textArea = document.createElement("textarea"); textArea.value = text; document.body.appendChild(textArea);
    textArea.select();
    try { document.execCommand('copy'); showNotification(`Data ${title} disalin!`); }
    catch (err) { showNotification("Gagal menyalin data", "error"); }
    document.body.removeChild(textArea);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const enteredName = (loginForm.name || '').trim().toLowerCase();
    const enteredPin = String(loginForm.pin || '').trim();
    let adminData = null;

    if (enteredName === 'endayshebocah' && enteredPin === '197385') {
      adminData = { name: 'SuperAdmin', role: 'owner' };
    } else {
      const foundAdmin = adminList.find(
        a => String(a.name || '').trim().toLowerCase() === enteredName && String(a.pin || '').trim() === enteredPin
      );
      if (foundAdmin) adminData = { ...foundAdmin, role: 'admin' };
    }

    if (adminData) {
      setIsLoggedIn(true);
      setActiveAdmin(adminData);
      localStorage.setItem('piket_admin_session', JSON.stringify(adminData));
      setView('absensi');
      setMasterTab('admin');
      showNotification(`Selamat datang, ${adminData.name}!`);
    } else {
      showNotification("Nama atau PIN salah!", "error");
    }
  };

  const handleLogout = () => {
    askConfirm("Konfirmasi Keluar", "Apakah Anda yakin ingin keluar dari sesi admin ini?", () => {
      setIsLoggedIn(false); setActiveAdmin(null); setLoginForm({ name: '', pin: '' });
      localStorage.removeItem('piket_admin_session');
      showNotification("Berhasil logout");
    });
  };

  const openWhatsApp = (name, phone, customMessage = null) => {
    if (!phone) return showNotification("Nomor WA belum ada", "error");
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    const message = customMessage || `Halo ${name}, jangan lupa jadwal piketnya ya!`;
    window.open(`https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const syncRemoval = async (oldName, oldLocation) => {
    const oldKey = `${oldName}|${oldLocation || 'Tc Jakarta'}`;
    const promises = DAYS_OF_WEEK.map(async (day) => {
      const dData = picketData[day]; if (!dData) return;
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', day);
      const upd = {}; let changed = false;
      const toRemoveM = [];
      if (dData.morning?.includes(oldKey)) toRemoveM.push(oldKey);
      if (dData.morning?.includes(oldName)) toRemoveM.push(oldName);
      if (toRemoveM.length > 0) { upd.morning = arrayRemove(...toRemoveM); changed = true; }

      const toRemoveA = [];
      if (dData.afternoon?.includes(oldKey)) toRemoveA.push(oldKey);
      if (dData.afternoon?.includes(oldName)) toRemoveA.push(oldName);
      if (toRemoveA.length > 0) { upd.afternoon = arrayRemove(...toRemoveA); changed = true; }
      if (changed) await updateDoc(ref, upd);
    });
    await Promise.all(promises);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'general'), { waGroupLink: tempWaLink.trim() }, { merge: true });
      showNotification("Pengaturan berhasil disimpan");
    } catch (err) { showNotification("Gagal menyimpan pengaturan", "error"); }
  };

  const formatTcLocationName = (raw) => {
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    if (!cleaned) return '';
    return cleaned
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const handleAddLocationTc = async (e) => {
    e.preventDefault();
    const formattedLoc = formatTcLocationName(newTcName);
    if (!formattedLoc) return showNotification("Nama lokasi TC wajib diisi", "error");

    const exists = availableLocations.some(loc => loc.toLowerCase() === formattedLoc.toLowerCase());
    if (exists) return showNotification(`Lokasi "${formattedLoc}" sudah terdaftar!`, "error");

    try {
      const updatedCustom = [...new Set([...customLocations, formattedLoc])].sort();
      const updatedRemoved = removedDefaultLocations.filter(loc => loc.toLowerCase() !== formattedLoc.toLowerCase());
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'locations'), {
        list: updatedCustom,
        removedDefaults: updatedRemoved,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setCustomLocations(updatedCustom);
      setRemovedDefaultLocations(updatedRemoved);
      setNewTcName('');
      showNotification(`Lokasi TC "${formattedLoc}" berhasil ditambahkan`);
    } catch (err) {
      showNotification("Gagal menambah lokasi TC", "error");
    }
  };

  const startEditLocation = (loc) => {
    setEditingLocationName(loc);
    setEditingLocationValue(loc);
  };

  const cancelEditLocation = () => {
    setEditingLocationName(null);
    setEditingLocationValue('');
  };

  const handleSaveEditLocation = async (oldLoc) => {
    const formattedNewLoc = formatTcLocationName(editingLocationValue);
    if (!formattedNewLoc) return showNotification("Nama lokasi TC wajib diisi", "error");
    if (formattedNewLoc === oldLoc) {
      cancelEditLocation();
      return;
    }

    const duplicate = availableLocations.some(
      loc => loc.toLowerCase() === formattedNewLoc.toLowerCase() && loc !== oldLoc
    );
    if (duplicate) {
      return showNotification(`Lokasi "${formattedNewLoc}" sudah ada!`, "error");
    }

    try {
      const defaultLocs = ['Tc Jakarta', 'Tc Panimbang', 'Tc Cirebon', 'Tc Semarang', 'Tc Bali'];
      const isDefault = defaultLocs.includes(oldLoc);

      const updatedCustom = isDefault
        ? [...new Set([...customLocations, formattedNewLoc])].sort()
        : [...new Set([
            ...customLocations.filter(loc => loc !== oldLoc),
            formattedNewLoc
          ])].sort();

      const updatedRemoved = isDefault
        ? [...new Set([...removedDefaultLocations, oldLoc])]
        : removedDefaultLocations.filter(loc => loc.toLowerCase() !== formattedNewLoc.toLowerCase());

      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'locations'), {
        list: updatedCustom,
        removedDefaults: updatedRemoved,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      const affectedItems = [...masterList, ...historyList].filter(
        m => (m.location || 'Tc Jakarta') === oldLoc
      );
      if (affectedItems.length > 0) {
        const batch = writeBatch(db);
        affectedItems.forEach(item => {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'master_list', item.id);
          batch.update(ref, { location: formattedNewLoc });
        });
        await batch.commit();

        setMasterList(prev => prev.map(m => (m.location || 'Tc Jakarta') === oldLoc ? { ...m, location: formattedNewLoc } : m));
        setHistoryList(prev => prev.map(m => (m.location || 'Tc Jakarta') === oldLoc ? { ...m, location: formattedNewLoc } : m));
      }

      setCustomLocations(updatedCustom);
      setRemovedDefaultLocations(updatedRemoved);
      if (activeLocation === oldLoc) {
        setActiveLocation(formattedNewLoc);
      }
      if (newLocation === oldLoc) {
        setNewLocation(formattedNewLoc);
      }
      cancelEditLocation();
      showNotification(`Lokasi "${oldLoc}" diubah menjadi "${formattedNewLoc}"`);
    } catch (err) {
      showNotification("Gagal mengedit lokasi TC", "error");
    }
  };

  const handleRemoveCustomLocation = (locToRemove) => {
    askConfirm(
      "Hapus Lokasi TC",
      `Hapus lokasi "${locToRemove}" dari daftar lokasi TC?`,
      async () => {
        try {
          const defaultLocs = ['Tc Jakarta', 'Tc Panimbang', 'Tc Cirebon', 'Tc Semarang', 'Tc Bali'];
          const isDefault = defaultLocs.includes(locToRemove);
          const updatedCustom = customLocations.filter(loc => loc !== locToRemove);
          const updatedRemoved = isDefault
            ? [...new Set([...removedDefaultLocations, locToRemove])]
            : removedDefaultLocations;

          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'locations'), {
            list: updatedCustom,
            removedDefaults: updatedRemoved,
            updatedAt: new Date().toISOString()
          }, { merge: true });

          setCustomLocations(updatedCustom);
          setRemovedDefaultLocations(updatedRemoved);
          if (editingLocationName === locToRemove) {
            cancelEditLocation();
          }
          if (activeLocation === locToRemove) {
            setActiveLocation('Tc Jakarta');
          }
          if (newLocation === locToRemove) {
            setNewLocation('Tc Jakarta');
          }
          showNotification(`Lokasi "${locToRemove}" dihapus`);
        } catch (err) {
          showNotification("Gagal menghapus lokasi TC", "error");
        }
      },
      true
    );
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    const tName = newName.trim();
    if (!tName || !newPin) return showNotification("Nama & PIN wajib diisi", "error");
    if (adminList.some(a => a.name.toLowerCase() === tName.toLowerCase())) return showNotification("Nama admin ini sudah terdaftar!", "error");

    try {
      const id = Date.now().toString();
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'admins', id), {
        name: tName, pin: newPin.trim(), phone: newPhone.trim(), createdAt: new Date().toISOString()
      });
      setNewName(''); setNewPhone(''); setNewPin('');
      showNotification("Admin baru berhasil ditambahkan");
    } catch (err) { showNotification("Gagal tambah admin", "error"); }
  };

  const toggleAttendance = async (day, shift, keyIdentifier) => {
    const parsed = parseScheduleKey(keyIdentifier);
    const docId = `${day}_${shift}_${keyIdentifier.replace(/\s+/g, '_')}`;
    const legacyDocId = `${day}_${shift}_${parsed.name.replace(/\s+/g, '_')}`;

    const ref = doc(db, 'artifacts', appId, 'public', 'data', 'attendance', docId);
    const refLegacy = doc(db, 'artifacts', appId, 'public', 'data', 'attendance', legacyDocId);

    if (attendance[docId]?.date === todayDate) { await deleteDoc(ref); showNotification("Absensi dibatalkan"); }
    else if (attendance[legacyDocId]?.date === todayDate) { await deleteDoc(refLegacy); showNotification("Absensi dibatalkan"); }
    else { await setDoc(ref, { name: parsed.name, key: keyIdentifier, day, shift, date: todayDate, timestamp: Date.now() }); showNotification("Absensi tercatat"); }
  };

  const getScheduleTextForUser = (userId) => {
    let schedules = [];
    DAYS_OF_WEEK.forEach(day => {
      const dData = picketData[day]; if (!dData) return;
      if (dData.morning?.some(k => findMaster(k)?.id === userId)) schedules.push(`${day} Pagi`);
      if (dData.afternoon?.some(k => findMaster(k)?.id === userId)) schedules.push(`${day} Sore`);
    });
    return schedules.length > 0 ? schedules.join(', ') : 'Belum ada jadwal piket';
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    try {
      const combinedList = [...masterList, ...historyList];
      if (modalState.type === 'master_edit') {
        const { id, oldName, oldLocation } = modalState;
        const tName = newName.trim();
        if (!tName) return showNotification("Nama kosong", "error");
        const oldPersonData = combinedList.find(x => x.id === id);
        const oldShiftPref = oldPersonData ? (oldPersonData.shiftPref || 'pagi') : 'pagi';
        const shiftChanged = oldShiftPref !== newShiftPref;

        const updatePayload = {
          name: tName, phone: newPhone.trim(), shiftPref: newShiftPref, gender: newGender, tipe: newType, eksOrigin: newType === 'eks' ? newEksOrigin.trim() : '', nik: newNik.trim(), refrensi: newRefrensi.trim(), location: newLocation, trainingStartDate: newTrainingStartDate
        };

        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', id), updatePayload);

        if (tName !== oldName || newLocation !== (oldLocation || 'Tc Jakarta') || shiftChanged) await syncRemoval(oldName, oldLocation);
        showNotification(shiftChanged ? "Data diperbarui. Cater dihapus dari jadwal aktif karena perubahan shift." : "Data diperbarui");
        closeModal();
      }
      else if (modalState.type === 'direct_assign') {
        await syncRemoval(modalState.person.name, modalState.person.location);
        const ref = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', selectedDay);
        await setDoc(ref, { [selectedShift]: arrayUnion(getScheduleKey(modalState.person)) }, { merge: true });
        showNotification("Berhasil memindahkan jadwal"); setView('master'); closeModal();
      }
      else if (modalState.type === 'add_master') {
        const memorizationTrainingMessage = `*Hapalkan Nama Nama Titik Syaraf dalam 2 hari Harus sudah hapal* 

*PERATAAN*
1.ginjal
2.kantong kemih
3.kepala/otak besar
4.otot Kecil
5.leher
6.Sinus/Hidung 

7.mata 
- Pelipis bagian dalam 
- Pelipis Bagian luar 
8.
- Pelipis bagian dalam 
- Pelipis Bagian luar

9.telinga 
- Pelipis bagian dalam 
- Pelipis Bagian luar

10.Telinga 
- Pelipis bagian dalam 
- Pelipis Bagian luar

11.otot trapesius
12.paru2
13.kelenjar gondok/tyroid
14.bahu
15.lambung
16.jantung(kiri),liver(kanan)
17.usus besar
18.usus kecil
19.kelenjar reproduksi 

*PERATAAN*

20.P2K punggung,pinggang,pinggul
21.syaraf kelamin
22.prostat(pria),rahim(wanita)
23.tulang ekor
24.tulang blikat
25.penghilang sakit perut/dubur atau wasir
26.testis(pria),indung telur(wanita)
27.lutut
28.pundak
29.Tenggorokan Dan keseimbangan
30.amandel
31.gusi
32.dada
33.sekat rongga dada
34.anti bodi
35.kelenjar getah bening Bagian dalam
36.kelenjar getah bening Bagian luar
37.sendi pinggul`;

        if (addMode === 'single') {
          const tName = newName.trim(); const tPhone = newPhone.trim();
          if (!tName) return showNotification("Nama kosong", "error");

          const duplicateUser = combinedList.find(x => x.name.toLowerCase() === tName.toLowerCase() && (x.location || 'Tc Jakarta') === (newLocation || 'Tc Jakarta'));
          if (duplicateUser) {
            setModalState({ type: 'duplicate_alert', previousState: { ...modalState }, data: { name: duplicateUser.name, location: duplicateUser.location || 'Tc Jakarta', status: duplicateUser.status, schedule: getScheduleTextForUser(duplicateUser.id) } });
            return;
          }

          const id = Date.now().toString();
          const newObj = {
            id, name: tName, phone: tPhone, status: 'aktif', shiftPref: newShiftPref, gender: newGender, tipe: newType, eksOrigin: newType === 'eks' ? newEksOrigin.trim() : '', nik: newNik.trim(), refrensi: newRefrensi.trim(), location: newLocation, trainingStartDate: newTrainingStartDate
          };
          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', id), newObj);

          showNotification(`Cater berhasil ditambahkan ke ${newLocation}`); closeModal();
          if (tPhone && settings.waGroupLink) {
            setTimeout(() => {
              askConfirm("Kirim Undangan & Materi WA?", `Cater berhasil ditambahkan. Ingin mengirim pesan WA ke ${tName} berisi tautan grup Piket beserta materi hafalan titik syaraf?`, () => {
                openWhatsApp(tName, tPhone, `Buka tautan ini untuk bergabung ke grup WhatsApp saya: ${settings.waGroupLink}\n\nHalo ${tName}, kamu telah ditambahkan ke sistem jadwal piket.\n\n${memorizationTrainingMessage}`);
              });
            }, 400);
          }
        } else {
          const lines = bulkInput.split('\n').map(l => l.trim()).filter(l => l);
          if (lines.length === 0) return showNotification("Daftar nama tidak boleh kosong", "error");
          let addedCount = 0; let skippedCount = 0; const promises = [];
          const currentNamesLoc = new Set(combinedList.map(m => `${m.name.toLowerCase()}|${m.location || 'Tc Jakarta'}`));

          lines.forEach((line, index) => {
            let namePart = line, phonePart = '';
            if (line.includes(',')) { const parts = line.split(','); namePart = parts[0].trim(); phonePart = parts.slice(1).join(',').trim(); }
            else if (line.includes('-')) { const parts = line.split('-'); namePart = parts[0].trim(); phonePart = parts.slice(1).join('-').trim(); }

            if (!namePart) return;
            const keyLoc = `${namePart.toLowerCase()}|${newLocation || 'Tc Jakarta'}`;
            if (currentNamesLoc.has(keyLoc)) skippedCount++;
            else {
              const id = Date.now().toString() + '-' + index;
              const newObj = { id, name: namePart, phone: phonePart, status: 'aktif', shiftPref: newShiftPref, gender: newGender, tipe: newType, eksOrigin: newType === 'eks' ? newEksOrigin.trim() : '', nik: '', refrensi: '', location: newLocation, trainingStartDate: newTrainingStartDate };
              promises.push(setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', id), newObj));
              currentNamesLoc.add(keyLoc); addedCount++;
            }
          });

          if (promises.length > 0) {
            await Promise.all(promises);
            showNotification(`Berhasil: ${addedCount} ditambahkan. Dilewati: ${skippedCount} (duplikat).`);
          }
          else showNotification(`Tidak ada yang ditambahkan. Semua ${skippedCount} nama sudah ada.`, "error");
          closeModal();
        }
      }
    } catch (err) { showNotification("Kesalahan sistem", "error"); }
  };

  const toggleStatus = async (id, name, status, branchDest = '') => {
    try {
      const updateData = { status };
      if (status === 'lulus' || status === 'resign') updateData.statusDate = new Date().toISOString();
      if (status === 'lulus' && branchDest) updateData.lulusBranch = branchDest;
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', id), updateData);

      const combinedList = [...masterList, ...historyList];
      const personData = combinedList.find(m => m.id === id);
      if (status !== 'aktif' && personData) await syncRemoval(personData.name, personData.location);

      showNotification(`Cater ditandai ${status === 'lulus' ? 'Sudah Lulus' : status}`);
    } catch (err) { showNotification("Gagal", "error"); }
  };

  const confirmToggleStatus = (id, name, status) => {
    let title = "", message = "", isDestructive = false, requirePin = false, requireBranchInput = false;
    if (status === 'lulus') { title = "Tandai Sudah Lulus"; message = `Apakah Anda yakin ingin menandai ${name} sebagai 'Sudah Lulus'? Nama Cater akan dicabut dari jadwal aktif secara otomatis.`; requireBranchInput = true; }
    else if (status === 'resign') { title = "Tandai Resign"; message = `Apakah Anda yakin ingin menandai ${name} sebagai 'Resign'? Nama Cater akan dicabut dari jadwal aktif secara otomatis.`; isDestructive = true; }
    else if (status === 'aktif') { title = "Aktifkan Kembali"; message = `Apakah Anda yakin ingin mengaktifkan kembali ${name} sebagai Cater aktif?`; requirePin = true; }
    askConfirm(title, message, (branchVal) => toggleStatus(id, name, status, branchVal), isDestructive, requirePin, requireBranchInput);
  };

  const deleteMaster = (id, name) => {
    askConfirm("Hapus Permanen", `Apakah Anda yakin ingin menghapus Cater ${name} secara permanen dari sistem?`, async () => {
      try {
        const combinedList = [...masterList, ...historyList];
        const personData = combinedList.find(m => m.id === id);
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', id));
        if (personData) await syncRemoval(personData.name, personData.location);

        showNotification("Berhasil dihapus"); closeModal();
      } catch (err) { showNotification("Gagal", "error"); }
    }, true, true);
  };

  const deleteAdmin = (id, name) => {
    askConfirm("Hapus Admin", `Cabut akses admin untuk ${name}?`, async () => {
      try { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'admins', id)); showNotification("Admin dihapus"); }
      catch (err) { showNotification("Gagal", "error"); }
    }, true);
  };

  const closeModal = () => {
    setModalState(null); setNewName(''); setNewPhone(''); setNewPin(''); setNewShiftPref('pagi'); setNewGender('pria'); setNewType('baru'); setNewEksOrigin(''); setNewNik(''); setNewRefrensi(''); setNewLocation(activeLocation === 'Semua Lokasi' ? 'Tc Jakarta' : activeLocation); setNewTrainingStartDate(getTodayDateString()); setAddMode('single'); setBulkInput('');
  };

  const renderPetugasCard = (m, index) => {
    const effectiveShift = getEffectiveShift(m);
    const isAssigned = assignedSet.has(m.id);

    const formatStatusDate = (isoString) => {
      if (!isoString) return '';
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '';
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
      return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
    };

    return (
      <div key={m.id} className="bg-white p-3 rounded-2xl border-2 border-b-[5px] border-slate-200 shadow-sm group animate-in slide-in-from-bottom-2 relative z-0 hover:border-slate-300 transition-colors">
        <div className={`flex items-start justify-between ${m.status === 'aktif' ? 'mb-2' : ''}`}>
          <div className="flex items-start space-x-2.5">
            <span className="text-[10px] font-bold text-slate-400 w-5 shrink-0 text-right mt-1.5">{index + 1}.</span>
            <div className="pt-0.5">
              <div className="flex items-center flex-wrap gap-1">
                <p onClick={() => setModalState({ type: 'profile', person: m })} className={`text-[11px] font-black leading-tight cursor-pointer hover:underline decoration-dashed underline-offset-2 ${m.gender === 'wanita' ? 'text-red-600' : 'text-slate-800'}`}>{m.name}</p>
                {m.status === 'aktif' && m.tipe && (
                  <span className={`px-1 py-0.5 text-[6px] font-black uppercase rounded-[3px] tracking-wider border ${m.tipe === 'eks' ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-teal-100 text-teal-700 border-teal-200'}`}>
                    {m.tipe === 'eks' ? (m.eksOrigin ? `Eks ${m.eksOrigin}` : 'Eks') : m.tipe}
                  </span>
                )}
                {m.status !== 'aktif' && (
                  <span className={`px-1 py-0.5 text-[6px] font-black uppercase rounded-[3px] tracking-wider border ${m.status === 'lulus' ? 'bg-amber-100 text-amber-700 border-amber-200' : m.status === 'resign' ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200'}`}>
                    {m.status === 'lulus' ? `Lulus${m.lulusBranch ? ' - ' + m.lulusBranch : ''}` : m.status === 'resign' ? 'Resign' : 'Baru'}
                  </span>
                )}
                {m.status === 'aktif' && !isAssigned && <span className="px-1 py-0.5 bg-rose-100 text-rose-600 text-[6px] font-black uppercase rounded-[3px] tracking-wider border border-rose-200">Belum Ada Jadwal</span>}
                {m.status === 'aktif' && isAssigned && effectiveShift === 'pagi' && <span className="px-1 py-0.5 bg-amber-100 text-amber-700 text-[6px] font-black uppercase rounded-[3px] tracking-wider border border-amber-200">Shift 1</span>}
                {m.status === 'aktif' && isAssigned && effectiveShift === 'sore' && <span className="px-1 py-0.5 bg-indigo-100 text-indigo-700 text-[6px] font-black uppercase rounded-[3px] tracking-wider border border-indigo-200">Shift 2</span>}
              </div>
              <p className="text-[8px] font-bold text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                <span>{m.phone || 'No WA ---'}</span>
                {(m.status === 'lulus' || m.status === 'resign') && m.statusDate && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                    <span className={m.status === 'lulus' ? 'text-amber-500' : 'text-rose-500'}>{formatStatusDate(m.statusDate)}</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-1 shrink-0 ml-2">
            {m.status === 'aktif' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDay('Senin');
                  setSelectedShift(m.shiftPref === 'sore' ? 'afternoon' : 'morning');
                  setModalState({ type: 'direct_assign', person: m });
                }}
                className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100 hover:bg-blue-100 active:scale-95 transition-all"
                title="Plot Jadwal"
              >
                <CalendarPlus size={14} />
              </button>
            )}
            {m.status !== 'aktif' && <button type="button" onClick={() => confirmToggleStatus(m.id, m.name, 'aktif')} className="px-2 h-[26px] flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 hover:bg-emerald-100 transition-all shadow-xs"><span className="text-[8px] font-black uppercase tracking-widest">Aktifkan</span></button>}
            <button
              type="button"
              onClick={() => {
                setModalState({ type: 'master_edit', id: m.id, oldName: m.name, oldLocation: m.location });
                setNewName(m.name);
                setNewPhone(m.phone || '');
                setNewShiftPref(m.shiftPref || 'pagi');
                setNewGender(m.gender || 'pria');
                setNewType(m.tipe || 'baru');
                setNewEksOrigin(m.eksOrigin || '');
                setNewNik(m.nik || '');
                setNewRefrensi(m.refrensi || '');
                setNewLocation(m.location || 'Tc Jakarta');
                setNewTrainingStartDate(m.trainingStartDate || getTodayDateString());
              }}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all active:scale-95"
              title="Edit Data Peserta"
            >
              <Pencil size={14} />
            </button>
            <button type="button" onClick={() => deleteMaster(m.id, m.name)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all active:scale-95" title="Hapus Peserta"><Trash2 size={14} /></button>
          </div>
        </div>
        {m.status === 'aktif' && (
          <div className="flex space-x-2 pt-2 border-t border-slate-50 mt-1">
            <button type="button" onClick={() => confirmToggleStatus(m.id, m.name, 'lulus')} className="flex-1 py-2 rounded-lg text-[8px] font-black uppercase text-amber-600 bg-amber-50 border border-amber-100 shadow-sm active:scale-95 transition-all">Sudah Lulus</button>
            <button type="button" onClick={() => confirmToggleStatus(m.id, m.name, 'resign')} className="flex-1 py-2 rounded-lg text-[8px] font-black uppercase text-rose-600 bg-rose-50 border border-rose-100 shadow-sm active:scale-95 transition-all">Resign</button>
          </div>
        )}
      </div>
    );
  };

  const renderAbsensiView = () => {
    const locationsToRender = activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation];

    const generateAndShowSummary = () => {
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const dateObj = new Date(absensiDate);

      let summary = `---${days[dateObj.getDay()]} ${dateObj.getDate()} ${months[dateObj.getMonth()].toLowerCase()} ${dateObj.getFullYear()} | ${activeLocation.toUpperCase()}---\n`;
      const targetDateString = absensiDate;
      const combinedList = [...masterList, ...historyList];
      const todayLulus = combinedList.filter(m => m.status === 'lulus' && isMatchingLocation(m.location) && m.statusDate?.startsWith(targetDateString));
      const todayResign = combinedList.filter(m => m.status === 'resign' && isMatchingLocation(m.location) && m.statusDate?.startsWith(targetDateString));

      const processShift = (keysArray, shiftKey, shiftLabel) => {
        let total = 0, pria = 0, wanita = 0, hadir = 0;
        let sakitList = [], izinList = [], alpaList = [];

        keysArray.forEach(keyIdentifier => {
          const parsed = parseScheduleKey(keyIdentifier);
          const docId = `Absensi_${absensiDate}_${shiftKey}_${keyIdentifier.replace(/\s+/g, '_')}`;
          const legacyDocId = `Absensi_${absensiDate}_${shiftKey}_${parsed.name.replace(/\s+/g, '_')}`;

          const record = attendance[docId] || attendance[legacyDocId];
          if (record && record.status) {
            total++;
            const person = findMaster(keyIdentifier);
            if (person?.gender === 'wanita') wanita++; else pria++;

            let ketText = record.keterangan === 'di_mess' ? ' (Di Mess)' : (record.keterangan === 'tidak_di_mess' ? ' (Tidak di Mess)' : '');
            if (record.status === 'hadir') hadir++;
            else if (record.status === 'sakit') sakitList.push(`${parsed.name}${ketText}`);
            else if (record.status === 'izin') izinList.push(`${parsed.name}${ketText}`);
            else if (record.status === 'alpa') alpaList.push(`${parsed.name}${ketText}`);
          }
        });

        if (total === 0) return { text: '', total: 0, pria: 0, wanita: 0 };
        let text = `*${shiftLabel} total cater ${total}p*\n- Wanita ${wanita}p\n- Pria ${pria}p\n`;
        if (hadir > 0) text += `*Cater Hadir ${hadir}p*\n`;
        if (sakitList.length > 0) { text += `*Sakit ${sakitList.length}p*\n`; sakitList.forEach(n => text += `- ${n}\n`); }
        if (izinList.length > 0) { text += `*Izin ${izinList.length}p*\n`; izinList.forEach(n => text += `- ${n}\n`); }
        if (alpaList.length > 0) { text += `*Alpa ${alpaList.length}p*\n`; alpaList.forEach(n => text += `- ${n}\n`); }
        return { text: text.trim(), total, pria, wanita };
      };

      const locActiveMembers = locationMasterList.sort((a, b) => {
        const aW = a.gender === 'wanita'; const bW = b.gender === 'wanita';
        if (aW && !bW) return -1; if (!aW && bW) return 1; return a.name.localeCompare(b.name);
      });

      const s1 = processShift(locActiveMembers.filter(m => getEffectiveShift(m) === 'pagi').map(m => getScheduleKey(m)), 'morning', 'Shift 1');
      const s2 = processShift(locActiveMembers.filter(m => getEffectiveShift(m) === 'sore').map(m => getScheduleKey(m)), 'afternoon', 'Shift 2');
      const locTotal = s1.total + s2.total;

      if (locTotal > 0) {
        summary += `\n`;
        if (s1.total > 0) summary += s1.text + '\n';
        if (s2.total > 0) { if (s1.total > 0) summary += '\n'; summary += s2.text + '\n'; }
        summary += `\n*Total Keseluruhan cater ${locTotal}p*\n- Wanita ${s1.wanita + s2.wanita}p\n- Pria ${s1.pria + s2.pria}p\n\n`;
      } else if (todayResign.length === 0 && todayLulus.length === 0) {
        summary += `\nBelum ada data absensi yang disimpan pada tanggal ini.`;
      }

      if (todayLulus.length > 0 || todayResign.length > 0) {
        if (locTotal === 0) summary += "\n";
        summary += `*Keterangan :*\n`;
        if (todayLulus.length > 0) { summary += `*Lulus ${todayLulus.length}p*\n`; todayLulus.forEach(m => { summary += `- ${m.name}${m.lulusBranch ? ` (Turun ke ${m.lulusBranch})` : ''}\n`; }); }
        if (todayResign.length > 0) { summary += `*Resign ${todayResign.length}p*\n`; todayResign.forEach(m => { summary += `- ${m.name}\n`; }); }
      }
      setModalState({ type: 'summary_absensi', text: summary.trim() });
    };

    const handleStatusClick = (docId, keyId, parsedName, shiftKey, currentStatus, newStatus) => {
      if (currentStatus === newStatus) {
        setDraftAttendance(prev => { const newState = { ...prev }; delete newState[docId]; return newState; });
        return;
      }
      if (newStatus === 'izin' || newStatus === 'sakit' || newStatus === 'alpa') {
        const personData = findMaster(keyId);
        setAbsensiKeteranganModal({ docId, keyId, parsedName, shiftKey, newStatus, isPP: personData?.isPP || false });
        return;
      }
      setDraftAttendance(prev => ({ ...prev, [docId]: { keyId, name: parsedName, shift: shiftKey, status: newStatus, keterangan: null } }));
    };

    const handleKeteranganSubmit = (keterangan) => {
      if (!absensiKeteranganModal) return;
      const { docId, keyId, parsedName, shiftKey, newStatus } = absensiKeteranganModal;
      setDraftAttendance(prev => ({ ...prev, [docId]: { keyId, name: parsedName, shift: shiftKey, status: newStatus, keterangan } }));
      setAbsensiKeteranganModal(null);
    };

    const handleSimpanAbsensi = async () => {
      const keys = Object.keys(draftAttendance);
      if (keys.length === 0) return showNotification("Pilih status absensi minimal 1 orang sebelum menyimpan!", "error");
      const daysList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const correctDayName = daysList[new Date(absensiDate).getDay()];

      try {
        const batch = writeBatch(db);
        keys.forEach(docId => {
          const data = draftAttendance[docId];
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'attendance', docId);
          batch.set(ref, { name: data.name, key: data.keyId, day: correctDayName, shift: data.shift, date: absensiDate, status: data.status, keterangan: data.keterangan || null, timestamp: Date.now() });
        });
        await batch.commit();
        setDraftAttendance({}); showNotification("Data berhasil disimpan / diperbarui!", "success");
      } catch (err) { showNotification("Gagal menyimpan data absensi", "error"); }
    };

    return (
      <div className="max-w-md mx-auto space-y-6 animate-in fade-in pb-8">
        <div className="space-y-8 pt-2">
          {locationsToRender.map((loc, index) => {
            const locActiveMembers = masterList.filter(m => {
              const isStatusAktif = m.status === 'aktif';
              const isLocMatch = (m.location || 'Tc Jakarta') === loc;
              const isSearchMatch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
              const isDateMatch = m.trainingStartDate ? m.trainingStartDate <= absensiDate : true;

              return isStatusAktif && isLocMatch && isSearchMatch && isDateMatch;
            }).sort((a, b) => {
              const aW = a.gender === 'wanita'; const bW = b.gender === 'wanita';
              if (aW && !bW) return -1; if (!aW && bW) return 1; return a.name.localeCompare(b.name);
            });

            const morningKeys = locActiveMembers.filter(m => getEffectiveShift(m) === 'pagi').map(m => getScheduleKey(m));
            const afternoonKeys = locActiveMembers.filter(m => getEffectiveShift(m) === 'sore').map(m => getScheduleKey(m));

            const isS1Expanded = expandedAbsensiGroups[`${loc}_morning`];
            const isS2Expanded = expandedAbsensiGroups[`${loc}_afternoon`];
            const toggleGroup = (shift) => setExpandedAbsensiGroups(prev => ({ ...prev, [`${loc}_${shift}`]: !prev[`${loc}_${shift}`] }));

            const renderAbsensiList = (keysArray, shiftKey) => {
              const pendingKeys = []; const completedKeys = [];
              keysArray.forEach(keyIdentifier => {
                const parsed = parseScheduleKey(keyIdentifier);
                const docId = `Absensi_${absensiDate}_${shiftKey}_${keyIdentifier.replace(/\s+/g, '_')}`;
                const legacyDocId = `Absensi_${absensiDate}_${shiftKey}_${parsed.name.replace(/\s+/g, '_')}`;
                if (attendance[docId] || attendance[legacyDocId]) completedKeys.push(keyIdentifier);
                else pendingKeys.push(keyIdentifier);
              });

              const completedCount = completedKeys.length;
              const groupKeysByLantai = (keys) => {
                const grouped = { 'Lt 1': [], 'Lt 2': [], 'Lt 3': [], 'Lainnya': [] };
                keys.forEach(k => {
                  const m = findMaster(k);
                  if (m?.lantai === 'Lt 1') grouped['Lt 1'].push(k);
                  else if (m?.lantai === 'Lt 2') grouped['Lt 2'].push(k);
                  else if (m?.lantai === 'Lt 3') grouped['Lt 3'].push(k);
                  else grouped['Lainnya'].push(k);
                });
                return grouped;
              };

              const renderItem = (keyIdentifier, idx, isCompleted) => {
                const parsed = parseScheduleKey(keyIdentifier);
                const docId = `Absensi_${absensiDate}_${shiftKey}_${keyIdentifier.replace(/\s+/g, '_')}`;
                const legacyDocId = `Absensi_${absensiDate}_${shiftKey}_${parsed.name.replace(/\s+/g, '_')}`;

                const savedRecord = attendance[docId] || attendance[legacyDocId];
                const draftRecord = draftAttendance[docId];
                const currentStatus = draftRecord ? draftRecord.status : (savedRecord ? savedRecord.status : null);
                const currentKeterangan = draftRecord ? draftRecord.keterangan : (savedRecord ? savedRecord.keterangan : null);

                const statusColors = {
                  hadir: 'bg-emerald-50 text-emerald-800 border-emerald-300 border-b-[4px] shadow-sm',
                  izin: 'bg-blue-50 text-blue-800 border-blue-300 border-b-[4px] shadow-sm',
                  sakit: 'bg-amber-50 text-amber-800 border-amber-300 border-b-[4px] shadow-sm',
                  alpa: 'bg-rose-50 text-rose-800 border-rose-300 border-b-[4px] shadow-sm'
                };
                const defaultBtnClass = "flex-1 py-2 px-1 rounded-xl text-[9px] font-black uppercase tracking-wider border-2 border-slate-200 border-b-[4px] bg-white text-slate-600 hover:bg-slate-50 active:translate-y-0.5 active:border-b-2 transition-all shadow-xs";
                const getBtnClass = (statusType) => currentStatus === statusType ? `flex-1 py-2 px-1 rounded-xl text-[9px] font-black uppercase tracking-wider border-2 ${statusColors[statusType]} active:translate-y-0.5 active:border-b-2 transition-all transform scale-[1.02]` : defaultBtnClass;

                const personData = findMaster(keyIdentifier);

                const userStats = attendanceSummary[parsed.name] || { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
                const countHadir = userStats.hadir;
                const countIzin = userStats.izin;
                const countSakit = userStats.sakit;
                const countAlpa = userStats.alpa;
                const totalKetidakhadiran = countIzin + countSakit + countAlpa;

                const activeProgressBadges = [];
                if (personData && personData.progress) {
                  TRAINING_MODULES.forEach(mod => {
                    if (personData.progress[mod.key]) {
                      activeProgressBadges.push(mod.short);
                    }
                  });
                }

                const isMenuOpen = activeParticipantMenu === keyIdentifier;
                const psCount = personData?.publicSpeaking ? Object.values(personData.publicSpeaking).filter(Boolean).length : 0;

                return (
                  <div key={keyIdentifier} className={`flex flex-col p-3 bg-white border-2 ${isCompleted ? 'border-indigo-300 border-b-[4px] shadow-sm' : 'border-slate-200 border-b-[4px] shadow-sm'} rounded-2xl mb-3 relative`}>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-50">
                      <div className="flex items-center space-x-2.5 w-full">
                        {personData && (
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveParticipantMenu(isMenuOpen ? null : keyIdentifier);
                              }}
                              className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg border border-slate-200 transition-all active:scale-95 shadow-xs flex items-center justify-center"
                              title="Menu Opsi"
                            >
                              <Menu size={14} />
                            </button>

                            {isMenuOpen && (
                              <div className="absolute left-0 top-8 z-30 w-44 bg-white border-2 border-slate-200 rounded-2xl shadow-xl p-1.5 animate-in fade-in zoom-in-95 duration-200 space-y-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveParticipantMenu(null);
                                    setProgressModal({ person: personData, progress: personData.progress || { kaki: false, tangan: false, punggung: false, fullbody: false, pemantapan_fullbody: false } });
                                  }}
                                  className="w-full text-left px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center space-x-2 transition-all"
                                >
                                  <Sparkles size={12} className="text-indigo-600" />
                                  <span>Progres</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveParticipantMenu(null);
                                    setPublicSpeakingModal({ person: personData });
                                  }}
                                  className="w-full text-left px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center justify-between transition-all"
                                >
                                  <span className="flex items-center space-x-1.5">
                                    <MessageCircle size={12} className="text-sky-600" />
                                    <span>Public Speaking {psCount > 0 ? psCount : ''}</span>
                                  </span>
                                  {psCount > 0 && (
                                    <span className="w-3.5 h-3.5 bg-sky-600 text-white rounded-full flex items-center justify-center text-[8px] font-black">✓</span>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveParticipantMenu(null);
                                    setModalState({ type: 'profile', person: personData });
                                  }}
                                  className="w-full text-left px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center space-x-2 transition-all border-t border-slate-100"
                                >
                                  <Users size={12} className="text-slate-600" />
                                  <span>Profile</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <span className="text-xs font-bold text-slate-400 w-5 text-right shrink-0">{idx + 1}.</span>

                        <div className="flex items-center justify-between w-full min-w-0">
                          <div className="flex flex-col min-w-0 pr-2 flex-1">
                            <div className="flex items-center justify-between">
                              <div
                                className="flex items-center flex-wrap gap-1.5 min-w-0 cursor-pointer group pr-2"
                                onClick={() => {
                                  if (personData) setModalState({ type: 'profile', person: personData });
                                }}
                                title="Lihat Profil"
                              >
                                <span className={`text-xs font-black truncate group-hover:underline decoration-dashed underline-offset-2 ${personData?.gender === 'wanita' ? 'text-red-600' : 'text-blue-700'}`}>{parsed.name}</span>
                                {personData?.tipe === 'eks' && <span className="px-1.5 py-0.5 text-[7px] font-black uppercase rounded-[4px] tracking-wider border bg-purple-100 text-purple-700 border-purple-200 shrink-0">{personData.eksOrigin ? `Eks ${personData.eksOrigin}` : 'Eks'}</span>}
                                {isCompleted && <span className="px-1.5 py-0.5 text-[7px] font-black uppercase rounded-[4px] tracking-wider border bg-indigo-50 text-indigo-500 border-indigo-200 shrink-0">Tersimpan</span>}
                                {totalKetidakhadiran >= 5 && <span className="px-1.5 py-0.5 text-[7px] font-black uppercase rounded-[4px] tracking-wider border bg-red-100 text-red-600 border-red-200 shrink-0 animate-pulse">WARNING</span>}
                              </div>
                            </div>

                            {activeProgressBadges.length > 0 ? (
                              <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                                <span className="text-[7px] font-black uppercase tracking-widest text-emerald-600">Progres:</span>
                                {activeProgressBadges.map((badgeText, bIdx) => (
                                  <span key={bIdx} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 border border-emerald-300 rounded text-[7px] font-black uppercase tracking-wider">
                                    ✓ {badgeText}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="mt-1">
                                <span className="text-[7px] font-bold text-slate-400 italic">Belum ada tanda progres</span>
                              </div>
                            )}

                            {currentKeterangan && <span className={`text-[8px] font-black uppercase mt-1 ${currentKeterangan === 'di_mess' ? 'text-amber-500' : 'text-slate-500'}`}>(Lokasi: {currentKeterangan === 'di_mess' ? 'Di Mess' : 'Tidak di Mess'})</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button type="button" onClick={() => handleStatusClick(docId, keyIdentifier, parsed.name, shiftKey, currentStatus, 'hadir')} className={getBtnClass('hadir')}>
                        Hadir <span className="text-emerald-600 font-black ml-0.5">{countHadir}</span>
                      </button>
                      <button type="button" onClick={() => handleStatusClick(docId, keyIdentifier, parsed.name, shiftKey, currentStatus, 'izin')} className={getBtnClass('izin')}>
                        Izin <span className="text-blue-600 font-black ml-0.5">{countIzin}</span>
                      </button>
                      <button type="button" onClick={() => handleStatusClick(docId, keyIdentifier, parsed.name, shiftKey, currentStatus, 'sakit')} className={getBtnClass('sakit')}>
                        Sakit <span className="text-amber-600 font-black ml-0.5">{countSakit}</span>
                      </button>
                      <button type="button" onClick={() => handleStatusClick(docId, keyIdentifier, parsed.name, shiftKey, currentStatus, 'alpa')} className={getBtnClass('alpa')}>
                        Alpa <span className="text-rose-600 font-black ml-0.5">{countAlpa}</span>
                      </button>
                    </div>
                    {personData && (
                      <div className="flex space-x-2 mt-2">
                        <button type="button" onClick={() => confirmToggleStatus(personData.id, personData.name, 'lulus')} className="flex-1 py-2 rounded-lg text-[8px] sm:text-[9px] font-black uppercase tracking-wider border border-amber-200 bg-amber-50 text-amber-600 shadow-sm hover:bg-amber-100 active:scale-95 transition-all">Lulus</button>
                        <button type="button" onClick={() => confirmToggleStatus(personData.id, personData.name, 'resign')} className="flex-1 py-2 rounded-lg text-[8px] sm:text-[9px] font-black uppercase tracking-wider border border-slate-800 bg-slate-900 text-white shadow-sm hover:bg-slate-700 active:scale-95 transition-all">Resign</button>
                      </div>
                    )}
                  </div>
                );
              };

              const groupedPending = groupKeysByLantai(pendingKeys);
              let globalIdx = 0;
              const listUi = [];
              ['Lt 1', 'Lt 2', 'Lt 3', 'Lainnya'].forEach(lantai => {
                if (groupedPending[lantai].length > 0) groupedPending[lantai].forEach(k => { listUi.push(renderItem(k, globalIdx, false)); globalIdx++; });
              });

              const expKey = `${absensiDate}_${shiftKey}`;
              let completedListUi = [];
              if (expandedCompletedAbsensi[expKey] && completedCount > 0) {
                const groupedCompleted = groupKeysByLantai(completedKeys);
                let compGlobalIdx = 0;
                ['Lt 1', 'Lt 2', 'Lt 3', 'Lainnya'].forEach(lantai => {
                  if (groupedCompleted[lantai].length > 0) groupedCompleted[lantai].forEach(k => { completedListUi.push(renderItem(k, compGlobalIdx, true)); compGlobalIdx++; });
                });
              }

              return (
                <>
                  {pendingKeys.length > 0 ? listUi : (
                    <div className="flex flex-col items-center justify-center p-6 bg-emerald-50/50 border-2 border-dashed border-emerald-200 rounded-xl mb-3">
                      <Check className="mx-auto text-emerald-400 mb-2" size={24} />
                      <div className="text-xs text-emerald-600 font-black uppercase tracking-wider">Semua Sudah Diabsen!</div>
                    </div>
                  )}
                  {completedCount > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <div onClick={() => setExpandedCompletedAbsensi(prev => ({ ...prev, [expKey]: !prev[expKey] }))} className="text-center py-2.5 text-[10px] font-black text-indigo-500/80 uppercase tracking-widest bg-indigo-50 border-2 border-dashed border-indigo-200 rounded-xl cursor-pointer hover:bg-indigo-100 transition-all flex flex-col items-center justify-center gap-1">
                        <span>{completedCount} Peserta Sudah Diabsen (Klik Untuk Edit)</span>
                      </div>
                      {expandedCompletedAbsensi[expKey] && (
                        <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                          <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-200 pb-2">Edit Data Tersimpan</h4>
                          {completedListUi}
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            };

            return (
              <div key={loc} className="bg-white border border-slate-200 p-4 rounded-3xl shadow-sm mb-6 last:mb-0">
                <div className="mb-5 flex items-center justify-between">
                  <span className="px-4 py-1.5 bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md flex items-center space-x-1.5">
                    {activeLocation === 'Semua Lokasi' && <MapPin size={12} className="text-blue-400" />}
                    <span>ABSENSI {loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span>
                  </span>
                  {index === 0 && (
                    <input
                      type="date"
                      value={absensiDate}
                      onChange={(e) => setAbsensiDate(e.target.value)}
                      className="px-2 py-1.5 bg-white border-2 border-slate-200 rounded-xl text-[10px] font-bold outline-none focus:border-slate-400 shadow-sm text-slate-700"
                      title="Pilih Tanggal Absensi"
                    />
                  )}
                </div>

                {index === 0 && (
                  <div className="mb-5 relative animate-in fade-in">
                    <Search size={14} className="absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama..."
                      className="w-full pl-9 pr-8 py-2.5 bg-white border-2 border-b-[4px] border-slate-200 shadow-sm rounded-xl text-xs font-bold outline-none focus:border-slate-400 transition-all"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                    {searchInput && (
                      <button type="button" onClick={() => { setSearchInput(''); setSearchQuery(''); }} className="absolute right-3 top-3 text-slate-300 hover:text-slate-500"><X size={14} /></button>
                    )}
                  </div>
                )}

                <div className="border-2 border-b-[6px] border-amber-200 bg-amber-50/50 rounded-2xl p-3 mb-4 transition-all duration-300 relative z-10 shadow-sm">
                  <div className="flex items-center justify-between mb-3 border-b border-amber-200/50 pb-2">
                    <div className="flex items-center space-x-2 cursor-pointer group" onClick={() => toggleGroup('morning')}>
                      <div className="p-1.5 bg-amber-100 text-amber-600 rounded-lg group-hover:bg-amber-200 transition-colors"><Sun size={14} /></div>
                      <div>
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-amber-800">Shift 1 (Pagi)</h3>
                        <p className="text-[8px] font-bold text-amber-600 mt-0.5">{morningKeys.length} Cater Terdaftar</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button type="button" onClick={() => toggleGroup('morning')} className="p-1.5 text-amber-500 hover:bg-amber-100 rounded-lg transition-colors">
                        {isS1Expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {isS1Expanded ? (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                      {morningKeys.length === 0 ? (
                        <div className="text-center py-4 text-[10px] font-bold text-amber-500/60 uppercase tracking-widest border-2 border-dashed border-amber-200 rounded-xl">Tidak ada cater</div>
                      ) : renderAbsensiList(morningKeys, 'morning')}
                    </div>
                  ) : (
                    <div onClick={() => toggleGroup('morning')} className="text-center py-3 text-[9px] font-bold text-amber-600/70 uppercase tracking-widest bg-white border border-amber-100 rounded-xl cursor-pointer hover:bg-amber-100/50 transition-all shadow-sm">
                      Klik untuk menampilkan form
                    </div>
                  )}
                </div>

                <div className="border-2 border-b-[6px] border-indigo-200 bg-indigo-50/50 rounded-2xl p-3 transition-all duration-300 relative z-0 shadow-sm">
                  <div className="flex items-center justify-between mb-3 border-b border-indigo-200/50 pb-2">
                    <div className="flex items-center space-x-2 cursor-pointer group" onClick={() => toggleGroup('afternoon')}>
                      <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-lg group-hover:bg-indigo-200 transition-colors"><Moon size={14} /></div>
                      <div>
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-indigo-800">Shift 2 (Sore)</h3>
                        <p className="text-[8px] font-bold text-indigo-600 mt-0.5">{afternoonKeys.length} Cater Terdaftar</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => toggleGroup('afternoon')} className="p-1.5 text-indigo-500 hover:bg-indigo-100 rounded-lg transition-colors">
                      {isS2Expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>

                  {isS2Expanded ? (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                      {afternoonKeys.length === 0 ? (
                        <div className="text-center py-4 text-[10px] font-bold text-indigo-500/60 uppercase tracking-widest border-2 border-dashed border-indigo-200 rounded-xl">Tidak ada cater</div>
                      ) : renderAbsensiList(afternoonKeys, 'afternoon')}
                    </div>
                  ) : (
                    <div onClick={() => toggleGroup('afternoon')} className="text-center py-3 text-[9px] font-bold text-indigo-600/70 uppercase tracking-widest bg-white border border-indigo-100 rounded-xl cursor-pointer hover:bg-indigo-100/50 transition-all shadow-sm">
                      Klik untuk menampilkan form
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border-2 border-b-[6px] border-slate-200 p-4 rounded-3xl shadow-sm flex flex-col space-y-2.5 mt-4">
          <button
            type="button"
            onClick={() => setIsAbsensiActionDropdownOpen((prev) => !prev)}
            className="w-full py-3.5 px-4 bg-slate-900 border-2 border-slate-950 border-b-[4px] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-md active:translate-y-0.5 active:border-b-2 transition-all hover:bg-slate-800 flex items-center justify-between"
          >
            <span className="flex items-center space-x-2">
              <CheckSquare size={16} className="text-emerald-400" />
              <span>
                Simpan Absensi {Object.keys(draftAttendance).length > 0 ? `(${Object.keys(draftAttendance).length})` : ''}
              </span>
            </span>
            <span className="flex items-center space-x-1.5 text-[9px] text-slate-300">
              <span>Menu</span>
              {isAbsensiActionDropdownOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </button>

          {isAbsensiActionDropdownOpen && (
            <div className="pt-1 space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
              <button
                type="button"
                onClick={() => {
                  setIsAbsensiActionDropdownOpen(false);
                  handleSimpanAbsensi();
                }}
                disabled={Object.keys(draftAttendance).length === 0}
                className={`w-full py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center space-x-2 border-2 ${
                  Object.keys(draftAttendance).length > 0
                    ? 'bg-emerald-500 border-emerald-600 border-b-[4px] text-white shadow-md active:translate-y-0.5 active:border-b-2 hover:bg-emerald-400'
                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <CheckSquare size={16} />
                <span>Simpan Data Absensi {Object.keys(draftAttendance).length > 0 ? `(${Object.keys(draftAttendance).length})` : ''}</span>
              </button>

              <div className="flex space-x-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAbsensiActionDropdownOpen(false);
                    generateAndShowSummary();
                  }}
                  className="w-full py-3.5 bg-blue-600 border-2 border-blue-700 border-b-[4px] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-md active:translate-y-0.5 active:border-b-2 transition-all hover:bg-blue-500 flex items-center justify-center"
                >
                  <span>Rekapan</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {absensiKeteranganModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-[32px] shadow-2xl border-2 border-amber-200 w-full max-w-xs flex flex-col relative pt-8 animate-in zoom-in-95">
              <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
                <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-amber-200 bg-amber-100 text-amber-700 shadow-sm">
                  Keterangan {absensiKeteranganModal.newStatus}
                </div>
                <button type="button" onClick={() => setAbsensiKeteranganModal(null)} className="pointer-events-auto bg-white border border-amber-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 pt-4 text-center">
                <p className="text-[11px] font-bold text-slate-600 mb-4 leading-relaxed">Posisi <strong className="text-slate-800 uppercase">{absensiKeteranganModal.parsedName}</strong> saat ini?</p>

                <div className="flex flex-col space-y-3">
                  <button type="button" onClick={() => handleKeteranganSubmit('di_mess')} className="w-full py-3.5 bg-amber-50 border-2 border-b-[4px] border-amber-200 text-amber-700 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-100 active:translate-y-1 active:border-b-2 transition-all">
                    Di Mess
                  </button>
                  <button type="button" onClick={() => handleKeteranganSubmit('tidak_di_mess')} className="w-full py-3.5 bg-slate-50 border-2 border-b-[4px] border-slate-200 text-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 active:translate-y-1 active:border-b-2 transition-all">
                    Tidak Di Mess
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const locationMasterList = masterList.filter(m => m.status === 'aktif' && isMatchingLocation(m.location));
  const totalAktif = locationMasterList.length;
  const totalPria = locationMasterList.filter(m => m.gender === 'pria' || !m.gender).length;
  const totalWanita = locationMasterList.filter(m => m.gender === 'wanita').length;

  if (forceUpdateInfo) {
    return (
      <div className="min-h-screen bg-slate-900/95 flex items-center justify-center p-6 font-sans text-slate-800">
        <div className="max-w-xs w-full bg-white rounded-[32px] shadow-2xl border-2 border-indigo-200 p-6 text-center space-y-4 animate-in zoom-in-95">
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 mx-auto flex items-center justify-center">
            <Sparkles size={26} className="animate-spin" />
          </div>
          <div>
            <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-[9px] font-black uppercase tracking-widest mb-2">
              Pembaruan Wajib
            </span>
            <h2 className="text-base font-black text-slate-900 uppercase">Aplikasi Diperbarui</h2>
            <p className="text-[11px] font-bold text-slate-500 mt-1.5 leading-relaxed">
              {forceUpdateInfo.message}
            </p>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-2">
              Versi Aktif: {APP_VERSION} &rarr; Terbaru: {forceUpdateInfo.minVersion}
            </p>
          </div>
          <button
            type="button"
            disabled={isApplyingForceUpdate}
            onClick={triggerForceReload}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center space-x-2"
          >
            {isApplyingForceUpdate ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
            <span>{isApplyingForceUpdate ? 'Memperbarui...' : 'Perbarui Sekarang'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans mt-4">
        <div className="max-w-xs w-full bg-white rounded-[32px] shadow-2xl border-2 border-slate-200 relative pt-8 animate-in zoom-in-95 duration-500 mt-4">
          <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-200 bg-white shadow-sm text-slate-700">
              AKSES ADMIN
            </div>
            <div className="pointer-events-auto border rounded-full p-1.5 shadow-sm text-white bg-slate-800 border-slate-800">
              <Lock size={16} />
            </div>
          </div>
          <div className="p-6 text-center">
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mb-6">Login Administrator</p>

            <form onSubmit={handleLoginSubmit} className="space-y-4 animate-in fade-in slide-in-from-right-2">
              <div className="relative group">
                <Users size={16} className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-slate-600 transition-colors" />
                <input type="text" placeholder="Nama Admin" className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-b-[4px] border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-slate-400 transition-all" value={loginForm.name} onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })} required />
              </div>
              <div className="relative group">
                <ShieldCheck size={16} className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-slate-600 transition-colors" />
                <input type="password" inputMode="numeric" pattern="[0-9]*" placeholder="PIN Admin" className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-b-[4px] border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-slate-400 transition-all" value={loginForm.pin} onChange={(e) => setLoginForm({ ...loginForm, pin: e.target.value })} required />
              </div>
              <button type="submit" className="w-full py-4 bg-slate-900 border-2 border-b-[4px] border-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-lg hover:bg-slate-800 hover:border-slate-800 active:translate-y-1 active:border-b-2 transition-all flex items-center justify-center space-x-2 mt-2">
                <span>Masuk Admin</span><ChevronRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (loadingPhase !== 'ready') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white">
        <Loader2 className="animate-spin text-indigo-600 mb-3" size={36} />
        <p className="text-sm font-black text-indigo-600 tracking-wider">{downloadProgress}%</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Mengambil data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 pb-32 font-sans select-none overflow-x-hidden scroll-smooth">
      <header className="bg-white border-b sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <p className="text-[11px] font-bold text-slate-500 uppercase">{activeAdmin?.name} <span className="text-blue-500 mx-1">&bull;</span> {activeLocation}</p>
          </div>
          <div className="flex items-center space-x-2">
            <button type="button" onClick={() => { if (unassignedCount > 0) setModalState({ type: 'unassigned_list' }); else showNotification(`Semua Cater sudah diplot`); }} className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase shadow-sm transition-all flex items-center justify-center ${unassignedCount > 0 ? 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95 cursor-pointer' : 'bg-slate-100 text-slate-400 cursor-default'}`}>
              {unassignedCount} sisa
            </button>
          </div>
        </div>
      </header>

      <main className={`${view === 'absensi' ? 'max-w-none sm:max-w-5xl px-1.5 sm:px-4 py-3' : 'max-w-5xl p-4'} mx-auto`}>
        {notification && (
          <div className={`fixed top-28 left-1/2 -translate-x-1/2 z-50 px-6 py-2.5 rounded-full shadow-xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-4 ${notification.type === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
            <span className="text-[10px] font-black uppercase">{notification.message}</span>
          </div>
        )}

        {view === 'absensi' && renderAbsensiView()}

        {view === 'master' && (
          <div className="max-w-md mx-auto space-y-4 relative z-0">
            {masterTab !== 'aktif' && (
              <div className="bg-white p-2 rounded-2xl border-2 border-b-[6px] border-slate-200 shadow-md flex space-x-2 overflow-x-auto snap-x hide-scrollbar">
                {['riwayat', 'admin'].map(t => (
                  <button key={t} type="button" onClick={() => { setMasterTab(t); setSearchInput(''); setSearchQuery(''); }} className={`flex-1 min-w-[80px] py-2.5 px-3 rounded-xl text-[8px] sm:text-[9px] font-black uppercase tracking-tighter transition-all border-2 snap-center shrink-0 ${masterTab === t ? 'bg-slate-900 border-slate-900 text-white shadow-lg transform -translate-y-0.5' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-200 hover:bg-slate-100'}`}>{t}</button>
                ))}
              </div>
            )}

            {masterTab !== 'admin' ? (
              <div className="flex items-center space-x-2 animate-in fade-in">
                <div className="flex-1 min-w-0 bg-slate-800 border-2 border-b-[4px] border-slate-900 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-widest py-2.5 px-2 rounded-xl flex items-center justify-center space-x-1.5 shadow-sm">
                  {activeLocation === 'Semua Lokasi' ? <MapPin size={12} className="text-blue-400 shrink-0" /> : null}
                  <span className="truncate">{activeLocation === 'Semua Lokasi' ? 'Semua Cabang' : activeLocation}</span>
                </div>
                <div className="flex-[1.5] relative">
                  <Search size={14} className="absolute left-3 top-3 text-slate-400" />
                  <input type="text" placeholder="Cari nama..." className="w-full pl-8 pr-8 py-2.5 bg-white border-2 border-b-[4px] border-slate-200 shadow-sm rounded-xl text-xs font-bold outline-none focus:border-slate-400 transition-all" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
                  {searchInput && <button type="button" onClick={() => { setSearchInput(''); setSearchQuery(''); }} className="absolute right-3 top-3 text-slate-300 hover:text-slate-500"><X size={14} /></button>}
                </div>
              </div>
            ) : (
              <div className="relative animate-in fade-in">
                <Search size={14} className="absolute left-3.5 top-3.5 text-slate-400" />
                <input type="text" placeholder="Cari admin..." className="w-full pl-10 pr-4 py-3 bg-white border-2 border-b-[4px] border-slate-200 shadow-sm rounded-xl text-xs font-bold outline-none focus:border-slate-400 transition-all" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
                {searchInput && <button type="button" onClick={() => { setSearchInput(''); setSearchQuery(''); }} className="absolute right-4 top-3.5 text-slate-300 hover:text-slate-500"><X size={14} /></button>}
              </div>
            )}

            {masterTab === 'aktif' && (
              <>
                <div className="grid grid-cols-3 gap-3 mb-4 animate-in fade-in">
                  <div className="bg-white p-3 rounded-2xl border-2 border-b-[4px] border-slate-200 shadow-sm text-center flex flex-col items-center justify-center">
                    <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Total</span><span className="text-xl font-black text-slate-800 mt-1">{totalAktif}</span>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-2xl border-2 border-b-[4px] border-blue-200 shadow-sm text-center flex flex-col items-center justify-center">
                    <span className="text-[8px] font-black uppercase text-blue-500 tracking-wider">Pria</span><span className="text-xl font-black text-blue-700 mt-1">{totalPria}</span>
                  </div>
                  <div className="bg-pink-50 p-3 rounded-2xl border-2 border-b-[4px] border-pink-200 shadow-sm text-center flex flex-col items-center justify-center">
                    <span className="text-[8px] font-black uppercase text-pink-500 tracking-wider">Wanita</span><span className="text-xl font-black text-pink-700 mt-1">{totalWanita}</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-2xl border-2 border-b-[5px] border-slate-200 shadow-sm space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFloatingScheduleOpen((prev) => !prev)}
                      className="w-full py-3 px-3 bg-slate-900 border-2 border-slate-950 border-b-[4px] text-white rounded-lg text-[10px] font-black uppercase tracking-widest shadow-md active:translate-y-0.5 active:border-b-2 transition-all hover:bg-slate-800 flex items-center justify-center space-x-1.5"
                    >
                      <span>Jadwal Otomatis</span>
                      {unassignedCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-rose-500 text-white rounded-full text-[8px] font-black">
                          {unassignedCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsFloatingScheduleOpen(false);
                        setShowProgressSummary(true);
                      }}
                      className="w-full py-3 px-3 bg-purple-600 border-2 border-purple-700 border-b-[4px] text-white rounded-lg text-[10px] font-black uppercase tracking-widest shadow-md active:translate-y-0.5 active:border-b-2 transition-all hover:bg-purple-500 flex items-center justify-center"
                    >
                      <span>Rekapan Progres</span>
                    </button>
                  </div>

                  {isFloatingScheduleOpen && (
                    <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-2.5 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-2 py-1 border-b border-slate-200/80 flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                          Jadwal Piket ({activeLocation})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsFloatingScheduleOpen(false)}
                          className="text-slate-400 hover:text-rose-500 p-0.5"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsFloatingScheduleOpen(false);
                          handleAutoAssign('morning');
                        }}
                        className="w-full text-left px-3 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center justify-between transition-all active:scale-95"
                      >
                        <span className="flex items-center space-x-1.5">
                          <Sun size={13} className="text-amber-600" />
                          <span>Bagi Rata Shift 1</span>
                        </span>
                        <span className="px-1.5 py-0.5 bg-amber-200 text-amber-900 rounded text-[8px]">
                          {unassignedMorningUsers.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsFloatingScheduleOpen(false);
                          handleAutoAssign('afternoon');
                        }}
                        className="w-full text-left px-3 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center justify-between transition-all active:scale-95"
                      >
                        <span className="flex items-center space-x-1.5">
                          <Moon size={13} className="text-indigo-600" />
                          <span>Bagi Rata Shift 2</span>
                        </span>
                        <span className="px-1.5 py-0.5 bg-indigo-200 text-indigo-900 rounded text-[8px]">
                          {unassignedAfternoonUsers.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsFloatingScheduleOpen(false);
                          handleCopySchedule();
                        }}
                        className="w-full text-left px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center space-x-1.5 transition-all active:scale-95"
                      >
                        <Copy size={13} className="text-blue-600" />
                        <span>Salin Jadwal Piket</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsFloatingScheduleOpen(false);
                          handleClearSchedule();
                        }}
                        className="w-full text-left px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center space-x-1.5 transition-all active:scale-95"
                      >
                        <Trash2 size={13} className="text-rose-600" />
                        <span>Kosongkan Jadwal</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="space-y-4 mt-4">
              {masterTab === 'admin' ? (
                <div className="space-y-6">
                  <div className="bg-amber-50 border-2 border-b-[6px] border-amber-200 p-5 rounded-3xl shadow-sm animate-in fade-in">
                    <h3 className="text-[10px] font-black uppercase text-amber-900 mb-3 flex items-center space-x-1.5 bg-white py-2 px-3 rounded-xl border-2 border-amber-100 inline-flex">
                      <MapPin size={14} className="text-amber-600" /><span>Tambah Lokasi TC Baru</span>
                    </h3>
                    <form onSubmit={handleAddLocationTc} className="space-y-3">
                      <div>
                        <label className="text-[9px] font-black uppercase text-amber-800 block mb-1.5 ml-1">Nama Lokasi TC (Contoh: TC Bandung)</label>
                        <input
                          type="text"
                          value={newTcName}
                          onChange={(e) => setNewTcName(e.target.value)}
                          placeholder="Masukkan nama lokasi TC..."
                          className="w-full p-3.5 bg-white border-2 border-b-[4px] border-amber-200 rounded-xl text-xs font-bold outline-none focus:border-amber-400 transition-colors"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-4 bg-amber-600 border-2 border-b-[4px] border-amber-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-amber-500 active:translate-y-1 active:border-b-2 transition-all"
                      >
                        Tambah Lokasi TC
                      </button>
                    </form>

                    {availableLocations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-amber-200/80 space-y-2">
                        <p className="text-[9px] font-black uppercase text-amber-800 tracking-wider">
                          Daftar Lokasi TC ({availableLocations.length}) — Edit / Hapus:
                        </p>
                        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                          {availableLocations.map((loc) => {
                            const isEditing = editingLocationName === loc;
                            return (
                              <div
                                key={loc}
                                className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-amber-200 rounded-xl shadow-2xs"
                              >
                                {isEditing ? (
                                  <>
                                    <input
                                      type="text"
                                      value={editingLocationValue}
                                      onChange={(e) => setEditingLocationValue(e.target.value)}
                                      className="flex-1 min-w-0 px-2.5 py-1 bg-amber-50 border border-amber-300 rounded-lg text-[10px] font-bold text-slate-800 outline-none focus:border-amber-500"
                                      autoFocus
                                    />
                                    <div className="flex items-center space-x-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditLocation(loc)}
                                        className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg border border-emerald-200 transition-colors"
                                        title="Simpan Perubahan"
                                      >
                                        <Check size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={cancelEditLocation}
                                        className="p-1.5 bg-slate-50 text-slate-500 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
                                        title="Batal Edit"
                                      >
                                        <X size={13} />
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-[10px] font-black text-slate-700 truncate">
                                      {loc}
                                    </span>
                                    <div className="flex items-center space-x-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => startEditLocation(loc)}
                                        className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg border border-blue-200 transition-colors"
                                        title={`Edit ${loc}`}
                                      >
                                        <Pencil size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveCustomLocation(loc)}
                                        className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg border border-rose-200 transition-colors"
                                        title={`Hapus ${loc}`}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-emerald-50 border-2 border-b-[6px] border-emerald-200 p-5 rounded-3xl shadow-sm animate-in fade-in">
                    <h3 className="text-[10px] font-black uppercase text-emerald-900 mb-3 flex items-center space-x-1.5 bg-white py-2 px-3 rounded-xl border-2 border-emerald-100 inline-flex">
                      <LinkIcon size={14} className="text-emerald-600" /><span>Pengaturan Umum</span>
                    </h3>
                    <form onSubmit={handleSaveSettings} className="space-y-4">
                      <div>
                        <label className="text-[9px] font-black uppercase text-emerald-800 block mb-1.5 ml-1">Link Grup WA (Untuk Undangan)</label>
                        <input type="url" value={tempWaLink} onChange={(e) => setTempWaLink(e.target.value)} placeholder="https://chat.whatsapp.com/..." className="w-full p-3.5 bg-white border-2 border-b-[4px] border-emerald-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-400 transition-colors" />
                      </div>
                      <button type="submit" className="w-full py-4 bg-emerald-600 border-2 border-b-[4px] border-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-emerald-500 active:translate-y-1 active:border-b-2 transition-all mt-2">Simpan Pengaturan</button>
                    </form>

                    <div className="mt-4 pt-4 border-t border-emerald-200/80 space-y-2">
                      <div className="flex items-center justify-between text-[9px] font-black uppercase text-emerald-900">
                        <span>Versi Aplikasi Saat Ini</span>
                        <span className="px-2 py-0.5 bg-white rounded-md border border-emerald-200">{APP_VERSION}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleBroadcastForceUpdate}
                        className="w-full py-3 bg-indigo-600 border-2 border-b-[4px] border-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-indigo-500 active:translate-y-1 active:border-b-2 transition-all flex items-center justify-center space-x-1.5"
                      >
                        <Sparkles size={14} />
                        <span>Paksa Update Semua Perangkat</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-blue-50 border-2 border-b-[6px] border-blue-200 p-5 rounded-3xl shadow-sm animate-in fade-in">
                    <h3 className="text-[10px] font-black uppercase text-blue-900 mb-4 flex items-center space-x-1.5 bg-white py-2 px-3 rounded-xl border-2 border-blue-100 inline-flex"><UserCog size={14} className="text-blue-600" /><span>Tambah Admin Baru</span></h3>
                    <form onSubmit={handleAddAdmin} className="space-y-3">
                      <input type="text" value={newName} onChange={(e) => setNewName(e.target.value.toUpperCase())} placeholder="Nama Admin (Wajib)" className="w-full p-3.5 bg-white border-2 border-b-[4px] border-blue-200 rounded-xl text-xs font-bold outline-none focus:border-blue-400 uppercase transition-colors" required />
                      <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                        <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="No. WA (Opsional)" className="w-full p-3.5 bg-white border-2 border-b-[4px] border-blue-200 rounded-xl text-xs font-bold outline-none focus:border-blue-400 transition-colors" />
                        <input type="text" inputMode="numeric" pattern="[0-9]*" value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="PIN Akses (Wajib)" className="w-full p-3.5 bg-white border-2 border-b-[4px] border-blue-200 rounded-xl text-xs font-bold outline-none focus:border-blue-400 transition-colors" required />
                      </div>
                      <button type="submit" className="w-full py-4 bg-blue-600 border-2 border-b-[4px] border-blue-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-blue-500 active:translate-y-1 active:border-b-2 transition-all mt-2">Simpan Admin</button>
                    </form>
                  </div>

                  <div className="flex items-center space-x-4"><div className="h-[3px] bg-slate-200 flex-1 rounded-full"></div><span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Daftar Admin</span><div className="h-[3px] bg-slate-200 flex-1 rounded-full"></div></div>

                  {adminList.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase())).length > 0 ? (
                    <div className="space-y-3">
                      {adminList.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase())).map((a, index) => (
                        <div key={a.id} className="bg-white p-3.5 rounded-2xl border-2 border-b-[4px] border-slate-200 shadow-sm group animate-in slide-in-from-bottom-2 hover:border-slate-300 transition-all hover:-translate-y-0.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <span className="text-xs font-black text-slate-300 w-4 text-right">{index + 1}.</span>
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white bg-blue-600 border-2 border-b-[4px] border-blue-700">{a.name.charAt(0)}</div>
                              <div>
                                <p className="text-xs font-black text-slate-800">{a.name} <span className="ml-1 px-1.5 py-0.5 text-[7px] font-black text-blue-600 bg-blue-100 rounded border border-blue-200 uppercase">Admin</span></p>
                                <p className="text-[9px] font-bold text-slate-400 mt-0.5">{a.phone || 'No WA ---'}</p>
                              </div>
                            </div>
                            <div className="flex space-x-1.5">
                              {a.phone && <button type="button" onClick={() => openWhatsApp(a.name, a.phone)} className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border-2 border-b-[3px] border-emerald-200 hover:bg-emerald-500 hover:text-white hover:border-emerald-600 active:translate-y-[2px] active:border-b transition-all"><MessageCircle size={16} /></button>}
                              <button type="button" onClick={() => deleteAdmin(a.id, a.name)} className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border-2 border-b-[3px] border-rose-200 hover:bg-rose-500 hover:text-white hover:border-rose-600 active:translate-y-[2px] active:border-b transition-all"><Trash2 size={16} /></button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs font-bold text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl">Admin tidak ditemukan</div>
                  )}
                </div>
              ) : (
                masterTab === 'riwayat' && isHistoryLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 space-y-3">
                    <Loader2 className="animate-spin text-purple-600" size={32} />
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Memuat data riwayat...</p>
                  </div>
                ) : filteredMaster.length > 0 ? (
                  masterTab === 'aktif' && !searchQuery ? (
                    <div className="space-y-10">
                      {(activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation]).map(loc => {
                        const shift1Members = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && getEffectiveShift(m) === 'pagi');
                        const shift2Members = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && getEffectiveShift(m) === 'sore');

                        if (shift1Members.length === 0 && shift2Members.length === 0) return null;
                        const isS1Exp = expandedMasterGroups[`${loc}_pagi`];
                        const isS2Exp = expandedMasterGroups[`${loc}_sore`];
                        const toggleMGroup = (shift) => setExpandedMasterGroups(prev => ({ ...prev, [`${loc}_${shift}`]: !prev[`${loc}_${shift}`] }));

                        const s1Pria = shift1Members.filter(m => m.gender === 'pria' || !m.gender).length; const s1Wanita = shift1Members.filter(m => m.gender === 'wanita').length;
                        const s2Pria = shift2Members.filter(m => m.gender === 'pria' || !m.gender).length; const s2Wanita = shift2Members.filter(m => m.gender === 'wanita').length;

                        return (
                          <div key={loc} className="space-y-4">
                            {activeLocation === 'Semua Lokasi' && (
                              <div className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] text-center py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-2"><MapPin size={14} className="text-blue-400" /><span>{loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span></div>
                            )}

                            {shift1Members.length > 0 && (
                              <div className="border-2 border-b-[6px] border-amber-300 bg-amber-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 transform-gpu shadow-sm">
                                <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                  <button type="button" onClick={() => toggleMGroup('pagi')} className="inline-flex items-center space-x-2 bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-amber-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-amber-200 active:scale-95 transition-all"><span>Shift 1 (Pagi)</span>{isS1Exp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                  <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-amber-200/50 shadow-sm items-center">
                                    <span className="text-[8px] font-black uppercase text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded-md border border-blue-200">L: {s1Pria}</span>
                                    <span className="text-[8px] font-black uppercase text-pink-600 bg-pink-100 px-1.5 py-0.5 rounded-md border border-pink-200">P: {s1Wanita}</span>
                                    <span className="text-[8px] font-black uppercase text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md border border-amber-300">T: {shift1Members.length}</span>
                                    <div className="w-[1px] h-3 bg-amber-300 mx-0.5"></div>
                                    <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyShiftMembers('Shift 1 (Pagi)', shift1Members, loc); }} className="text-amber-600 hover:text-amber-800 transition-colors p-0.5 rounded-md hover:bg-amber-100" title="Salin Data Shift 1"><Copy size={12} /></button>
                                  </div>
                                </div>
                                {isS1Exp ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 space-y-2">{shift1Members.map((m, idx) => renderPetugasCard(m, idx))}</div>
                                ) : (
                                  <div onClick={() => toggleMGroup('pagi')} className="text-center py-4 text-[10px] font-bold text-amber-500/70 uppercase tracking-widest border-2 border-dashed border-amber-300/60 rounded-xl cursor-pointer hover:bg-amber-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{shift1Members.length} Cater Disembunyikan</span></div>
                                )}
                              </div>
                            )}

                            {shift2Members.length > 0 && (
                              <div className="border-2 border-b-[6px] border-indigo-300 bg-indigo-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 mt-4 transform-gpu shadow-sm">
                                <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                  <button type="button" onClick={() => toggleMGroup('sore')} className="inline-flex items-center space-x-2 bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-indigo-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-indigo-200 active:scale-95 transition-all"><span>Shift 2 (Sore)</span>{isS2Exp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                  <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-indigo-200/50 shadow-sm items-center">
                                    <span className="text-[8px] font-black uppercase text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded-md border border-blue-200">L: {s2Pria}</span>
                                    <span className="text-[8px] font-black uppercase text-pink-600 bg-pink-100 px-1.5 py-0.5 rounded-md border border-pink-200">P: {s2Wanita}</span>
                                    <span className="text-[8px] font-black uppercase text-indigo-800 bg-indigo-100 px-1.5 py-0.5 rounded-md border border-indigo-300">T: {shift2Members.length}</span>
                                    <div className="w-[1px] h-3 bg-indigo-300 mx-0.5"></div>
                                    <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyShiftMembers('Shift 2 (Sore)', shift2Members, loc); }} className="text-indigo-600 hover:text-indigo-800 transition-colors p-0.5 rounded-md hover:bg-indigo-100" title="Salin Data Shift 2"><Copy size={12} /></button>
                                  </div>
                                </div>
                                {isS2Exp ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 space-y-2">{shift2Members.map((m, idx) => renderPetugasCard(m, idx))}</div>
                                ) : (
                                  <div onClick={() => toggleMGroup('sore')} className="text-center py-4 text-[10px] font-bold text-indigo-500/70 uppercase tracking-widest border-2 border-dashed border-indigo-300/60 rounded-xl cursor-pointer hover:bg-indigo-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{shift2Members.length} Cater Disembunyikan</span></div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : masterTab === 'riwayat' && !searchQuery ? (
                    <div className="space-y-10 animate-in fade-in">
                      {(activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation]).map(loc => {
                        const baruMembers = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && m.status === 'aktif' && m.tipe !== 'eks');
                        const eksMembers = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && m.status === 'aktif' && m.tipe === 'eks');
                        const lulusMembers = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && m.status === 'lulus');
                        const resignMembers = filteredMaster.filter(m => (m.location || 'Tc Jakarta') === loc && m.status === 'resign');

                        if (baruMembers.length === 0 && eksMembers.length === 0 && lulusMembers.length === 0 && resignMembers.length === 0) return null;
                        const isBaruExp = expandedMasterGroups[`${loc}_baru`] === true; const isEksExp = expandedMasterGroups[`${loc}_eks`] === true;
                        const isLulusExp = expandedMasterGroups[`${loc}_lulus`] === true; const isResignExp = expandedMasterGroups[`${loc}_resign`] === true;
                        const toggleMGroup = (category) => setExpandedMasterGroups(prev => ({ ...prev, [`${loc}_${category}`]: !prev[`${loc}_${category}`] }));

                        return (
                          <div key={loc} className="space-y-6">
                            {activeLocation === 'Semua Lokasi' && (
                              <div className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] text-center py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-2"><MapPin size={14} className="text-blue-400" /><span>{loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span></div>
                            )}

                            <div className="border-2 border-b-[6px] border-blue-300 bg-blue-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 transform-gpu shadow-sm">
                              <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                <button type="button" onClick={() => toggleMGroup('baru')} className="inline-flex items-center space-x-2 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-blue-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-blue-200 active:scale-95 transition-all"><UserPlus size={12} className="text-blue-600 animate-pulse" /><span>Peserta Baru</span>{isBaruExp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-blue-200/50 shadow-sm items-center">
                                  <span className="text-[8px] font-black uppercase text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded-md border border-blue-300">T: {baruMembers.length}</span>
                                  <div className="w-[1px] h-3 bg-blue-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyHistoryGroup(baruMembers, 'Penambahan Peserta Baru', 'baru'); }} className="text-blue-600 hover:text-blue-800 transition-colors p-0.5 rounded-md hover:bg-blue-100"><Copy size={12} /></button>
                                  <div className="w-[1px] h-3 bg-blue-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteBulkStatus(baruMembers, 'Peserta Baru'); }} className="text-blue-600 hover:text-blue-800 transition-colors p-0.5 rounded-md hover:bg-blue-100"><Trash2 size={12} /></button>
                                </div>
                              </div>
                              {isBaruExp ? (
                                baruMembers.length > 0 ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 pb-4">
                                    {(() => {
                                      const grouped = {};
                                      baruMembers.forEach(m => {
                                        const ts = m.trainingStartDate ? new Date(m.trainingStartDate).getTime() : parseInt(m.id.split('-')[0]);
                                        let dKey = 'Belum Diketahui';
                                        if (ts && !isNaN(ts)) { const d = new Date(ts); dKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
                                        if (!grouped[dKey]) grouped[dKey] = []; grouped[dKey].push(m);
                                      });
                                      const sortedDates = Object.keys(grouped).sort((a, b) => { if (a === 'Belum Diketahui') return 1; if (b === 'Belum Diketahui') return -1; return new Date(b) - new Date(a); });
                                      let globalIdx = 0;
                                      return sortedDates.map(dateKey => (
                                        <div key={dateKey} className="mb-6 last:mb-0">
                                          <div className="flex items-center space-x-3 mb-4 mt-6 first:mt-2"><div className="h-[2px] bg-blue-100 flex-1 rounded-full"></div><span className="text-[9px] font-black uppercase tracking-widest text-blue-700 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-200 shadow-sm flex items-center space-x-1.5"><Calendar size={12} className="text-blue-500" /><span>{dateKey !== 'Belum Diketahui' ? new Date(dateKey).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanggal Tidak Diketahui'}</span><span className="bg-blue-200 text-blue-800 px-1.5 py-0.5 rounded-md ml-1">{grouped[dateKey].length}</span></span><div className="h-[2px] bg-blue-100 flex-1 rounded-full"></div></div>
                                          <div className="space-y-2 relative z-0">{grouped[dateKey].map((m) => { const card = renderPetugasCard(m, globalIdx); globalIdx++; return card; })}</div>
                                        </div>
                                      ));
                                    })()}
                                  </div>
                                ) : <div className="text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tidak ada</div>
                              ) : <div onClick={() => toggleMGroup('baru')} className="text-center py-4 text-[10px] font-bold text-blue-500/70 uppercase tracking-widest border-2 border-dashed border-blue-300/60 rounded-xl cursor-pointer hover:bg-blue-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{baruMembers.length} Disembunyikan</span></div>}
                            </div>

                            <div className="border-2 border-b-[6px] border-purple-300 bg-purple-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 mt-4 transform-gpu shadow-sm">
                              <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                <button type="button" onClick={() => toggleMGroup('eks')} className="inline-flex items-center space-x-2 bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-purple-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-purple-200 active:scale-95 transition-all"><UserPlus size={12} className="text-purple-600 animate-pulse" /><span>Peserta Eks</span>{isEksExp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-purple-200/50 shadow-sm items-center">
                                  <span className="text-[8px] font-black uppercase text-purple-800 bg-purple-100 px-1.5 py-0.5 rounded-md border border-purple-300">T: {eksMembers.length}</span>
                                  <div className="w-[1px] h-3 bg-purple-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyHistoryGroup(eksMembers, 'Penambahan Peserta Eks', 'eks'); }} className="text-purple-600 hover:text-purple-800 transition-colors p-0.5 rounded-md hover:bg-purple-100"><Copy size={12} /></button>
                                  <div className="w-[1px] h-3 bg-purple-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteBulkStatus(eksMembers, 'Peserta Eks'); }} className="text-purple-600 hover:text-purple-800 transition-colors p-0.5 rounded-md hover:bg-purple-100"><Trash2 size={12} /></button>
                                </div>
                              </div>
                              {isEksExp ? (
                                eksMembers.length > 0 ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 pb-4">
                                    {(() => {
                                      const grouped = {};
                                      eksMembers.forEach(m => {
                                        const ts = m.trainingStartDate ? new Date(m.trainingStartDate).getTime() : parseInt(m.id.split('-')[0]);
                                        let dKey = 'Belum Diketahui';
                                        if (ts && !isNaN(ts)) { const d = new Date(ts); dKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
                                        if (!grouped[dKey]) grouped[dKey] = []; grouped[dKey].push(m);
                                      });
                                      const sortedDates = Object.keys(grouped).sort((a, b) => { if (a === 'Belum Diketahui') return 1; if (b === 'Belum Diketahui') return -1; return new Date(b) - new Date(a); });
                                      let globalIdx = 0;
                                      return sortedDates.map(dateKey => (
                                        <div key={dateKey} className="mb-6 last:mb-0">
                                          <div className="flex items-center space-x-3 mb-4 mt-6 first:mt-2"><div className="h-[2px] bg-purple-100 flex-1 rounded-full"></div><span className="text-[9px] font-black uppercase tracking-widest text-purple-700 bg-purple-50 px-3 py-1.5 rounded-full border border-purple-200 shadow-sm flex items-center space-x-1.5"><Calendar size={12} className="text-purple-500" /><span>{dateKey !== 'Belum Diketahui' ? new Date(dateKey).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanggal Tidak Diketahui'}</span><span className="bg-purple-200 text-purple-800 px-1.5 py-0.5 rounded-md ml-1">{grouped[dateKey].length}</span></span><div className="h-[2px] bg-purple-100 flex-1 rounded-full"></div></div>
                                          <div className="space-y-2 relative z-0">{grouped[dateKey].map((m) => { const card = renderPetugasCard(m, globalIdx); globalIdx++; return card; })}</div>
                                        </div>
                                      ));
                                    })()}
                                  </div>
                                ) : <div className="text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tidak ada</div>
                              ) : <div onClick={() => toggleMGroup('eks')} className="text-center py-4 text-[10px] font-bold text-purple-500/70 uppercase tracking-widest border-2 border-dashed border-purple-300/60 rounded-xl cursor-pointer hover:bg-purple-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{eksMembers.length} Disembunyikan</span></div>}
                            </div>

                            <div className="border-2 border-b-[6px] border-amber-300 bg-amber-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 mt-4 transform-gpu shadow-sm">
                              <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                <button type="button" onClick={() => toggleMGroup('lulus')} className="inline-flex items-center space-x-2 bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-amber-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-amber-200 active:scale-95 transition-all"><UserCheck size={12} className="text-amber-600" /><span>Peserta Lulus</span>{isLulusExp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-amber-200/50 shadow-sm items-center">
                                  <span className="text-[8px] font-black uppercase text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md border border-amber-300">T: {lulusMembers.length}</span>
                                  <div className="w-[1px] h-3 bg-amber-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyHistoryGroup(lulusMembers, 'Peserta Lulus', 'lulus'); }} className="text-amber-600 hover:text-amber-800 transition-colors p-0.5 rounded-md hover:bg-amber-100"><Copy size={12} /></button>
                                  <div className="w-[1px] h-3 bg-amber-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteBulkStatus(lulusMembers, 'Peserta Lulus'); }} className="text-amber-600 hover:text-amber-800 transition-colors p-0.5 rounded-md hover:bg-amber-100"><Trash2 size={12} /></button>
                                </div>
                              </div>
                              {isLulusExp ? (
                                lulusMembers.length > 0 ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 pb-4">
                                    {(() => {
                                      const grouped = {};
                                      lulusMembers.forEach(m => {
                                        const ts = m.statusDate ? new Date(m.statusDate).getTime() : 0;
                                        let dKey = 'Belum Diketahui';
                                        if (ts && !isNaN(ts)) { const d = new Date(ts); dKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
                                        if (!grouped[dKey]) grouped[dKey] = []; grouped[dKey].push(m);
                                      });
                                      const sortedDates = Object.keys(grouped).sort((a, b) => { if (a === 'Belum Diketahui') return 1; if (b === 'Belum Diketahui') return -1; return new Date(b) - new Date(a); });
                                      let globalIdx = 0;
                                      return sortedDates.map(dateKey => (
                                        <div key={dateKey} className="mb-6 last:mb-0">
                                          <div className="flex items-center space-x-3 mb-4 mt-6 first:mt-2"><div className="h-[2px] bg-amber-100 flex-1 rounded-full"></div><span className="text-[9px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200 shadow-sm flex items-center space-x-1.5"><Calendar size={12} className="text-amber-500" /><span>{dateKey !== 'Belum Diketahui' ? new Date(dateKey).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanggal Tidak Diketahui'}</span><span className="bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded-md ml-1">{grouped[dateKey].length}</span></span><div className="h-[2px] bg-amber-100 flex-1 rounded-full"></div></div>
                                          <div className="space-y-2 relative z-0">{grouped[dateKey].map((m) => { const card = renderPetugasCard(m, globalIdx); globalIdx++; return card; })}</div>
                                        </div>
                                      ));
                                    })()}
                                  </div>
                                ) : <div className="text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tidak ada</div>
                              ) : <div onClick={() => toggleMGroup('lulus')} className="text-center py-4 text-[10px] font-bold text-amber-500/70 uppercase tracking-widest border-2 border-dashed border-amber-300/60 rounded-xl cursor-pointer hover:bg-amber-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{lulusMembers.length} Disembunyikan</span></div>}
                            </div>

                            <div className="border-2 border-b-[6px] border-rose-300 bg-rose-50/50 rounded-3xl px-3 pb-3 relative transition-all duration-300 mt-4 transform-gpu shadow-sm">
                              <div className="relative z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                                <button type="button" onClick={() => toggleMGroup('resign')} className="inline-flex items-center space-x-2 bg-rose-100 text-rose-700 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 border-rose-300 shadow-sm backdrop-blur-md bg-opacity-90 hover:bg-rose-200 active:scale-95 transition-all"><UserX size={12} className="text-rose-600" /><span>Peserta Resign</span>{isResignExp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                                <div className="flex space-x-1.5 backdrop-blur-md bg-opacity-90 bg-white/50 px-2 py-1 rounded-full border-2 border-rose-200/50 shadow-sm items-center">
                                  <span className="text-[8px] font-black uppercase text-rose-800 bg-rose-100 px-1.5 py-0.5 rounded-md border border-rose-300">T: {resignMembers.length}</span>
                                  <div className="w-[1px] h-3 bg-rose-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleCopyHistoryGroup(resignMembers, 'Peserta Resign', 'resign'); }} className="text-rose-600 hover:text-rose-800 transition-colors p-0.5 rounded-md hover:bg-rose-100"><Copy size={12} /></button>
                                  <div className="w-[1px] h-3 bg-rose-300 mx-0.5"></div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteBulkStatus(resignMembers, 'Peserta Resign'); }} className="text-rose-600 hover:text-rose-800 transition-colors p-0.5 rounded-md hover:bg-rose-100"><Trash2 size={12} /></button>
                                </div>
                              </div>
                              {isResignExp ? (
                                resignMembers.length > 0 ? (
                                  <div className="animate-in fade-in slide-in-from-top-2 duration-300 max-h-[50vh] overflow-y-auto pr-1 mt-2 pb-4">
                                    {(() => {
                                      const grouped = {};
                                      resignMembers.forEach(m => {
                                        const ts = m.statusDate ? new Date(m.statusDate).getTime() : 0;
                                        let dKey = 'Belum Diketahui';
                                        if (ts && !isNaN(ts)) { const d = new Date(ts); dKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
                                        if (!grouped[dKey]) grouped[dKey] = []; grouped[dKey].push(m);
                                      });
                                      const sortedDates = Object.keys(grouped).sort((a, b) => { if (a === 'Belum Diketahui') return 1; if (b === 'Belum Diketahui') return -1; return new Date(b) - new Date(a); });
                                      let globalIdx = 0;
                                      return sortedDates.map(dateKey => (
                                        <div key={dateKey} className="mb-6 last:mb-0">
                                          <div className="flex items-center space-x-3 mb-4 mt-6 first:mt-2"><div className="h-[2px] bg-rose-100 flex-1 rounded-full"></div><span className="text-[9px] font-black uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1.5 rounded-full border border-rose-200 shadow-sm flex items-center space-x-1.5"><Calendar size={12} className="text-rose-500" /><span>{dateKey !== 'Belum Diketahui' ? new Date(dateKey).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanggal Tidak Diketahui'}</span><span className="bg-rose-200 text-rose-800 px-1.5 py-0.5 rounded-md ml-1">{grouped[dateKey].length}</span></span><div className="h-[2px] bg-rose-100 flex-1 rounded-full"></div></div>
                                          <div className="space-y-2 relative z-0">{grouped[dateKey].map((m) => { const card = renderPetugasCard(m, globalIdx); globalIdx++; return card; })}</div>
                                        </div>
                                      ));
                                    })()}
                                  </div>
                                ) : <div className="text-center py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tidak ada</div>
                              ) : <div onClick={() => toggleMGroup('resign')} className="text-center py-4 text-[10px] font-bold text-rose-500/70 uppercase tracking-widest border-2 border-dashed border-rose-300/60 rounded-xl cursor-pointer hover:bg-rose-100/50 transition-all flex flex-col items-center justify-center space-y-1 mt-2"><span>{resignMembers.length} Disembunyikan</span></div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2 mt-4">{filteredMaster.map((m, index) => renderPetugasCard(m, index))}</div>
                  )
                ) : <div className="text-center py-6 text-xs font-bold text-slate-400">Data Kosong / Tidak ditemukan</div>
              )}
            </div>
          </div>
        )}
      </main>

      {confirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`bg-white rounded-[32px] shadow-2xl border-2 ${confirmDialog.isDestructive ? 'border-rose-200' : 'border-blue-200'} w-full max-w-xs flex flex-col relative pt-8 animate-in zoom-in-95`}>
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className={`pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${confirmDialog.isDestructive ? 'border-rose-200 bg-rose-100 text-rose-700' : 'border-blue-200 bg-blue-100 text-blue-700'} shadow-sm`}>{confirmDialog.title}</div>
              <button type="button" onClick={() => setConfirmDialog(null)} className={`pointer-events-auto bg-white border ${confirmDialog.isDestructive ? 'border-rose-200' : 'border-blue-200'} rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all`}><X size={16} /></button>
            </div>
            <div className="px-6 pb-6 pt-2 text-center">
              <div className={`w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center ${confirmDialog.isDestructive ? 'bg-rose-100 text-rose-500' : 'bg-blue-100 text-blue-500'}`}>
                {confirmDialog.isDestructive ? <AlertCircle size={24} /> : (confirmDialog.title.includes('WA') ? <Send size={24} /> : <Info size={24} />)}
              </div>
              <p className="text-xs font-bold text-slate-500 leading-relaxed mb-6">{confirmDialog.message}</p>
              {confirmDialog.requirePin && (
                <div className="mb-6 animate-in fade-in slide-in-from-bottom-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-2">Otorisasi Admin</p>
                  <input type="password" inputMode="numeric" pattern="[0-9]*" placeholder="Masukkan PIN" className="w-full p-3 bg-slate-50 border border-rose-200 rounded-xl text-center text-xs font-bold tracking-[0.3em] outline-none focus:border-rose-400 focus:bg-white transition-colors" value={confirmPinInput} onChange={(e) => setConfirmPinInput(e.target.value)} />
                </div>
              )}
              {confirmDialog.requireBranchInput && (
                <div className="mb-6 animate-in fade-in slide-in-from-bottom-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-2">Turun ke Cabang mana?</p>
                  <input type="text" placeholder="Cth: KOKUO KEMANG (Opsional)" className="w-full p-3 bg-slate-50 border border-blue-200 rounded-xl text-center text-xs font-bold outline-none focus:border-blue-400 focus:bg-white transition-colors uppercase" value={confirmBranchInput} onChange={(e) => setConfirmBranchInput(e.target.value.toUpperCase())} />
                </div>
              )}
              <div className="flex flex-col space-y-2">
                <button type="button" onClick={() => {
                  if (confirmDialog.requirePin) {
                    const requiredPin = activeAdmin?.role === 'owner' ? '197385' : activeAdmin?.pin;
                    if (confirmPinInput !== requiredPin) return showNotification("PIN Admin Salah!", "error");
                  }
                  confirmDialog.onConfirm(confirmBranchInput); setConfirmDialog(null);
                }} className={`w-full py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all ${confirmDialog.isDestructive ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                  {confirmDialog.title.includes('WA') ? 'Ya, Kirim' : 'Ya, Lanjutkan'}
                </button>
                <button type="button" onClick={() => setConfirmDialog(null)} className="w-full py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all">Batal</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalState?.type === 'profile' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl border-2 border-slate-200 w-full max-w-sm flex flex-col relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-200 bg-white text-slate-700 shadow-sm">
                Profil Peserta
              </div>
              <button type="button" onClick={() => setModalState(null)} className="pointer-events-auto bg-white border border-slate-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 pt-2 overflow-y-auto max-h-[80vh]">
              <div className="text-center mb-6">
                <h2 className={`text-lg font-black uppercase ${modalState.person.gender === 'wanita' ? 'text-red-600' : 'text-slate-800'}`}>{modalState.person.name}</h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">{modalState.person.location || 'Tc Jakarta'}</p>

                <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                  <span className={`px-2 py-1 text-[8px] font-black uppercase rounded-lg tracking-wider border ${modalState.person.status === 'aktif' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : modalState.person.status === 'lulus' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-rose-100 text-rose-700 border-rose-200'}`}>
                    Status: {modalState.person.status === 'lulus' ? `Lulus${modalState.person.lulusBranch ? ' - ' + modalState.person.lulusBranch : ''}` : modalState.person.status === 'resign' ? 'Resign' : 'Aktif'}
                  </span>
                  <span className={`px-2 py-1 text-[8px] font-black uppercase rounded-lg tracking-wider border ${modalState.person.tipe === 'eks' ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-teal-100 text-teal-700 border-teal-200'}`}>
                    {modalState.person.tipe === 'eks' ? (modalState.person.eksOrigin ? `Eks ${modalState.person.eksOrigin}` : 'Eks') : 'Baru'}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                  <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-200 pb-2 mb-3">Informasi Personal</h3>

                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500">No. HP / WA</span>
                    <span className="text-[11px] font-black text-slate-700">{modalState.person.phone || '-'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500">Jenis Kelamin</span>
                    <span className="text-[11px] font-black text-slate-700 capitalize">{modalState.person.gender || 'Pria'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500">NIK</span>
                    <span className="text-[11px] font-black text-slate-700">{modalState.person.nik || '-'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500">Referensi</span>
                    <span className="text-[11px] font-black text-slate-700 uppercase">{modalState.person.refrensi || '-'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-500">Tgl Masuk Training</span>
                    <span className="text-[11px] font-black text-slate-700">
                      {modalState.person.trainingStartDate
                        ? new Date(modalState.person.trainingStartDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                        : (modalState.person.id && !isNaN(parseInt(modalState.person.id.split('-')[0]))
                          ? new Date(parseInt(modalState.person.id.split('-')[0])).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                          : '-')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 rounded-b-[32px] flex space-x-2">
              {modalState.person.phone && (
                <button type="button" onClick={() => openWhatsApp(modalState.person.name, modalState.person.phone)} className="flex-1 py-3.5 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-emerald-100 active:scale-95 transition-all flex justify-center items-center space-x-1.5">
                  <MessageCircle size={14} /><span>Hubungi</span>
                </button>
              )}
              <button type="button" onClick={() => setModalState(null)} className="flex-[1.5] py-3.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-slate-800 active:scale-95 transition-all">
                Tutup Profil
              </button>
            </div>
          </div>
        </div>
      )}

      {publicSpeakingModal && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-sky-200 w-full max-w-sm flex flex-col max-h-[85vh] relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-sky-200 bg-sky-100 text-sky-700 shadow-sm">
                Public Speaking: {publicSpeakingModal.person.name}
              </div>
              <button type="button" onClick={() => setPublicSpeakingModal(null)} className="pointer-events-auto bg-white border border-sky-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>

            <div className="px-6 pb-2 overflow-y-auto flex-1 space-y-4 pt-4">
              <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-2">Pilih Materi Public Speaking yang sudah diikuti:</p>

              <div className="space-y-3">
                {PUBLIC_SPEAKING_MODULES.map(modul => {
                  const psData = publicSpeakingModal.person.publicSpeaking || {};
                  const isChecked = psData[modul.key] === true;
                  return (
                    <div
                      key={modul.key}
                      onClick={async () => {
                        const updatedPS = {
                          ...psData,
                          [modul.key]: !isChecked
                        };
                        setPublicSpeakingModal(prev => ({
                          ...prev,
                          person: { ...prev.person, publicSpeaking: updatedPS }
                        }));
                        try {
                          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', publicSpeakingModal.person.id), {
                            publicSpeaking: updatedPS
                          });
                          showNotification(isChecked ? `Materi ${modul.label} dibatalkan` : `Materi ${modul.label} ditandai selesai`);
                        } catch (err) {
                          showNotification("Gagal memperbarui status", "error");
                        }
                      }}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${isChecked ? 'bg-sky-50 border-sky-300 border-b-[4px] shadow-xs' : 'bg-slate-50 border-slate-200 border-b-[4px] hover:bg-slate-100'}`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className={`text-xs font-black uppercase ${isChecked ? 'text-sky-700' : 'text-slate-700'}`}>{modul.label}</span>
                        {isChecked && <span className="text-[10px] text-blue-500 font-black">✓</span>}
                      </div>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${isChecked ? 'bg-blue-500 border-blue-600 text-white shadow-sm' : 'bg-white border-slate-300 text-transparent'}`}>
                        <Check size={14} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 rounded-b-3xl">
              <button type="button" onClick={() => setPublicSpeakingModal(null)} className="w-full py-3.5 bg-sky-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all hover:bg-sky-500">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {progressModal && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-indigo-200 w-full max-w-sm flex flex-col max-h-[85vh] relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-indigo-200 bg-indigo-100 text-indigo-700 shadow-sm">
                Update Progres: {progressModal.person.name}
              </div>
              <button type="button" onClick={() => setProgressModal(null)} className="pointer-events-auto bg-white border border-indigo-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>

            <div className="px-6 pb-2 overflow-y-auto flex-1 space-y-4 pt-4">
              <div className="space-y-3">
                {TRAINING_MODULES.map(modul => {
                  const isChecked = progressModal.progress[modul.key] === true;
                  return (
                    <div
                      key={modul.key}
                      onClick={async () => {
                        const updatedProgress = {
                          ...progressModal.progress,
                          [modul.key]: !isChecked
                        };
                        setProgressModal(prev => ({
                          ...prev,
                          progress: updatedProgress
                        }));
                        try {
                          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'master_list', progressModal.person.id), {
                            progress: updatedProgress
                          });
                          showNotification(isChecked ? `Progres ${modul.label} dibatalkan` : `Progres ${modul.label} ditandai selesai`);
                        } catch (err) {
                          showNotification("Gagal memperbarui status", "error");
                        }
                      }}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${isChecked ? 'bg-indigo-50 border-indigo-300 border-b-[4px] shadow-xs' : 'bg-slate-50 border-slate-200 border-b-[4px] hover:bg-slate-100'}`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className={`text-xs font-black uppercase ${isChecked ? 'text-indigo-700' : 'text-slate-700'}`}>{modul.label}</span>
                        {isChecked && <span className="text-[10px] text-blue-500 font-black">✓</span>}
                      </div>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${isChecked ? 'bg-blue-500 border-blue-600 text-white shadow-sm' : 'bg-white border-slate-300 text-transparent'}`}>
                        <Check size={14} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 rounded-b-3xl">
              <button type="button" onClick={() => setProgressModal(null)} className="w-full py-3.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all hover:bg-indigo-500">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {modalState?.type === 'summary_absensi' && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl border-2 border-blue-200 w-full max-w-sm flex flex-col relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-200 bg-blue-50 text-blue-700 shadow-sm">
                Rangkuman Harian
              </div>
              <button type="button" onClick={() => setModalState(null)} className="pointer-events-auto bg-white border border-blue-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 pt-4 text-center">
              <textarea readOnly value={modalState.text} className="w-full h-64 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold outline-none resize-none whitespace-pre-wrap leading-relaxed" />
            </div>

            <div className="p-4 bg-white border-t border-slate-100 rounded-b-[32px] flex space-x-2">
              <button type="button" onClick={() => {
                const textArea = document.createElement("textarea"); textArea.value = modalState.text; document.body.appendChild(textArea);
                textArea.select();
                try { document.execCommand('copy'); showNotification(`Rekapan disalin ke clipboard!`); }
                catch (err) { showNotification("Gagal menyalin rekapan", "error"); }
                document.body.removeChild(textArea);
              }} className="flex-1 py-3.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-blue-500 active:scale-95 transition-all flex justify-center items-center space-x-1.5">
                <Copy size={14} /><span>Salin</span>
              </button>
              <button type="button" onClick={() => setModalState(null)} className="flex-1 py-3.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-slate-800 active:scale-95 transition-all">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {showProgressSummary && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[28px] shadow-2xl border-2 border-purple-200 w-full max-w-2xl flex flex-col relative pt-8 animate-in zoom-in-95 max-h-[92vh]">
            <div className="absolute -top-4 left-0 right-0 px-4 sm:px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-purple-200 bg-purple-50 text-purple-700 shadow-sm">
                Rekapan Progres
              </div>
              <button type="button" onClick={() => setShowProgressSummary(false)} className="pointer-events-auto bg-white border border-purple-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>

            <div className="px-3.5 sm:px-5 pb-4 pt-2 overflow-y-auto flex-1">
              {TRAINING_MODULES.map(module => {
                const filtered = locationMasterList.filter(m => m.progress && m.progress[module.key]);
                const shift1Filtered = filtered.filter(m => getEffectiveShift(m) === 'pagi').sort((a, b) => getHistoryDate(b) - getHistoryDate(a));
                const shift2Filtered = filtered.filter(m => getEffectiveShift(m) === 'sore').sort((a, b) => getHistoryDate(b) - getHistoryDate(a));

                return <ProgressModuleCard key={module.key} module={module} filtered={filtered} shift1Filtered={shift1Filtered} shift2Filtered={shift2Filtered} />;
              })}
            </div>

            <div className="p-3.5 sm:p-4 bg-white border-t border-slate-100 rounded-b-[28px] flex flex-col space-y-2 relative">
              <button type="button" onClick={() => setShowProgressCopyOptions(!showProgressCopyOptions)} className="w-full py-3.5 bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-purple-500 active:scale-95 transition-all flex justify-center items-center space-x-1.5">
                <Copy size={14} /><span>Salin Teks Progres</span>
              </button>
              {showProgressCopyOptions && (
                <div className="absolute bottom-16 left-0 right-0 p-4 bg-white border-t border-slate-100 rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.1)] flex flex-col space-y-2">
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 text-center">Pilih Opsi Salin</div>
                  <button type="button" onClick={() => {
                    let text = `--- REKAPAN PROGRES | ${activeLocation.toUpperCase()} ---\n\n`;
                    TRAINING_MODULES.forEach(module => {
                      const filtered = locationMasterList.filter(m => m.progress && m.progress[module.key]);
                      const shift1Filtered = filtered.filter(m => getEffectiveShift(m) === 'pagi');
                      const shift2Filtered = filtered.filter(m => getEffectiveShift(m) === 'sore');

                      text += `*${module.label.toUpperCase()}*\n`;
                      if (shift1Filtered.length > 0) {
                        text += `Shift 1:\n`;
                        shift1Filtered.forEach((m, idx) => { text += `${idx + 1}. ${m.name}\n`; });
                      }
                      if (shift2Filtered.length > 0) {
                        text += `Shift 2:\n`;
                        shift2Filtered.forEach((m, idx) => { text += `${idx + 1}. ${m.name}\n`; });
                      }
                      if (shift1Filtered.length === 0 && shift2Filtered.length === 0) {
                        text += `(Belum ada)\n`;
                      }
                      text += `\n`;
                    });
                    const textArea = document.createElement("textarea"); textArea.value = text; document.body.appendChild(textArea);
                    textArea.select();
                    try { document.execCommand('copy'); showNotification(`Rekapan progres disalin!`); }
                    catch (err) { showNotification("Gagal menyalin rekapan", "error"); }
                    document.body.removeChild(textArea);
                    setShowProgressCopyOptions(false);
                  }} className="w-full py-3 bg-purple-50 text-purple-700 border border-purple-200 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-purple-100 active:scale-95 transition-all">Salin Semua (Gabung)</button>
                  <button type="button" onClick={() => setShowProgressCopyOptions(false)} className="w-full py-2 bg-slate-50 text-slate-500 rounded-xl text-[9px] font-bold uppercase tracking-widest">Batal</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {ppModal && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[28px] shadow-2xl border-2 border-emerald-200 w-full max-w-xs p-6 relative">
            <button type="button" onClick={() => setPpModal(null)} className="absolute top-4 right-4 p-1.5 bg-slate-50 rounded-full text-slate-400 hover:text-rose-500">
              <X size={16} />
            </button>
            <h3 className="text-xs font-black uppercase text-emerald-700 tracking-wider mb-3">
              Daftar PP - {ppModal.day} ({ppModal.shift})
            </h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {ppModal.names.map((name, i) => (
                <div key={i} className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-bold text-slate-700">
                  {i + 1}. {name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isLocationMenuOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-t-[32px] p-6 animate-in slide-in-from-bottom-full duration-300 shadow-2xl relative pb-8 border-t-2 border-slate-200">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6"></div>
            <div className="flex items-center justify-between gap-3 mb-6">
              <button type="button" onClick={() => { setIsLocationMenuOpen(false); handleCopySchedule(); }} className="flex-1 bg-blue-50 text-blue-600 p-3 rounded-xl border-2 border-b-[4px] border-blue-200 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center space-x-2 active:scale-95 shadow-sm"><Copy size={16} /><span className="text-[10px] font-black uppercase">Salin Jadwal</span></button>
              <button type="button" onClick={() => { setIsLocationMenuOpen(false); handleLogout(); }} className="flex-1 bg-rose-50 text-rose-600 p-3 rounded-xl border-2 border-b-[4px] border-rose-200 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center space-x-2 active:scale-95 shadow-sm"><LogOut size={16} /><span className="text-[10px] font-black uppercase">Keluar Admin</span></button>
            </div>
            <h3 className="text-xs font-black uppercase text-slate-800 text-center mb-4 tracking-widest flex items-center justify-center space-x-2 border-t border-slate-100 pt-5"><MapPin size={16} className="text-blue-500" /><span>Pilih Lokasi (TC)</span></h3>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 pb-4">
              <button type="button" onClick={() => { setActiveLocation('Semua Lokasi'); setView('master'); setIsLocationMenuOpen(false); }} className={`w-full p-4 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all text-left ${activeLocation === 'Semua Lokasi' ? 'bg-slate-900 text-white border-slate-800 shadow-lg transform scale-[1.02]' : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'}`}>
                <div className="flex items-center justify-between"><span>TAMPILKAN SEMUA</span>{activeLocation === 'Semua Lokasi' && <div className="bg-blue-500 rounded-full p-1 text-white shadow-sm"><Check size={14} /></div>}</div>
              </button>
              {availableLocations.map(loc => (
                <button key={loc} type="button" onClick={() => { setActiveLocation(loc); setView('master'); setIsLocationMenuOpen(false); }} className={`w-full p-4 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all text-left ${activeLocation === loc ? 'bg-slate-900 text-white border-slate-800 shadow-lg transform scale-[1.02]' : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'}`}>
                  <div className="flex items-center justify-between"><span>{loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span>{activeLocation === loc && <div className="bg-blue-500 rounded-full p-1 text-white shadow-sm"><Check size={14} /></div>}</div>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setIsLocationMenuOpen(false)} className="absolute top-4 right-4 p-2 bg-slate-50 border border-slate-100 text-slate-400 rounded-full hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all shadow-sm"><X size={16} /></button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] px-6 py-3 flex justify-between items-center z-40 pb-safe">
        <div className="flex justify-center flex-1">
          <button
            type="button"
            onClick={() => {
              setMasterTab('aktif');
              setSearchInput('');
              setSearchQuery('');
              handleTabChange('master');
            }}
            className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ease-in-out relative ${view === 'master' && masterTab === 'aktif' ? 'text-blue-600 bg-blue-50 scale-110 shadow-sm' : 'text-slate-400 hover:text-blue-500 hover:bg-slate-50'}`}
          >
            <UserCheck size={22} className={view === 'master' && masterTab === 'aktif' ? 'animate-bounce' : ''} />
            <span className="text-[9px] font-black uppercase mt-1 tracking-wider">Aktif</span>
          </button>
        </div>
        <div className="flex justify-center flex-1">
          <button type="button" onClick={() => handleTabChange('absensi')} className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ease-in-out relative ${view === 'absensi' ? 'text-emerald-600 bg-emerald-50 scale-110 shadow-sm' : 'text-slate-400 hover:text-emerald-500 hover:bg-slate-50'}`}>
            <ClipboardList size={22} className={view === 'absensi' ? 'animate-bounce' : ''} />
            <span className="text-[9px] font-black uppercase mt-1 tracking-wider">Absensi</span>
          </button>
        </div>
        <div className="flex justify-center flex-1 relative -top-6">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setModalState({ type: 'add_master' });
              setNewName('');
              setNewPhone('');
              setNewShiftPref('pagi');
              setNewGender('pria');
              setNewType('baru');
              setNewEksOrigin('');
              setNewNik('');
              setNewRefrensi('');
              setAddMode('single');
              setBulkInput('');
              setNewLocation(activeLocation === 'Semua Lokasi' ? 'Tc Jakarta' : activeLocation);
              setNewTrainingStartDate(getTodayDateString());
            }}
            className="flex flex-col items-center p-4 rounded-full transition-all duration-300 bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-500/40 hover:scale-105 active:scale-95 cursor-pointer z-50"
            title="Tambah Cater Baru"
          >
            <UserPlus size={24} />
          </button>
        </div>
        <div className="flex justify-center flex-1">
          <button type="button" onClick={() => setIsLocationMenuOpen(true)} className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ease-in-out ${isLocationMenuOpen ? 'text-amber-600 bg-amber-50 scale-110 shadow-sm' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-50'}`}>
            <div className="relative"><Menu size={22} className={isLocationMenuOpen ? 'animate-bounce' : ''} />{unassignedCount > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white animate-pulse"></span>}</div>
            <span className="text-[9px] font-black uppercase mt-1 tracking-wider">Lokasi</span>
          </button>
        </div>
        <div className="flex justify-center flex-1">
          <button
            type="button"
            onClick={() => {
              setMasterTab('riwayat');
              setSearchInput('');
              setSearchQuery('');
              handleTabChange('master');
            }}
            className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ease-in-out relative ${view === 'master' && masterTab !== 'aktif' ? 'text-purple-600 bg-purple-50 scale-110 shadow-sm' : 'text-slate-400 hover:text-purple-500 hover:bg-slate-50'}`}
          >
            <Users size={22} className={view === 'master' && masterTab !== 'aktif' ? 'animate-bounce' : ''} />
            <span className="text-[9px] font-black uppercase mt-1 tracking-wider">Data</span>
          </button>
        </div>
      </nav>

      {(modalState?.type === 'add_master' || modalState?.type === 'master_edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className={`bg-white rounded-[32px] shadow-2xl border-2 ${modalState.type === 'master_edit' ? 'border-blue-200' : 'border-indigo-200'} w-full max-w-xs flex flex-col relative pt-8 animate-in zoom-in-95`}>
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className={`pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${modalState.type === 'master_edit' ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-indigo-200 bg-indigo-50 text-indigo-700'} shadow-sm`}>
                {modalState.type === 'master_edit' ? 'Edit Data Cater' : 'Tambah Cater'}
              </div>
              <button type="button" onClick={closeModal} className={`pointer-events-auto bg-white border ${modalState.type === 'master_edit' ? 'border-blue-200' : 'border-indigo-200'} rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all`}>
                <X size={16} />
              </button>
            </div>
            <div className="p-6 pt-2 max-h-[85vh] overflow-y-auto">
              <form onSubmit={handleModalSubmit} className="space-y-3">
                <div className="space-y-3">
                  {modalState.type === 'add_master' && (
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                      <button type="button" onClick={() => setAddMode('single')} className={`flex-1 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all ${addMode === 'single' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}>Satu per Satu</button>
                      <button type="button" onClick={() => setAddMode('bulk')} className={`flex-1 py-1.5 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all flex justify-center items-center space-x-1 ${addMode === 'bulk' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-slate-200'}`}><ListPlus size={14} /><span>Masal</span></button>
                    </div>
                  )}

                  {(modalState.type === 'master_edit' || addMode === 'single') ? (
                    <div className="space-y-2.5 animate-in fade-in slide-in-from-left-2 duration-300">
                      <div>
                        <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Nama Lengkap</label>
                        <input autoFocus type="text" value={newName} onChange={(e) => setNewName(e.target.value.toUpperCase())} className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors uppercase" placeholder="NAMA LENGKAP" required />
                      </div>
                      <div>
                        <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">No WA</label>
                        <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors" placeholder="08123456789" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">No NIK</label>
                          <input type="text" value={newNik} onChange={(e) => setNewNik(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors" placeholder="NIK (Opsional)" />
                        </div>
                        <div>
                          <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Referensi</label>
                          <input type="text" value={newRefrensi} onChange={(e) => setNewRefrensi(e.target.value.toUpperCase())} className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors uppercase" placeholder="Referensi" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 animate-in fade-in slide-in-from-right-2 duration-300">
                      <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Daftar Nama (Masal)</label>
                      <textarea className="w-full p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-300 transition-colors resize-none h-24 leading-relaxed uppercase" placeholder={"BUDI\nANDI, 08123456\nSITI - 08987654"} value={bulkInput} onChange={(e) => setBulkInput(e.target.value.toUpperCase())} required />
                    </div>
                  )}

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Lokasi</label>
                    <select value={newLocation} onChange={(e) => setNewLocation(e.target.value)} className="w-full py-2 px-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors text-slate-600">
                      {availableLocations.map((loc) => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Tgl Masuk</label>
                    <input type="date" value={newTrainingStartDate} onChange={(e) => setNewTrainingStartDate(e.target.value)} className="w-full py-2 px-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-bold outline-none focus:border-blue-300 transition-colors text-slate-600 uppercase" required />
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Jenis Kelamin</label>
                    <div className="flex space-x-2">
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="addGender" value="pria" checked={newGender === 'pria'} onChange={(e) => setNewGender(e.target.value)} /><div className="py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider peer-checked:bg-blue-500 peer-checked:text-white peer-checked:border-blue-500 text-slate-400 border-slate-100 transition-all hover:bg-slate-50">Pria</div></label>
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="addGender" value="wanita" checked={newGender === 'wanita'} onChange={(e) => setNewGender(e.target.value)} /><div className="py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider peer-checked:bg-pink-500 peer-checked:text-white peer-checked:border-pink-500 text-slate-400 border-slate-100 transition-all hover:bg-slate-50">Wanita</div></label>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Tipe Cater</label>
                    <div className="flex space-x-2">
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="addType" value="baru" checked={newType === 'baru'} onChange={(e) => setNewType(e.target.value)} /><div className="peer-checked:bg-teal-500 peer-checked:text-white peer-checked:border-teal-500 text-slate-400 border-slate-100 py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider transition-all hover:bg-slate-50">Baru</div></label>
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="addType" value="eks" checked={newType === 'eks'} onChange={(e) => setNewType(e.target.value)} /><div className="py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider peer-checked:bg-purple-500 peer-checked:text-white peer-checked:border-purple-500 text-slate-400 border-slate-100 transition-all hover:bg-slate-50">Eks</div></label>
                    </div>
                    {newType === 'eks' && (<div className="mt-2 animate-in slide-in-from-top-2 fade-in duration-200"><input type="text" value={newEksOrigin} onChange={(e) => setNewEksOrigin(e.target.value.toUpperCase())} placeholder="Eks dari mana? (Contoh: KOKUO)" className="w-full p-2.5 bg-purple-50 border border-purple-200 rounded-xl text-[11px] font-bold outline-none focus:border-purple-400 transition-colors uppercase text-purple-900 placeholder:text-purple-300" required={newType === 'eks'} /></div>)}
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1">Kelompok Shift</label>
                    <div className="flex space-x-2">
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="editShiftPref" value="pagi" checked={newShiftPref === 'pagi'} onChange={(e) => setNewShiftPref(e.target.value)} /><div className="py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider peer-checked:bg-amber-500 peer-checked:text-white peer-checked:border-amber-500 text-slate-400 border-slate-100 transition-all hover:bg-slate-50">Shift Pagi</div></label>
                      <label className="flex-1 cursor-pointer relative"><input type="radio" className="peer sr-only" name="editShiftPref" value="sore" checked={newShiftPref === 'sore'} onChange={(e) => setNewShiftPref(e.target.value)} /><div className="py-1.5 text-center border rounded-lg text-[9px] font-black uppercase tracking-wider peer-checked:bg-indigo-600 peer-checked:text-white peer-checked:border-indigo-600 text-slate-400 border-slate-100 transition-all hover:bg-slate-50">Shift Sore</div></label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col space-y-2 pt-2 mt-4 border-t border-slate-100">
                  <button type="submit" className={`w-full py-3 ${modalState.type === 'master_edit' ? 'bg-blue-600 hover:bg-blue-500' : 'bg-indigo-600 hover:bg-indigo-500'} text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all`}>
                    {modalState.type === 'master_edit' ? 'Simpan Perubahan' : 'Simpan Cater'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {modalState?.type === 'direct_assign' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl border-2 border-blue-200 w-full max-w-xs flex flex-col relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-200 bg-blue-50 text-blue-700 shadow-sm">
                Plot Jadwal Piket
              </div>
              <button type="button" onClick={closeModal} className="pointer-events-auto bg-white border border-blue-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 pt-2">
              <p className="text-[11px] font-bold text-slate-500 mb-4 text-center">
                Pilih hari & shift untuk <strong className="text-slate-800 uppercase">{modalState.person.name}</strong>
              </p>
              <form onSubmit={handleModalSubmit} className="space-y-4">
                <div>
                  <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1.5">Pilih Hari</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDay(d)}
                        className={`py-2 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${selectedDay === d ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'}`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider block mb-1.5">Pilih Shift</label>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelectedShift('morning')}
                      className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${selectedShift === 'morning' ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'}`}
                    >
                      Shift 1 (Pagi)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedShift('afternoon')}
                      className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider border transition-all ${selectedShift === 'afternoon' ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'}`}
                    >
                      Shift 2 (Sore)
                    </button>
                  </div>
                </div>
                <button type="submit" className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all mt-2">
                  Simpan ke Jadwal
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {modalState?.type === 'unassigned_list' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl border-2 border-slate-200 w-full max-w-sm flex flex-col relative pt-8 animate-in zoom-in-95 max-h-[85vh]">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-200 bg-slate-900 text-white shadow-sm">
                Belum Diplot ({unassignedCount})
              </div>
              <button type="button" onClick={closeModal} className="pointer-events-auto bg-white border border-slate-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 pt-2 overflow-y-auto flex-1 space-y-2">
              {unassignedUsersList.map((m, idx) => (
                <div key={m.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 w-4">{idx + 1}.</span>
                    <span className={`text-[11px] font-black truncate ${m.gender === 'wanita' ? 'text-red-600' : 'text-slate-800'}`}>{m.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay('Senin');
                      setSelectedShift(m.shiftPref === 'sore' ? 'afternoon' : 'morning');
                      setModalState({ type: 'direct_assign', person: m });
                    }}
                    className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[8px] font-black uppercase tracking-wider shadow-xs active:scale-95 shrink-0"
                  >
                    Plot
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {modalState?.type === 'duplicate_alert' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl border-2 border-amber-200 w-full max-w-xs flex flex-col relative pt-8 animate-in zoom-in-95">
            <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-amber-200 bg-amber-100 text-amber-700 shadow-sm">
                Nama Sudah Terdaftar
              </div>
              <button type="button" onClick={() => setModalState(modalState.previousState || null)} className="pointer-events-auto bg-white border border-amber-200 rounded-full p-1.5 shadow-sm text-slate-400 hover:text-rose-500 active:scale-95 transition-all">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 pt-3 text-center space-y-3">
              <p className="text-xs font-black text-slate-800 uppercase">{modalState.data.name}</p>
              <p className="text-[10px] font-bold text-slate-500 leading-relaxed">
                Sudah terdaftar di <strong>{modalState.data.location}</strong> dengan status <strong className="uppercase">{modalState.data.status}</strong> ({modalState.data.schedule}).
              </p>
              <button
                type="button"
                onClick={() => setModalState(modalState.previousState || null)}
                className="w-full py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md active:scale-95 transition-all"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
        }
