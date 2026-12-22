import { Icon } from "../../lib/icons";

interface InstallSectionProps {
  isAndroid: boolean;
  canInstall: boolean;
  isIOS: boolean;
  onInstall: () => void;
}

export function InstallSection({
  isAndroid,
  canInstall,
  isIOS,
  onInstall,
}: InstallSectionProps) {
  return (
    <section className="card card-panel">
      <h2 className="card-title">Install app</h2>
      {isAndroid ? (
        <button className="btn btn-primary" onClick={onInstall}>
          <Icon name="download" /> Download Android App
        </button>
      ) : canInstall ? (
        <button className="btn btn-primary" onClick={onInstall}>
          <Icon name="download" /> Install FinCheck
        </button>
      ) : isIOS ? (
        <p className="muted">
          In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong> to install FinCheck.
        </p>
      ) : (
        <p className="muted">
          Open your browser menu and choose <strong>Install app</strong> / <strong>Add to Home Screen</strong>.
        </p>
      )}
    </section>
  );
}
