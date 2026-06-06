import React, { useEffect } from "react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

export default function ScheduleSelect({ value, onChange }) {
  let startDay = "Mon";
  let endDay = "Fri";
  let startTime = "8";
  let endTime = "10";
  let amPm = "AM";

  if (value) {
    const match = value.match(/^([A-Z][a-z]{2})\s+to\s+([A-Z][a-z]{2})\s+(\d+)\s+to\s+(\d+)\s+(AM|PM)$/i);
    if (match) {
      startDay = match[1];
      endDay = match[2];
      startTime = match[3];
      endTime = match[4];
      amPm = match[5].toUpperCase();
    }
  }

  // Initialize with a valid default if empty
  useEffect(() => {
    if (!value) {
      onChange(`${startDay} to ${endDay} ${startTime} to ${endTime} ${amPm}`);
    }
  }, [value, onChange, startDay, endDay, startTime, endTime, amPm]);

  const update = (field, val) => {
    let newStartDay = startDay;
    let newEndDay = endDay;
    let newStartTime = startTime;
    let newEndTime = endTime;
    let newAmPm = amPm;

    if (field === "startDay") newStartDay = val;
    if (field === "endDay") newEndDay = val;
    if (field === "startTime") newStartTime = val;
    if (field === "endTime") newEndTime = val;
    if (field === "amPm") newAmPm = val;

    onChange(`${newStartDay} to ${newEndDay} ${newStartTime} to ${newEndTime} ${newAmPm}`);
  };

  const selectClass =
    "flex-1 h-10 px-1 sm:px-2 bg-white/[0.02] border border-white/5 rounded-lg text-white/80 outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-xs sm:text-sm cursor-pointer [&>option]:bg-[#0d0d0d] [&>option]:text-white text-center appearance-none";

  return (
    <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 w-full">
      <div className="flex items-center gap-2 w-full sm:flex-1">
        <select
          value={startDay}
          onChange={(e) => update("startDay", e.target.value)}
          className={selectClass}
        >
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <span className="text-white/40 text-xs font-medium shrink-0">to</span>
        <select
          value={endDay}
          onChange={(e) => update("endDay", e.target.value)}
          className={selectClass}
        >
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="w-px h-6 bg-white/10 hidden sm:block shrink-0"></div>

      <div className="flex items-center gap-2 w-full sm:flex-1">
        <select
          value={startTime}
          onChange={(e) => update("startTime", e.target.value)}
          className={selectClass}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="text-white/40 text-xs font-medium shrink-0">to</span>
        <select
          value={endTime}
          onChange={(e) => update("endTime", e.target.value)}
          className={selectClass}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <select
          value={amPm}
          onChange={(e) => update("amPm", e.target.value)}
          className={`${selectClass} ml-1 !px-1 max-w-[60px] sm:max-w-none`}
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  );
}
