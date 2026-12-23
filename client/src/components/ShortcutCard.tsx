import { Sheet } from "./Sheet";
import { primaryModLabel } from "./command-palette/commandItems";

interface ShortcutCardProps {
  open: boolean;
  onClose: () => void;
}

const getShortcuts = () => [
  { key: `${primaryModLabel()} + K`, desc: "Command palette" },
  { key: "Alt + 1", desc: "Home" },
  { key: "Alt + 2", desc: "Budget" },
  { key: "Alt + 3", desc: "Activity" },
  { key: "Alt + 4", desc: "Accounts" },
  { key: "Alt + 5", desc: "Settings" },
  { key: "Alt + T", desc: "Add Transaction" },
  { key: "Alt + F", desc: "Search & Filter" },
  { key: "Alt + /", desc: "Toggle this guide" },
  { key: "Esc", desc: "Close modal / sheet" },
];

const SHEET_SHORTCUTS = [
  { key: "Alt + 1-3", desc: "Switch type" },
  { key: "Alt + S", desc: "Submit" },
  { key: "Alt + A", desc: "Add another (on success)" },
  { key: "Alt + D", desc: "Done (on success)" },
];

function ShortcutRows({ items }: { items: { key: string; desc: string }[] }) {
  return (
    <div className="shortcut-grid">
      {items.map((sc) => {
        const keys = sc.key.split(" + ");
        return (
          <div key={sc.key} className="shortcut-row">
            <span className="shortcut-desc">{sc.desc}</span>
            <span className="shortcut-keys">
              {keys.map((k, i) => (
                <span key={k + i} className="shortcut-key-group">
                  <kbd>{k}</kbd>
                  {i < keys.length - 1 && <span className="shortcut-plus">+</span>}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Desktop keyboard shortcut guide rendered with the native editorial Sheet dialog. */
export function ShortcutCard({ open, onClose }: ShortcutCardProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Keyboard Shortcuts">
      <ShortcutRows items={getShortcuts()} />
      <h3 className="shortcut-card-subheader">Inside Add Transaction</h3>
      <ShortcutRows items={SHEET_SHORTCUTS} />
    </Sheet>
  );
}
