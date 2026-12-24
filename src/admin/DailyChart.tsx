import { useState } from 'react';
import { label } from './format';
import { axisTop, type Day } from './stats';

/** 直近30日のユーザー数。値は下の表でも読めるので、柱は目で追うためのものとして扱う */
export function DailyChart({ days }: { days: Day[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const day = days.find((d) => d.day === picked) ?? days[days.length - 1];
  const top = axisTop(Math.max(...days.map((d) => d.users)));
  const height = (n: number) => ({ height: `${(n / top) * 100}%` });
  return (
    <section>
      <h2>日別ユーザー数（直近30日）</h2>
      <p className="readout" role="status">
        <strong>{label(day.day)}</strong> {day.users.toLocaleString()}人
        <span className="key fresh">新規 {day.fresh.toLocaleString()}</span>
        <span className="key back">再訪 {(day.users - day.fresh).toLocaleString()}</span>
      </p>
      <div className="chart" aria-hidden="true" onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}>
        {[top, top / 2, 0].map((n) => <i key={n} className="grid" style={{ bottom: `${(n / top) * 100}%` }}><b>{n.toLocaleString()}</b></i>)}
        {days.map((d) => (
          <div key={d.day} className="day" data-on={d.day === day.day} onPointerEnter={() => setPicked(d.day)} onPointerDown={() => setPicked(d.day)}>
            {d.fresh > 0 && <span className="fresh" style={height(d.fresh)} />}
            {d.users > d.fresh && <span className="back" style={height(d.users - d.fresh)} />}
          </div>
        ))}
      </div>
      <div className="ends" aria-hidden="true"><span>{label(days[0].day)}</span><span>{label(days[days.length - 1].day)}</span></div>
    </section>
  );
}
