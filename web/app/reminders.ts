import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { zoneCity } from "./dates";
import type { Person } from "./types";

/**
 * What this device should be reminded about. Lives on the root component so
 * unsaved choices survive a switch to another tab.
 */
export class ReminderSettings {
  hour = Number(localStorage.getItem("hour") ?? 8);
  mode = localStorage.getItem("mode") || "smart";
  showName = false;
  // What this device last saved, to show unsaved changes.
  savedHour = this.hour;
  savedMode = this.mode;
  savedShowName = false;
  reminderDirty() {
    return (
      this.hour !== this.savedHour ||
      this.mode !== this.savedMode ||
      this.showName !== this.savedShowName
    );
  }
}

/** The reminders tab: push status, hour, time zone rule and a notice preview. */
@Component({
  selector: "pc-reminders",
  imports: [FormsModule],
  templateUrl: "reminders.html",
})
export class Reminders {
  app = inject(APP);
  r = this.app.reminders;
  zoneCity = zoneCity;
  hours = Array.from({ length: 24 }, (_, i) => i);
  hourChips = [7, 8, 9, 12, 18, 20];
  reminderModes = [
    {
      id: "smart",
      title: "Meine Zeit plus Ortszeit",
      text: "Lebt die Person in einer anderen Zeitzone, kommt eine zweite Erinnerung um 8 Uhr bei ihr, wenn das mehr als eine Stunde später ist.",
    },
    {
      id: "local",
      title: "Meine Ortszeit",
      text: "Eine Erinnerung zur gewählten Uhrzeit in deiner Zeitzone.",
    },
    {
      id: "recipient",
      title: "Ortszeit der Person",
      text: "Eine Erinnerung zur gewählten Uhrzeit am Ort des Geburtstagskindes.",
    },
  ];
  // Reminder status on this device, read from the browser.
  pushState = signal<
    "checking" | "on" | "off" | "denied" | "unsupported" | "error"
  >("checking");
  pushBusy = signal(false);
  pushTestFeedback = signal("");

  constructor() {
    void this.checkPush();
  }
  modeTitle(id: string) {
    return this.reminderModes.find((m) => m.id === id)?.title ?? "";
  }
  async checkPush() {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    )
      return this.pushState.set("unsupported");
    if (Notification.permission === "denied")
      return this.pushState.set("denied");
    this.pushState.set("checking");
    const r = this.r;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) return this.pushState.set("off");
      const status = await this.app.api("push-status", {
        endpoint: sub.endpoint,
      });
      if (status.active) {
        const dirty = r.reminderDirty();
        r.savedHour = status.hour;
        if (r.showName === r.savedShowName)
          r.showName = status.showName === true;
        r.savedShowName = status.showName === true;
        r.savedMode = status.mode;
        if (!dirty) {
          r.hour = status.hour;
          r.mode = status.mode;
        }
      }
      this.pushState.set(status.active ? "on" : "off");
    } catch {
      this.pushState.set("error");
    }
  }
  async testPush() {
    const app = this.app;
    if (!app.state()?.isAdmin || this.pushBusy() || this.pushState() !== "on")
      return;
    this.pushBusy.set(true);
    app.error.set("");
    app.info.set("");
    this.pushTestFeedback.set("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) throw Error("Erinnerungen bitte erneut aktivieren.");
      const response = await fetch("/api/push-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": app.state()!.csrf,
        },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(
          response.status === 429
            ? "Bitte " +
                (response.headers.get("Retry-After") || "60") +
                " Sekunden warten."
            : result.error || "Test konnte nicht versendet werden.",
        );
      this.pushTestFeedback.set(
        "Test an den Push-Dienst übergeben. Prüfe die Mitteilungen dieses Geräts. Das bestätigt noch nicht den Empfang.",
      );
    } catch (e) {
      this.pushTestFeedback.set((e as Error).message);
    } finally {
      await this.checkPush();
      this.pushBusy.set(false);
    }
  }
  nextReminder() {
    // The first birthday whose reminder time (start day at the chosen
    // hour) is still ahead.
    const app = this.app;
    const hour = this.r.hour;
    const at = (p: Person) => {
      const d = new Date(Date.parse(p.start!));
      d.setHours(hour, 0, 0, 0);
      return d.getTime();
    };
    const next = (app.state()?.people ?? [])
      .filter((p) => p.start && at(p) > Date.now())
      .sort((a, b) => at(a) - at(b))[0];
    if (!next) return null;
    const date = new Date(Date.parse(next.start!)).toLocaleDateString("de-DE", {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: next.zone,
    });
    const where =
      this.r.mode === "recipient" && next.zone !== app.zone
        ? " in " + app.city(next)
        : "";
    return {
      name: next.name,
      text: date + " um " + hour + ":00 Uhr" + where,
      when: app.when(next),
    };
  }
  async push(enable: boolean) {
    const app = this.app;
    const r = this.r;
    if (this.pushBusy()) return;
    this.pushBusy.set(true);
    try {
      if (enable && (await Notification.requestPermission()) !== "granted")
        throw Error();
      if (!(await navigator.serviceWorker.getRegistration())) throw Error();
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!enable) {
        if (sub && (await app.request("disable", { endpoint: sub.endpoint }))) {
          await sub.unsubscribe();
          app.infoTitle.set("Erinnerungen deaktiviert");
          app.info.set(
            "Dieses Gerät bekommt keine Geburtstags-Erinnerungen mehr.",
          );
        }
        await this.checkPush();
        this.pushBusy.set(false);
        return;
      }
      sub ??= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: app.state()!.key,
      });
      if (
        await app.request("device", {
          ...sub.toJSON(),
          zone: app.zone,
          hour: r.hour,
          mode: r.mode,
          showName: r.showName,
        })
      ) {
        localStorage.setItem("hour", String(r.hour));
        localStorage.setItem("mode", r.mode);
        r.savedHour = r.hour;
        r.savedMode = r.mode;
        r.savedShowName = r.showName;
        this.confirmSaved();
      }
    } catch {
      this.pushBusy.set(false);
      await this.checkPush();
      app.error.set(
        "Push nicht verfügbar. App installieren und Benachrichtigungen erlauben.",
      );
      return;
    }
    await this.checkPush();
    this.pushBusy.set(false);
  }
  private confirmSaved() {
    const app = this.app;
    const r = this.r;
    const rule =
      r.mode === "smart"
        ? " Lebt sie in einer anderen Zeitzone, kommt zusätzlich eine um 8 Uhr bei ihr."
        : r.mode === "recipient"
          ? " Es gilt die Uhrzeit am Ort der Person."
          : " Es gilt deine Uhrzeit.";
    const next = this.nextReminder();
    app.infoTitle.set(
      this.pushState() === "on"
        ? "Erinnerung gespeichert"
        : "Erinnerungen aktiviert",
    );
    app.info.set(
      "Am Geburtstag einer Person bekommst du um " +
        r.hour +
        ":00 Uhr eine Push-Nachricht auf diesem Gerät." +
        rule +
        (next ? " Als Nächstes: " + next.name + ", " + next.text + "." : ""),
    );
  }
}
