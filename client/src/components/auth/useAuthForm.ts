import { useState, type FormEvent } from "react";
import { errMessage } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { useDelayedPending } from "../../lib/useDelayedPending";

function detectDefaultCurrency(): string {
  if (typeof navigator === "undefined") return "INR";
  const lang = navigator.language || "";
  if (lang.startsWith("en-US")) return "USD";
  if (lang.startsWith("en-GB")) return "GBP";
  if (
    lang.includes("EUR") ||
    lang.startsWith("de") ||
    lang.startsWith("fr") ||
    lang.startsWith("es") ||
    lang.startsWith("it")
  ) {
    return "EUR";
  }
  return "INR";
}

export function useAuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState(detectDefaultCurrency);
  const [error, setError] = useState("");
  const [emailBlurError, setEmailBlurError] = useState("");
  const [busy, setBusy] = useState(false);
  const delayedBusy = useDelayedPending(busy);

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isValidPassword =
    mode === "register" ? password.length >= 8 && /[0-9]/.test(password) : password.length > 0;
  const isValidName = mode === "login" || name.trim().length > 0;
  const canSubmit = isValidEmail && isValidPassword && isValidName;

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
    setEmailBlurError("");
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (emailBlurError) setEmailBlurError("");
  }

  function validateEmailInline() {
    if (email.trim() && !isValidEmail) {
      setEmailBlurError("Please enter a valid email address");
    } else {
      setEmailBlurError("");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    setEmailBlurError("");
    setBusy(true);
    try {
      const cleanEmail = email.trim();
      const cleanName = name.trim();
      if (mode === "login") await login(cleanEmail, password);
      else await register(cleanEmail, cleanName, password, currency);
    } catch (err) {
      setError(errMessage(err, "Could not sign in"));
    } finally {
      setBusy(false);
    }
  }

  function getMissingHint() {
    if (!email.trim()) return "Enter your email address";
    if (!isValidEmail) return "Enter a valid email address";
    if (mode === "register" && !name.trim()) return "Enter your name";
    if (!password) return "Enter your password";
    if (mode === "register" && !isValidPassword) return "Meet all password requirements";
    return "";
  }

  return {
    mode,
    switchMode,
    name,
    setName,
    email,
    handleEmailChange,
    password,
    setPassword,
    currency,
    setCurrency,
    error,
    emailBlurError,
    validateEmailInline,
    busy,
    delayedBusy,
    canSubmit,
    missingHint: getMissingHint(),
    submit,
  };
}
