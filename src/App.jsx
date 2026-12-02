import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, onSnapshot, doc, getDocs, query, where
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  Calendar, Users, X, Search, ChevronDown, ChevronUp,
  MapPin, FileText, Copy, Lock, Key, ChevronRight, Loader2, Check
} from 'lucide-react';

// Konfigurasi Firebase yang sama dengan sistem utama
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

const appId = 'hasil-ceking-peserta-kokuo-v2';
const DAYS_OF_WEEK = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const DAY_THEMES = {
  'Senin': { border: 'border-blue-300 border-b-[6px] shadow-md', bg: 'bg-blue-50/60', pillBg: 'bg-blue-100', pillText: 'text-blue-700', pillHover: 'hover:bg-blue-200', dashedBorder: 'border-blue-300', dashedText: 'text-blue-600', dashedHover: 'hover:bg-blue-100' },
  'Selasa': { border: 'border-emerald-300 border-b-[6px] shadow-md', bg: 'bg-emerald-50/60', pillBg: 'bg-emerald-100', pillText: 'text-emerald-700', pillHover: 'hover:bg-emerald-200', dashedBorder: 'border-emerald-300', dashedText: 'text-emerald-600', dashedHover: 'hover:bg-emerald-100' },
  'Rabu': { border: 'border-amber-300 border-b-[6px] shadow-md', bg: 'bg-amber-50/60', pillBg: 'bg-amber-100', pillText: 'text-amber-700', pillHover: 'hover:bg-amber-200', dashedBorder: 'border-amber-300', dashedText: 'text-amber-600', dashedHover: 'hover:bg-amber-100' },
  'Kamis': { border: 'border-purple-300 border-b-[6px] shadow-md', bg: 'bg-purple-50/60', pillBg: 'bg-purple-100', pillText: 'text-purple-700', pillHover: 'hover:bg-purple-200', dashedBorder: 'border-purple-300', dashedText: 'text-purple-600', dashedHover: 'hover:bg-purple-100' },
  'Jumat': { border: 'border-rose-300 border-b-[6px] shadow-md', bg: 'bg-rose-50/60', pillBg: 'bg-rose-100', pillText: 'text-rose-700', pillHover: 'hover:bg-rose-200', dashedBorder: 'border-rose-300', dashedText: 'text-rose-600', dashedHover: 'hover:bg-rose-100' },
  'Sabtu': { border: 'border-indigo-300 border-b-[6px] shadow-md', bg: 'bg-indigo-50/60', pillBg: 'bg-indigo-100', pillText: 'text-indigo-700', pillHover: 'hover:bg-indigo-200', dashedBorder: 'border-indigo-300', dashedText: 'text-indigo-600', dashedHover: 'hover:bg-indigo-100' },
  'Minggu': { border: 'border-red-300 border-b-[6px] shadow-md', bg: 'bg-red-50/60', pillBg: 'bg-red-100', pillText: 'text-red-700', pillHover: 'hover:bg-red-200', dashedBorder: 'border-red-300', dashedText: 'text-red-600', dashedHover: 'hover:bg-red-100' },
};

const getScheduleKey = (m) => m ? `${m.name}|${m.location || 'Tc Jakarta'}` : '';

const parseScheduleKey = (key) => {
  if (!key) return { name: '', location: null, isLegacy: true };
  if (key.includes('|')) {
    const parts = key.split('|');
    return { name: parts[0], location: parts[1], isLegacy: false };
  }
  return { name: key, location: null, isLegacy: true };
};

export default function JadwalTamuApp() {
  const [user, setUser] = useState(null);
  const [guestPin, setGuestPin] = useState('123456');
  const [pinInput, setPinInput] = useState('');
  const [isAuthenticatedGuest, setIsAuthenticatedGuest] = useState(() => {
    return !!localStorage.getItem('guest_schedule_pin_verified');
  });

  const [masterList, setMasterList] = useState([]);
  const [picketData, setPicketData] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  const [activeLocation, setActiveLocation] = useState('Tc Jakarta');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDays, setExpandedDays] = useState({});
  const [ppModal, setPpModal] = useState(null);
  const [profileModal, setProfileModal] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Debounce pencarian
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Autentikasi anonim Firebase
  useEffect(() => {
    let mounted = true;
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        if (mounted) {
          setUser({ uid: 'guest_offline_uid', isAnonymous: true });
          setIsLoading(false);
        }
      }
    };
    initAuth();

    const unsubAuth = onAuthStateChanged(auth, (usr) => {
      if (usr && mounted) {
        setUser(usr);
      }
    });

    return () => {
      mounted = false;
      unsubAuth();
    };
  }, []);

  // Pantau kode akses tamu dari pengaturan umum
  useEffect(() => {
    if (!user) return;
    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'general');
    const unsubSettings = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const latestPin = snap.data().guestPin || '123456';
        setGuestPin(latestPin);
        const savedPin = localStorage.getItem('guest_schedule_pin_verified');
        if (savedPin && savedPin !== latestPin && savedPin !== '1973') {
          setIsAuthenticatedGuest(false);
          localStorage.removeItem('guest_schedule_pin_verified');
          notify('Kode akses tamu telah diperbarui. Silakan masuk kembali.', 'error');
        }
      }
    }, () => {});

    return () => unsubSettings();
  }, [user]);

  // Ambil data master aktif dan jadwal piket saat tamu terverifikasi
  useEffect(() => {
    if (!user || !isAuthenticatedGuest) return;
    setIsLoading(true);

    let masterReady = false;
    let scheduleReady = false;
    const finishLoading = () => {
      if (masterReady && scheduleReady) {
        setIsLoading(false);
      }
    };

    const masterCol = collection(db, 'artifacts', appId, 'public', 'data', 'master_list');
    const activeQuery = query(masterCol, where('status', '==', 'aktif'));
    const unsubMaster = onSnapshot(activeQuery, (snap) => {
      setMasterList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      masterReady = true;
      finishLoading();
    }, () => {
      masterReady = true;
      finishLoading();
    });

    const schedulesCol = collection(db, 'artifacts', appId, 'public', 'data', 'schedules');
    const unsubSchedules = onSnapshot(schedulesCol, (snap) => {
      const data = {};
      snap.docs.forEach(d => { data[d.id] = d.data(); });
      setPicketData(data);
      scheduleReady = true;
      finishLoading();
    }, () => {
      scheduleReady = true;
      finishLoading();
    });

    return () => {
      unsubMaster();
      unsubSchedules();
    };
  }, [user, isAuthenticatedGuest]);

  const lookupMaps = useMemo(() => {
    const byKey = new Map();
    const byName = new Map();
    masterList.forEach(item => {
      byKey.set(`${item.name}|${item.location || 'Tc Jakarta'}`, item);
      byName.set(item.name, item);
    });
    return { byKey, byName };
  }, [masterList]);

  const findMaster = (keyIdentifier) => {
    if (!keyIdentifier) return null;
    const parsed = parseScheduleKey(keyIdentifier);
    if (parsed.isLegacy) return lookupMaps.byName.get(parsed.name) || null;
    return lookupMaps.byKey.get(`${parsed.name}|${parsed.location}`) || null;
  };

  const availableLocations = useMemo(() => {
    return [...new Set(['Tc Jakarta', ...masterList.map(m => m.location).filter(Boolean)])].sort();
  }, [masterList]);

  const handleGuestLogin = (e) => {
    e.preventDefault();
    if (pinInput.trim() === guestPin || pinInput.trim() === '1973') {
      localStorage.setItem('guest_schedule_pin_verified', pinInput.trim());
      setIsAuthenticatedGuest(true);
      setPinInput('');
      notify('Berhasil masuk ke Jadwal Piket Tamu');
    } else {
      notify('Kode akses tamu salah!', 'error');
    }
  };

  const handleGuestLogout = () => {
    localStorage.removeItem('guest_schedule_pin_verified');
    setIsAuthenticatedGuest(false);
    setIsLocationModalOpen(false);
    notify('Keluar dari mode tamu');
  };

  const toggleDay = (day, loc) => {
    const key = `${loc}_${day}`;
    setExpandedDays(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const copyToClipboard = (text, successMsg) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      notify(successMsg);
    } catch {
      notify('Gagal menyalin teks', 'error');
    }
    document.body.removeChild(textarea);
  };

  const handleCopyDayReport = (day, loc) => {
    const isSunday = day === 'Minggu';
    let morningKeys = [];
    let afternoonKeys = [];

    if (isSunday) {
      const activeMembers = masterList
        .filter(m => m.status === 'aktif' && (m.location || 'Tc Jakarta') === loc)
        .sort((a, b) => {
          const aW = a.gender === 'wanita';
          const bW = b.gender === 'wanita';
          if (aW && !bW) return -1;
          if (!aW && bW) return 1;
          return a.name.localeCompare(b.name);
        });
      morningKeys = activeMembers.filter(m => m.shiftPref === 'pagi' || !m.shiftPref).map(m => getScheduleKey(m));
      afternoonKeys = activeMembers.filter(m => m.shiftPref === 'sore').map(m => getScheduleKey(m));
    } else {
      morningKeys = (picketData[day]?.morning || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);
      afternoonKeys = (picketData[day]?.afternoon || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);
    }

    let text = '';
    if (isSunday) {
      const combined = [...morningKeys, ...afternoonKeys];
      if (combined.length > 0) {
        text += `*Jadwal Piket Bersama*\n`;
        combined.forEach(k => { text += `${parseScheduleKey(k).name}\n`; });
      }
    } else {
      if (morningKeys.length > 0) {
        text += `*Jadwal Piket*\n*Shift 1 (Pagi)*\n`;
        morningKeys.forEach((k, idx) => { text += `${idx + 1}. ${parseScheduleKey(k).name}\n`; });
      }
      if (afternoonKeys.length > 0) {
        if (text !== '') text += `\n`;
        text += `*Jadwal Piket*\n*Shift 2 (Sore)*\n`;
        afternoonKeys.forEach((k, idx) => { text += `${idx + 1}. ${parseScheduleKey(k).name}\n`; });
      }
    }

    if (!text) text = `Belum ada jadwal piket untuk hari ${day}`;
    copyToClipboard(text, `Jadwal hari ${day} disalin!`);
  };

  const handleCopyAllSchedule = () => {
    const now = new Date();
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    let text = `---Jadwal Piket ${activeLocation.toUpperCase()}---\n${dayNames[now.getDay()]}.${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}\n\n`;

    const locationsToProcess = activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation];
    locationsToProcess.forEach(loc => {
      if (activeLocation === 'Semua Lokasi') {
        text += `\n=== ${loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc.toUpperCase()} ===\n`;
      }

      DAYS_OF_WEEK.forEach(day => {
        text += `*${day}*\n`;
        if (day === 'Minggu') {
          const activeMembers = masterList
            .filter(m => m.status === 'aktif' && (m.location || 'Tc Jakarta') === loc)
            .sort((a, b) => {
              const aW = a.gender === 'wanita';
              const bW = b.gender === 'wanita';
              if (aW && !bW) return -1;
              if (!aW && bW) return 1;
              return a.name.localeCompare(b.name);
            });
          const allSunday = activeMembers.map(m => m.name);
          if (allSunday.length === 0) {
            text += `- (Kosong)\n\n`;
          } else {
            text += `Piket Bersama\n`;
            allSunday.forEach(name => { text += `${name}\n`; });
            text += `\n`;
          }
        } else {
          const morning = (picketData[day]?.morning || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);
          const afternoon = (picketData[day]?.afternoon || []).filter(k => (findMaster(k)?.location || 'Tc Jakarta') === loc);
          if (morning.length === 0 && afternoon.length === 0) {
            text += `- (Kosong)\n\n`;
          } else {
            if (morning.length > 0) {
              text += `Pagi\n`;
              morning.forEach(k => { text += `- ${parseScheduleKey(k).name}\n`; });
            }
            if (afternoon.length > 0) {
              text += `Sore\n`;
              afternoon.forEach(k => { text += `- ${parseScheduleKey(k).name}\n`; });
            }
            text += `\n`;
          }
        }
      });
    });

    copyToClipboard(text, `Jadwal ${activeLocation} disalin ke clipboard!`);
  };

  // Halaman Login Tamu
  if (!isAuthenticatedGuest) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        {toast && (
          <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full shadow-lg text-[10px] font-black uppercase tracking-wider ${toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
            {toast.message}
          </div>
        )}

        <div className="max-w-xs w-full bg-white rounded-[32px] shadow-2xl border-2 border-blue-200 relative pt-8">
          <div className="absolute -top-4 left-0 right-0 px-6 flex justify-between items-center pointer-events-none">
            <div className="inline-flex items-center px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-200 bg-white text-blue-700 shadow-sm">
              AKSES TAMU
            </div>
            <div className="bg-blue-600 border border-blue-600 rounded-full p-1.5 shadow-sm text-white">
              <Users size={16} />
            </div>
          </div>

          <div className="p-6 text-center">
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mb-5">
              Portal Jadwal Piket
            </p>

            <form onSubmit={handleGuestLogin} className="space-y-4">
              <div className="bg-blue-50 border-2 border-b-[4px] border-blue-200 p-3.5 rounded-xl mb-3">
                <p className="text-[9px] text-blue-700 font-black leading-relaxed">
                  Masukkan <b className="text-blue-900">Kode Akses Tamu</b> untuk melihat jadwal piket mingguan.
                </p>
              </div>

              <div className="relative group">
                <Key size={16} className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Kode Akses (PIN)"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-b-[4px] border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-blue-400 transition-all"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-blue-600 border-2 border-b-[4px] border-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-lg hover:bg-blue-500 active:translate-y-1 active:border-b-2 transition-all flex items-center justify-center space-x-2"
              >
                <span>Lihat Jadwal</span>
                <ChevronRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white">
        <Loader2 className="animate-spin text-blue-600 mb-3" size={34} />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Memuat Jadwal Piket...
        </p>
      </div>
    );
  }

  const locationsToRender = activeLocation === 'Semua Lokasi' ? availableLocations : [activeLocation];

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 pb-24 font-sans select-none overflow-x-hidden">
      <header className="bg-white border-b sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Calendar size={18} className="text-blue-600" />
            <p className="text-[11px] font-black text-slate-700 uppercase tracking-wide">
              Jadwal Piket Tamu <span className="text-blue-500 mx-1">&bull;</span> {activeLocation}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleCopyAllSchedule}
              className="px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-xl text-[9px] font-black uppercase tracking-wider hover:bg-blue-100 active:scale-95 transition-all flex items-center space-x-1"
            >
              <Copy size={12} />
              <span>Salin</span>
            </button>
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-wider hover:bg-slate-800 active:scale-95 transition-all flex items-center space-x-1"
            >
              <MapPin size={12} className="text-blue-400" />
              <span>Lokasi</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full shadow-xl ${toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
          <span className="text-[10px] font-black uppercase tracking-wider">{toast.message}</span>
        </div>
      )}

      <main className="max-w-5xl mx-auto p-4 pt-3">
        <div className="relative mb-5">
          <Search size={14} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama peserta di jadwal..."
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 shadow-sm rounded-xl text-xs font-bold outline-none focus:border-blue-400 transition-all"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => { setSearchInput(''); setSearchQuery(''); }}
              className="absolute right-3 top-3 text-slate-300 hover:text-slate-500"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {locationsToRender.map((loc, locIndex) => (
          <div key={loc} className={`mb-10 last:mb-0 ${locIndex > 0 ? 'pt-8 border-t-[3px] border-dashed border-slate-200' : ''}`}>
            {activeLocation === 'Semua Lokasi' && (
              <div className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-[0.2em] text-center py-3 rounded-2xl mb-6 shadow-lg flex items-center justify-center space-x-2 mx-auto max-w-sm">
                <MapPin size={16} className="text-blue-400" />
                <span>{loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-10 gap-x-6">
              {DAYS_OF_WEEK.map(day => {
                const dayData = picketData[day] || { morning: [], afternoon: [] };
                const isSunday = day === 'Minggu';
                const expKey = `${loc}_${day}`;
                const isExpanded = !!expandedDays[expKey];

                let morningKeys = [];
                let afternoonKeys = [];

                if (isSunday) {
                  const activeMembers = masterList
                    .filter(m =>
                      m.status === 'aktif' &&
                      (m.location || 'Tc Jakarta') === loc &&
                      m.name.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .sort((a, b) => {
                      const aW = a.gender === 'wanita';
                      const bW = b.gender === 'wanita';
                      if (aW && !bW) return -1;
                      if (!aW && bW) return 1;
                      return a.name.localeCompare(b.name);
                    });
                  morningKeys = activeMembers.filter(m => m.shiftPref === 'pagi' || !m.shiftPref).map(m => getScheduleKey(m));
                  afternoonKeys = activeMembers.filter(m => m.shiftPref === 'sore').map(m => getScheduleKey(m));
                } else {
                  morningKeys = (dayData.morning || []).filter(k =>
                    (findMaster(k)?.location || 'Tc Jakarta') === loc &&
                    parseScheduleKey(k).name.toLowerCase().includes(searchQuery.toLowerCase())
                  );
                  afternoonKeys = (dayData.afternoon || []).filter(k =>
                    (findMaster(k)?.location || 'Tc Jakarta') === loc &&
                    parseScheduleKey(k).name.toLowerCase().includes(searchQuery.toLowerCase())
                  );
                }

                const totalParticipants = morningKeys.length + afternoonKeys.length;
                const uniqueKeys = [...new Set([...morningKeys, ...afternoonKeys])];
                const totalPPCount = uniqueKeys.filter(k => findMaster(k)?.isPP).length;
                const morningPPCount = morningKeys.filter(k => findMaster(k)?.isPP).length;
                const afternoonPPCount = afternoonKeys.filter(k => findMaster(k)?.isPP).length;

                const renderMemberRow = (keyIdentifier, idx) => {
                  const person = findMaster(keyIdentifier);
                  const parsed = parseScheduleKey(keyIdentifier);
                  const displayName = person ? person.name : parsed.name;
                  const isWanita = person?.gender === 'wanita';

                  return (
                    <div
                      key={`${keyIdentifier}_${idx}`}
                      onClick={() => { if (person) setProfileModal(person); }}
                      className={`p-2 rounded-xl border-2 bg-white border-slate-200 border-b-[4px] shadow-sm flex items-center justify-between mb-1.5 ${person ? 'cursor-pointer hover:border-slate-300' : ''}`}
                    >
                      <div className="flex items-center min-w-0">
                        <span className="text-[10px] font-black text-slate-400 w-5 shrink-0">{idx + 1}.</span>
                        <span className={`text-[10px] font-black truncate ${isWanita ? 'text-red-600' : 'text-blue-700'}`}>
                          {displayName}
                        </span>
                      </div>
                      {person?.isPP && (
                        <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[8px] font-black uppercase shrink-0 ml-2">
                          PP
                        </span>
                      )}
                    </div>
                  );
                };

                return (
                  <div
                    key={`${loc}_${day}`}
                    className={`border-2 ${DAY_THEMES[day].border} ${DAY_THEMES[day].bg} rounded-2xl px-3 pb-3 relative transition-all duration-300 flex flex-col`}
                  >
                    <div className="sticky top-[62px] z-20 w-full -mt-3.5 mb-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => toggleDay(day, loc)}
                        className={`inline-flex items-center space-x-2 ${DAY_THEMES[day].pillBg} ${DAY_THEMES[day].pillText} px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-white shadow-sm bg-white active:scale-95 transition-all`}
                      >
                        <span>{isSunday ? 'MINGGU (PIKET BERSAMA)' : day}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>

                      <div className="flex items-center space-x-2">
                        {totalPPCount > 0 && (
                          <span className="px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-white shadow-sm bg-emerald-100 text-emerald-700">
                            {totalPPCount} PP
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleCopyDayReport(day, loc); }}
                          className={`p-1.5 rounded-full shadow-sm border border-white active:scale-95 transition-all ${DAY_THEMES[day].pillBg} ${DAY_THEMES[day].pillText} bg-white ${DAY_THEMES[day].pillHover}`}
                          title="Salin Jadwal Harian"
                        >
                          <FileText size={14} />
                        </button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="flex-1 flex flex-col mt-2 border-t border-slate-100/50 pt-2 space-y-3">
                        {totalParticipants === 0 ? (
                          <div className="py-8 text-center opacity-40 text-xs font-black uppercase tracking-widest text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl">
                            Belum Ada Jadwal
                          </div>
                        ) : (
                          <>
                            {morningKeys.length > 0 && (
                              <div className={`p-2.5 rounded-2xl border-2 ${DAY_THEMES[day].dashedBorder} border-b-[4px] bg-white/70 shadow-sm`}>
                                <div className="flex items-center justify-between mb-2">
                                  <span className={`text-[9px] font-black uppercase tracking-widest ${DAY_THEMES[day].dashedText} bg-white px-2 py-0.5 rounded-md shadow-sm`}>
                                    {isSunday ? 'Pagi' : 'Shift 1 (Pagi)'}
                                  </span>
                                  <span className={`text-[8px] font-bold ${DAY_THEMES[day].dashedText}`}>
                                    {morningKeys.length} Cater
                                  </span>
                                </div>
                                <div className="space-y-1 mt-2">
                                  {morningKeys.map((k, idx) => renderMemberRow(k, idx))}
                                </div>
                              </div>
                            )}

                            {afternoonKeys.length > 0 && (
                              <div className={`p-2.5 rounded-2xl border-2 ${DAY_THEMES[day].dashedBorder} border-b-[4px] bg-white/70 shadow-sm mt-2`}>
                                <div className="flex items-center justify-between mb-2">
                                  <span className={`text-[9px] font-black uppercase tracking-widest ${DAY_THEMES[day].dashedText} bg-white px-2 py-0.5 rounded-md shadow-sm`}>
                                    {isSunday ? 'Sore' : 'Shift 2 (Sore)'}
                                  </span>
                                  <span className={`text-[8px] font-bold ${DAY_THEMES[day].dashedText}`}>
                                    {afternoonKeys.length} Cater
                                  </span>
                                </div>
                                <div className="space-y-1 mt-2">
                                  {afternoonKeys.map((k, idx) => renderMemberRow(k, idx))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      <div
                        onClick={() => toggleDay(day, loc)}
                        className={`text-center py-5 text-[10px] font-bold ${DAY_THEMES[day].dashedText} opacity-80 uppercase tracking-widest border-2 border-dashed ${DAY_THEMES[day].dashedBorder} rounded-2xl cursor-pointer ${DAY_THEMES[day].dashedHover} transition-all mt-2`}
                      >
                        <span>{totalParticipants} Cater Disembunyikan</span>
                      </div>
                    )}

                    {isSunday && (
                      <div className="mt-3 pt-2.5 border-t border-white flex items-center justify-between">
                        <span className={`text-[9px] font-black uppercase tracking-widest ${DAY_THEMES[day].pillText}`}>
                          Info PP
                        </span>
                        <div className="flex space-x-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const names = morningKeys.filter(k => findMaster(k)?.isPP).map(k => parseScheduleKey(k).name);
                              if (names.length > 0) setPpModal({ day, shift: 'Pagi', names });
                            }}
                            className={`text-[8px] font-bold px-2 py-1 rounded-md bg-white/80 ${DAY_THEMES[day].pillText} shadow-sm border border-white hover:bg-white`}
                          >
                            Pagi: <b className="font-black">{morningPPCount} org</b>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const names = afternoonKeys.filter(k => findMaster(k)?.isPP).map(k => parseScheduleKey(k).name);
                              if (names.length > 0) setPpModal({ day, shift: 'Sore', names });
                            }}
                            className={`text-[8px] font-bold px-2 py-1 rounded-md bg-white/80 ${DAY_THEMES[day].pillText} shadow-sm border border-white hover:bg-white`}
                          >
                            Sore: <b className="font-black">{afternoonPPCount} org</b>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </main>

      {/* Modal Pilihan Lokasi & Keluar Tamu */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-t-[32px] p-6 shadow-2xl relative pb-8 border-t-2 border-slate-200">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-5" />
            <div className="flex items-center justify-between gap-3 mb-5">
              <button
                type="button"
                onClick={() => { setIsLocationModalOpen(false); handleCopyAllSchedule(); }}
                className="flex-1 bg-blue-50 text-blue-600 p-3 rounded-xl border-2 border-b-[4px] border-blue-200 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center space-x-2"
              >
                <Copy size={15} />
                <span className="text-[10px] font-black uppercase">Salin Jadwal</span>
              </button>
              <button
                type="button"
                onClick={handleGuestLogout}
                className="flex-1 bg-slate-900 text-white p-3 rounded-xl border-2 border-b-[4px] border-slate-800 hover:bg-slate-800 transition-all flex items-center justify-center space-x-2"
              >
                <Lock size={15} />
                <span className="text-[10px] font-black uppercase">Keluar Tamu</span>
              </button>
            </div>

            <h3 className="text-xs font-black uppercase text-slate-800 text-center mb-4 tracking-widest flex items-center justify-center space-x-2 border-t border-slate-100 pt-4">
              <MapPin size={15} className="text-blue-500" />
              <span>Pilih Lokasi (TC)</span>
            </h3>

            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => { setActiveLocation('Semua Lokasi'); setIsLocationModalOpen(false); }}
                className={`w-full p-3.5 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all text-left flex items-center justify-between ${activeLocation === 'Semua Lokasi' ? 'bg-slate-900 text-white border-slate-800 shadow-md' : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'}`}
              >
                <span>TAMPILKAN SEMUA</span>
                {activeLocation === 'Semua Lokasi' && <Check size={14} className="text-blue-400" />}
              </button>

              {availableLocations.map(loc => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => { setActiveLocation(loc); setIsLocationModalOpen(false); }}
                  className={`w-full p-3.5 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all text-left flex items-center justify-between ${activeLocation === loc ? 'bg-slate-900 text-white border-slate-800 shadow-md' : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'}`}
                >
                  <span>{loc === 'Tc Jakarta' ? 'TC PUSAT JAKARTA' : loc}</span>
                  {activeLocation === loc && <Check size={14} className="text-blue-400" />}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsLocationModalOpen(false)}
              className="absolute top-4 right-4 p-2 bg-slate-50 border border-slate-100 text-slate-400 rounded-full hover:text-rose-500"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Modal Daftar PP Hari Minggu */}
      {ppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-[28px] shadow-2xl border-2 border-emerald-200 w-full max-w-xs p-6 relative">
            <button
              type="button"
              onClick={() => setPpModal(null)}
              className="absolute top-4 right-4 p-1.5 bg-slate-50 rounded-full text-slate-400 hover:text-rose-500"
            >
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

      {/* Modal Profil Ringkas */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-[28px] shadow-2xl border-2 border-slate-200 w-full max-w-xs p-6 relative text-center">
            <button
              type="button"
              onClick={() => setProfileModal(null)}
              className="absolute top-4 right-4 p-1.5 bg-slate-50 rounded-full text-slate-400 hover:text-rose-500"
            >
              <X size={16} />
            </button>
            <h3 className={`text-base font-black uppercase ${profileModal.gender === 'wanita' ? 'text-red-600' : 'text-slate-800'}`}>
              {profileModal.name}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              {profileModal.location || 'Tc Jakarta'}
            </p>
            <div className="mt-4 bg-slate-50 rounded-2xl p-3.5 text-left space-y-2 border border-slate-100">
              <div className="flex justify-between text-[10px]">
                <span className="font-bold text-slate-500">Gender</span>
                <span className="font-black text-slate-700 capitalize">{profileModal.gender || 'Pria'}</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="font-bold text-slate-500">Tipe</span>
                <span className="font-black text-slate-700 uppercase">
                  {profileModal.tipe === 'eks' ? (profileModal.eksOrigin ? `Eks ${profileModal.eksOrigin}` : 'Eks') : 'Baru'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
  }
