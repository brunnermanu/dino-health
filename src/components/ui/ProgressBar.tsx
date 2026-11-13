interface ProgressBarProps {
  label: string;
  icon: string;
  value: number;
  max: number;
  /** Text shown on the right, defaults to "value / max" */
  valueLabel?: string;
  tone: 'steps' | 'energy' | 'health' | 'xp' | 'expedition';
}

export function ProgressBar({ label, icon, value, max, valueLabel, tone }: ProgressBarProps) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const low = (tone === 'energy' || tone === 'health') && ratio < 0.35;
  return (
    <div className={`bar bar--${tone} ${low ? 'bar--low' : ''}`}>
      <div className="bar__head">
        <span className="bar__label">
          <span aria-hidden>{icon}</span> {label}
        </span>
        <span className="bar__value">{valueLabel ?? `${value.toLocaleString('de-CH')} / ${max.toLocaleString('de-CH')}`}</span>
      </div>
      <div className="bar__track" role="progressbar" aria-label={label} aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="bar__fill" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}
