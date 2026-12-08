import { resolveThemeColor } from "../../lib/colors";
import { IconPicker } from "../IconPicker";
import { ACCOUNT_COLORS } from "./useAccountForm";

interface AccountStylePickerProps {
  icon: string;
  onIconChange: (icon: string) => void;
  color: string;
  onColorChange: (color: string) => void;
}

export function AccountStylePicker({
  icon,
  onIconChange,
  color,
  onColorChange,
}: AccountStylePickerProps) {
  return (
    <>
      <div className="field">
        <label className="field-label">Icon</label>
        <IconPicker value={icon} color={color} onChange={onIconChange} />
      </div>

      <div className="field">
        <label className="field-label">Colour</label>
        <div className="swatch-row">
          {ACCOUNT_COLORS.map((c) => (
            <button
              key={c}
              className={`swatch ${color === c ? "swatch-active" : ""}`}
              style={{ background: resolveThemeColor(c) }}
              onClick={() => onColorChange(c)}
              aria-label={`Colour ${c}`}
            />
          ))}
        </div>
      </div>
    </>
  );
}
