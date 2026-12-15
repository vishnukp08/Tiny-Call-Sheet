import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Film,
  Users,
  Plus,
  Trash2,
  Printer,
  Share2,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Edit3,
  Eye,
  RotateCcw,
  Check,
  AlertCircle,
  Clapperboard
} from 'lucide-react';

// --- CORE UTILITIES & PARSERS (Tested by built-in test runner) ---

export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 9999;
  const cleaned = timeStr.trim().toLowerCase();

  // Handle 24h format: "07:30", "14:15", "7:00"
  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = parseInt(match24[1], 10);
    const m = parseInt(match24[2], 10);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h * 60 + m;
  }

  // Handle 12h format: "7:30 am", "2:15pm", "12:00 pm"
  const match12 = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = match12[2] ? parseInt(match12[2], 10) : 0;
    const period = match12[3];
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      if (period === 'pm' && h !== 12) h += 12;
      if (period === 'am' && h === 12) h = 0;
      return h * 60 + m;
    }
  }

  return 9999;
}

export function normalizeTo24h(timeStr) {
  const mins = timeToMinutes(timeStr);
  if (mins === 9999) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDisplayTime(timeStr) {
  const mins = timeToMinutes(timeStr);
  if (mins === 9999) return timeStr || 'TBD';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function sortItemsByTime(items) {
  return [...items].sort((a, b) => {
    const diff = timeToMinutes(a.time || a.callTime) - timeToMinutes(b.time || b.callTime);
    if (diff !== 0) return diff;
    return String(a.sceneNumber || a.name || '').localeCompare(String(b.sceneNumber || b.name || ''));
  });
}


// --- DEFAULT SAMPLE DATA ---

const DEFAULT_CALL_SHEET = {
  productionTitle: 'MONSOON EXPRESS',
  shootDay: 'Day 04 of 18',
  date: '2026-12-18',
  location: 'Platform 3, Old Ernakulam Junction & Adjacent Chai Stall',
  generalCallTime: '06:30',
  weatherNote: 'Light morning drizzle expected till 08:00. Rain covers on standby.',
  scenes: [
    {
      id: 'sc-1',
      sceneNumber: '14A',
      description: 'EXT. PLATFORM 3 - DAWN — Aarav waits by the tea stall with a battered suitcase.',
      time: '07:15'
    },
    {
      id: 'sc-2',
      sceneNumber: '15',
      description: 'EXT. OVERBRIDGE STAIRS - MORNING — Meera spots Aarav through the commuter rush.',
      time: '09:00'
    },
    {
      id: 'sc-3',
      sceneNumber: '18B',
      description: 'INT. STATION MASTER OFFICE - DAY — Urgent confrontation over the missing parcel log.',
      time: '11:30'
    }
  ],
  cast: [
    { id: 'cast-1', name: 'Rohan Menon', character: 'Aarav', callTime: '06:30' },
    { id: 'cast-2', name: 'Diya Nair', character: 'Meera', callTime: '08:00' },
    { id: 'cast-3', name: 'Suresh Pillai', character: 'Station Master Varghese', callTime: '10:30' }
  ]
};

const STORAGE_KEY = 'tiny_call_sheet_v1';

// --- AUTOMATED TEST SUITE ---

function runUnitTests() {
  const results = [];
  const assert = (name, condition, detail = '') => {
    results.push({ name, passed: Boolean(condition), detail });
  };

  // Test 1: Time parsing 24h & 12h
  assert(
    'Parses 24h and 12h times accurately',
    timeToMinutes('06:30') === 390 &&
      timeToMinutes('2:15 PM') === 855 &&
      timeToMinutes('12:00 am') === 0,
    `06:30=${timeToMinutes('06:30')}, 2:15 PM=${timeToMinutes('2:15 PM')}`
  );

  // Test 2: Chronological sorting
  const unsorted = [
    { id: '1', sceneNumber: '3', time: '14:00' },
    { id: '2', sceneNumber: '1', time: '06:45' },
    { id: '3', sceneNumber: '2', time: '09:30' }
  ];
  const sorted = sortItemsByTime(unsorted);
  assert(
    'Sorts scenes in strict chronological order',
    sorted[0].sceneNumber === '1' && sorted[1].sceneNumber === '2' && sorted[2].sceneNumber === '3',
    `Order: ${sorted.map((s) => s.sceneNumber).join(' -> ')}`
  );

  // Test 4: Invalid time fallback
  assert(
    'Handles malformed time strings without crashing',
    timeToMinutes('TBD') === 9999 && formatDisplayTime('TBD') === 'TBD',
    'Gracefully defaulted to TBD'
  );

  return results;
}

export default function App() {
  const [sheet, setSheet] = useState(() => {
    try {
      // 1. Check URL hash first for shared call sheets
      if (typeof window !== 'undefined' && window.location.hash.startsWith('#data=')) {
        const encoded = window.location.hash.slice(6);
        const decoded = JSON.parse(decodeURIComponent(atob(encoded)));
        if (decoded && decoded.location) return decoded;
      }
      // 2. Fallback to localStorage
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (err) {
      console.error('Failed to load saved sheet:', err);
    }
    return DEFAULT_CALL_SHEET;
  });

  const [mobileTab, setMobileTab] = useState('both'); // 'both' | 'edit' | 'preview'
  const [copiedShare, setCopiedShare] = useState(false);
  const [showTests, setShowTests] = useState(false);
  const [testResults, setTestResults] = useState([]);

  // New Scene form state
  const [newSceneNum, setNewSceneNum] = useState('');
  const [newSceneDesc, setNewSceneDesc] = useState('');
  const [newSceneTime, setNewSceneTime] = useState('');

  // New Cast form state
  const [newCastName, setNewCastName] = useState('');
  const [newCastRole, setNewCastRole] = useState('');
  const [newCastTime, setNewCastTime] = useState('');

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet));
    } catch (err) {
      console.error('Could not save to localStorage:', err);
    }
  }, [sheet]);

  const sortedScenes = useMemo(() => sortItemsByTime(sheet.scenes), [sheet.scenes]);
  const sortedCast = useMemo(() => sortItemsByTime(sheet.cast), [sheet.cast]);

  // Unified timeline combining general call, cast calls, and scenes
  const combinedTimeline = useMemo(() => {
    const events = [];
    if (sheet.generalCallTime) {
      events.push({
        id: 'gen-call',
        time: sheet.generalCallTime,
        type: 'CALL',
        badge: 'CREW CALL',
        title: 'General Crew Call & Breakfast',
        subtitle: sheet.location || 'Basecamp'
      });
    }
    sheet.cast.forEach((c) => {
      events.push({
        id: c.id,
        time: c.callTime,
        type: 'CAST',
        badge: 'CAST CALL',
        title: `${c.name} (${c.character})`,
        subtitle: 'Hair, Makeup & Wardrobe'
      });
    });
    sheet.scenes.forEach((s) => {
      events.push({
        id: s.id,
        time: s.time,
        type: 'SCENE',
        badge: `SC ${s.sceneNumber}`,
        title: s.description,
        subtitle: 'Estimated Shoot Time'
      });
    });
    return sortItemsByTime(events);
  }, [sheet]);

  const updateField = (field, value) => {
    setSheet((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddScene = (e) => {
    e.preventDefault();
    if (!newSceneDesc.trim()) return;
    const item = {
      id: `sc-${Date.now()}`,
      sceneNumber: newSceneNum.trim().toUpperCase() || String(sheet.scenes.length + 1),
      description: newSceneDesc.trim(),
      time: newSceneTime || '8.00' // Default to 8:00 if not provided'
    };
    setSheet((prev) => ({ ...prev, scenes: [...prev.scenes, item] }));
    setNewSceneNum('');
    setNewSceneDesc('');
  };

  const handleDeleteScene = (id) => {
    setSheet((prev) => ({ ...prev, scenes: prev.scenes.filter((s) => s.id !== id) }));
  };

  const handleAddCast = (e) => {
    e.preventDefault();
    if (!newCastName.trim()) return;
    const item = {
      id: `cast-${Date.now()}`,
      name: newCastName.trim(),
      character: newCastRole.trim() || 'Supporting',
      callTime: newCastTime || sheet.generalCallTime || '7:00'
    };
    setSheet((prev) => ({ ...prev, cast: [...prev.cast, item] }));
    setNewCastName('');
    setNewCastRole('');
  };

  const handleDeleteCast = (id) => {
    setSheet((prev) => ({ ...prev, cast: prev.cast.filter((c) => c.id !== id) }));
  };


  const handleShareLink = async () => {
    try {
      const encoded = btoa(encodeURIComponent(JSON.stringify(sheet)));
      const shareUrl = `${window.location.origin}${window.location.pathname}#data=${encoded}`;
      window.history.replaceState(null, '', `#data=${encoded}`);
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch (err) {
      alert('Share link updated in your browser address bar! Copy the URL to share.');
    }
  };

  const handleResetDemo = () => {
    setSheet(DEFAULT_CALL_SHEET);
    window.history.replaceState(null, '', window.location.pathname);
  };

  const handleRunTests = () => {
    setTestResults(runUnitTests());
    setShowTests(true);
  };

  const formattedDate = useMemo(() => {
    if (!sheet.date) return 'Date TBD';
    const [y, m, d] = sheet.date.split('-').map(Number);
    if (!y || !m || !d) return sheet.date;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }, [sheet.date]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 font-sans selection:bg-amber-300 selection:text-stone-950 print:bg-white">
      {/* TOP ACTION BAR (Hidden when printing) */}
      <header className="sticky top-0 z-30 bg-stone-950 text-stone-50 border-b border-stone-800 px-4 py-3 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-amber-400 text-stone-950 flex items-center justify-center font-black">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight uppercase leading-none">
                Tiny Call Sheet
              </h1>
              <p className="text-[11px] text-stone-400 font-mono mt-0.5">
                Auto-saved locally 
              </p>
            </div>
          </div>

          {/* Mobile View Switcher */}
          <div className="flex lg:hidden bg-stone-900 p-0.5 rounded-lg border border-stone-800 text-xs font-semibold">
            <button
              onClick={() => setMobileTab('edit')}
              className={`px-2.5 py-1.5 rounded-md flex items-center gap-1 transition ${
                mobileTab === 'edit' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
            <button
              onClick={() => setMobileTab('preview')}
              className={`px-2.5 py-1.5 rounded-md flex items-center gap-1 transition ${
                mobileTab === 'preview' ? 'bg-amber-400 text-stone-950' : 'text-stone-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Sheet
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleRunTests}
              title="Run Automated Unit Tests"
              className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Tests</span>
            </button>

            <button
              onClick={handleShareLink}
              className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-100 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Share Link</span>
                </>
              )}
            </button>

            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* AUTOMATED TEST RUNNER DRAWER */}
      {showTests && (
        <div className="max-w-7xl mx-auto px-4 pt-4 print:hidden">
          <div className="bg-stone-900 text-stone-100 rounded-xl p-4 border border-stone-700 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Automated Unit Test Suite ({testResults.filter((t) => t.passed).length}/{testResults.length} Passing)
                </h2>
              </div>
              <button
                onClick={() => setShowTests(false)}
                className="text-xs text-stone-400 hover:text-white underline"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {testResults.map((test, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 bg-stone-950/70 p-2.5 rounded-lg border border-stone-800 text-xs"
                >
                  {test.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold text-stone-100">{test.name}</div>
                    <div className="text-stone-400 font-mono text-[11px] mt-0.5">{test.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block print:p-0">
        {/* LEFT COLUMN: EDITOR PANEL (Hidden on print, toggled on mobile) */}
        <section
          className={`lg:col-span-5 space-y-5 print:hidden ${
            mobileTab === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* 1. Shoot Day Details */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                1. Shoot Day Details
              </h2>
              <button
                onClick={handleResetDemo}
                className="text-[11px] text-stone-400 hover:text-stone-700 flex items-center gap-1 transition"
                title="Restore sample shoot data"
              >
                <RotateCcw className="w-3 h-3" /> Reset Sample
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                    Project / Title
                  </label>
                  <input
                    type="text"
                    value={sheet.productionTitle}
                    onChange={(e) => updateField('productionTitle', e.target.value)}
                    placeholder="e.g. MONSOON EXPRESS"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                    Shoot Day Label
                  </label>
                  <input
                    type="text"
                    value={sheet.shootDay}
                    onChange={(e) => updateField('shootDay', e.target.value)}
                    placeholder="e.g. Day 01 of 10"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                    Shoot Date
                  </label>
                  <input
                    type="date"
                    value={sheet.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                    General Call Time
                  </label>
                  <input
                    type="time"
                    value={sheet.generalCallTime}
                    onChange={(e) => updateField('generalCallTime', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono font-bold bg-amber-50/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                  Location / Basecamp Address
                </label>
                <input
                  type="text"
                  value={sheet.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="Where is everyone reporting?"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                  Set Notes / Weather (Optional)
                </label>
                <input
                  type="text"
                  value={sheet.weatherNote}
                  onChange={(e) => updateField('weatherNote', e.target.value)}
                  placeholder="Parking, rain gear, nearest hospital..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>
          </div>

          {/* 2. Scenes Section + AI Smart Paste */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-amber-600" />
                2. Scenes ({sheet.scenes.length})
              </h2>
              
            </div>


            {/* Add Scene Form */}
            <form onSubmit={handleAddScene} className="space-y-2.5 mb-4">
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-4">
                  <input
                    type="text"
                    value={newSceneNum}
                    onChange={(e) => setNewSceneNum(e.target.value)}
                    placeholder="Sc # (e.g. 12A)"
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div className="col-span-5">
                  <input
                    type="time"
                    value={newSceneTime}
                    onChange={(e) => setNewSceneTime(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div className="col-span-3">
                  <button
                    type="submit"
                    className="w-full h-full rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={newSceneDesc}
                onChange={(e) => setNewSceneDesc(e.target.value)}
                placeholder="Scene description (e.g. EXT. STREET - DAY — Hero runs for bus)"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </form>

            {/* Scene List */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {sortedScenes.length === 0 ? (
                <p className="text-xs text-stone-400 italic py-2">No scenes added yet.</p>
              ) : (
                sortedScenes.map((scene) => (
                  <div
                    key={scene.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                          {formatDisplayTime(scene.time)}
                        </span>
                        <span className="font-mono font-extrabold text-stone-900">
                          SC {scene.sceneNumber}
                        </span>
                      </div>
                      <p className="text-stone-600 truncate mt-1">{scene.description}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteScene(scene.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded transition shrink-0"
                      aria-label="Delete scene"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 3. Cast Call Times */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-4 sm:p-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 flex items-center gap-1.5 mb-3.5">
              <Users className="w-3.5 h-3.5 text-amber-600" />
              3. Cast Call Times ({sheet.cast.length})
            </h2>

            <form onSubmit={handleAddCast} className="space-y-2.5 mb-4">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newCastName}
                  onChange={(e) => setNewCastName(e.target.value)}
                  placeholder="Actor Name"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <input
                  type="text"
                  value={newCastRole}
                  onChange={(e) => setNewCastRole(e.target.value)}
                  placeholder="Character"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-8">
                  <input
                    type="time"
                    value={newCastTime}
                    onChange={(e) => setNewCastTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div className="col-span-4">
                  <button
                    type="submit"
                    className="w-full h-full rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Cast
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {sortedCast.length === 0 ? (
                <p className="text-xs text-stone-400 italic py-2">No cast members added yet.</p>
              ) : (
                sortedCast.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono font-bold text-stone-900 bg-stone-200 px-1.5 py-0.5 rounded shrink-0">
                        {formatDisplayTime(member.callTime)}
                      </span>
                      <div className="truncate">
                        <span className="font-bold text-stone-900">{member.name}</span>
                        <span className="text-stone-500"> as {member.character}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteCast(member.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded transition shrink-0"
                      aria-label="Delete cast member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: LIVE MOBILE-READY CALL SHEET DOCUMENT */}
        <section
          className={`lg:col-span-7 print:w-full ${
            mobileTab === 'edit' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="bg-white rounded-xl border-2 border-stone-900 shadow-md overflow-hidden print:border print:rounded-none print:shadow-none">
            {/* Call Sheet Masthead */}
            <div className="bg-stone-950 text-white p-5 sm:p-6 border-b-4 border-amber-400">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-400 text-stone-950 font-mono text-[11px] font-black uppercase tracking-widest mb-2">
                    Official Call Sheet • {sheet.shootDay || 'Shoot Day'}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
                    {sheet.productionTitle || 'UNTITLED PRODUCTION'}
                  </h2>
                </div>

                {/* Big General Call Time Box */}
                <div className="bg-stone-900 border-2 border-amber-400 rounded-lg px-4 py-2.5 text-right shrink-0">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                    General Crew Call
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-black text-white leading-tight">
                    {formatDisplayTime(sheet.generalCallTime)}
                  </div>
                </div>
              </div>

              {/* Date & Location Strip */}
              <div className="mt-5 pt-4 border-t border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] font-mono uppercase">Date</span>
                    <span className="font-bold text-stone-100">{formattedDate}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] font-mono uppercase">
                      Location / Basecamp
                    </span>
                    <span className="font-bold text-stone-100">
                      {sheet.location || 'Location TBD'}
                    </span>
                  </div>
                </div>
              </div>

              {sheet.weatherNote && (
                <div className="mt-3 px-3 py-2 rounded bg-stone-900/90 border border-stone-800 flex items-center gap-2 text-xs text-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{sheet.weatherNote}</span>
                </div>
              )}
            </div>

            {/* Call Sheet Body */}
            <div className="p-5 sm:p-6 space-y-6">
              {/* SECTION A: MASTER CHRONOLOGICAL SCHEDULE */}
              <div>
                <div className="flex items-center justify-between border-b-2 border-stone-900 pb-1.5 mb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-stone-900 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Day Schedule (Time Order)
                  </h3>
                  <span className="text-[11px] font-mono text-stone-500">
                    {combinedTimeline.length} Events
                  </span>
                </div>

                {combinedTimeline.length === 0 ? (
                  <p className="text-xs text-stone-400 italic py-4 text-center">
                    Add scenes or cast call times on the left to build your schedule.
                  </p>
                ) : (
                  <div className="divide-y divide-stone-200 border border-stone-200 rounded-lg overflow-hidden">
                    {combinedTimeline.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-start gap-3 p-3 text-xs sm:text-sm ${
                          item.type === 'CALL'
                            ? 'bg-amber-50/80'
                            : item.type === 'CAST'
                            ? 'bg-stone-50/70'
                            : 'bg-white'
                        }`}
                      >
                        <div className="w-20 sm:w-24 shrink-0 font-mono font-extrabold text-stone-950 pt-0.5">
                          {formatDisplayTime(item.time)}
                        </div>
                        <div className="shrink-0 pt-0.5">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold uppercase ${
                              item.type === 'CALL'
                                ? 'bg-amber-400 text-stone-950'
                                : item.type === 'CAST'
                                ? 'bg-stone-800 text-white'
                                : 'bg-stone-200 text-stone-900'
                            }`}
                          >
                            {item.badge}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-stone-900 leading-snug">{item.title}</p>
                          <p className="text-[11px] text-stone-500 mt-0.5">{item.subtitle}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION B: CAST CALL SUMMARY TABLE */}
              <div>
                <div className="flex items-center justify-between border-b-2 border-stone-900 pb-1.5 mb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-stone-900 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Cast Call Sheet
                  </h3>
                  <span className="text-[11px] font-mono text-stone-500">
                    Sorted by Call Time
                  </span>
                </div>

                {sortedCast.length === 0 ? (
                  <p className="text-xs text-stone-400 italic py-2">No cast listed for this shoot.</p>
                ) : (
                  <div className="overflow-x-auto border border-stone-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-stone-100 border-b border-stone-300 font-mono text-[11px] uppercase text-stone-600">
                          <th className="py-2 px-3">Call Time</th>
                          <th className="py-2 px-3">Cast Member</th>
                          <th className="py-2 px-3">Character</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200">
                        {sortedCast.map((person) => (
                          <tr key={person.id}>
                            <td className="py-2.5 px-3 font-mono font-extrabold text-stone-950 whitespace-nowrap">
                              {formatDisplayTime(person.callTime)}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-stone-900">{person.name}</td>
                            <td className="py-2.5 px-3 text-stone-600">{person.character}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECTION C: SCENE BREAKDOWN */}
              <div>
                <div className="flex items-center justify-between border-b-2 border-stone-900 pb-1.5 mb-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-stone-900 flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5" /> Scene Breakdown
                  </h3>
                  <span className="text-[11px] font-mono text-stone-500">
                    {sortedScenes.length} Scenes
                  </span>
                </div>

                {sortedScenes.length === 0 ? (
                  <p className="text-xs text-stone-400 italic py-2">No scenes scheduled.</p>
                ) : (
                  <div className="overflow-x-auto border border-stone-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-stone-100 border-b border-stone-300 font-mono text-[11px] uppercase text-stone-600">
                          <th className="py-2 px-3 w-24">Time</th>
                          <th className="py-2 px-3 w-20">Scene</th>
                          <th className="py-2 px-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200">
                        {sortedScenes.map((scene) => (
                          <tr key={scene.id}>
                            <td className="py-2.5 px-3 font-mono font-extrabold text-stone-950 whitespace-nowrap">
                              {formatDisplayTime(scene.time)}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-black text-amber-800 whitespace-nowrap">
                              {scene.sceneNumber}
                            </td>
                            <td className="py-2.5 px-3 text-stone-800 font-medium">
                              {scene.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="bg-stone-100 border-t border-stone-200 px-5 py-3 flex items-center justify-between text-[11px] font-mono text-stone-500">
              <span>Generated with Tiny Call Sheet</span>
              <span>All times local to set</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
