import React, { useState, useEffect, useRef } from 'react';
import { Send, Settings, Trash2, Flame, Target, Activity, Edit2, Check, X, Zap, User, TrendingUp, TrendingDown, Minus, Palette, ChevronLeft, ChevronRight, Calendar, Star, Scale, Plus } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

const STORAGE_KEY = 'calorie_tracker_data_v6';

const FONT_BODY = '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

// ─── Theme system ────────────────────────────────────────────
const PRESET_THEMES = {
  dark: {
    name: 'Dark (Default)',
    bg: '#050506',
    primary: '#FAFAFA',
    secondary: '#B8B6B0',
    tertiary: '#76746E',
    accent: '#6BE3A4',
    warning: '#F2C063',
    danger: '#FF6B6B',
    cardBg: 'rgba(255, 255, 255, 0.04)',
    washWarm: 'rgba(224, 118, 88, 0.16)',
    washCool: 'rgba(180, 180, 200, 0.06)',
    colorPresets: {
      breakfast: '#FFD89E', lunch: '#FF9559', dinner: '#7B5BB0', snack: '#E25D7A', exercise: '#FF6B6B'
    }
  },
  roseGold: {
    name: 'Rose Gold',
    bg: '#0A0505',
    primary: '#FDE8E4',
    secondary: '#C9A89A',
    tertiary: '#9B7670',
    accent: '#E8B4A8',
    warning: '#F4A89A',
    danger: '#D97A6B',
    cardBg: 'rgba(224, 180, 168, 0.06)',
    washWarm: 'rgba(232, 180, 168, 0.18)',
    washCool: 'rgba(155, 118, 112, 0.08)',
    colorPresets: {
      breakfast: '#F5C9B8', lunch: '#E8A89A', dinner: '#C97A6B', snack: '#D96B7A', exercise: '#D97A6B'
    }
  },
  ocean: {
    name: 'Ocean',
    bg: '#050A0F',
    primary: '#E0F2FE',
    secondary: '#7DD3C0',
    tertiary: '#0E7490',
    accent: '#06D6A0',
    warning: '#0891B2',
    danger: '#EF553B',
    cardBg: 'rgba(6, 214, 160, 0.06)',
    washWarm: 'rgba(6, 214, 160, 0.12)',
    washCool: 'rgba(14, 116, 144, 0.08)',
    colorPresets: {
      breakfast: '#7DD3C0', lunch: '#06D6A0', dinner: '#0891B2', snack: '#14B8A6', exercise: '#EF553B'
    }
  },
  forest: {
    name: 'Forest',
    bg: '#050F08',
    primary: '#E8F5E9',
    secondary: '#81C784',
    tertiary: '#388E3C',
    accent: '#66BB6A',
    warning: '#FDD835',
    danger: '#E53935',
    cardBg: 'rgba(102, 187, 106, 0.06)',
    washWarm: 'rgba(102, 187, 106, 0.12)',
    washCool: 'rgba(56, 142, 60, 0.08)',
    colorPresets: {
      breakfast: '#AED581', lunch: '#66BB6A', dinner: '#388E3C', snack: '#81C784', exercise: '#E53935'
    }
  },
  sunset: {
    name: 'Sunset',
    bg: '#0F050A',
    primary: '#FFE8D4',
    secondary: '#FFB3A8',
    tertiary: '#D97956',
    accent: '#FF8C42',
    warning: '#FFB74D',
    danger: '#F44336',
    cardBg: 'rgba(255, 140, 66, 0.06)',
    washWarm: 'rgba(255, 140, 66, 0.15)',
    washCool: 'rgba(217, 121, 86, 0.08)',
    colorPresets: {
      breakfast: '#FFB74D', lunch: '#FF8C42', dinner: '#D97956', snack: '#FF6B6B', exercise: '#F44336'
    }
  }
};

const DEFAULT_PROFILE = {
  sex: 'male', age: 20, heightCm: 178, weightKg: 75,
  activity: 'moderate', goalMode: 'maintain', units: 'imperial'
};

const DEFAULT_GOALS = {
  calories: 2000, protein: 150, carbs: 250, fat: 65,
  fiber: 30, sugar: 50, sodium: 2300
};

const DEFAULT_THEME_CONFIG = {
  preset: 'dark',
  custom: null  // null uses preset, or { ...PRESET_THEMES.dark } for custom override
};

const ACTIVITY_FACTORS = {
  sedentary:    { mult: 1.2,   label: 'Sedentary',    desc: 'desk job, little exercise' },
  light:        { mult: 1.375, label: 'Light',        desc: 'light exercise 1-3 days/wk' },
  moderate:     { mult: 1.55,  label: 'Moderate',     desc: 'exercise 3-5 days/wk' },
  active:       { mult: 1.725, label: 'Active',       desc: 'hard exercise 6-7 days/wk' },
  veryActive:   { mult: 1.9,   label: 'Very active',  desc: 'physical job + training' }
};

const GOAL_MODES = {
  aggressiveCut: { delta: -750, label: 'Aggressive cut',  icon: 'down',   proteinPerKg: 2.4, fatPct: 0.25 },
  cut:           { delta: -500, label: 'Cut',             icon: 'down',   proteinPerKg: 2.2, fatPct: 0.25 },
  mildCut:       { delta: -250, label: 'Mild cut',        icon: 'down',   proteinPerKg: 2.0, fatPct: 0.28 },
  maintain:      { delta: 0,    label: 'Maintain',        icon: 'flat',   proteinPerKg: 1.8, fatPct: 0.30 },
  mildBulk:      { delta: 250,  label: 'Mild bulk',       icon: 'up',     proteinPerKg: 1.8, fatPct: 0.27 },
  bulk:          { delta: 500,  label: 'Bulk',            icon: 'up',     proteinPerKg: 1.8, fatPct: 0.25 },
  aggressiveBulk:{ delta: 750,  label: 'Aggressive bulk', icon: 'up',     proteinPerKg: 1.6, fatPct: 0.25 }
};

const NUTRIENT_META = {
  calories: { label: 'Calories', unit: 'cal' },
  protein:  { label: 'Protein',  unit: 'g' },
  carbs:    { label: 'Carbs',    unit: 'g' },
  fat:      { label: 'Fat',      unit: 'g' },
  fiber:    { label: 'Fiber',    unit: 'g' },
  sugar:    { label: 'Sugar',    unit: 'g' },
  sodium:   { label: 'Sodium',   unit: 'mg' }
};

const NUTRIENT_KEYS = Object.keys(NUTRIENT_META);
const emptyNutrients = () => NUTRIENT_KEYS.reduce((o, k) => ({ ...o, [k]: 0 }), {});

const getActiveDateKey = () => {
  const now = new Date();
  if (now.getHours() < 6) now.setDate(now.getDate() - 1);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const dateKeyFromDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const formatActiveDate = () => {
  const now = new Date();
  if (now.getHours() < 6) now.setDate(now.getDate() - 1);
  return now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase();
};

const getMealFromTime = () => {
  const hour = new Date().getHours();
  if (hour < 6)  return 'snack';
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
};

const cmToFeetInches = (cm) => { const totalInches = cm / 2.54; const ft = Math.floor(totalInches / 12); const inches = Math.round(totalInches - ft * 12); return { ft, inches }; };
const feetInchesToCm = (ft, inches) => Math.round((parseFloat(ft) * 12 + parseFloat(inches)) * 2.54);
const kgToLb = (kg) => Math.round(kg * 2.20462 * 10) / 10;
const lbToKg = (lb) => Math.round(lb / 2.20462 * 10) / 10;

const computeBMR = (profile) => {
  const { sex, age, heightCm, weightKg } = profile;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'female' ? base - 161 : base + 5;
};

const computeTDEE = (profile) => computeBMR(profile) * ACTIVITY_FACTORS[profile.activity].mult;

const computeMacroTargets = (profile) => {
  const tdee = computeTDEE(profile);
  const mode = GOAL_MODES[profile.goalMode];
  const calories = Math.round(tdee + mode.delta);
  const protein = Math.round(profile.weightKg * mode.proteinPerKg);
  const fat = Math.round((calories * mode.fatPct) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((calories / 1000) * 14);
  const sugar = Math.round((calories * 0.10) / 4);
  const sodium = 2300;
  return { calories, protein, carbs, fat, fiber, sugar, sodium };
};

const isDayOnTarget = (dayEntries, goals) => {
  if (!dayEntries || dayEntries.length === 0) return null;
  const totals = emptyNutrients();
  let burned = 0;
  dayEntries.forEach(e => {
    if (e.type === 'food') NUTRIENT_KEYS.forEach(k => { totals[k] += e.nutrients?.[k] || 0; });
    else if (e.type === 'exercise') burned += e.nutrients?.calories || 0;
  });
  const netCal = totals.calories - burned;
  const calOk = goals.calories > 0 && Math.abs(netCal - goals.calories) / goals.calories <= 0.10;
  const proteinOk = goals.protein > 0 && Math.abs(totals.protein - goals.protein) / goals.protein <= 0.20;
  const carbsOk = goals.carbs > 0 && Math.abs(totals.carbs - goals.carbs) / goals.carbs <= 0.20;
  const fatOk = goals.fat > 0 && Math.abs(totals.fat - goals.fat) / goals.fat <= 0.20;
  return calOk && proteinOk && carbsOk && fatOk;
};

const computeStreak = (days, goals) => {
  let count = 0;
  const cursor = new Date();
  if (cursor.getHours() < 6) cursor.setDate(cursor.getDate() - 1);
  cursor.setDate(cursor.getDate() - 1);
  for (let i = 0; i < 365; i++) {
    const key = dateKeyFromDate(cursor);
    const result = isDayOnTarget(days[key]?.entries, goals);
    if (result === null) { cursor.setDate(cursor.getDate() - 1); continue; }
    if (result === true) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    else break;
  }
  return count;
};

// Build calendar data for a given month (year, month 0-indexed)
const computeMonthData = (year, month, days, goals) => {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = firstDay.getDay(); // 0=Sun
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const dateObj = new Date(year, month, d);
    const key = dateKeyFromDate(dateObj);
    const entries = days[key]?.entries || [];
    const status = isDayOnTarget(entries, goals); // null | true | false
    const totals = entries.reduce((acc, e) => {
      if (e.type === 'food') NUTRIENT_KEYS.forEach(k => { acc[k] = (acc[k] || 0) + (e.nutrients?.[k] || 0); });
      else if (e.type === 'exercise') acc._burned = (acc._burned || 0) + (e.nutrients?.calories || 0);
      return acc;
    }, {});
    cells.push({ date: d, dateObj, key, entries, status, totals });
  }
  return cells;
};

// Get active theme (custom overrides preset)
const getActiveTheme = (config) => {
  if (config.custom) return config.custom;
  return PRESET_THEMES[config.preset] || PRESET_THEMES.dark;
};

export default function App() {
  const [data, setData] = useState({ goals: DEFAULT_GOALS, profile: DEFAULT_PROFILE, days: {}, themeConfig: DEFAULT_THEME_CONFIG, weightLog: [], templates: [] });
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Tell me what you ate or how you exercised and I'll log it with full macros. For precise tracking, give me exact values. Use settings to set your profile and customize the theme." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editData, setEditData] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [tickerAnim, setTickerAnim] = useState(false);
  const [calYear, setCalYear] = useState(() => { const n = new Date(); return n.getHours() < 6 ? (n.getDate() === 1 && n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear()) : n.getFullYear(); });
  const [calMonth, setCalMonth] = useState(() => { const n = new Date(); if (n.getHours() < 6) { n.setDate(n.getDate() - 1); } return n.getMonth(); });
  const [selectedDay, setSelectedDay] = useState(null); // key string or null
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(() => getActiveDateKey());
  const [templateName, setTemplateName] = useState('');
  const [templateSearch, setTemplateSearch] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setData({
          goals: { ...DEFAULT_GOALS, ...(parsed.goals || {}) },
          profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
          days: parsed.days || {},
          themeConfig: { ...DEFAULT_THEME_CONFIG, ...(parsed.themeConfig || {}) },
          weightLog: parsed.weightLog || [],
          templates: parsed.templates || []
        });
      }
    } catch (e) { console.error('Load failed:', e); }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch (e) { console.error('Save failed:', e); }
  }, [data, loaded]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const theme = getActiveTheme(data.themeConfig);
  const todayKey = getActiveDateKey();
  const entries = data.days[todayKey]?.entries || [];

  const consumed = emptyNutrients();
  const burned = { calories: 0 };
  entries.forEach(e => {
    if (e.type === 'food') NUTRIENT_KEYS.forEach(k => { consumed[k] += e.nutrients?.[k] || 0; });
    else if (e.type === 'exercise') burned.calories += e.nutrients?.calories || 0;
  });

  const netCalories = consumed.calories - burned.calories;
  const remaining = data.goals.calories - netCalories;
  const overBudget = netCalories > data.goals.calories;

  const tickerItems = (() => {
    if (entries.length === 0) return [{ status: 'empty', text: 'Nothing logged yet — chat to add your first meal.' }];
    const focusKeys = ['calories', 'protein', 'carbs', 'fat'];
    const withPct = focusKeys.map(k => {
      const val = k === 'calories' ? netCalories : consumed[k];
      const goal = data.goals[k];
      const pct = goal > 0 ? val / goal : 0;
      return { key: k, val, goal, pct };
    });
    const behind = withPct.filter(x => x.pct < 0.95).sort((a, b) => a.pct - b.pct);
    const over = withPct.filter(x => x.pct > 1.10);
    if (behind.length === 0 && over.length === 0) {
      return [{ status: 'done', text: '✓ All targets in range — solid day.' }];
    }
    const items = [];
    behind.forEach(x => {
      const left = Math.max(x.goal - x.val, 0);
      items.push({
        status: 'pending',
        text: `${NUTRIENT_META[x.key].label}: ${left.toFixed(x.key === 'calories' || x.key === 'sodium' ? 0 : 1)}${NUTRIENT_META[x.key].unit} to go (${Math.round(x.pct * 100)}%)`
      });
    });
    over.forEach(x => {
      const overBy = x.val - x.goal;
      items.push({
        status: 'over',
        text: `${NUTRIENT_META[x.key].label}: ${overBy.toFixed(x.key === 'calories' || x.key === 'sodium' ? 0 : 1)}${NUTRIENT_META[x.key].unit} over goal`
      });
    });
    return items.length > 0 ? items : [{ status: 'done', text: '✓ All targets in range — solid day.' }];
  })();

  useEffect(() => { if (tickerIdx >= tickerItems.length) setTickerIdx(0); }, [tickerItems.length, tickerIdx]);
  useEffect(() => {
    if (tickerItems.length <= 1) return;
    const id = setInterval(() => {
      setTickerAnim(true);
      setTimeout(() => { setTickerIdx(i => (i + 1) % tickerItems.length); setTickerAnim(false); }, 450);
    }, 5000);
    return () => clearInterval(id);
  }, [tickerItems.length]);

  const currentTickerItem = tickerItems[tickerIdx] || tickerItems[0];
  const pendingCount = tickerItems.filter(t => t.status === 'pending' || t.status === 'over').length;
  const hitCount = 4 - pendingCount;
  const streak = computeStreak(data.days, data.goals);
  const streakActive = streak > 0;

  const mealSlots = ['breakfast', 'lunch', 'dinner', 'snack'];
  const mealHasEntries = mealSlots.map(m => entries.some(e => e.type === 'food' && e.meal === m));
  const mealHasExercise = entries.some(e => e.type === 'exercise');

  const mealTotals = mealSlots.map(meal => ({
    name: meal.charAt(0).toUpperCase() + meal.slice(1),
    calories: entries.filter(e => e.type === 'food' && e.meal === meal).reduce((s, e) => s + (e.nutrients?.calories || 0), 0),
    color: theme.colorPresets[meal]
  })).filter(m => m.calories > 0);

  const pieData = [
    { name: 'Consumed', value: Math.min(netCalories, data.goals.calories), color: overBudget ? theme.danger : theme.accent },
    { name: 'Remaining', value: Math.max(remaining, 0), color: 'rgba(255,255,255,0.06)' }
  ];

  const tdee = computeTDEE(data.profile);
  const previewTargets = computeMacroTargets(data.profile);
  const goalMode = GOAL_MODES[data.profile.goalMode];

  const updateProfile = (updates) => { setData(prev => ({ ...prev, profile: { ...prev.profile, ...updates } })); };
  const applyProfileToGoals = () => {
    const targets = computeMacroTargets(data.profile);
    setData(prev => ({ ...prev, goals: { ...prev.goals, ...targets } }));
  };

  const callClaude = async (userMsg) => {
    const currentMeal = getMealFromTime();
    const systemPrompt = `You are a nutrition tracking assistant. Parse the user's message and return ONLY a JSON object (no markdown, no backticks).
{ "action": "add" | "remove" | "update_goal" | "clear_today" | "chat", "entries": [{ "type": "food" | "exercise", "name": "string", "meal": "breakfast" | "lunch" | "dinner" | "snack" | "exercise", "precise": true | false, "nutrients": { "calories": number, "protein": number, "carbs": number, "fat": number, "fiber": number, "sugar": number, "sodium": number } }], "goalUpdates": null, "removeIndices": null, "reply": "short friendly message" }`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1500, system: systemPrompt, messages: [{ role: "user", content: userMsg }] })
      });
      const result = await response.json();
      const text = result.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
      const clean = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      return JSON.parse(clean);
    } catch (e) {
      return { action: 'chat', reply: "Had trouble parsing that. Try rephrasing?" };
    }
  };

  const normalizeEntry = (entry) => ({
    type: entry.type, name: entry.name, meal: entry.meal, precise: !!entry.precise,
    nutrients: NUTRIENT_KEYS.reduce((o, k) => ({ ...o, [k]: Math.round((entry.nutrients?.[k] || 0) * 10) / 10 }), {}),
    timestamp: Date.now()
  });

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(m => [...m, { role: 'user', content: userMsg }]);
    setLoading(true);
    const parsed = await callClaude(userMsg);
    setData(prev => {
      const newData = { ...prev };
      const dayKey = getActiveDateKey();
      let dayEntries = [...(newData.days[dayKey]?.entries || [])];
      if (parsed.action === 'add' && parsed.entries) parsed.entries.forEach(e => dayEntries.push(normalizeEntry(e)));
      else if (parsed.action === 'remove' && parsed.removeIndices) {
        [...parsed.removeIndices].sort((a, b) => b - a).forEach(idx => {
          if (idx >= 0 && idx < dayEntries.length) dayEntries.splice(idx, 1);
        });
      } else if (parsed.action === 'clear_today') dayEntries = [];
      newData.days = { ...newData.days, [dayKey]: { entries: dayEntries } };
      return newData;
    });
    setTickerIdx(0);
    setMessages(m => [...m, { role: 'assistant', content: parsed.reply || 'Done.' }]);
    setLoading(false);
  };

  const removeEntry = (idx) => {
    setData(prev => {
      const newData = { ...prev };
      const dayEntries = [...(newData.days[todayKey]?.entries || [])];
      dayEntries.splice(idx, 1);
      newData.days = { ...newData.days, [todayKey]: { entries: dayEntries } };
      return newData;
    });
    setTickerIdx(0);
  };

  const startEdit = (idx) => {
    const e = entries[idx];
    setEditingIdx(idx);
    setEditData({ name: e.name, meal: e.meal, ...e.nutrients });
  };

  const saveEdit = () => {
    setData(prev => {
      const newData = { ...prev };
      const dayEntries = [...(newData.days[todayKey]?.entries || [])];
      const e = dayEntries[editingIdx];
      dayEntries[editingIdx] = {
        ...e, name: editData.name, meal: editData.meal, precise: true,
        nutrients: NUTRIENT_KEYS.reduce((o, k) => ({ ...o, [k]: parseFloat(editData[k]) || 0 }), {})
      };
      newData.days = { ...newData.days, [todayKey]: { entries: dayEntries } };
      return newData;
    });
    setEditingIdx(null);
    setEditData({});
    setTickerIdx(0);
  };

  const cardStyle = {
    background: theme.cardBg, borderRadius: '16px', padding: '20px',
    backdropFilter: 'blur(24px) saturate(1.2)', WebkitBackdropFilter: 'blur(24px) saturate(1.2)',
    boxShadow: '0 12px 40px rgba(0,0,0,0.45)', border: `1px solid ${theme.tertiary}22`
  };

  const eyebrowStyle = {
    fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.18em',
    textTransform: 'uppercase', color: theme.tertiary,
    display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px'
  };

  if (!loaded) {
    return <div style={{ minHeight: '100vh', background: theme.bg, color: theme.tertiary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_BODY }}>Loading…</div>;
  }

  const pct = Math.min((netCalories / data.goals.calories) * 100, 100);
  const allDone = entries.length > 0 && pendingCount === 0;
  const tickerStatusGlyph = currentTickerItem.status === 'done' ? '✓' : currentTickerItem.status === 'pending' ? '○' : currentTickerItem.status === 'over' ? '!' : '·';
  const tickerStatusColor = currentTickerItem.status === 'done' ? theme.accent : currentTickerItem.status === 'over' ? theme.danger : theme.tertiary;
  const heightDisplay = data.profile.units === 'imperial' ? cmToFeetInches(data.profile.heightCm) : null;
  const weightDisplay = data.profile.units === 'imperial' ? kgToLb(data.profile.weightKg) : data.profile.weightKg;

  const goalIconFor = (mode) => {
    if (mode.icon === 'up') return <TrendingUp size={12} />;
    if (mode.icon === 'down') return <TrendingDown size={12} />;
    return <Minus size={12} />;
  };

  return (
    <div style={{ fontFamily: FONT_BODY, color: theme.primary }}>
      <style>{`
        @keyframes wash-drift { 0% { transform: translate(0, 0); } 100% { transform: translate(20px, -14px); } }
        @keyframes dot-bounce { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }
        @keyframes led-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.85); } }
        @keyframes ticker-sweep { 0% { left: -40%; } 100% { left: 110%; } }
        @keyframes ticker-leave { 0% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-100%); } }
        @keyframes ticker-enter { 0% { opacity: 0; transform: translateY(100%); } 100% { opacity: 1; transform: translateY(0); } }

        .ct-root {
          position: relative; min-height: 100vh; background: ${theme.bg};
          overflow-x: hidden; padding: max(env(safe-area-inset-top), 32px) 16px 48px;
        }
        .ct-root::before {
          content: ''; position: fixed; inset: 0;
          background:
            radial-gradient(circle at 82% 14%, ${theme.washWarm}, transparent 55%),
            radial-gradient(circle at 18% 90%, ${theme.washCool}, transparent 55%);
          filter: blur(40px);
          animation: wash-drift 36s ease-in-out infinite alternate;
          pointer-events: none; z-index: 0;
        }
        .ct-root::after {
          content: ''; position: fixed; inset: 0;
          background-image: radial-gradient(rgba(255,255,255,0.014) 1px, transparent 1px);
          background-size: 3px 3px; pointer-events: none; z-index: 0;
        }
        .ct-inner { position: relative; z-index: 1; max-width: 1100px; margin: 0 auto; }

        .ct-title {
          font-size: 28px; font-weight: 700; letter-spacing: -0.025em; margin: 0 0 4px 0;
          background: linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 120%);
          -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
        }
        .ct-subtitle { font-family: ${FONT_MONO}; font-size: 11px; color: ${theme.tertiary}; letter-spacing: 0.04em; margin: 0; }

        .ct-mono { font-family: ${FONT_MONO}; font-variant-numeric: tabular-nums; }

        .ct-streak-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 12px; border-radius: 999px; font-size: 11px;
          background: rgba(255,255,255,0.04); color: ${theme.tertiary};
          border: 1px solid rgba(255,255,255,0.06);
          letter-spacing: 0.10em; text-transform: uppercase; font-weight: 700;
          transition: all 0.3s ease;
        }
        .ct-streak-pill.active { background: ${theme.warning}26; color: ${theme.warning}; border-color: ${theme.warning}52; }
        .ct-streak-pill.active .ct-streak-icon { filter: drop-shadow(0 0 6px ${theme.warning}99); }

        .ct-ticker {
          display: flex; align-items: center; gap: 10px;
          padding: 7px 12px; border-radius: 12px;
          position: relative; overflow: hidden;
          background-image:
            linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.30) 100%),
            repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.04); margin-bottom: 18px;
        }
        .ct-ticker::after {
          content: ''; position: absolute; top: 0; bottom: 0; width: 30%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent);
          animation: ticker-sweep 8s linear infinite; pointer-events: none;
        }
        .ct-ticker-led-dot { width: 7px; height: 7px; border-radius: 50%; background: ${theme.accent};
          box-shadow: 0 0 8px ${theme.accent}B2; animation: led-pulse 1.6s ease-in-out infinite; }
        .ct-ticker-label { font-family: ${FONT_MONO}; font-size: 9.5px; font-weight: 800; letter-spacing: 0.18em; color: ${theme.tertiary}; }
        .ct-ticker-stage { flex: 1; height: 22px; position: relative; overflow: hidden; }
        .ct-ticker-row {
          position: absolute; inset: 0; display: flex; align-items: center; gap: 8px;
          font-family: ${FONT_MONO}; font-size: 12.5px; font-weight: 600;
          font-variant-numeric: tabular-nums; color: ${theme.primary}; white-space: nowrap;
        }
        .ct-ticker-row.leaving { animation: ticker-leave 0.45s cubic-bezier(0.55, 0, 0.55, 1) forwards; }
        .ct-ticker-row.entering { animation: ticker-enter 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .ct-ticker-status { width: 18px; display: inline-flex; justify-content: center; font-weight: 800; }
        .ct-ticker-text { flex: 1; overflow: hidden; text-overflow: ellipsis; }
        .ct-ticker-meta {
          font-family: ${FONT_MONO}; font-size: 11px; font-weight: 700;
          font-variant-numeric: tabular-nums; color: ${theme.secondary};
          letter-spacing: 0.04em; padding: 3px 8px;
          background: rgba(255,255,255,0.04); border-radius: 999px;
        }

        .ct-meal-bar { display: flex; gap: 4px; height: 6px; }
        .ct-meal-seg { flex: 1; border-radius: 3px; background: rgba(255,255,255,0.06); transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1); }
        .ct-meal-labels { display: flex; gap: 4px; margin-top: 8px; }
        .ct-meal-label {
          flex: 1; text-align: center; font-family: ${FONT_MONO};
          font-size: 9px; font-weight: 700; letter-spacing: 0.14em;
          text-transform: uppercase; color: ${theme.tertiary}; transition: color 0.3s ease;
        }
        .ct-meal-label.filled { color: ${theme.primary}; }

        .ct-icon-btn {
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06);
          color: ${theme.secondary}; padding: 8px; border-radius: 10px;
          cursor: pointer; transition: all 0.2s ease;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .ct-icon-btn:hover { background: rgba(255,255,255,0.08); color: ${theme.primary}; }

        .ct-progress-track { height: 6px; background: rgba(255,255,255,0.06); border-radius: 999px; overflow: hidden; }
        .ct-progress-fill {
          height: 100%; border-radius: 999px;
          transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.3s ease;
          box-shadow: 0 0 8px rgba(255,255,255,0.15);
        }

        .ct-chat-msg-user {
          background: linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(232,229,221,0.95) 100%);
          color: #0A0A0B; font-weight: 600;
        }
        .ct-chat-msg-bot {
          background: rgba(255,255,255,0.05); color: ${theme.primary};
          border: 1px solid rgba(255,255,255,0.06);
        }

        .ct-input {
          background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.08);
          color: ${theme.primary}; padding: 10px 14px; border-radius: 12px;
          font-size: 13px; font-family: ${FONT_BODY};
          outline: none; width: 100%; transition: border-color 0.2s ease;
        }
        .ct-input:focus { border-color: rgba(255,255,255,0.25); }
        .ct-input::placeholder { color: ${theme.tertiary}; }

        .ct-select {
          background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.08);
          color: ${theme.primary}; padding: 10px 14px; border-radius: 12px;
          font-size: 13px; font-family: ${FONT_BODY}; outline: none;
          width: 100%; appearance: none; cursor: pointer;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8' fill='%2376746E'%3e%3cpath d='M6 8L0 0h12z'/%3e%3c/svg%3e");
          background-repeat: no-repeat; background-position: right 14px center; padding-right: 36px;
        }

        .ct-send-btn {
          background: linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 100%);
          color: #0A0A0B; border: none; padding: 0 16px;
          border-radius: 12px; cursor: pointer; font-weight: 700;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 12px rgba(0,0,0,0.3);
          transition: transform 0.15s ease;
          display: flex; align-items: center; justify-content: center;
        }
        .ct-send-btn:hover:not(:disabled) { transform: translateY(-1px); }
        .ct-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .ct-apply-btn {
          background: linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 100%);
          color: #0A0A0B; border: none; padding: 10px 18px;
          border-radius: 12px; cursor: pointer; font-weight: 700; font-size: 12px;
          letter-spacing: 0.04em; box-shadow: inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 12px rgba(0,0,0,0.3);
          transition: transform 0.15s ease; display: inline-flex; align-items: center; gap: 6px;
        }
        .ct-apply-btn:hover { transform: translateY(-1px); }

        .ct-log-row {
          background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px; padding: 12px 14px; transition: background 0.2s ease;
        }
        .ct-log-row:hover { background: rgba(255,255,255,0.06); }
        .ct-log-row .ct-row-actions { opacity: 0; transition: opacity 0.2s ease; }
        .ct-log-row:hover .ct-row-actions { opacity: 1; }

        .ct-clear-btn {
          background: ${theme.danger}1A; color: ${theme.danger};
          border: 1px solid ${theme.danger}32;
          padding: 8px 14px; border-radius: 10px;
          font-size: 12px; font-weight: 600; cursor: pointer; transition: background 0.2s ease;
        }
        .ct-clear-btn:hover { background: ${theme.danger}2D; }

        .ct-save-btn {
          background: linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 100%);
          color: #0A0A0B; border: none; padding: 5px 10px; border-radius: 7px;
          cursor: pointer; font-weight: 700; font-size: 11px;
          display: inline-flex; align-items: center; gap: 3px;
        }
        .ct-cancel-btn {
          background: rgba(255,255,255,0.04); color: ${theme.secondary};
          border: 1px solid rgba(255,255,255,0.08);
          padding: 5px 10px; border-radius: 7px;
          cursor: pointer; font-size: 11px;
          display: inline-flex; align-items: center; gap: 3px;
        }

        .ct-edit-input {
          background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.10);
          color: ${theme.primary}; padding: 4px 6px; border-radius: 5px;
          font-size: 11px; width: 100%;
          font-family: ${FONT_MONO}; font-variant-numeric: tabular-nums; outline: none;
        }
        .ct-edit-input:focus { border-color: rgba(255,255,255,0.25); }

        .ct-tag-precise {
          font-size: 9px; font-weight: 700; letter-spacing: 0.1em;
          color: ${theme.accent}; background: ${theme.accent}1A;
          padding: 1px 5px; border-radius: 4px; font-family: ${FONT_MONO};
        }
        .ct-tag-est { font-size: 9px; font-weight: 700; letter-spacing: 0.1em; color: ${theme.tertiary}; font-family: ${FONT_MONO}; font-style: italic; }

        .ct-chat-scroll::-webkit-scrollbar, .ct-log-scroll::-webkit-scrollbar { width: 6px; }
        .ct-chat-scroll::-webkit-scrollbar-thumb, .ct-log-scroll::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.08); border-radius: 3px;
        }

        .ct-card-done {
          background:
            radial-gradient(circle at 50% 0%, ${theme.accent}1A, transparent 60%),
            ${theme.cardBg} !important;
        }

        .ct-tabs { display: flex; gap: 4px; padding: 3px; background: rgba(0,0,0,0.3); border-radius: 10px; margin-bottom: 16px; }
        .ct-tab {
          flex: 1; padding: 8px 12px; background: transparent; border: none;
          color: ${theme.tertiary}; cursor: pointer; font-size: 11px; font-weight: 700;
          letter-spacing: 0.12em; text-transform: uppercase; border-radius: 7px;
          transition: all 0.2s ease;
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        }
        .ct-tab:hover { color: ${theme.secondary}; }
        .ct-tab.active { background: rgba(255,255,255,0.06); color: ${theme.primary}; }

        .ct-unit-toggle {
          display: inline-flex; padding: 2px; background: rgba(0,0,0,0.3);
          border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);
        }
        .ct-unit-toggle button {
          background: transparent; border: none;
          color: ${theme.tertiary}; cursor: pointer;
          font-size: 10px; font-weight: 700; letter-spacing: 0.12em;
          text-transform: uppercase; padding: 5px 10px; border-radius: 6px;
          transition: all 0.2s ease;
        }
        .ct-unit-toggle button.active { background: rgba(255,255,255,0.08); color: ${theme.primary}; }

        .ct-tdee-summary {
          display: grid; grid-template-columns: 1fr 1fr 1fr;
          gap: 12px; margin-bottom: 16px;
          padding: 14px; border-radius: 12px;
          background: rgba(0,0,0,0.25);
          border: 1px solid rgba(255,255,255,0.05);
        }
        .ct-tdee-block { text-align: center; }
        .ct-tdee-block-label {
          font-family: ${FONT_MONO}; font-size: 9px; font-weight: 800;
          letter-spacing: 0.18em; text-transform: uppercase; color: ${theme.tertiary};
          margin-bottom: 6px;
        }
        .ct-tdee-block-value {
          font-family: ${FONT_MONO}; font-variant-numeric: tabular-nums;
          font-size: 22px; font-weight: 700; letter-spacing: -0.02em; color: ${theme.primary};
        }
        .ct-tdee-block-sub {
          font-family: ${FONT_MONO}; font-size: 9px;
          color: ${theme.tertiary}; letter-spacing: 0.04em; margin-top: 2px;
        }

        .ct-theme-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 8px; margin-bottom: 16px;
        }
        .ct-theme-chip {
          padding: 12px; border-radius: 10px;
          background: rgba(255,255,255,0.04); border: 2px solid rgba(255,255,255,0.06);
          cursor: pointer; transition: all 0.2s ease;
          display: flex; flex-direction: column; align-items: center; gap: 6px;
        }
        .ct-theme-chip:hover { background: rgba(255,255,255,0.08); }
        .ct-theme-chip.selected {
          border-color: ${theme.accent};
          box-shadow: 0 0 12px ${theme.accent}44;
          background: ${theme.accent}0D;
        }
        .ct-theme-chip-swatch {
          width: 32px; height: 32px; border-radius: 8px;
          background: linear-gradient(135deg, ${theme.accent} 0%, ${theme.warning} 50%, ${theme.danger} 100%);
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        }
        .ct-theme-chip-name {
          font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; color: ${theme.primary};
          text-align: center;
        }

        .ct-color-input {
          width: 100%; height: 48px; border: 2px solid rgba(255,255,255,0.1);
          border-radius: 10px; cursor: pointer; padding: 2px;
        }
        .ct-color-input:hover { border-color: rgba(255,255,255,0.2); }

        /* ─── Calendar ─── */
        .ct-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }
        .ct-cal-dow {
          text-align: center;
          font-family: ${FONT_MONO};
          font-size: 9px; font-weight: 800;
          letter-spacing: 0.14em; text-transform: uppercase;
          color: ${theme.tertiary};
          padding-bottom: 6px;
        }
        .ct-cal-cell {
          aspect-ratio: 1;
          border-radius: 8px;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          cursor: pointer;
          font-family: ${FONT_MONO};
          font-size: 12px; font-weight: 700;
          transition: all 0.15s ease;
          position: relative;
          border: 1px solid transparent;
          gap: 3px;
        }
        .ct-cal-cell:hover { transform: scale(1.08); }
        .ct-cal-cell.empty { cursor: default; pointer-events: none; }
        .ct-cal-cell.no-data {
          background: rgba(255,255,255,0.03);
          color: ${theme.tertiary};
        }
        .ct-cal-cell.on-target {
          background: ${theme.accent}22;
          border-color: ${theme.accent}44;
          color: ${theme.primary};
          box-shadow: 0 0 10px ${theme.accent}22;
        }
        .ct-cal-cell.off-target {
          background: ${theme.danger}18;
          border-color: ${theme.danger}33;
          color: ${theme.primary};
        }
        .ct-cal-cell.today-cell {
          border-color: ${theme.secondary}55 !important;
          box-shadow: 0 0 0 1px ${theme.secondary}44 !important;
        }
        .ct-cal-cell.selected-cell {
          transform: scale(1.08);
          box-shadow: 0 0 0 2px ${theme.accent} !important;
        }
        .ct-cal-cell-dot {
          width: 4px; height: 4px; border-radius: 50%;
        }
        .ct-cal-cell.on-target .ct-cal-cell-dot { background: ${theme.accent}; box-shadow: 0 0 4px ${theme.accent}; }
        .ct-cal-cell.off-target .ct-cal-cell-dot { background: ${theme.danger}; box-shadow: 0 0 4px ${theme.danger}; }

        .ct-history-entry {
          background: rgba(255,255,255,0.035);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 10px; padding: 10px 12px;
        }
      `}</style>

      <div className="ct-root">
        <div className="ct-inner">

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <h1 className="ct-title">Nutrition Tracker</h1>
              <div className="ct-subtitle">{formatActiveDate()} · {goalMode.label.toUpperCase()}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className={`ct-streak-pill ${streakActive ? 'active' : ''}`}>
                <Zap size={13} className="ct-streak-icon" fill={streakActive ? theme.warning : 'none'} />
                <span className="ct-streak-num">{streak}</span>
                <span>day streak</span>
              </div>
              <button className="ct-icon-btn" onClick={() => setShowSettings(!showSettings)} aria-label="Settings">
                <Settings size={18} />
              </button>
            </div>
          </div>

          <div className="ct-ticker" aria-live="polite" aria-atomic="true">
            <div className="ct-ticker-led-dot" />
            <div className="ct-ticker-label">FOCUS</div>
            <div className="ct-ticker-stage">
              <div key={tickerIdx + (tickerAnim ? '-out' : '')} className={`ct-ticker-row ${tickerAnim ? 'leaving' : 'entering'}`}>
                <span className="ct-ticker-status" style={{ color: tickerStatusColor }}>{tickerStatusGlyph}</span>
                <span className="ct-ticker-text">{currentTickerItem.text}</span>
              </div>
            </div>
            <div className="ct-ticker-meta">{hitCount}/4</div>
          </div>

          {showSettings && (
            <div style={{ ...cardStyle, marginBottom: '16px' }}>
              <div className="ct-tabs">
                <button className={`ct-tab ${settingsTab === 'profile' ? 'active' : ''}`} onClick={() => setSettingsTab('profile')}>
                  <User size={12} /> Profile & Goal
                </button>
                <button className={`ct-tab ${settingsTab === 'goals' ? 'active' : ''}`} onClick={() => setSettingsTab('goals')}>
                  <Target size={12} /> Manual Targets
                </button>
                <button className={`ct-tab ${settingsTab === 'theme' ? 'active' : ''}`} onClick={() => setSettingsTab('theme')}>
                  <Palette size={12} /> Theme
                </button>
                <button className={`ct-tab ${settingsTab === 'weight' ? 'active' : ''}`} onClick={() => setSettingsTab('weight')}>
                  <Scale size={12} /> Weight
                </button>
                <button className={`ct-tab ${settingsTab === 'templates' ? 'active' : ''}`} onClick={() => setSettingsTab('templates')}>
                  <Star size={12} /> Templates
                </button>
              </div>

              {settingsTab === 'profile' && (
                <>
                  <div className="ct-tdee-summary">
                    <div className="ct-tdee-block">
                      <div className="ct-tdee-block-label">BMR</div>
                      <div className="ct-tdee-block-value">{Math.round(computeBMR(data.profile))}</div>
                      <div className="ct-tdee-block-sub">cal at rest</div>
                    </div>
                    <div className="ct-tdee-block">
                      <div className="ct-tdee-block-label">TDEE</div>
                      <div className="ct-tdee-block-value">{Math.round(tdee)}</div>
                      <div className="ct-tdee-block-sub">cal maintained</div>
                    </div>
                    <div className="ct-tdee-block">
                      <div className="ct-tdee-block-label">Target</div>
                      <div className="ct-tdee-block-value" style={{ color: theme.accent }}>
                        {previewTargets.calories}
                      </div>
                      <div className="ct-tdee-block-sub">
                        {goalMode.delta === 0 ? 'maintain' : (goalMode.delta > 0 ? `+${goalMode.delta}` : goalMode.delta)} cal
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Body Stats
                    </div>
                    <div className="ct-unit-toggle">
                      <button className={data.profile.units === 'imperial' ? 'active' : ''} onClick={() => updateProfile({ units: 'imperial' })}>Imperial</button>
                      <button className={data.profile.units === 'metric' ? 'active' : ''} onClick={() => updateProfile({ units: 'metric' })}>Metric</button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Sex</label>
                      <select value={data.profile.sex} onChange={(e) => updateProfile({ sex: e.target.value })} className="ct-select">
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Age</label>
                      <input type="number" value={data.profile.age} onChange={(e) => updateProfile({ age: parseFloat(e.target.value) || 0 })} className="ct-input" />
                    </div>
                    {data.profile.units === 'imperial' ? (
                      <>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Height</label>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="number"
                              value={heightDisplay.ft}
                              onChange={(e) => updateProfile({ heightCm: feetInchesToCm(e.target.value || 0, heightDisplay.inches) })}
                              className="ct-input"
                              style={{ flex: 1 }}
                              placeholder="ft"
                            />
                            <input
                              type="number"
                              value={heightDisplay.inches}
                              onChange={(e) => updateProfile({ heightCm: feetInchesToCm(heightDisplay.ft, e.target.value || 0) })}
                              className="ct-input"
                              style={{ flex: 1 }}
                              placeholder="in"
                            />
                          </div>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Weight (lb)</label>
                          <input
                            type="number"
                            value={weightDisplay}
                            onChange={(e) => updateProfile({ weightKg: lbToKg(parseFloat(e.target.value) || 0) })}
                            className="ct-input"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Height (cm)</label>
                          <input type="number" value={data.profile.heightCm} onChange={(e) => updateProfile({ heightCm: parseFloat(e.target.value) || 0 })} className="ct-input" />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>Weight (kg)</label>
                          <input type="number" value={data.profile.weightKg} onChange={(e) => updateProfile({ weightKg: parseFloat(e.target.value) || 0 })} className="ct-input" />
                        </div>
                      </>
                    )}
                  </div>

                  <div style={{ marginBottom: '18px' }}>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Activity Level
                      <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                    </div>
                    <select value={data.profile.activity} onChange={(e) => updateProfile({ activity: e.target.value })} className="ct-select">
                      {Object.entries(ACTIVITY_FACTORS).map(([k, v]) => (
                        <option key={k} value={k}>{v.label} — {v.desc}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ marginBottom: '18px' }}>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Goal
                      <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                      {Object.entries(GOAL_MODES).map(([k, v]) => (
                        <div
                          key={k}
                          style={{
                            padding: '10px 12px', borderRadius: '10px',
                            background: data.profile.goalMode === k ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.04)',
                            border: data.profile.goalMode === k ? `2px solid ${theme.accent}` : '1px solid rgba(255,255,255,0.06)',
                            cursor: 'pointer', transition: 'all 0.2s ease',
                            display: 'flex', flexDirection: 'column', gap: '4px'
                          }}
                          onClick={() => updateProfile({ goalMode: k })}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.02em', color: theme.primary }}>
                            {goalIconFor(v)}
                            <span>{v.label}</span>
                          </div>
                          <div style={{ fontFamily: FONT_MONO, fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', color: theme.tertiary }}>
                            {v.delta === 0 ? 'TDEE' : (v.delta > 0 ? `+${v.delta}` : v.delta)} cal/day
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ padding: '14px', borderRadius: '12px', background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '14px' }}>
                    <div style={{ ...eyebrowStyle, marginBottom: '10px' }}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Suggested Targets
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '10px' }}>
                      {['calories', 'protein', 'carbs', 'fat'].map(k => (
                        <div key={k} style={{ textAlign: 'center' }}>
                          <div className="ct-mono" style={{ fontSize: '18px', fontWeight: 700, color: theme.accent }}>
                            {previewTargets[k]}{k !== 'calories' ? 'g' : ''}
                          </div>
                          <div style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginTop: '2px' }}>
                            {NUTRIENT_META[k].label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button className="ct-apply-btn" onClick={applyProfileToGoals}>
                      <Check size={13} /> Apply to my goals
                    </button>
                    <div style={{ fontSize: '11px', color: theme.tertiary, fontStyle: 'italic' }}>
                      Updates calorie, protein, carb, fat, fiber, and sugar targets.
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'goals' && (
                <>
                  <div style={eyebrowStyle}>
                    <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                    Manual Daily Targets
                    <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                    {NUTRIENT_KEYS.map(k => (
                      <div key={k}>
                        <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>
                          {NUTRIENT_META[k].label} <span style={{ color: theme.tertiary, opacity: 0.6 }}>({NUTRIENT_META[k].unit})</span>
                        </label>
                        <input
                          type="number"
                          value={data.goals[k]}
                          onChange={(e) => setData({ ...data, goals: { ...data.goals, [k]: parseFloat(e.target.value) || 0 } })}
                          className="ct-input"
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    className="ct-clear-btn"
                    style={{ marginTop: '16px' }}
                    onClick={() => {
                      if (confirm('Clear all data for today?')) {
                        setData(prev => ({ ...prev, days: { ...prev.days, [todayKey]: { entries: [] } } }));
                        setTickerIdx(0);
                      }
                    }}
                  >
                    Clear today
                  </button>
                </>
              )}

              {settingsTab === 'theme' && (
                <>
                  <div style={eyebrowStyle}>
                    <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                    Preset Themes
                  </div>
                  <div className="ct-theme-grid">
                    {Object.entries(PRESET_THEMES).map(([key, t]) => (
                      <div
                        key={key}
                        className={`ct-theme-chip ${data.themeConfig.preset === key && !data.themeConfig.custom ? 'selected' : ''}`}
                        onClick={() => setData({ ...data, themeConfig: { preset: key, custom: null } })}
                      >
                        <div
                          className="ct-theme-chip-swatch"
                          style={{
                            background: `linear-gradient(135deg, ${t.accent} 0%, ${t.warning} 50%, ${t.danger} 100%)`
                          }}
                        />
                        <div className="ct-theme-chip-name">{t.name}</div>
                      </div>
                    ))}
                  </div>

                  <div style={eyebrowStyle}>
                    <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                    Custom Colors
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                    {[
                      { key: 'accent', label: 'Accent' },
                      { key: 'warning', label: 'Warning' },
                      { key: 'danger', label: 'Danger' },
                      { key: 'secondary', label: 'Secondary' }
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '6px' }}>
                          {label}
                        </label>
                        <input
                          type="color"
                          value={data.themeConfig.custom?.[key] || (data.themeConfig.preset && PRESET_THEMES[data.themeConfig.preset]?.[key]) || theme[key]}
                          onChange={(e) => {
                            const baseTheme = data.themeConfig.preset ? { ...PRESET_THEMES[data.themeConfig.preset] } : { ...theme };
                            setData({
                              ...data,
                              themeConfig: {
                                ...data.themeConfig,
                                custom: { ...data.themeConfig.custom, ...baseTheme, [key]: e.target.value }
                              }
                            });
                          }}
                          className="ct-color-input"
                        />
                      </div>
                    ))}
                  </div>
                  {data.themeConfig.custom && (
                    <button
                      className="ct-clear-btn"
                      onClick={() => setData({ ...data, themeConfig: { preset: data.themeConfig.preset, custom: null } })}
                    >
                      Reset to preset
                    </button>
                  )}
                </>
              )}

              {settingsTab === 'weight' && (() => {
                const log = (data.weightLog || []).slice().sort((a, b) => a.date.localeCompare(b.date));
                const chartData = log.map(w => ({
                  date: w.date.slice(5), // MM-DD
                  weight: data.profile.units === 'imperial' ? kgToLb(w.kg) : w.kg
                }));
                const unit = data.profile.units === 'imperial' ? 'lb' : 'kg';
                const latest = log.length > 0 ? (data.profile.units === 'imperial' ? kgToLb(log[log.length-1].kg) : log[log.length-1].kg) : null;
                const first = log.length > 1 ? (data.profile.units === 'imperial' ? kgToLb(log[0].kg) : log[0].kg) : null;
                const change = latest !== null && first !== null ? (latest - first) : null;

                const addWeight = () => {
                  const val = parseFloat(weightInput);
                  if (!val || !weightDate) return;
                  const kg = data.profile.units === 'imperial' ? lbToKg(val) : val;
                  const newLog = [...(data.weightLog || []).filter(w => w.date !== weightDate), { date: weightDate, kg }]
                    .sort((a, b) => a.date.localeCompare(b.date));
                  setData(prev => ({ ...prev, weightLog: newLog }));
                  setWeightInput('');
                };

                return (
                  <>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Body Weight Log
                      <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                    </div>

                    {/* Summary pills */}
                    {log.length > 0 && (
                      <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                        <div style={{ padding: '8px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <div style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '4px' }}>Current</div>
                          <div className="ct-mono" style={{ fontSize: '22px', fontWeight: 700, color: theme.primary }}>{latest}<span style={{ fontSize: '12px', color: theme.tertiary, marginLeft: '3px' }}>{unit}</span></div>
                        </div>
                        {change !== null && (
                          <div style={{ padding: '8px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <div style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '4px' }}>Change</div>
                            <div className="ct-mono" style={{ fontSize: '22px', fontWeight: 700, color: change < 0 ? theme.accent : change > 0 ? theme.danger : theme.secondary }}>
                              {change > 0 ? '+' : ''}{change.toFixed(1)}<span style={{ fontSize: '12px', color: theme.tertiary, marginLeft: '3px' }}>{unit}</span>
                            </div>
                          </div>
                        )}
                        <div style={{ padding: '8px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <div style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '4px' }}>Entries</div>
                          <div className="ct-mono" style={{ fontSize: '22px', fontWeight: 700, color: theme.primary }}>{log.length}</div>
                        </div>
                      </div>
                    )}

                    {/* Trend chart */}
                    {chartData.length > 1 && (
                      <div style={{ marginBottom: '16px' }}>
                        <ResponsiveContainer width="100%" height={180}>
                          <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                            <XAxis dataKey="date" tick={{ fontSize: 10, fill: theme.tertiary, fontFamily: FONT_MONO }} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} interval="preserveStartEnd" />
                            <YAxis
                              tick={{ fontSize: 10, fill: theme.tertiary, fontFamily: FONT_MONO }}
                              axisLine={false} tickLine={false}
                              domain={['dataMin - 2', 'dataMax + 2']}
                              tickFormatter={v => `${v}`}
                            />
                            <Tooltip
                              contentStyle={{ background: 'rgba(10,10,11,0.95)', border: `1px solid ${theme.secondary}22`, borderRadius: '8px', fontSize: '12px', color: theme.primary }}
                              formatter={(v) => [`${v} ${unit}`, 'Weight']}
                            />
                            <Line
                              type="monotone" dataKey="weight"
                              stroke={theme.accent} strokeWidth={2}
                              dot={{ fill: theme.accent, r: 3, strokeWidth: 0 }}
                              activeDot={{ r: 5, fill: theme.accent, boxShadow: `0 0 8px ${theme.accent}` }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {/* Add entry */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
                      <input
                        type="number"
                        value={weightInput}
                        onChange={e => setWeightInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addWeight()}
                        placeholder={`Weight in ${unit}...`}
                        className="ct-input"
                        style={{ flex: '1 1 120px' }}
                      />
                      <input
                        type="date"
                        value={weightDate}
                        onChange={e => setWeightDate(e.target.value)}
                        className="ct-input"
                        style={{ flex: '1 1 140px', colorScheme: 'dark' }}
                      />
                      <button className="ct-apply-btn" onClick={addWeight} style={{ padding: '10px 16px' }}>
                        <Plus size={13} /> Log
                      </button>
                    </div>

                    {/* Log list */}
                    {log.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                        {log.slice().reverse().map((w, i) => (
                          <div key={w.date} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <span className="ct-mono" style={{ fontSize: '12px', color: theme.secondary, letterSpacing: '0.04em' }}>
                              {new Date(w.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span className="ct-mono" style={{ fontSize: '14px', fontWeight: 700, color: theme.primary }}>
                                {data.profile.units === 'imperial' ? kgToLb(w.kg) : w.kg} {unit}
                              </span>
                              <button
                                onClick={() => setData(prev => ({ ...prev, weightLog: prev.weightLog.filter(x => x.date !== w.date) }))}
                                style={{ background: 'transparent', border: 'none', color: theme.tertiary, cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {log.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '20px', color: theme.tertiary, fontSize: '12px', fontStyle: 'italic' }}>
                        No weight entries yet — log your first above.
                      </div>
                    )}
                  </>
                );
              })()}

              {settingsTab === 'templates' && (() => {
                const templates = data.templates || [];
                const filtered = templateSearch.trim()
                  ? templates.filter(t => t.name.toLowerCase().includes(templateSearch.toLowerCase()))
                  : templates;

                const saveAsTemplate = () => {
                  if (entries.length === 0) return;
                  const name = templateName.trim() || `Meal ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
                  const foodEntries = entries.filter(e => e.type === 'food');
                  if (foodEntries.length === 0) return;
                  const newTemplate = {
                    id: Date.now(),
                    name,
                    entries: foodEntries.map(e => ({ ...e, timestamp: undefined })),
                    createdAt: getActiveDateKey()
                  };
                  setData(prev => ({ ...prev, templates: [newTemplate, ...(prev.templates || [])] }));
                  setTemplateName('');
                };

                const logTemplate = (tmpl) => {
                  const meal = getMealFromTime();
                  const dayKey = getActiveDateKey();
                  setData(prev => {
                    const dayEntries = [...(prev.days[dayKey]?.entries || [])];
                    tmpl.entries.forEach(e => dayEntries.push({ ...e, meal: e.meal || meal, timestamp: Date.now() }));
                    return { ...prev, days: { ...prev.days, [dayKey]: { entries: dayEntries } } };
                  });
                  setTickerIdx(0);
                };

                const deleteTemplate = (id) => {
                  setData(prev => ({ ...prev, templates: (prev.templates || []).filter(t => t.id !== id) }));
                };

                return (
                  <>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      Saved Meals
                      <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                      <span className="ct-mono" style={{ fontSize: '10px', color: theme.tertiary }}>{templates.length} saved</span>
                    </div>

                    {/* Save today as template */}
                    <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '14px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: theme.secondary, marginBottom: '8px' }}>
                        Save today's food entries as a template
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          value={templateName}
                          onChange={e => setTemplateName(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && saveAsTemplate()}
                          placeholder="Template name (e.g. Bulk day, Rest day)..."
                          className="ct-input"
                          style={{ flex: 1 }}
                        />
                        <button
                          className="ct-apply-btn"
                          onClick={saveAsTemplate}
                          disabled={entries.filter(e => e.type === 'food').length === 0}
                          style={{ padding: '10px 14px', opacity: entries.filter(e => e.type === 'food').length === 0 ? 0.4 : 1 }}
                        >
                          <Star size={13} /> Save
                        </button>
                      </div>
                      {entries.filter(e => e.type === 'food').length === 0 && (
                        <div style={{ fontSize: '10px', color: theme.tertiary, fontStyle: 'italic', marginTop: '6px' }}>
                          Log some food today first, then save it as a template.
                        </div>
                      )}
                    </div>

                    {/* Search */}
                    {templates.length > 3 && (
                      <input
                        type="text"
                        value={templateSearch}
                        onChange={e => setTemplateSearch(e.target.value)}
                        placeholder="Search templates..."
                        className="ct-input"
                        style={{ marginBottom: '10px' }}
                      />
                    )}

                    {/* Template list */}
                    {filtered.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '24px', color: theme.tertiary, fontSize: '12px', fontStyle: 'italic' }}>
                        {templates.length === 0 ? 'No templates yet — log a full day and save it above.' : 'No templates match your search.'}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflowY: 'auto' }}>
                        {filtered.map(tmpl => {
                          const totalCal = tmpl.entries.reduce((s, e) => s + (e.nutrients?.calories || 0), 0);
                          const totalProtein = tmpl.entries.reduce((s, e) => s + (e.nutrients?.protein || 0), 0);
                          const totalCarbs = tmpl.entries.reduce((s, e) => s + (e.nutrients?.carbs || 0), 0);
                          const totalFat = tmpl.entries.reduce((s, e) => s + (e.nutrients?.fat || 0), 0);
                          return (
                            <div key={tmpl.id} style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: '13px', fontWeight: 700, color: theme.primary, marginBottom: '2px' }}>{tmpl.name}</div>
                                  <div className="ct-mono" style={{ fontSize: '10px', color: theme.tertiary, letterSpacing: '0.06em' }}>
                                    {tmpl.entries.length} item{tmpl.entries.length !== 1 ? 's' : ''} · saved {new Date(tmpl.createdAt + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '6px', flexShrink: 0, marginLeft: '8px' }}>
                                  <button
                                    onClick={() => logTemplate(tmpl)}
                                    style={{ background: `${theme.accent}22`, border: `1px solid ${theme.accent}44`, color: theme.accent, padding: '5px 10px', borderRadius: '7px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}
                                  >
                                    <Plus size={11} /> Log
                                  </button>
                                  <button onClick={() => deleteTemplate(tmpl.id)} style={{ background: 'transparent', border: 'none', color: theme.tertiary, cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}>
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                              <div className="ct-mono" style={{ display: 'flex', gap: '12px', fontSize: '10.5px', flexWrap: 'wrap' }}>
                                <span style={{ color: theme.warning, fontWeight: 700 }}>{Math.round(totalCal)} cal</span>
                                <span>P <span style={{ color: theme.accent, fontWeight: 700 }}>{totalProtein.toFixed(1)}g</span></span>
                                <span>C <span style={{ color: theme.warning, fontWeight: 700 }}>{totalCarbs.toFixed(1)}g</span></span>
                                <span>F <span style={{ color: theme.danger, fontWeight: 700 }}>{totalFat.toFixed(1)}g</span></span>
                              </div>
                              {/* Entry preview */}
                              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                {tmpl.entries.slice(0, 3).map((e, i) => (
                                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: theme.colorPresets[e.meal] || theme.tertiary, flexShrink: 0 }} />
                                    <span style={{ fontSize: '11px', color: theme.secondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</span>
                                    <span className="ct-mono" style={{ fontSize: '10px', color: theme.tertiary, flexShrink: 0 }}>{Math.round(e.nutrients?.calories || 0)} cal</span>
                                  </div>
                                ))}
                                {tmpl.entries.length > 3 && (
                                  <div style={{ fontSize: '10px', color: theme.tertiary, fontStyle: 'italic', paddingLeft: '11px' }}>
                                    +{tmpl.entries.length - 3} more
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}

            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
            {[
              { label: 'Consumed', value: Math.round(consumed.calories), unit: 'cal eaten', icon: <Flame size={16} />, color: theme.warning },
              { label: 'Burned', value: Math.round(burned.calories), unit: 'from exercise', icon: <Activity size={16} />, color: theme.danger },
              { label: 'Remaining', value: Math.round(remaining), unit: `of ${data.goals.calories} goal`, icon: <Target size={16} />, color: overBudget ? theme.danger : theme.accent }
            ].map((stat, i) => (
              <div key={i} style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: theme.tertiary }}>
                    {stat.label}
                  </span>
                  <span style={{ color: stat.color, filter: `drop-shadow(0 0 6px ${stat.color}80)` }}>{stat.icon}</span>
                </div>
                <div className="ct-mono" style={{ fontSize: '34px', fontWeight: 700, letterSpacing: '-0.04em', color: stat.color === theme.danger && stat.label === 'Remaining' ? stat.color : theme.primary }}>
                  {stat.value}
                </div>
                <div className="ct-mono" style={{ fontSize: '11px', color: theme.tertiary, marginTop: '4px', letterSpacing: '0.04em' }}>
                  {stat.unit}
                </div>
              </div>
            ))}
          </div>

          <div style={{ ...cardStyle, marginBottom: '14px' }} className={allDone ? 'ct-card-done' : ''}>
            <div style={eyebrowStyle}>
              <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
              Meals Today
              <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
              {mealHasExercise && (
                <span className="ct-mono" style={{ fontSize: '9.5px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: theme.danger, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Activity size={10} /> Exercise logged
                </span>
              )}
            </div>
            <div className="ct-meal-bar">
              {mealSlots.map((m, i) => (
                <div
                  key={m}
                  className={`ct-meal-seg ${mealHasEntries[i] ? 'filled' : ''}`}
                  style={mealHasEntries[i] ? { background: theme.colorPresets[m], boxShadow: `0 0 8px ${theme.colorPresets[m]}80` } : {}}
                />
              ))}
            </div>
            <div className="ct-meal-labels">
              {mealSlots.map((m, i) => (
                <div key={m} className={`ct-meal-label ${mealHasEntries[i] ? 'filled' : ''}`}>{m}</div>
              ))}
            </div>
          </div>

          <div style={{ ...cardStyle, marginBottom: '14px' }}>
            <div style={eyebrowStyle}>
              <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
              Nutrients
              <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', columnGap: '24px', rowGap: '14px' }}>
              {NUTRIENT_KEYS.filter(k => k !== 'calories').map(k => {
                const val = consumed[k];
                const goal = data.goals[k];
                const p = goal > 0 ? Math.min((val / goal) * 100, 100) : 0;
                const over = val > goal && goal > 0;
                const nutrientColor = k === 'protein' ? theme.accent : k === 'carbs' ? theme.warning : k === 'fat' ? theme.danger : theme.secondary;
                return (
                  <div key={k}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: theme.primary }}>{NUTRIENT_META[k].label}</span>
                      <span className="ct-mono" style={{ fontSize: '11px', color: over ? theme.danger : theme.secondary, fontWeight: over ? 700 : 500 }}>
                        {val.toFixed(k === 'sodium' ? 0 : 1)} <span style={{ color: theme.tertiary }}>/ {goal} {NUTRIENT_META[k].unit}</span>
                      </span>
                    </div>
                    <div className="ct-progress-track">
                      <div className="ct-progress-fill" style={{ width: `${p}%`, background: over ? theme.danger : nutrientColor, boxShadow: `0 0 8px ${over ? theme.danger : nutrientColor}66` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px', marginBottom: '14px' }}>
            <div style={cardStyle}>
              <div style={eyebrowStyle}>
                <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                Daily Progress
                <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
              </div>
              <div style={{ position: 'relative', height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={68} outerRadius={92} paddingAngle={2} dataKey="value" startAngle={90} endAngle={-270} stroke="none">
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'rgba(10,10,11,0.95)', border: `1px solid ${theme.secondary}22`, borderRadius: '8px', fontSize: '12px', color: theme.primary }} itemStyle={{ color: theme.primary }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
                  <div className="ct-mono" style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.04em', color: overBudget ? theme.danger : theme.primary, lineHeight: 1 }}>
                    {Math.round(pct)}<span style={{ fontSize: '20px', color: theme.tertiary }}>%</span>
                  </div>
                  <div style={{ fontSize: '9.5px', fontWeight: 800, letterSpacing: '0.16em', color: theme.tertiary, textTransform: 'uppercase', marginTop: '6px', fontFamily: FONT_MONO }}>
                    {overBudget ? 'Over budget' : 'Of daily goal'}
                  </div>
                </div>
              </div>
            </div>

            <div style={cardStyle}>
              <div style={eyebrowStyle}>
                <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                By Meal
                <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
              </div>
              {mealTotals.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={mealTotals}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: theme.tertiary, fontFamily: FONT_MONO }} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: theme.tertiary, fontFamily: FONT_MONO }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'rgba(10,10,11,0.95)', border: `1px solid ${theme.secondary}22`, borderRadius: '8px', fontSize: '12px', color: theme.primary }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                    <Bar dataKey="calories" radius={[8, 8, 0, 0]}>
                      {mealTotals.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 220, color: theme.tertiary, fontSize: '12px', fontStyle: 'italic' }}>
                  Log a meal to see the breakdown
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', height: 540, padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px 10px', borderBottom: `1px solid ${theme.tertiary}11` }}>
                <div style={{ ...eyebrowStyle, marginBottom: 0 }}>
                  <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                  Chat
                  <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                </div>
              </div>
              <div className="ct-chat-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {messages.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div className={m.role === 'user' ? 'ct-chat-msg-user' : 'ct-chat-msg-bot'} style={{
                      maxWidth: '85%', padding: '9px 14px', borderRadius: '14px',
                      borderBottomRightRadius: m.role === 'user' ? '4px' : '14px',
                      borderBottomLeftRadius: m.role === 'user' ? '14px' : '4px',
                      fontSize: '13px', lineHeight: 1.45
                    }}>{m.content}</div>
                  </div>
                ))}
                {loading && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div className="ct-chat-msg-bot" style={{ padding: '9px 14px', borderRadius: '14px', borderBottomLeftRadius: '4px' }}>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[0, 150, 300].map(d => (
                          <div key={d} style={{ width: '6px', height: '6px', background: theme.tertiary, borderRadius: '50%', animation: `dot-bounce 1.2s infinite`, animationDelay: `${d}ms` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div style={{ padding: '12px 16px', borderTop: `1px solid ${theme.tertiary}11`, display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder='e.g. "450 cal 35g protein for chicken bowl"'
                  className="ct-input"
                  disabled={loading}
                />
                <button className="ct-send-btn" onClick={handleSend} disabled={loading || !input.trim()}>
                  <Send size={15} />
                </button>
              </div>
            </div>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', height: 540, padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px 10px', borderBottom: `1px solid ${theme.tertiary}11`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ ...eyebrowStyle, marginBottom: 0, flex: 1 }}>
                  <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                  Today's Log
                  <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                </div>
                <span className="ct-mono" style={{ fontSize: '11px', color: theme.tertiary, fontWeight: 700, letterSpacing: '0.04em', background: 'rgba(255,255,255,0.04)', padding: '3px 9px', borderRadius: '999px', marginLeft: '8px' }}>
                  {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <div className="ct-log-scroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
                {entries.length === 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: theme.tertiary, fontSize: '12px', fontStyle: 'italic' }}>
                    Nothing logged yet today
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {entries.map((e, i) => (
                      <div key={i} className="ct-log-row">
                        {editingIdx === i ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <input type="text" value={editData.name} onChange={(ev) => setEditData({ ...editData, name: ev.target.value })} className="ct-edit-input" style={{ flex: 1, fontFamily: FONT_BODY }} />
                              <select value={editData.meal} onChange={(ev) => setEditData({ ...editData, meal: ev.target.value })} className="ct-edit-input" style={{ width: 'auto', fontFamily: FONT_BODY }}>
                                <option value="breakfast">Breakfast</option>
                                <option value="lunch">Lunch</option>
                                <option value="dinner">Dinner</option>
                                <option value="snack">Snack</option>
                                <option value="exercise">Exercise</option>
                              </select>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
                              {NUTRIENT_KEYS.map(k => (
                                <div key={k}>
                                  <label style={{ display: 'block', fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: theme.tertiary, marginBottom: '2px' }}>
                                    {NUTRIENT_META[k].label}
                                  </label>
                                  <input type="number" value={editData[k]} onChange={(ev) => setEditData({ ...editData, [k]: ev.target.value })} className="ct-edit-input" />
                                </div>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button className="ct-cancel-btn" onClick={() => setEditingIdx(null)}>
                                <X size={11} /> Cancel
                              </button>
                              <button className="ct-save-btn" onClick={saveEdit}>
                                <Check size={11} /> Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: theme.colorPresets[e.meal], boxShadow: `0 0 8px ${theme.colorPresets[e.meal]}99`, flexShrink: 0 }} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: theme.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</span>
                                    <span className={e.precise ? 'ct-tag-precise' : 'ct-tag-est'}>{e.precise ? 'PRECISE' : 'EST.'}</span>
                                  </div>
                                  <div className="ct-mono" style={{ fontSize: '10px', color: theme.tertiary, textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700, marginTop: '2px' }}>
                                    {e.meal}
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                <span className="ct-mono" style={{ fontSize: '14px', fontWeight: 700, color: e.type === 'exercise' ? theme.danger : theme.primary }}>
                                  {e.type === 'exercise' ? '−' : ''}{Math.round(e.nutrients?.calories || 0)}
                                </span>
                                <div className="ct-row-actions" style={{ display: 'flex', gap: '2px' }}>
                                  <button className="ct-row-action-btn" onClick={() => startEdit(i)} title="Edit" style={{ color: theme.tertiary }}><Edit2 size={12} /></button>
                                  <button className="ct-row-action-btn danger" onClick={() => removeEntry(i)} title="Delete" style={{ color: theme.tertiary }}><Trash2 size={12} /></button>
                                </div>
                              </div>
                            </div>
                            {e.type === 'food' && (
                              <div className="ct-mono" style={{ display: 'flex', gap: '14px', fontSize: '10.5px', color: theme.tertiary, marginTop: '8px', paddingLeft: '18px', letterSpacing: '0.04em' }}>
                                <span>P <span style={{ color: theme.accent, fontWeight: 700 }}>{(e.nutrients?.protein || 0).toFixed(1)}g</span></span>
                                <span>C <span style={{ color: theme.warning, fontWeight: 700 }}>{(e.nutrients?.carbs || 0).toFixed(1)}g</span></span>
                                <span>F <span style={{ color: theme.danger, fontWeight: 700 }}>{(e.nutrients?.fat || 0).toFixed(1)}g</span></span>
                                {(e.nutrients?.fiber || 0) > 0 && <span>Fib <span style={{ color: theme.secondary, fontWeight: 700 }}>{e.nutrients.fiber.toFixed(1)}g</span></span>}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ─── History & Calendar ─────────────────────── */}
          {(() => {
            const todayFull = new Date();
            if (todayFull.getHours() < 6) todayFull.setDate(todayFull.getDate() - 1);
            const todayKeyFull = dateKeyFromDate(todayFull);
            const cells = computeMonthData(calYear, calMonth, data.days, data.goals);
            const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();

            const prevMonth = () => {
              if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); }
              else setCalMonth(m => m - 1);
              setSelectedDay(null);
            };
            const nextMonth = () => {
              if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); }
              else setCalMonth(m => m + 1);
              setSelectedDay(null);
            };

            const selectedCell = selectedDay ? cells.find(c => c && c.key === selectedDay) : null;
            const monthCells = cells.filter(Boolean);
            const daysWithData = monthCells.filter(c => c.entries.length > 0);
            const daysOnTarget = daysWithData.filter(c => c.status === true);
            const daysOffTarget = daysWithData.filter(c => c.status === false);

            return (
              <div style={{ marginTop: '14px' }}>
                <div style={cardStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={eyebrowStyle}>
                      <span style={{ width: '18px', height: '1px', background: theme.tertiary, opacity: 0.6 }} />
                      <Calendar size={12} style={{ color: theme.tertiary }} />
                      History
                      <span style={{ flex: 1, height: '1px', background: `linear-gradient(90deg, rgba(255,255,255,0.08), transparent)` }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="ct-mono" style={{ fontSize: '10px', fontWeight: 700, color: theme.accent, background: `${theme.accent}18`, padding: '3px 8px', borderRadius: '999px', letterSpacing: '0.06em' }}>
                        {daysOnTarget.length} on target
                      </span>
                      <span className="ct-mono" style={{ fontSize: '10px', fontWeight: 700, color: theme.danger, background: `${theme.danger}18`, padding: '3px 8px', borderRadius: '999px', letterSpacing: '0.06em' }}>
                        {daysOffTarget.length} missed
                      </span>
                      <span className="ct-mono" style={{ fontSize: '10px', fontWeight: 700, color: theme.tertiary, background: 'rgba(255,255,255,0.04)', padding: '3px 8px', borderRadius: '999px', letterSpacing: '0.06em' }}>
                        {monthCells.length - daysWithData.length} no data
                      </span>
                    </div>
                  </div>

                  {/* Month nav */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <button onClick={prevMonth} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: theme.secondary, padding: '6px 10px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <ChevronLeft size={15} />
                    </button>
                    <span className="ct-mono" style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.14em', color: theme.primary }}>{monthLabel}</span>
                    <button
                      onClick={nextMonth}
                      disabled={calYear > todayFull.getFullYear() || (calYear === todayFull.getFullYear() && calMonth >= todayFull.getMonth())}
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: theme.secondary, padding: '6px 10px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', opacity: (calYear > todayFull.getFullYear() || (calYear === todayFull.getFullYear() && calMonth >= todayFull.getMonth())) ? 0.3 : 1 }}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>

                  {/* Day-of-week headers */}
                  <div className="ct-cal-grid" style={{ marginBottom: '4px' }}>
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                      <div key={d} className="ct-cal-dow">{d}</div>
                    ))}
                  </div>

                  {/* Calendar cells */}
                  <div className="ct-cal-grid">
                    {cells.map((cell, i) => {
                      if (!cell) return <div key={`pad-${i}`} className="ct-cal-cell empty" />;
                      const isToday = cell.key === todayKeyFull;
                      const isSelected = cell.key === selectedDay;
                      const statusClass = cell.entries.length === 0 ? 'no-data' : cell.status === true ? 'on-target' : 'off-target';
                      return (
                        <div
                          key={cell.key}
                          className={`ct-cal-cell ${statusClass} ${isToday ? 'today-cell' : ''} ${isSelected ? 'selected-cell' : ''}`}
                          onClick={() => setSelectedDay(isSelected ? null : cell.key)}
                          title={`${cell.dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${cell.entries.length} entries`}
                        >
                          <span>{cell.date}</span>
                          {cell.entries.length > 0 && <div className="ct-cal-cell-dot" />}
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div style={{ display: 'flex', gap: '16px', marginTop: '12px', flexWrap: 'wrap' }}>
                    {[
                      { color: theme.accent,   label: 'On target', bg: `${theme.accent}22` },
                      { color: theme.danger,   label: 'Missed',    bg: `${theme.danger}18` },
                      { color: theme.tertiary, label: 'No data',   bg: 'rgba(255,255,255,0.03)' }
                    ].map(({ color, label, bg }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: bg, border: `1px solid ${color}44` }} />
                        <span style={{ fontFamily: FONT_MONO, fontSize: '10px', fontWeight: 700, letterSpacing: '0.10em', color: theme.tertiary, textTransform: 'uppercase' }}>{label}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: 'transparent', border: `2px solid ${theme.secondary}55` }} />
                      <span style={{ fontFamily: FONT_MONO, fontSize: '10px', fontWeight: 700, letterSpacing: '0.10em', color: theme.tertiary, textTransform: 'uppercase' }}>Today</span>
                    </div>
                  </div>

                  {/* Selected day detail panel */}
                  {selectedCell && (
                    <div style={{ marginTop: '18px', paddingTop: '18px', borderTop: `1px solid ${theme.tertiary}22` }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span className="ct-mono" style={{ fontSize: '13px', fontWeight: 800, color: theme.primary, letterSpacing: '-0.01em' }}>
                            {selectedCell.dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                          </span>
                          {selectedCell.entries.length > 0 && (
                            <span style={{
                              fontFamily: FONT_MONO, fontSize: '10px', fontWeight: 700,
                              letterSpacing: '0.10em', textTransform: 'uppercase',
                              padding: '3px 9px', borderRadius: '999px',
                              color: selectedCell.status ? theme.accent : theme.danger,
                              background: selectedCell.status ? `${theme.accent}18` : `${theme.danger}18`,
                              border: `1px solid ${selectedCell.status ? theme.accent : theme.danger}33`
                            }}>
                              {selectedCell.status ? '✓ On target' : '✗ Missed'}
                            </span>
                          )}
                        </div>
                        <button onClick={() => setSelectedDay(null)} style={{ background: 'transparent', border: 'none', color: theme.tertiary, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                          <X size={14} />
                        </button>
                      </div>

                      {selectedCell.entries.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: theme.tertiary, fontSize: '13px', fontStyle: 'italic' }}>
                          Nothing logged on this day.
                        </div>
                      ) : (
                        <>
                          {/* Day macro summary */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                            {[
                              { label: 'Net Cal',  value: Math.round((selectedCell.totals.calories || 0) - (selectedCell.totals._burned || 0)), unit: '', color: theme.warning },
                              { label: 'Protein',  value: (selectedCell.totals.protein || 0).toFixed(1), unit: 'g', color: theme.accent },
                              { label: 'Carbs',    value: (selectedCell.totals.carbs || 0).toFixed(1),   unit: 'g', color: theme.warning },
                              { label: 'Fat',      value: (selectedCell.totals.fat || 0).toFixed(1),     unit: 'g', color: theme.danger },
                            ].map(s => (
                              <div key={s.label} style={{ textAlign: 'center', padding: '10px 8px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div className="ct-mono" style={{ fontSize: '18px', fontWeight: 700, color: s.color, letterSpacing: '-0.02em' }}>{s.value}{s.unit}</div>
                                <div style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.tertiary, marginTop: '4px' }}>{s.label}</div>
                              </div>
                            ))}
                          </div>

                          {/* Entry list */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {selectedCell.entries.map((e, i) => (
                              <div key={i} className="ct-history-entry">
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0, background: theme.colorPresets[e.meal], boxShadow: `0 0 6px ${theme.colorPresets[e.meal]}88` }} />
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: theme.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</span>
                                    <span style={{ fontFamily: FONT_MONO, fontSize: '9px', fontWeight: 700, letterSpacing: '0.10em', textTransform: 'uppercase', color: theme.tertiary, flexShrink: 0 }}>{e.meal}</span>
                                  </div>
                                  <span className="ct-mono" style={{ fontSize: '13px', fontWeight: 700, color: e.type === 'exercise' ? theme.danger : theme.primary, flexShrink: 0, marginLeft: '8px' }}>
                                    {e.type === 'exercise' ? '−' : ''}{Math.round(e.nutrients?.calories || 0)}
                                  </span>
                                </div>
                                {e.type === 'food' && (
                                  <div className="ct-mono" style={{ display: 'flex', gap: '12px', fontSize: '10px', color: theme.tertiary, marginTop: '6px', paddingLeft: '15px', flexWrap: 'wrap' }}>
                                    <span>P <span style={{ color: theme.accent, fontWeight: 700 }}>{(e.nutrients?.protein || 0).toFixed(1)}g</span></span>
                                    <span>C <span style={{ color: theme.warning, fontWeight: 700 }}>{(e.nutrients?.carbs || 0).toFixed(1)}g</span></span>
                                    <span>F <span style={{ color: theme.danger, fontWeight: 700 }}>{(e.nutrients?.fat || 0).toFixed(1)}g</span></span>
                                    {(e.nutrients?.fiber || 0) > 0 && <span>Fib <span style={{ color: theme.secondary, fontWeight: 700 }}>{e.nutrients.fiber.toFixed(1)}g</span></span>}
                                    {e.precise && <span style={{ color: theme.accent, opacity: 0.7, fontStyle: 'italic' }}>precise</span>}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

        </div>
      </div>
    </div>
  );
}
