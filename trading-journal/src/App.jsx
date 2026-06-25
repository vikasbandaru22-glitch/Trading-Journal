import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';
import {
  Plus, LayoutDashboard, List, Calendar as CalendarIcon, BarChart3, X,
  Trash2, Pencil, Search, ChevronLeft, ChevronRight, TrendingUp,
  TrendingDown, DollarSign, Percent, Target, Activity, RotateCcw,
  ArrowUpRight, ArrowDownRight, Minus, Radio, FlaskConical,
  Image as ImageIcon, ImagePlus
} from 'lucide-react';

const STORAGE_KEY = 'zj_trades_v2';
const PHOTOS_KEY = 'zj_photos_v1';
const TAG_COLORS = ['#7c6cf6', '#1fd9a8', '#ffb84d', '#ff5d6c', '#4dd0ff', '#f06ad0'];

function tagColor(tag) {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

function calcPnl(t) {
  const gross = t.side === 'long'
    ? (t.exitPrice - t.entryPrice) * t.quantity
    : (t.entryPrice - t.exitPrice) * t.quantity;
  return gross - (t.fees || 0);
}

function fmtMoney(n, withSign = true) {
  const abs = Math.abs(n);
  const str = '$' + abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!withSign) return str;
  if (n > 0) return '+' + str;
  if (n < 0) return '-' + str;
  return str;
}

function fmtMoneyShort(n) {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1000) return sign + '$' + (abs / 1000).toFixed(1) + 'k';
  return sign + '$' + abs.toFixed(0);
}

const SEED_TRADES = [
  { id: 's1', mode: 'backtest', date: '2026-05-01', symbol: 'AAPL', side: 'long', entryPrice: 187.20, exitPrice: 191.50, quantity: 50, fees: 2, tags: ['Breakout', 'Trend Follow'], notes: 'Clean breakout above resistance, held through the first pullback.' },
  { id: 's2', mode: 'backtest', date: '2026-05-01', symbol: 'TSLA', side: 'short', entryPrice: 178.40, exitPrice: 182.10, quantity: 30, fees: 1.5, tags: ['Reversal'], notes: 'Faded the gap up too early, stop got run before reversal played out.' },
  { id: 's3', mode: 'backtest', date: '2026-05-04', symbol: 'NVDA', side: 'long', entryPrice: 905, exitPrice: 932, quantity: 10, fees: 2, tags: ['Earnings Play'], notes: 'Post-earnings momentum continuation, scaled out into strength.' },
  { id: 's4', mode: 'backtest', date: '2026-05-05', symbol: 'SPY', side: 'long', entryPrice: 512, exitPrice: 510.2, quantity: 40, fees: 1, tags: ['Trend Follow'], notes: 'Market chopped, cut quickly at -R.' },
  { id: 's5', mode: 'backtest', date: '2026-05-06', symbol: 'AMD', side: 'long', entryPrice: 158, exitPrice: 163.5, quantity: 40, fees: 2, tags: ['Breakout'], notes: 'Textbook flag breakout on volume.' },
  { id: 's6', mode: 'backtest', date: '2026-05-07', symbol: 'QQQ', side: 'short', entryPrice: 445, exitPrice: 441, quantity: 25, fees: 1.5, tags: ['Scalp'], notes: 'Quick fade at VWAP, in and out in 10 minutes.' },
  { id: 's7', mode: 'backtest', date: '2026-05-08', symbol: 'MSFT', side: 'long', entryPrice: 410, exitPrice: 406, quantity: 20, fees: 1.5, tags: ['Reversal'], notes: 'Anticipated reversal too early, got stopped out.' },
  { id: 's8', mode: 'backtest', date: '2026-05-11', symbol: 'META', side: 'long', entryPrice: 478, exitPrice: 489, quantity: 15, fees: 1.5, tags: ['Breakout', 'Trend Follow'], notes: 'Strong follow-through after opening range break.' },
  { id: 's9', mode: 'backtest', date: '2026-05-12', symbol: 'AAPL', side: 'short', entryPrice: 192, exitPrice: 195, quantity: 35, fees: 1.5, tags: ['Reversal'], notes: 'Fought the trend, should have waited for confirmation.' },
  { id: 's10', mode: 'backtest', date: '2026-05-13', symbol: 'NVDA', side: 'long', entryPrice: 940, exitPrice: 958, quantity: 8, fees: 2, tags: ['Trend Follow'], notes: 'Added on the pullback to 20EMA.' },
  { id: 's11', mode: 'backtest', date: '2026-05-14', symbol: 'TSLA', side: 'long', entryPrice: 175, exitPrice: 184, quantity: 20, fees: 1.5, tags: ['Breakout'], notes: 'Best trade of the week, let it run to target.' },
  { id: 's12', mode: 'backtest', date: '2026-05-18', symbol: 'SPY', side: 'short', entryPrice: 515, exitPrice: 517.5, quantity: 30, fees: 1, tags: ['Scalp'], notes: 'Got caught in a squeeze, sized down next time.' },
  { id: 's13', mode: 'backtest', date: '2026-05-19', symbol: 'AMD', side: 'short', entryPrice: 165, exitPrice: 160, quantity: 35, fees: 1.5, tags: ['Reversal'], notes: 'Clean rejection at daily resistance.' },
  { id: 's14', mode: 'backtest', date: '2026-05-20', symbol: 'QQQ', side: 'long', entryPrice: 448, exitPrice: 452, quantity: 30, fees: 1.5, tags: ['Trend Follow'], notes: 'Rode the index trend into close.' },
  { id: 's15', mode: 'backtest', date: '2026-05-21', symbol: 'MSFT', side: 'long', entryPrice: 415, exitPrice: 412, quantity: 25, fees: 1.5, tags: ['Earnings Play'], notes: 'Guidance disappointed, cut the loss fast.' },
  { id: 's16', mode: 'live', date: '2026-05-26', symbol: 'AAPL', side: 'long', entryPrice: 196, exitPrice: 203, quantity: 45, fees: 2, tags: ['Breakout', 'Trend Follow'], notes: 'Patient entry on retest, great risk/reward.' },
  { id: 's17', mode: 'live', date: '2026-05-27', symbol: 'META', side: 'short', entryPrice: 492, exitPrice: 498, quantity: 12, fees: 1.5, tags: ['Reversal'], notes: 'Wrong read on momentum, should have stood aside.' },
  { id: 's18', mode: 'live', date: '2026-05-28', symbol: 'NVDA', side: 'long', entryPrice: 962, exitPrice: 990, quantity: 9, fees: 2, tags: ['Earnings Play', 'Trend Follow'], notes: 'Held through the open and into strength.' },
  { id: 's19', mode: 'live', date: '2026-06-01', symbol: 'TSLA', side: 'short', entryPrice: 188, exitPrice: 181, quantity: 22, fees: 1.5, tags: ['Breakout'], notes: 'Breakdown below support confirmed with volume.' },
  { id: 's20', mode: 'live', date: '2026-06-02', symbol: 'SPY', side: 'long', entryPrice: 520, exitPrice: 518.5, quantity: 35, fees: 1, tags: ['Scalp'], notes: 'Choppy tape, small loss and moved on.' },
  { id: 's21', mode: 'live', date: '2026-06-03', symbol: 'AMD', side: 'long', entryPrice: 168, exitPrice: 175, quantity: 30, fees: 2, tags: ['Trend Follow'], notes: 'Strong sector tailwind helped the move.' },
  { id: 's22', mode: 'live', date: '2026-06-04', symbol: 'QQQ', side: 'short', entryPrice: 452, exitPrice: 455, quantity: 28, fees: 1.5, tags: ['Reversal'], notes: 'Market kept grinding higher, faded too soon.' },
  { id: 's23', mode: 'live', date: '2026-06-08', symbol: 'AAPL', side: 'long', entryPrice: 205, exitPrice: 211, quantity: 40, fees: 2, tags: ['Breakout'], notes: 'Gapped and went, simple trend day.' },
  { id: 's24', mode: 'live', date: '2026-06-09', symbol: 'NVDA', side: 'long', entryPrice: 995, exitPrice: 1020, quantity: 7, fees: 2, tags: ['Trend Follow'], notes: 'Scaled in on strength, scaled out into resistance.' }
];

function loadTrades() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return Promise.resolve(data ? JSON.parse(data) : null);
  } catch {
    return Promise.resolve(null);
  }
}

function loadPhotos() {
  try {
    const data = localStorage.getItem(PHOTOS_KEY);
    return Promise.resolve(data ? JSON.parse(data) : null);
  } catch {
    return Promise.resolve(null);
  }
}

function compressImage(file, maxDim = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Could not load image'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
          else { width = Math.round(width * (maxDim / height)); height = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{
      background: '#151a26', border: '1px solid #232a3a', borderRadius: 8,
      padding: '8px 12px', fontFamily: "'JetBrains Mono', monospace", fontSize: 12
    }}>
      <div style={{ color: '#8993a8', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.value >= 0 ? '#1fd9a8' : '#ff5d6c', fontWeight: 600 }}>
          {fmtMoney(p.value)}
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon, label, value, valueColor, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value" style={{ color: valueColor || '#e8ebf2' }}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function TagChip({ tag }) {
  const c = tagColor(tag);
  return (
    <span className="tag-chip" style={{ color: c, background: c + '22', borderColor: c + '55' }}>
      {tag}
    </span>
  );
}

function SideBadge({ side }) {
  const isLong = side === 'long';
  return (
    <span className="side-badge" style={{ color: isLong ? '#1fd9a8' : '#ffb84d' }}>
      {isLong ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
      {isLong ? 'Long' : 'Short'}
    </span>
  );
}

function ModeBadge({ mode }) {
  return (
    <span className={`mode-badge ${mode}`}>
      {mode === 'live' ? <Radio size={11} /> : <FlaskConical size={11} />}
      {mode === 'live' ? 'Live' : 'Backtest'}
    </span>
  );
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function TradingJournal() {
  const [trades, setTrades] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [viewMode, setViewMode] = useState('live');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [search, setSearch] = useState('');
  const [sideFilter, setSideFilter] = useState('all');
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selectedDay, setSelectedDay] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [editingPhotoId, setEditingPhotoId] = useState(null);
  const [photoForm, setPhotoForm] = useState(null);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState(null);
  const [lightboxId, setLightboxId] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
  (async () => {
    try {
      const [loadedTrades, loadedPhotos] = await Promise.all([
        loadTrades(),
        loadPhotos()
      ]);

      const normalized = loadedTrades && loadedTrades.length
        ? loadedTrades.map(t => ({
            ...t,
            mode: t.mode === 'backtest' ? 'backtest' : 'live'
          }))
        : [];

      setTrades(normalized);
      setPhotos(loadedPhotos && loadedPhotos.length ? loadedPhotos : []);
    } catch (err) {
      console.error("Loading error:", err);
      setTrades([]);
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  })();
}, []);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trades));
    } catch (err) {
      console.error('Could not save trades:', err);
    }
  }, [trades, loading]);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    } catch (err) {
      setPhotoError('Could not save — storage limit may be reached. Try deleting an older photo.');
    }
  }, [photos, loading]);

  const withPnl = useMemo(() => trades.filter(t => t.mode === viewMode).map(t => ({ ...t, pnl: calcPnl(t) })), [trades, viewMode]);
  const visiblePhotos = useMemo(() => photos.filter(p => p.mode === viewMode), [photos, viewMode]);
  const modeCounts = useMemo(() => ({
    live: trades.filter(t => t.mode === 'live').length,
    backtest: trades.filter(t => t.mode === 'backtest').length
  }), [trades]);

  const stats = useMemo(() => {
    const total = withPnl.length;
    const wins = withPnl.filter(t => t.pnl > 0);
    const losses = withPnl.filter(t => t.pnl < 0);
    const netPnl = withPnl.reduce((s, t) => s + t.pnl, 0);
    const winRate = total ? (wins.length / total) * 100 : 0;
    const grossWin = wins.reduce((s, t) => s + t.pnl, 0);
    const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
    const avgWin = wins.length ? grossWin / wins.length : 0;
    const avgLoss = losses.length ? grossLoss / losses.length : 0;
    const profitFactor = grossLoss ? grossWin / grossLoss : (grossWin > 0 ? Infinity : 0);
    return { total, winCount: wins.length, lossCount: losses.length, netPnl, winRate, avgWin, avgLoss, profitFactor };
  }, [withPnl]);

  const equityData = useMemo(() => {
    const sorted = [...withPnl].sort((a, b) => new Date(a.date) - new Date(b.date));
    let cum = 0;
    return sorted.map((t, i) => { cum += t.pnl; return { idx: i + 1, label: `#${i + 1} ${t.symbol}`, equity: +cum.toFixed(2) }; });
  }, [withPnl]);

  const calendarMap = useMemo(() => {
    const map = {};
    withPnl.forEach(t => {
      if (!map[t.date]) map[t.date] = { pnl: 0, count: 0 };
      map[t.date].pnl += t.pnl;
      map[t.date].count += 1;
    });
    return map;
  }, [withPnl]);

  const maxAbsDay = useMemo(() => {
    const vals = Object.values(calendarMap).map(v => Math.abs(v.pnl));
    return vals.length ? Math.max(...vals) : 1;
  }, [calendarMap]);

  const bySymbol = useMemo(() => {
    const map = {};
    withPnl.forEach(t => { map[t.symbol] = (map[t.symbol] || 0) + t.pnl; });
    return Object.entries(map).map(([symbol, pnl]) => ({ symbol, pnl })).sort((a, b) => b.pnl - a.pnl);
  }, [withPnl]);

  const byDow = useMemo(() => {
    const map = {};
    DOW_LABELS.forEach(d => map[d] = 0);
    withPnl.forEach(t => { const d = DOW_LABELS[new Date(t.date + 'T00:00:00').getDay()]; map[d] += t.pnl; });
    return DOW_LABELS.slice(1, 6).map(d => ({ day: d, pnl: +map[d].toFixed(2) }));
  }, [withPnl]);

  const byTag = useMemo(() => {
    const map = {};
    withPnl.forEach(t => {
      (t.tags || []).forEach(tag => {
        if (!map[tag]) map[tag] = { pnl: 0, wins: 0, losses: 0, count: 0 };
        map[tag].pnl += t.pnl;
        map[tag].count += 1;
        if (t.pnl > 0) map[tag].wins += 1; else if (t.pnl < 0) map[tag].losses += 1;
      });
    });
    return Object.entries(map).map(([tag, v]) => ({ tag, ...v })).sort((a, b) => b.pnl - a.pnl);
  }, [withPnl]);

  const perTradeData = useMemo(() => {
    return [...withPnl].sort((a, b) => new Date(a.date) - new Date(b.date))
      .map((t, i) => ({ idx: i + 1, label: `${t.symbol} ${t.date.slice(5)}`, pnl: +t.pnl.toFixed(2) }));
  }, [withPnl]);

  const filteredTrades = useMemo(() => {
    let list = [...withPnl];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(t => t.symbol.toLowerCase().includes(q) || (t.tags || []).some(tg => tg.toLowerCase().includes(q)));
    }
    if (sideFilter !== 'all') list = list.filter(t => t.side === sideFilter);
    list.sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (sortKey === 'date') { av = new Date(a.date); bv = new Date(b.date); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [withPnl, search, sideFilter, sortKey, sortDir]);

  function openAddModal() {
    setEditingId(null);
    setForm({ mode: viewMode, date: new Date().toISOString().slice(0, 10), symbol: '', side: 'long', entryPrice: '', exitPrice: '', quantity: '', fees: '', tags: '', notes: '' });
    setModalOpen(true);
  }

  function openEditModal(t) {
    setEditingId(t.id);
    setForm({ mode: t.mode || 'live', date: t.date, symbol: t.symbol, side: t.side, entryPrice: String(t.entryPrice), exitPrice: String(t.exitPrice), quantity: String(t.quantity), fees: String(t.fees || 0), tags: (t.tags || []).join(', '), notes: t.notes || '' });
    setModalOpen(true);
  }

  function closeModal() { setModalOpen(false); setForm(null); setEditingId(null); }

  function saveTrade() {
    if (!form.symbol.trim() || !form.entryPrice || !form.exitPrice || !form.quantity || !form.date) return;
    const trade = {
      id: editingId || ('t' + Date.now()),
      mode: form.mode === 'backtest' ? 'backtest' : 'live',
      date: form.date,
      symbol: form.symbol.trim().toUpperCase(),
      side: form.side,
      entryPrice: parseFloat(form.entryPrice) || 0,
      exitPrice: parseFloat(form.exitPrice) || 0,
      quantity: parseFloat(form.quantity) || 0,
      fees: parseFloat(form.fees) || 0,
      tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
      notes: form.notes
    };
    if (editingId) {
      setTrades(prev => prev.map(t => t.id === editingId ? trade : t));
    } else {
      setTrades(prev => [...prev, trade]);
    }
    closeModal();
  }

  function deleteTrade(id) {
    setTrades(prev => prev.filter(t => t.id !== id));
    setConfirmDeleteId(null);
  }

  function resetData() {
    setTrades(SEED_TRADES);
    setResetConfirm(false);
  }

  function clearAll() {
    setTrades(prev => prev.filter(t => t.mode !== viewMode));
    setResetConfirm(false);
  }

  function triggerFilePicker() {
    if (fileInputRef.current) fileInputRef.current.click();
  }

  async function handleFileChange(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('That file is not an image.');
      return;
    }
    setPhotoLoading(true);
    try {
      const dataUrl = await compressImage(file);
      setEditingPhotoId(null);
      setPhotoForm({ mode: viewMode, linkedTradeId: '', symbol: '', tradeDate: new Date().toISOString().slice(0, 10), caption: '', image: dataUrl });
      setPhotoModalOpen(true);
    } catch (err) {
      setPhotoError('Could not read that image. Try a different file.');
    } finally {
      setPhotoLoading(false);
    }
  }

  function openEditPhoto(p) {
    setEditingPhotoId(p.id);
    setPhotoForm({ mode: p.mode || 'live', linkedTradeId: '', symbol: p.symbol || '', tradeDate: p.tradeDate || '', caption: p.caption || '', image: p.image });
    setPhotoModalOpen(true);
  }

  function closePhotoModal() {
    setPhotoModalOpen(false);
    setPhotoForm(null);
    setEditingPhotoId(null);
  }

  function savePhoto() {
    if (!photoForm || !photoForm.image) return;
    const photo = {
      id: editingPhotoId || ('p' + Date.now()),
      mode: photoForm.mode === 'backtest' ? 'backtest' : 'live',
      symbol: photoForm.symbol.trim().toUpperCase(),
      tradeDate: photoForm.tradeDate,
      caption: photoForm.caption,
      image: photoForm.image
    };
    if (editingPhotoId) {
      setPhotos(prev => prev.map(p => p.id === editingPhotoId ? photo : p));
    } else {
      setPhotos(prev => [...prev, photo]);
    }
    closePhotoModal();
  }

  function deletePhoto(id) {
    setPhotos(prev => prev.filter(p => p.id !== id));
    setConfirmDeletePhotoId(null);
  }

  const livePnl = useMemo(() => {
    if (!form) return null;
    const ep = parseFloat(form.entryPrice), xp = parseFloat(form.exitPrice), q = parseFloat(form.quantity), f = parseFloat(form.fees) || 0;
    if (isNaN(ep) || isNaN(xp) || isNaN(q)) return null;
    const gross = form.side === 'long' ? (xp - ep) * q : (ep - xp) * q;
    return gross - f;
  }, [form]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { id: 'trades', label: 'Trade Log', icon: <List size={17} /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarIcon size={17} /> },
    { id: 'photos', label: 'Photos', icon: <ImageIcon size={17} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={17} /> }
  ];

  const weeks = buildMonthGrid(calMonth.y, calMonth.m);
  const dayTrades = selectedDay ? withPnl.filter(t => t.date === selectedDay) : [];

  return (
    <div className="zj-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');
        html, body { margin: 0; padding: 0; background: #0a0d14; min-height: 100%; }
        .zj-root {
          --bg: #0a0d14; --bg-elev: #11151f; --card: #151a26; --border: #232a3a;
          --text: #e8ebf2; --text-dim: #8993a8; --text-faint: #5b6478;
          --purple: #7c6cf6; --green: #1fd9a8; --green-dim: rgba(31,217,168,0.14);
          --red: #ff5d6c; --red-dim: rgba(255,93,108,0.14); --yellow: #ffb84d;
          font-family: 'Inter', sans-serif; background: var(--bg); color: var(--text);
          display: flex; min-height: 100vh; height: 100vh; border-radius: 12px; overflow: hidden;
          border: 1px solid var(--border);
        }
        .zj-root * { box-sizing: border-box; }
        .zj-mono { font-family: 'JetBrains Mono', monospace; }
        .zj-sidebar { width: 210px; flex-shrink: 0; background: var(--bg-elev); border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 18px 14px; }
        .zj-logo { display: flex; align-items: center; gap: 9px; padding: 4px 8px 20px; }
        .zj-logo-mark { width: 30px; height: 30px; flex-shrink: 0; border-radius: 7px; background: linear-gradient(135deg, var(--purple), var(--green)); display: flex; align-items: center; justify-content: center; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 12px; color: #0a0d14; }
        .zj-logo-text { font-family: 'Space Grotesk', sans-serif; font-weight: 600; font-size: 13.5px; line-height: 1.2; letter-spacing: -0.1px; }
        .zj-navitem { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 8px; color: var(--text-dim); font-size: 13.5px; font-weight: 500; cursor: pointer; margin-bottom: 2px; transition: background .15s, color .15s; }
        .zj-navitem:hover { background: rgba(255,255,255,0.04); color: var(--text); }
        .zj-navitem.active { background: rgba(124,108,246,0.14); color: var(--purple); }
        .zj-newtrade-btn { display: flex; align-items: center; justify-content: center; gap: 6px; background: var(--purple); color: #0a0d14; font-weight: 600; font-size: 13px; padding: 10px; border-radius: 8px; cursor: pointer; margin-bottom: 16px; border: none; font-family: 'Inter', sans-serif; transition: opacity .15s; }
        .zj-newtrade-btn:hover { opacity: .88; }
        .mode-switch { display: flex; background: var(--bg); border: 1px solid var(--border); border-radius: 9px; padding: 3px; margin-bottom: 14px; gap: 2px; }
        .mode-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 7px 6px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--text-faint); cursor: pointer; transition: background .15s, color .15s; }
        .mode-btn:hover { color: var(--text-dim); }
        .mode-btn.active.live { background: var(--green-dim); color: var(--green); }
        .mode-btn.active.backtest { background: rgba(124,108,246,0.16); color: var(--purple); }
        .live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); animation: livepulse 1.6s ease-in-out infinite; }
        @keyframes livepulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
        .mode-badge { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.4px; }
        .mode-badge.live { background: var(--green-dim); color: var(--green); }
        .mode-badge.backtest { background: rgba(124,108,246,0.16); color: var(--purple); }
        .zj-sidebar-footer { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--border); }
        .zj-reset-link { display: flex; align-items: center; gap: 7px; color: var(--text-faint); font-size: 12px; cursor: pointer; padding: 7px 10px; border-radius: 7px; }
        .zj-reset-link:hover { color: var(--text-dim); background: rgba(255,255,255,0.03); }
        .zj-main { flex: 1; overflow-y: auto; padding: 24px 28px; }
        .zj-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
        .zj-title { font-family: 'Space Grotesk', sans-serif; font-size: 21px; font-weight: 600; letter-spacing: -0.3px; }
        .zj-subtitle { color: var(--text-faint); font-size: 12.5px; margin-top: 2px; }
        .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 20px; }
        .stat-card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .stat-card-top { display: flex; align-items: center; gap: 7px; color: var(--text-faint); margin-bottom: 9px; }
        .stat-icon { display: flex; }
        .stat-label { font-size: 11.5px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.4px; }
        .stat-value { font-family: 'JetBrains Mono', monospace; font-size: 21px; font-weight: 600; }
        .stat-sub { font-size: 11.5px; color: var(--text-faint); margin-top: 3px; }
        .zj-panel { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin-bottom: 18px; }
        .zj-panel-title { font-family: 'Space Grotesk', sans-serif; font-size: 14.5px; font-weight: 600; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; }
        .zj-row { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; align-items: stretch; }
        @media (max-width: 900px) { .zj-row { grid-template-columns: 1fr; } }
        .zj-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .zj-table th { text-align: left; color: var(--text-faint); font-weight: 500; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; padding: 8px 10px; border-bottom: 1px solid var(--border); cursor: pointer; user-select: none; }
        .zj-table th:hover { color: var(--text-dim); }
        .zj-table td { padding: 10px 10px; border-bottom: 1px solid var(--border); color: var(--text); vertical-align: middle; }
        .zj-table tr:last-child td { border-bottom: none; }
        .zj-table tr:hover td { background: rgba(255,255,255,0.015); }
        .side-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 12.5px; font-weight: 600; }
        .tag-chip { display: inline-block; font-size: 10.5px; font-weight: 600; padding: 2px 7px; border-radius: 5px; border: 1px solid; margin-right: 4px; margin-bottom: 2px; }
        .icon-btn { background: none; border: none; color: var(--text-faint); cursor: pointer; padding: 5px; border-radius: 6px; display: inline-flex; }
        .icon-btn:hover { color: var(--text); background: rgba(255,255,255,0.06); }
        .icon-btn.danger:hover { color: var(--red); }
        .zj-toolbar { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; align-items: center; }
        .zj-search { display: flex; align-items: center; gap: 7px; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 8px; padding: 7px 11px; flex: 1; min-width: 180px; max-width: 280px; }
        .zj-search input { background: none; border: none; outline: none; color: var(--text); font-size: 13px; width: 100%; font-family: 'Inter', sans-serif; }
        .zj-select { background: var(--bg-elev); border: 1px solid var(--border); border-radius: 8px; padding: 7px 11px; color: var(--text-dim); font-size: 13px; cursor: pointer; font-family: 'Inter', sans-serif; }
        .zj-empty { text-align: center; padding: 50px 20px; color: var(--text-faint); }
        .zj-empty-cta { display: inline-flex; align-items: center; gap: 6px; background: var(--purple); color: #0a0d14; font-weight: 600; font-size: 13px; padding: 9px 16px; border-radius: 8px; cursor: pointer; margin-top: 14px; border: none; }
        .cal-nav { display: flex; align-items: center; gap: 10px; }
        .cal-nav-btn { background: var(--bg-elev); border: 1px solid var(--border); border-radius: 7px; padding: 5px; cursor: pointer; color: var(--text-dim); display: flex; }
        .cal-nav-btn:hover { color: var(--text); }
        .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
        .cal-dow { text-align: center; font-size: 11px; color: var(--text-faint); font-weight: 500; padding-bottom: 4px; text-transform: uppercase; letter-spacing: 0.4px; }
        .cal-cell { aspect-ratio: 1.15; border-radius: 8px; border: 1px solid var(--border); padding: 6px 8px; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; transition: border-color .15s; }
        .cal-cell:hover { border-color: var(--text-faint); }
        .cal-cell.selected { border-color: var(--purple); box-shadow: 0 0 0 1px var(--purple); }
        .cal-cell.empty { border: none; cursor: default; }
        .cal-daynum { font-size: 11px; color: var(--text-faint); font-weight: 500; }
        .cal-pnl { font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 600; }
        .cal-count { font-size: 10px; color: var(--text-faint); }
        .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 50; padding: 20px; }
        .modal-box { background: var(--card); border: 1px solid var(--border); border-radius: 14px; width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto; padding: 22px 24px; }
        .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
        .modal-title { font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 600; }
        .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
        .field { display: flex; flex-direction: column; gap: 5px; }
        .field label { font-size: 11.5px; color: var(--text-faint); font-weight: 500; text-transform: uppercase; letter-spacing: 0.3px; }
        .field input, .field textarea { background: var(--bg-elev); border: 1px solid var(--border); border-radius: 7px; padding: 8px 10px; color: var(--text); font-size: 13.5px; outline: none; font-family: 'Inter', sans-serif; }
        .field input:focus, .field textarea:focus { border-color: var(--purple); }
        .side-toggle { display: flex; gap: 6px; }
        .side-toggle-btn { flex: 1; padding: 8px; text-align: center; border-radius: 7px; border: 1px solid var(--border); cursor: pointer; font-size: 13px; font-weight: 600; color: var(--text-dim); background: var(--bg-elev); }
        .side-toggle-btn.long.active { background: var(--green-dim); border-color: var(--green); color: var(--green); }
        .side-toggle-btn.short.active { background: rgba(255,184,77,0.14); border-color: var(--yellow); color: var(--yellow); }
        .side-toggle-btn.long.active.modetoggle { background: var(--green-dim); border-color: var(--green); color: var(--green); }
        .side-toggle-btn.short.active.modetoggle { background: rgba(124,108,246,0.16); border-color: var(--purple); color: var(--purple); }
        .pnl-preview { display: flex; align-items: center; justify-content: space-between; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 8px; padding: 11px 14px; margin: 10px 0 16px; }
        .pnl-preview-label { font-size: 12px; color: var(--text-faint); }
        .pnl-preview-value { font-family: 'JetBrains Mono', monospace; font-size: 18px; font-weight: 700; }
        .modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 4px; }
        .btn { padding: 9px 18px; border-radius: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer; border: none; font-family: 'Inter', sans-serif; }
        .btn-primary { background: var(--purple); color: #0a0d14; }
        .btn-primary:hover { opacity: .88; }
        .btn-ghost { background: none; color: var(--text-dim); border: 1px solid var(--border); }
        .btn-ghost:hover { color: var(--text); }
        .notes-preview { color: var(--text-faint); font-size: 12px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .daylist { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 14px; }
        .daylist-title { font-size: 12.5px; color: var(--text-faint); margin-bottom: 10px; font-weight: 500; }
        .day-trade-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 13px; }
        .day-trade-row:last-child { border-bottom: none; }
        .confirm-row { display: flex; align-items: center; gap: 6px; }
        .confirm-text { font-size: 12px; color: var(--text-faint); }
        .confirm-yes { color: var(--red); font-size: 12px; font-weight: 600; cursor: pointer; }
        .confirm-no { color: var(--text-dim); font-size: 12px; cursor: pointer; }
        .tag-perf-row { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--border); }
        .tag-perf-row:last-child { border-bottom: none; }
        .tag-perf-bar-bg { flex: 1; height: 6px; background: var(--bg-elev); border-radius: 3px; overflow: hidden; }
        .tag-perf-bar { height: 100%; border-radius: 3px; }
      `}</style>

      <div className="zj-sidebar">
        <div className="zj-logo">
          <div className="zj-logo-mark">VJ</div>
          <div className="zj-logo-text">Vikas Trading Journal</div>
        </div>
        <div className="mode-switch">
          <div className={`mode-btn live ${viewMode === 'live' ? 'active live' : ''}`} onClick={() => { setViewMode('live'); setSelectedDay(null); }}>
            {viewMode === 'live' ? <span className="live-dot" /> : <Radio size={13} />} Live
          </div>
          <div className={`mode-btn backtest ${viewMode === 'backtest' ? 'active backtest' : ''}`} onClick={() => { setViewMode('backtest'); setSelectedDay(null); }}>
            <FlaskConical size={13} /> Backtest
          </div>
        </div>
        <button className="zj-newtrade-btn" onClick={openAddModal}><Plus size={15} /> New Trade</button>
        {navItems.map(item => (
          <div key={item.id} className={`zj-navitem ${tab === item.id ? 'active' : ''}`} onClick={() => setTab(item.id)}>
            {item.icon}{item.label}
          </div>
        ))}
        <div className="zj-sidebar-footer">
          {!resetConfirm ? (
            <div className="zj-reset-link" onClick={() => setResetConfirm(true)}>
              <RotateCcw size={13} /> Reset / sample data
            </div>
          ) : (
            <div style={{ padding: '7px 10px' }}>
              <div className="confirm-text" style={{ marginBottom: 6 }}>Load sample data, or clear just your {viewMode} trades?</div>
              <div className="confirm-row">
                <span className="confirm-yes" onClick={resetData}>Load sample</span>
                <span style={{ color: 'var(--text-faint)' }}>·</span>
                <span className="confirm-yes" onClick={clearAll}>Clear {viewMode}</span>
                <span style={{ color: 'var(--text-faint)' }}>·</span>
                <span className="confirm-no" onClick={() => setResetConfirm(false)}>Cancel</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="zj-main">
        {loading ? (
          <div className="zj-empty">Loading your journal…</div>
        ) : (
          <>
            {tab === 'dashboard' && (
              <>
                <div className="zj-header">
                  <div>
                    <div className="zj-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>Dashboard <ModeBadge mode={viewMode} /></div>
                    <div className="zj-subtitle">{stats.total} {viewMode} trade{stats.total !== 1 ? 's' : ''} logged</div>
                  </div>
                </div>

                {stats.total === 0 ? (
                  <div className="zj-empty">
                    <div style={{ fontSize: 15, color: 'var(--text-dim)' }}>No {viewMode} trades yet</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{viewMode === 'backtest' ? 'Log a backtested trade to see how the strategy performs.' : 'Log your first live trade to start building your edge.'}</div>
                    <button className="zj-empty-cta" onClick={openAddModal}><Plus size={15} /> Log a trade</button>
                  </div>
                ) : (
                  <>
                    <div className="stat-grid">
                      <StatCard icon={<DollarSign size={14} />} label="Net P&L" value={fmtMoney(stats.netPnl)} valueColor={stats.netPnl >= 0 ? 'var(--green)' : 'var(--red)'} />
                      <StatCard icon={<Target size={14} />} label="Win Rate" value={stats.winRate.toFixed(1) + '%'} sub={`${stats.winCount}W / ${stats.lossCount}L`} />
                      <StatCard icon={<Activity size={14} />} label="Profit Factor" value={stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)} />
                      <StatCard icon={<TrendingUp size={14} />} label="Avg Win" value={fmtMoney(stats.avgWin)} valueColor="var(--green)" />
                      <StatCard icon={<TrendingDown size={14} />} label="Avg Loss" value={fmtMoney(-stats.avgLoss)} valueColor="var(--red)" />
                      <StatCard icon={<Percent size={14} />} label="Total Trades" value={stats.total} />
                    </div>

                    <div className="zj-row">
                      <div className="zj-panel">
                        <div className="zj-panel-title">Equity Curve</div>
                        <ResponsiveContainer width="100%" height={230}>
                          <AreaChart data={equityData}>
                            <defs>
                              <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#7c6cf6" stopOpacity={0.35} />
                                <stop offset="100%" stopColor="#7c6cf6" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="#232a3a" vertical={false} />
                            <XAxis dataKey="idx" stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} tickFormatter={fmtMoneyShort} width={50} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="equity" stroke="#7c6cf6" strokeWidth={2} fill="url(#eqGrad)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="zj-panel">
                        <div className="zj-panel-title">Win / Loss</div>
                        <ResponsiveContainer width="100%" height={230}>
                          <PieChart>
                            <Pie data={[{ name: 'Wins', value: stats.winCount }, { name: 'Losses', value: stats.lossCount }]}
                              dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3}>
                              <Cell fill="#1fd9a8" />
                              <Cell fill="#ff5d6c" />
                            </Pie>
                            <Legend wrapperStyle={{ fontSize: 12, color: '#8993a8' }} />
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="zj-panel">
                      <div className="zj-panel-title">
                        This Month
                        <div className="cal-nav">
                          <span className="cal-nav-btn" onClick={() => setCalMonth(m => { const nm = m.m - 1; return nm < 0 ? { y: m.y - 1, m: 11 } : { y: m.y, m: nm }; })}><ChevronLeft size={15} /></span>
                          <span style={{ fontSize: 13, color: 'var(--text-dim)', minWidth: 110, textAlign: 'center' }}>{MONTH_NAMES[calMonth.m]} {calMonth.y}</span>
                          <span className="cal-nav-btn" onClick={() => setCalMonth(m => { const nm = m.m + 1; return nm > 11 ? { y: m.y + 1, m: 0 } : { y: m.y, m: nm }; })}><ChevronRight size={15} /></span>
                        </div>
                      </div>
                      <MiniCalendar weeks={weeks} calendarMap={calendarMap} maxAbsDay={maxAbsDay} />
                    </div>

                    <div className="zj-panel">
                      <div className="zj-panel-title">Recent Trades</div>
                      <TradeTable trades={[...withPnl].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)}
                        onEdit={openEditModal} onDelete={setConfirmDeleteId} confirmDeleteId={confirmDeleteId} onConfirmDelete={deleteTrade} onCancelDelete={() => setConfirmDeleteId(null)} compact />
                    </div>
                  </>
                )}
              </>
            )}

            {tab === 'trades' && (
              <>
                <div className="zj-header">
                  <div>
                    <div className="zj-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>Trade Log <ModeBadge mode={viewMode} /></div>
                    <div className="zj-subtitle">{filteredTrades.length} of {stats.total} {viewMode} trades</div>
                  </div>
                </div>
                <div className="zj-toolbar">
                  <div className="zj-search">
                    <Search size={14} color="#5b6478" />
                    <input placeholder="Search symbol or tag…" value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <select className="zj-select" value={sideFilter} onChange={e => setSideFilter(e.target.value)}>
                    <option value="all">All sides</option>
                    <option value="long">Long only</option>
                    <option value="short">Short only</option>
                  </select>
                </div>
                {stats.total === 0 ? (
                  <div className="zj-empty">
                    <div style={{ fontSize: 15, color: 'var(--text-dim)' }}>No {viewMode} trades logged yet</div>
                    <button className="zj-empty-cta" onClick={openAddModal}><Plus size={15} /> Log a trade</button>
                  </div>
                ) : (
                  <div className="zj-panel" style={{ padding: 0 }}>
                    <TradeTable trades={filteredTrades} onEdit={openEditModal} onDelete={setConfirmDeleteId}
                      confirmDeleteId={confirmDeleteId} onConfirmDelete={deleteTrade} onCancelDelete={() => setConfirmDeleteId(null)}
                      sortKey={sortKey} sortDir={sortDir}
                      onSort={(k) => { if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortKey(k); setSortDir('desc'); } }} />
                  </div>
                )}
              </>
            )}

            {tab === 'calendar' && (
              <>
                <div className="zj-header">
                  <div>
                    <div className="zj-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>Calendar <ModeBadge mode={viewMode} /></div>
                    <div className="zj-subtitle">Daily P&L overview</div>
                  </div>
                  <div className="cal-nav">
                    <span className="cal-nav-btn" onClick={() => { setSelectedDay(null); setCalMonth(m => { const nm = m.m - 1; return nm < 0 ? { y: m.y - 1, m: 11 } : { y: m.y, m: nm }; }); }}><ChevronLeft size={16} /></span>
                    <span style={{ fontSize: 14, fontWeight: 600, minWidth: 130, textAlign: 'center' }}>{MONTH_NAMES[calMonth.m]} {calMonth.y}</span>
                    <span className="cal-nav-btn" onClick={() => { setSelectedDay(null); setCalMonth(m => { const nm = m.m + 1; return nm > 11 ? { y: m.y + 1, m: 0 } : { y: m.y, m: nm }; }); }}><ChevronRight size={16} /></span>
                  </div>
                </div>
                <div className="zj-panel">
                  <MiniCalendar weeks={weeks} calendarMap={calendarMap} maxAbsDay={maxAbsDay} large selectedDay={selectedDay} onSelectDay={setSelectedDay} />
                  {selectedDay && (
                    <div className="daylist">
                      <div className="daylist-title">{selectedDay} — {dayTrades.length} trade{dayTrades.length !== 1 ? 's' : ''}, net {fmtMoney(dayTrades.reduce((s, t) => s + t.pnl, 0))}</div>
                      {dayTrades.map(t => (
                        <div key={t.id} className="day-trade-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontWeight: 600 }}>{t.symbol}</span>
                            <SideBadge side={t.side} />
                          </div>
                          <span className="zj-mono" style={{ color: t.pnl >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{fmtMoney(t.pnl)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'photos' && (
              <>
                <div className="zj-header">
                  <div>
                    <div className="zj-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>Trade Photos <ModeBadge mode={viewMode} /></div>
                    <div className="zj-subtitle">{visiblePhotos.length} {viewMode} photo{visiblePhotos.length !== 1 ? 's' : ''}</div>
                  </div>
                  <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={triggerFilePicker} disabled={photoLoading}>
                    <ImagePlus size={15} /> {photoLoading ? 'Processing…' : 'Add Photo'}
                  </button>
                </div>

                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

                {photoError && (
                  <div className="photo-error">
                    <span>{photoError}</span>
                    <span className="confirm-no" onClick={() => setPhotoError(null)}>Dismiss</span>
                  </div>
                )}

                {visiblePhotos.length === 0 ? (
                  <div className="zj-empty">
                    <div style={{ fontSize: 15, color: 'var(--text-dim)' }}>No {viewMode} photos yet</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>Upload chart screenshots or trade setups to keep alongside your journal.</div>
                    <button className="zj-empty-cta" onClick={triggerFilePicker}><ImagePlus size={15} /> Add a photo</button>
                  </div>
                ) : (
                  <div className="photo-grid">
                    {visiblePhotos.map(p => (
                      <div key={p.id} className="photo-card" onClick={() => setLightboxId(p.id)}>
                        <img src={p.image} alt={p.caption || p.symbol || 'trade screenshot'} className="photo-thumb" />
                        <div className="photo-meta">
                          <div className="photo-meta-top">
                            <span style={{ fontWeight: 600 }}>{p.symbol || 'Untagged'}</span>
                            {p.tradeDate && <span className="zj-mono" style={{ color: 'var(--text-faint)', fontSize: 11 }}>{p.tradeDate}</span>}
                          </div>
                          {p.caption && <div className="photo-caption">{p.caption}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'analytics' && (
              <>
                <div className="zj-header">
                  <div>
                    <div className="zj-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>Analytics <ModeBadge mode={viewMode} /></div>
                    <div className="zj-subtitle">Where your edge comes from</div>
                  </div>
                </div>
                {stats.total === 0 ? (
                  <div className="zj-empty">Log some {viewMode} trades to see analytics.</div>
                ) : (
                  <>
                    <div className="zj-row">
                      <div className="zj-panel">
                        <div className="zj-panel-title">P&L by Symbol</div>
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={bySymbol}>
                            <CartesianGrid stroke="#232a3a" vertical={false} />
                            <XAxis dataKey="symbol" stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} tickFormatter={fmtMoneyShort} width={50} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                              {bySymbol.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? '#1fd9a8' : '#ff5d6c'} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="zj-panel">
                        <div className="zj-panel-title">P&L by Day of Week</div>
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={byDow}>
                            <CartesianGrid stroke="#232a3a" vertical={false} />
                            <XAxis dataKey="day" stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} tickFormatter={fmtMoneyShort} width={50} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                              {byDow.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? '#1fd9a8' : '#ff5d6c'} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="zj-panel">
                      <div className="zj-panel-title">P&L by Trade (chronological)</div>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={perTradeData}>
                          <CartesianGrid stroke="#232a3a" vertical={false} />
                          <XAxis dataKey="idx" stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis stroke="#5b6478" fontSize={11} tickLine={false} axisLine={false} tickFormatter={fmtMoneyShort} width={50} />
                          <Tooltip content={<CustomTooltip />} />
                          <Bar dataKey="pnl" radius={[3, 3, 0, 0]}>
                            {perTradeData.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? '#1fd9a8' : '#ff5d6c'} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="zj-panel">
                      <div className="zj-panel-title">Performance by Tag</div>
                      {byTag.map(t => {
                        const maxAbs = Math.max(...byTag.map(x => Math.abs(x.pnl)), 1);
                        const pct = Math.min(100, (Math.abs(t.pnl) / maxAbs) * 100);
                        return (
                          <div key={t.tag} className="tag-perf-row">
                            <div style={{ width: 130 }}><TagChip tag={t.tag} /></div>
                            <div className="tag-perf-bar-bg">
                              <div className="tag-perf-bar" style={{ width: pct + '%', background: t.pnl >= 0 ? 'var(--green)' : 'var(--red)' }} />
                            </div>
                            <div className="zj-mono" style={{ width: 90, textAlign: 'right', color: t.pnl >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600, fontSize: 13 }}>{fmtMoney(t.pnl)}</div>
                            <div style={{ width: 70, textAlign: 'right', fontSize: 12, color: 'var(--text-faint)' }}>{t.wins}W / {t.losses}L</div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

      {modalOpen && form && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingId ? 'Edit Trade' : 'Log New Trade'}</div>
              <button className="icon-btn" onClick={closeModal}><X size={18} /></button>
            </div>

            <div className="field" style={{ marginBottom: 12 }}>
              <label>Result Type</label>
              <div className="side-toggle">
                <div className={`side-toggle-btn long modetoggle ${form.mode === 'live' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, mode: 'live' }))}><Radio size={12} style={{ marginRight: 4, verticalAlign: -1 }} />Live</div>
                <div className={`side-toggle-btn short modetoggle ${form.mode === 'backtest' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, mode: 'backtest' }))}><FlaskConical size={12} style={{ marginRight: 4, verticalAlign: -1 }} />Backtest</div>
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Date</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="field">
                <label>Symbol</label>
                <input placeholder="AAPL" value={form.symbol} onChange={e => setForm(f => ({ ...f, symbol: e.target.value.toUpperCase() }))} />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 12 }}>
              <label>Side</label>
              <div className="side-toggle">
                <div className={`side-toggle-btn long ${form.side === 'long' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, side: 'long' }))}>Long</div>
                <div className={`side-toggle-btn short ${form.side === 'short' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, side: 'short' }))}>Short</div>
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Entry Price</label>
                <input type="number" placeholder="0.00" value={form.entryPrice} onChange={e => setForm(f => ({ ...f, entryPrice: e.target.value }))} />
              </div>
              <div className="field">
                <label>Exit Price</label>
                <input type="number" placeholder="0.00" value={form.exitPrice} onChange={e => setForm(f => ({ ...f, exitPrice: e.target.value }))} />
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Quantity</label>
                <input type="number" placeholder="100" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
              </div>
              <div className="field">
                <label>Fees</label>
                <input type="number" placeholder="0.00" value={form.fees} onChange={e => setForm(f => ({ ...f, fees: e.target.value }))} />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 12 }}>
              <label>Tags (comma separated)</label>
              <input placeholder="Breakout, Trend Follow" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
            </div>

            <div className="field" style={{ marginBottom: 6 }}>
              <label>Notes</label>
              <textarea rows={3} placeholder="What was your setup, thesis, and lesson?" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>

            {livePnl !== null && (
              <div className="pnl-preview">
                <span className="pnl-preview-label">Calculated P&L</span>
                <span className="pnl-preview-value" style={{ color: livePnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtMoney(livePnl)}</span>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={saveTrade}>{editingId ? 'Save Changes' : 'Add Trade'}</button>
            </div>
          </div>
        </div>
      )}

      {photoModalOpen && photoForm && (
        <div className="modal-backdrop" onClick={closePhotoModal}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingPhotoId ? 'Edit Photo' : 'Add Trade Photo'}</div>
              <button className="icon-btn" onClick={closePhotoModal}><X size={18} /></button>
            </div>

            <img src={photoForm.image} className="photo-form-preview" alt="preview" />

            <div className="field" style={{ marginBottom: 12 }}>
              <label>Link to a trade (optional)</label>
              <select className="zj-select" style={{ width: '100%' }} value={photoForm.linkedTradeId}
                onChange={e => {
                  const id = e.target.value;
                  const t = withPnl.find(x => x.id === id);
                  setPhotoForm(f => ({ ...f, linkedTradeId: id, symbol: t ? t.symbol : f.symbol, tradeDate: t ? t.date : f.tradeDate }));
                }}>
                <option value="">— No linked trade —</option>
                {withPnl.map(t => <option key={t.id} value={t.id}>{t.symbol} · {t.date} · {fmtMoney(t.pnl)}</option>)}
              </select>
            </div>

            <div className="field-row">
              <div className="field">
                <label>Symbol</label>
                <input placeholder="AAPL" value={photoForm.symbol} onChange={e => setPhotoForm(f => ({ ...f, symbol: e.target.value.toUpperCase() }))} />
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={photoForm.tradeDate} onChange={e => setPhotoForm(f => ({ ...f, tradeDate: e.target.value }))} />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 6 }}>
              <label>Caption</label>
              <textarea rows={3} placeholder="What does this chart show?" value={photoForm.caption} onChange={e => setPhotoForm(f => ({ ...f, caption: e.target.value }))} />
            </div>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={closePhotoModal}>Cancel</button>
              <button className="btn btn-primary" onClick={savePhoto}>{editingPhotoId ? 'Save Changes' : 'Add Photo'}</button>
            </div>
          </div>
        </div>
      )}

      {lightboxId && (() => {
        const p = photos.find(x => x.id === lightboxId);
        if (!p) return null;
        return (
          <div className="modal-backdrop" onClick={() => setLightboxId(null)}>
            <div className="lightbox-box" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title">{p.symbol || 'Trade Photo'}{p.tradeDate ? ` · ${p.tradeDate}` : ''}</div>
                <button className="icon-btn" onClick={() => setLightboxId(null)}><X size={18} /></button>
              </div>
              <img src={p.image} className="lightbox-img" alt={p.caption || 'trade screenshot'} />
              {p.caption && <div className="lightbox-caption">{p.caption}</div>}
              <div className="modal-actions">
                {confirmDeletePhotoId === p.id ? (
                  <div className="confirm-row">
                    <span className="confirm-text">Delete this photo?</span>
                    <span className="confirm-yes" onClick={() => { deletePhoto(p.id); setLightboxId(null); }}>Delete</span>
                    <span className="confirm-no" onClick={() => setConfirmDeletePhotoId(null)}>Cancel</span>
                  </div>
                ) : (
                  <>
                    <button className="btn btn-ghost" onClick={() => setConfirmDeletePhotoId(p.id)}><Trash2 size={14} style={{ marginRight: 5, verticalAlign: -2 }} />Delete</button>
                    <button className="btn btn-primary" onClick={() => { setLightboxId(null); openEditPhoto(p); }}><Pencil size={14} style={{ marginRight: 5, verticalAlign: -2 }} />Edit</button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function MiniCalendar({ weeks, calendarMap, maxAbsDay, large, selectedDay, onSelectDay }) {
  return (
    <div>
      <div className="cal-grid" style={{ marginBottom: 6 }}>
        {DOW_LABELS.map(d => <div key={d} className="cal-dow">{d}</div>)}
      </div>
      {weeks.map((week, wi) => (
        <div className="cal-grid" key={wi} style={{ marginBottom: 6 }}>
          {week.map((dateStr, di) => {
            if (!dateStr) return <div key={di} className="cal-cell empty" />;
            const data = calendarMap[dateStr];
            const dayNum = parseInt(dateStr.slice(-2), 10);
            let bg = 'transparent';
            if (data) {
              const intensity = Math.min(1, Math.abs(data.pnl) / (maxAbsDay || 1));
              const base = data.pnl >= 0 ? '31,217,168' : '255,93,108';
              bg = `rgba(${base}, ${0.08 + intensity * 0.28})`;
            }
            const isSelected = selectedDay === dateStr;
            return (
              <div key={di} className={`cal-cell ${isSelected ? 'selected' : ''}`} style={{ background: bg, minHeight: large ? 64 : 48 }}
                onClick={() => onSelectDay && onSelectDay(isSelected ? null : dateStr)}>
                <span className="cal-daynum">{dayNum}</span>
                {data && (
                  <div>
                    <div className="cal-pnl" style={{ color: data.pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtMoneyShort(data.pnl)}</div>
                    <div className="cal-count">{data.count} trade{data.count !== 1 ? 's' : ''}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function TradeTable({ trades, onEdit, onDelete, confirmDeleteId, onConfirmDelete, onCancelDelete, compact, sortKey, sortDir, onSort }) {
  const Th = ({ k, children }) => (
    <th onClick={() => onSort && onSort(k)}>{children}{onSort && sortKey === k ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}</th>
  );
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="zj-table">
        <thead>
          <tr>
            <Th k="date">Date</Th>
            <Th k="symbol">Symbol</Th>
            <th>Side</th>
            <th>Entry</th>
            <th>Exit</th>
            <th>Qty</th>
            <Th k="pnl">P&L</Th>
            <th>Tags</th>
            {!compact && <th>Notes</th>}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {trades.map(t => (
            <tr key={t.id}>
              <td className="zj-mono" style={{ fontSize: 12.5, color: 'var(--text-dim)' }}>{t.date}</td>
              <td style={{ fontWeight: 600 }}>{t.symbol}</td>
              <td><SideBadge side={t.side} /></td>
              <td className="zj-mono" style={{ fontSize: 12.5 }}>{t.entryPrice}</td>
              <td className="zj-mono" style={{ fontSize: 12.5 }}>{t.exitPrice}</td>
              <td className="zj-mono" style={{ fontSize: 12.5 }}>{t.quantity}</td>
              <td className="zj-mono" style={{ fontWeight: 700, color: t.pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtMoney(t.pnl)}</td>
              <td>{(t.tags || []).map(tg => <TagChip key={tg} tag={tg} />)}</td>
              {!compact && <td className="notes-preview" title={t.notes}>{t.notes}</td>}
              <td>
                {confirmDeleteId === t.id ? (
                  <div className="confirm-row">
                    <span className="confirm-yes" onClick={() => onConfirmDelete(t.id)}>Delete</span>
                    <span className="confirm-no" onClick={onCancelDelete}>Cancel</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button className="icon-btn" onClick={() => onEdit(t)}><Pencil size={14} /></button>
                    <button className="icon-btn danger" onClick={() => onDelete(t.id)}><Trash2 size={14} /></button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
