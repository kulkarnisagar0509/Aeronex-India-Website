"use client";

interface Props {
  id: string;
  items: { name: string; text: string }[];
  active: number;
  onPick: (i: number) => void;
}

/** List of headings where only the active one shows its text. Used by Technology and Missions. */
export function StepList({ id, items, active, onPick }: Props) {
  return (
    <ul className="step-list">
      {items.map((t, i) => (
        <li key={t.name} data-on={i === active}>
          <h3>
            <button aria-expanded={i === active} aria-controls={`${id}-${i}`} onClick={() => onPick(i)}>{t.name}</button>
          </h3>
          <div id={`${id}-${i}`} className="step-text" inert={i !== active}><p>{t.text}</p></div>
        </li>
      ))}
    </ul>
  );
}
