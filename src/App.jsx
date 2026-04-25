import { useEffect, useState, useMemo, useCallback } from "react";
import Papa from "papaparse";

const RAW_DATA_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRUS9Ve9afMr7f4UeyirGb4sXcCxCtpUs4bWtKEMwz0OOwKQ-HHS9XBlnZ6AbBWq_SiCBGbSukOGSNT/pub?gid=1059766550&single=true&output=csv";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const POLL_INTERVAL = 60 // seconds between auto-refreshes

// Slider covers 6:00–10:00 in 30-min steps (0–8)
const SLIDER_MAX = 8;
const SLIDER_BASE_MIN = 6 * 60; // 360

function sliderToMinutes(val) {
  return SLIDER_BASE_MIN + val * 30;
}

function minutesToLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function getInitialSlider() {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const clamped = Math.max(
    SLIDER_BASE_MIN,
    Math.min(SLIDER_BASE_MIN + SLIDER_MAX * 30, minutes),
  );
  return Math.round((clamped - SLIDER_BASE_MIN) / 30);
}

function parseWindowMinutes(hourWindow) {
  const [startStr, endStr] = hourWindow.split("-");
  const [sh, sm = 0] = startStr.split(":").map(Number);
  const [eh, em = 0] = endStr.split(":").map(Number);
  return { start: sh * 60 + sm, end: eh * 60 + em };
}

function getTodayName() {
  const idx = new Date().getDay();
  return DAYS[idx === 0 ? 6 : idx - 1];
}

function calcAverages(rows, day, hours, items) {
  const result = {};
  hours.forEach((hour) => {
    result[hour] = {};
    items.forEach((item) => {
      const matching = rows.filter(
        (r) => r.day === day && r.hour_window === hour && r.item === item,
      );
      result[hour][item] = matching.length
        ? Math.round(
            matching.reduce((sum, r) => sum + Number(r.units_sold), 0) /
              matching.length,
          )
        : 0;
    });
  });
  return result;
}

const TICK_LABELS = ["6 AM", "7 AM", "8 AM", "9 AM", "10 AM"];

export default function App() {
  const [rawData, setRawData] = useState([]);
  const [selectedDay, setSelectedDay] = useState(getTodayName);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [sliderValue, setSliderValue] = useState(getInitialSlider);
  const [countdown, setCountdown] = useState(POLL_INTERVAL);

  const fetchData = useCallback(() => {
    setCountdown(POLL_INTERVAL);
    setLoading(true);
    setError(null);
    fetch(`${RAW_DATA_URL}&t=${Date.now()}`)
      .then((res) => res.text())
      .then((csv) => {
        const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
        setRawData(parsed.data);
        setLastUpdated(new Date());
        setLoading(false);
      })
      .catch(() => {
        setError("Unable to load prep data. Check your connection.");
        setLoading(false);
      });
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { fetchData(); return POLL_INTERVAL; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchData]);

  const hours = useMemo(
    () =>
      [...new Set(rawData.map((r) => r.hour_window))].filter(Boolean).sort(),
    [rawData],
  );

  const items = useMemo(
    () => [...new Set(rawData.map((r) => r.item))].filter(Boolean),
    [rawData],
  );

  const averages = useMemo(
    () => calcAverages(rawData, selectedDay, hours, items),
    [rawData, selectedDay, hours, items],
  );

  const totals = useMemo(() => {
    const t = {};
    items.forEach((item) => {
      t[item] = hours.reduce((sum, h) => sum + (averages[h]?.[item] || 0), 0);
    });
    return t;
  }, [averages, hours, items]);

  const selectedMinutes = sliderToMinutes(sliderValue);
  const fillPct = (sliderValue / SLIDER_MAX) * 100;

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <span className="nav-title">JCS KITCHEN PREP</span>
        </div>

        <div className="day-selector" role="group" aria-label="Select day">
          {DAYS.map((day, i) => (
            <button
              key={day}
              className={`day-btn${selectedDay === day ? " active" : ""}`}
              onClick={() => setSelectedDay(day)}
              aria-pressed={selectedDay === day}
            >
              {DAY_SHORT[i]}
            </button>
          ))}
        </div>

        <div className="nav-actions">
          {lastUpdated && (
            <span className="last-updated">
              Updated{" "}
              {lastUpdated.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
          <button
            className="refresh-btn"
            onClick={fetchData}
            title="Refresh"
            aria-label="Refresh data"
          >
            ↻
          </button>
        </div>
      </nav>

      {/* Time slider bar */}
      <div className="time-bar">
        <span className="time-selected">{minutesToLabel(selectedMinutes)}</span>
        <div className="slider-track-wrap">
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={1}
            value={sliderValue}
            onChange={(e) => setSliderValue(Number(e.target.value))}
            className="time-slider"
            style={{ "--fill": `${fillPct}%` }}
            aria-label="Select time window"
          />
          <div className="slider-ticks">
            {TICK_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Page header */}
      <div className="page-header">
        <h1 className="page-title">{selectedDay}</h1>
        <span className="page-sub">Hourly prep targets · avg units sold</span>
        {lastUpdated && (
          <span className="live-dot">
            {loading ? "● REFRESHING" : `● LIVE · ${countdown}s`}
          </span>
        )}
      </div>

      {/* Main */}
      <main className="main">
        {loading ? (
          <div className="status-card">
            <div className="spinner" />
            <span>Loading from Google Sheets…</span>
          </div>
        ) : error ? (
          <div className="status-card status-error">
            <span>⚠ {error}</span>
            <button className="retry-btn" onClick={fetchData}>
              Retry
            </button>
          </div>
        ) : hours.length === 0 ? (
          <div className="status-card">
            <span>No data found for {selectedDay}.</span>
          </div>
        ) : (
          <div className="table-card">
            <div className="table-scroll">
              <table className="prep-table">
                <thead>
                  <tr>
                    <th className="th th-time">TIME</th>
                    {items.map((item) => (
                      <th key={item} className="th th-item">
                        {item}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hours.map((hour) => {
                    const { start, end } = parseWindowMinutes(hour);
                    const isNow =
                      selectedMinutes >= start && selectedMinutes < end;
                    return (
                      <tr
                        key={hour}
                        className={`row${isNow ? " row-now" : ""}`}
                      >
                        <td className="td td-time">
                          <span className="time-inner">
                            {isNow && (
                              <span className="now-dot" aria-hidden="true" />
                            )}
                            {hour}
                          </span>
                        </td>
                        {items.map((item) => (
                          <td key={item} className="td td-val">
                            {averages[hour]?.[item] ?? 0}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr className="row row-total">
                    <td className="td td-time">
                      <span className="total-label">DAILY TOTAL</span>
                    </td>
                    {items.map((item) => (
                      <td key={item} className="td td-val td-total-val">
                        {totals[item]}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && !error && (
          <p className="footer-note">
            Targets based on historical sales averages · adjust for promos and
            events
          </p>
        )}
      </main>
    </div>
  );
}
