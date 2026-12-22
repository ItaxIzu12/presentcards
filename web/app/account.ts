import { Component, inject, signal } from "@angular/core";
import { FormsModule, type NgForm } from "@angular/forms";
import { APP } from "./app-ref";

/** The user's own account: change the password, download or delete everything. */
@Component({
  selector: "pc-account",
  imports: [FormsModule],
  templateUrl: "account.html",
})
export class Account {
  app = inject(APP);
  busy = signal<"" | "password" | "export" | "delete">("");
  passwordError = signal("");
  exportError = signal("");
  deleteError = signal("");
  current = "";
  password = "";
  repeat = "";
  // The deletion dialog keeps its own fields, they are cleared when it closes.
  confirm = "";
  deletePassword = "";

  async changePassword(form: NgForm) {
    if (this.busy()) return;
    this.app.dismissToast();
    this.passwordError.set("");
    if (this.password !== this.repeat) {
      this.passwordError.set("Die neuen Passwörter stimmen nicht überein.");
      return;
    }
    this.busy.set("password");
    try {
      await this.app.api("account/password", {
        currentPassword: this.current,
        password: this.password,
      });
      form.resetForm();
      this.app.infoTitle.set("Passwort geändert");
      this.app.info.set(
        "Andere Geräte sind jetzt abgemeldet. Erinnerungen bleiben überall eingeschaltet.",
      );
    } catch (e) {
      this.passwordError.set((e as Error).message);
    } finally {
      this.busy.set("");
    }
  }

  async download() {
    if (this.busy()) return;
    this.app.dismissToast();
    this.exportError.set("");
    this.busy.set("export");
    try {
      const data = await this.app.api("account/export");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download =
        "sealday-daten-" + new Date().toLocaleDateString("sv-SE") + ".json";
      link.click();
      // Some browsers read the file only after the click has returned.
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      this.exportError.set((e as Error).message);
    } finally {
      this.busy.set("");
    }
  }

  // Deletion runs in a native modal dialog (Escape, focus return and the
  // inert background come from the browser); closing waits while deleting.
  dialog() {
    return document.getElementById("delete-dialog") as HTMLDialogElement | null;
  }
  openDelete() {
    this.app.dismissToast();
    this.dialog()?.showModal();
    document.getElementById("delete-name")?.focus();
  }
  closeDelete() {
    const dialog = this.dialog();
    if (dialog?.open) dialog.close();
    this.confirm = "";
    this.deletePassword = "";
    this.deleteError.set("");
  }
  backdropClose(event: MouseEvent) {
    if (event.target === event.currentTarget && !this.busy()) this.closeDelete();
  }
  async remove() {
    if (this.busy()) return;
    this.deleteError.set("");
    this.busy.set("delete");
    try {
      await this.app.api("account/delete", {
        currentPassword: this.deletePassword,
        confirm: this.confirm,
      });
    } catch (e) {
      this.deletePassword = "";
      this.deleteError.set((e as Error).message);
      this.busy.set("");
      return;
    }
    this.closeDelete();
    await this.app.accountDeleted();
  }
}
