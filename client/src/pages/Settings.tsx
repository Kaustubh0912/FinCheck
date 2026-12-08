import { useCategories } from "../api/hooks";
import { Icon } from "../lib/icons";
import { useTheme } from "../lib/theme";
import { useInstallPrompt } from "../lib/useInstall";
import { CategorySheet } from "../components/CategorySheet";
import { PasswordSheet } from "../components/PasswordSheet";
import { ProfileSection } from "../components/settings/ProfileSection";
import { CategorySection } from "../components/settings/CategorySection";
import { ReportSection } from "../components/settings/ReportSection";
import { InstallSection } from "../components/settings/InstallSection";
import { useSettingsActions } from "../components/settings/useSettingsActions";

export function Settings() {
  const { data: categories = [] } = useCategories();
  const [theme, setTheme] = useTheme();
  const { canInstall, install, installed, isIOS, isAndroid } = useInstallPrompt();

  const {
    user,
    logout,
    name,
    setName,
    budgetInput,
    setBudgetInput,
    savingProfile,
    delayedSavingProfile,
    profileMsg,
    saveProfile,
    reporting,
    reportProgressStep,
    reportRangeText,
    setReportRangeText,
    downloadReport,
    catSheet,
    setCatSheet,
    editingCat,
    newKind,
    openNewCat,
    openEditCat,
    passwordSheetOpen,
    setPasswordSheetOpen,
    closePasswordSheet,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    changingPassword,
    passwordMsg,
    changePassword,
  } = useSettingsActions();

  const income = categories.filter((c) => c.kind === "income");
  const expense = categories.filter((c) => c.kind === "expense");

  return (
    <div className="page settings">
      <header className="page-head">
        <h1>Settings</h1>
      </header>

      <div className="settings-cards">
        <ProfileSection
          name={name}
          onNameChange={setName}
          email={user?.email ?? ""}
          currency={user?.currency}
          budgetInput={budgetInput}
          onBudgetInputChange={setBudgetInput}
          savingProfile={savingProfile}
          delayedSavingProfile={delayedSavingProfile}
          profileMsg={profileMsg}
          onSaveProfile={() => saveProfile()}
        />

        <section className="card">
          <h2 className="card-title">Security</h2>
          <div className="field">
            <p className="muted" style={{ fontSize: "0.88rem" }}>
              Keep your account secure by maintaining a strong password.
            </p>
            <div>
              <button className="btn btn-ghost" onClick={() => setPasswordSheetOpen(true)}>
                <Icon name="lock" /> Change password
              </button>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Appearance</h2>
          <div className="theme-toggle">
            <button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>
              <Icon name="sun" /> Light
            </button>
            <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>
              <Icon name="moon" /> Dark
            </button>
          </div>
        </section>

        <CategorySection
          title="Expense categories"
          categories={expense}
          onAdd={() => openNewCat("expense")}
          onEdit={openEditCat}
        />

        <CategorySection
          title="Income categories"
          categories={income}
          onAdd={() => openNewCat("income")}
          onEdit={openEditCat}
        />

        {!installed && (
          <InstallSection
            isAndroid={isAndroid}
            canInstall={canInstall}
            isIOS={isIOS}
            onInstall={install}
          />
        )}

        <ReportSection
          rangeText={reportRangeText}
          onRangeChange={setReportRangeText}
          reporting={reporting}
          progressStep={reportProgressStep}
          onDownload={downloadReport}
        />
      </div>

      <button className="btn btn-ghost-danger full" onClick={logout}>
        <Icon name="logout" /> Log out
      </button>

      <p className="muted center version">FinCheck · v0.1</p>

      <CategorySheet open={catSheet} editing={editingCat} defaultKind={newKind} onClose={() => setCatSheet(false)} />
      <PasswordSheet
        open={passwordSheetOpen}
        onClose={closePasswordSheet}
        currentPassword={currentPassword}
        setCurrentPassword={setCurrentPassword}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        confirmPassword={confirmPassword}
        setConfirmPassword={setConfirmPassword}
        changingPassword={changingPassword}
        passwordMsg={passwordMsg}
        changePassword={changePassword}
      />
    </div>
  );
}
