export function weeklyBars(visits = []) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return {
      iso: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString([], { weekday: "short" })
    };
  });
  const values = days.map(day => visits.filter(visit => visit.date === day.iso).length);
  const max = Math.max(...values, 1);
  return values.map((value, index) => `
    <div class="bar-group"><div class="bar" style="height:${Math.max(value ? value / max * 180 : 8, 8)}px" title="${value} visitor${value === 1 ? "" : "s"}"></div><span>${days[index].label}</span></div>
  `).join("");
}
