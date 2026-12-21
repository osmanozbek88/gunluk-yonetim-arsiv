"use strict";

const form = document.getElementById("archive-login");
const input = document.getElementById("archive-password");
const status = document.getElementById("archive-login-status");
const submit = form.querySelector("button");

function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = name;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  status.textContent = "Arşiv açılıyor…";
  let password = input.value;
  input.value = "";
  try {
    const response = await fetch("archive.bin", { cache: "no-store" });
    if (!response.ok) throw new Error("Arşiv dosyası yüklenemedi.");
    const archive = new Uint8Array(await response.arrayBuffer());
    if (archive.length < 45 || archive[0] !== 1) throw new Error("Arşiv biçimi geçersiz.");
    const secret = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    password = "";
    const key = await crypto.subtle.deriveKey({name: "PBKDF2", salt: archive.slice(1, 17), iterations: 600000, hash: "SHA-256"}, secret, {name: "AES-GCM", length: 256}, false, ["decrypt"]);
    const plaintext = await crypto.subtle.decrypt({name: "AES-GCM", iv: archive.slice(17, 29)}, key, archive.slice(29));
    const data = JSON.parse(new TextDecoder().decode(plaintext));
    if (data.version !== 1 || !data.reports) throw new Error("Arşiv biçimi geçersiz.");
    window.publishedReportArchive = data;
    for (const name of ["model.js", "channels.js", "planner.js", "app.js"]) await loadScript(name);
    document.getElementById("archive-login-screen").hidden = true;
    document.getElementById("archive-app").hidden = false;
    document.getElementById("main").focus();
  } catch (error) {
    delete window.publishedReportArchive;
    status.textContent = error.name === "OperationError" ? "Şifre geçersiz." : "Arşiv açılamadı. Sayfayı yenileyip yeniden deneyin.";
    input.focus();
  } finally {
    submit.disabled = false;
  }
});
