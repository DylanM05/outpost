import { AVATARS, type AvatarId } from "../content/avatars";

export function PortraitPicker({ value, onChange }: { value: AvatarId; onChange(id: AvatarId): void }) {
  return (
    <div className="avatar-picker" role="group" aria-label="Select engineer portrait">
      {AVATARS.map((choice) => (
        <button
          key={choice.id}
          type="button"
          className={`avatar-option${value === choice.id ? " selected" : ""}`}
          aria-pressed={value === choice.id}
          title={choice.name}
          onClick={() => onChange(choice.id)}
        >
          <span className="avatar-thumb-wrap">
            <img src={choice.src} alt="" width={56} height={56} className="avatar-thumb" />
          </span>
          <span className="avatar-option-text">
            <strong>{choice.name}</strong>
            <span className="muted">{choice.role}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
