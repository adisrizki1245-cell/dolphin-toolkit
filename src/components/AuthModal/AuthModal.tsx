"use client";

import React, { useState } from "react";
import { CloudUpload, LogOut, ShieldCheck, X } from "lucide-react";
import { useToolkit } from "@/components/ToolkitProvider";
import styles from "./AuthModal.module.css";

export function AuthModal() {
  const {
    user,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    logout,
    pendingGuestCount,
    mergeGuestData,
    dismissGuestMerge,
  } = useToolkit();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const isRegister = authModalMode === "register";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email, password, name);
      } else {
        await login(email, password);
      }
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className={styles.dialog}>
        <button
          id="auth-modal-close"
          type="button"
          className={styles.closeBtn}
          onClick={closeAuthModal}
          aria-label="Tutup dialog akun"
        >
          <X size={20} />
        </button>

        {user ? (
          <>
            <h2 id="auth-modal-title" className={styles.heading}>
              Akun Dolphin Toolkit
            </h2>
            <p className={styles.subheading}>
              Catatan, riwayat kalkulator, dan preset kamu tersinkron otomatis ke database.
            </p>

            <div className={styles.accountCard}>
              <div className={styles.avatar}>
                {(user.name || user.email).charAt(0).toUpperCase()}
              </div>
              <div>
                <div className={styles.accountName}>{user.name || "Pengguna"}</div>
                <div className={styles.accountEmail}>{user.email}</div>
              </div>
            </div>

            {pendingGuestCount > 0 && (
              <div className={styles.syncBox}>
                <div className={styles.syncTitle}>
                  Ditemukan {pendingGuestCount} data lokal dari Mode Tamu
                </div>
                <p className={styles.syncDesc}>
                  Gabungkan catatan, riwayat, atau preset yang kamu buat sebelumnya ke akun ini
                  tanpa duplikat?
                </p>
                <div className={styles.actionsRow}>
                  <button
                    id="auth-merge-guest-btn"
                    type="button"
                    className="btnPrimary"
                    onClick={async () => {
                      await mergeGuestData();
                      closeAuthModal();
                    }}
                  >
                    <CloudUpload size={16} />
                    Gabungkan Sekarang
                  </button>
                  <button
                    type="button"
                    className="btnGhost"
                    onClick={() => {
                      dismissGuestMerge();
                      closeAuthModal();
                    }}
                  >
                    Nanti Saja
                  </button>
                </div>
              </div>
            )}

            <div className={styles.actionsRow}>
              <button
                id="auth-logout-btn"
                type="button"
                className="btnDanger"
                onClick={async () => {
                  await logout();
                  closeAuthModal();
                }}
              >
                <LogOut size={16} />
                Keluar
              </button>
              <button type="button" className="btnSecondary" onClick={closeAuthModal}>
                Selesai
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="auth-modal-title" className={styles.heading}>
              {isRegister ? "Buat Akun Baru" : "Masuk ke Akun"}
            </h2>
            <p className={styles.subheading}>
              Akun bersifat opsional — pakai untuk menyinkronkan catatan & preset antar perangkat.
            </p>

            <div className={styles.modeSwitch} role="tablist">
              <button
                id="auth-tab-login"
                type="button"
                role="tab"
                aria-selected={!isRegister}
                className={`${styles.modeBtn} ${!isRegister ? styles.modeBtnActive : ""}`}
                onClick={() => {
                  setError("");
                  openAuthModal("login");
                }}
              >
                Masuk
              </button>
              <button
                id="auth-tab-register"
                type="button"
                role="tab"
                aria-selected={isRegister}
                className={`${styles.modeBtn} ${isRegister ? styles.modeBtnActive : ""}`}
                onClick={() => {
                  setError("");
                  openAuthModal("register");
                }}
              >
                Daftar
              </button>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              {isRegister && (
                <div>
                  <label className="fieldLabel" htmlFor="auth-name-input">
                    Nama tampilan
                  </label>
                  <input
                    id="auth-name-input"
                    type="text"
                    className="fieldInput"
                    placeholder="Contoh: Adis Rizki"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </div>
              )}

              <div>
                <label className="fieldLabel" htmlFor="auth-email-input">
                  Email
                </label>
                <input
                  id="auth-email-input"
                  type="email"
                  required
                  className="fieldInput"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="fieldLabel" htmlFor="auth-password-input">
                  Password
                </label>
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  minLength={isRegister ? 8 : 1}
                  className="fieldInput"
                  placeholder={isRegister ? "Minimal 8 karakter" : "Masukkan password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                />
              </div>

              {error && <div className={styles.errorBox}>{error}</div>}

              <button
                id="auth-submit-btn"
                type="submit"
                className={`btnPrimary ${styles.fullWidth}`}
                disabled={submitting}
              >
                {submitting
                  ? "Memproses..."
                  : isRegister
                  ? "Daftar & Sinkronkan"
                  : "Masuk"}
              </button>

              <p
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  fontSize: "0.78rem",
                  color: "var(--ink-muted)",
                  fontWeight: 600,
                  marginTop: 2,
                }}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                Password dienkripsi scrypt · File PDF & sandi generator tetap 100% lokal.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
