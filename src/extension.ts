import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { LicenseManager } from "./license";
import {
  diffSettings,
  formatTeamDiff,
  mergeSettings,
  parseSettings,
  stringifySettings,
  type SettingsObject,
} from "./teamcfg";

function userSettingsPath(): string {
  const appData = (vscode.env as { appDataPath?: string }).appDataPath;
  if (appData) return path.join(appData, "Code", "User", "settings.json");
  const home = os.homedir();
  if (process.platform === "win32") {
    return path.join(home, "AppData", "Roaming", "Code", "User", "settings.json");
  }
  if (process.platform === "darwin") {
    return path.join(home, "Library", "Application Support", "Code", "User", "settings.json");
  }
  return path.join(home, ".config", "Code", "User", "settings.json");
}

export function activate(context: vscode.ExtensionContext): void {
  const license = new LicenseManager(
    {
      get: (key) => context.secrets.get(key),
      store: (key, value) => context.secrets.store(key, value),
      delete: (key) => context.secrets.delete(key),
    },
    () => vscode.workspace.getConfiguration("teamconfigsync").get<string>("gumroadProductId", ""),
    fetch,
    () => vscode.workspace.getConfiguration("teamconfigsync").get<string>("allAccessProductId", "")
  );

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = "teamconfigsync.showLicenseStatus";
  context.subscriptions.push(statusBar);

  const refreshStatusBar = async (): Promise<void> => {
    statusBar.text = (await license.isPro()) ? "$(key) TeamConfigSync Pro" : "$(key) TeamConfigSync Free";
    statusBar.tooltip = "TeamConfigSync license status";
    statusBar.show();
  };
  void refreshStatusBar();
  void license.recheckStored().then(refreshStatusBar, refreshStatusBar);

  const promptUpgrade = async (reason: string): Promise<void> => {
    const purchase = await vscode.window.showWarningMessage(reason, "Buy Pro", "Enter License Key");
    if (purchase === "Buy Pro") {
      await vscode.commands.executeCommand("teamconfigsync.openPurchasePage");
    } else if (purchase === "Enter License Key") {
      await vscode.commands.executeCommand("teamconfigsync.activateLicense");
    }
  };

  const requirePro = async (feature: string): Promise<boolean> => {
    if (await license.isPro()) return true;
    await promptUpgrade(`${feature} is a Pro feature.`);
    return false;
  };

  const readMySettings = (): SettingsObject => {
    const file = userSettingsPath();
    if (!fs.existsSync(file)) throw new Error(`Settings file not found: ${file}`);
    return parseSettings(fs.readFileSync(file, "utf8"));
  };

  const openPreview = async (content: string): Promise<void> => {
    const doc = await vscode.workspace.openTextDocument({ content, language: "json" });
    await vscode.window.showTextDocument(doc, { preview: true });
  };

  const pickJsonFile = async (label: string): Promise<vscode.Uri | undefined> => {
    const picked = await vscode.window.showOpenDialog({
      canSelectFiles: true,
      canSelectFolders: false,
      canSelectMany: false,
      openLabel: label,
      filters: { JSON: ["json"] },
    });
    return picked?.[0];
  };

  const readPickedSettings = async (uri: vscode.Uri): Promise<SettingsObject> => {
    const text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
    return parseSettings(text);
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("teamconfigsync.exportCurrentSettings", async () => {
      let mine: SettingsObject;
      try {
        mine = readMySettings();
      } catch (err) {
        void vscode.window.showErrorMessage(
          `Could not read your VS Code settings: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      await openPreview(stringifySettings(mine));
    }),
    vscode.commands.registerCommand("teamconfigsync.saveToWorkspace", async () => {
      if (!(await requirePro("Saving settings into the workspace"))) return;
      const folder = vscode.workspace.workspaceFolders?.[0];
      if (!folder) {
        void vscode.window.showErrorMessage("Open a workspace folder first.");
        return;
      }
      let mine: SettingsObject;
      try {
        mine = readMySettings();
      } catch (err) {
        void vscode.window.showErrorMessage(
          `Could not read your VS Code settings: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      const uri = vscode.Uri.joinPath(folder.uri, ".vscode", "team-settings.json");
      await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(stringifySettings(mine)));
      void vscode.window.showInformationMessage(
        `Saved ${Object.keys(mine).length} setting(s) to .vscode/team-settings.json — commit it to share with your team.`
      );
    }),
    vscode.commands.registerCommand("teamconfigsync.compareWithFile", async () => {
      if (!(await requirePro("Comparing settings files"))) return;
      const uri = await pickJsonFile("Select the team settings file to compare");
      if (!uri) return;
      let mine: SettingsObject;
      let theirs: SettingsObject;
      try {
        mine = readMySettings();
        theirs = await readPickedSettings(uri);
      } catch (err) {
        void vscode.window.showErrorMessage(
          `Could not compare settings: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      const diff = diffSettings(mine, theirs);
      await openPreview(
        `My settings vs ${vscode.workspace.asRelativePath(uri, false)}\n\n${formatTeamDiff(diff)}`
      );
    }),
    vscode.commands.registerCommand("teamconfigsync.importFromFile", async () => {
      if (!(await requirePro("Importing a team settings file"))) return;
      const uri = await pickJsonFile("Select the team settings file to import");
      if (!uri) return;
      let theirs: SettingsObject;
      let mine: SettingsObject;
      try {
        theirs = await readPickedSettings(uri);
        mine = readMySettings();
      } catch (err) {
        void vscode.window.showErrorMessage(
          `Could not import settings: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      const file = userSettingsPath();
      const confirmed = await vscode.window.showWarningMessage(
        `Merge ${Object.keys(theirs).length} key(s) from the team file into your user settings (${file})? A backup is written to settings.json.bak first.`,
        { modal: true },
        "Import"
      );
      if (confirmed !== "Import") return;
      try {
        if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`);
        const merged = mergeSettings(mine, theirs);
        fs.writeFileSync(file, stringifySettings(merged), "utf8");
      } catch (err) {
        void vscode.window.showErrorMessage(
          `Import failed: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      void vscode.window.showInformationMessage(
        "Settings imported. Reload the window if some settings do not apply immediately."
      );
    }),
    vscode.commands.registerCommand("teamconfigsync.openPurchasePage", async () => {
      const url = vscode.workspace.getConfiguration("teamconfigsync").get<string>("purchaseUrl", "").trim();
      if (!url) {
        void vscode.window.showWarningMessage(
          "The purchase URL is not configured yet. Set teamconfigsync.purchaseUrl (see LAUNCH_CHECKLIST.md)."
        );
        return;
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    vscode.commands.registerCommand("teamconfigsync.activateLicense", async () => {
      const key = await vscode.window.showInputBox({
        title: "TeamConfigSync Pro",
        prompt: "Paste the license key from your Gumroad receipt",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => (value.trim() ? undefined : "License key is required."),
      });
      if (!key) return;
      const outcome = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Verifying license on Gumroad...", cancellable: false },
        () => license.verify(key, true)
      );
      if (outcome.ok) {
        void vscode.window.showInformationMessage("TeamConfigSync Pro is activated. Thank you!");
      } else {
        void vscode.window.showErrorMessage(`Activation failed: ${outcome.reason}`);
      }
      await refreshStatusBar();
    }),
    vscode.commands.registerCommand("teamconfigsync.deactivateLicense", async () => {
      await license.deactivate();
      await refreshStatusBar();
      void vscode.window.showInformationMessage("License key removed from this installation.");
    }),
    vscode.commands.registerCommand("teamconfigsync.showLicenseStatus", async () => {
      if (await license.isPro()) {
        const state = await license.getState();
        void vscode.window.showInformationMessage(
          `TeamConfigSync Pro is active.${state ? ` Verified at ${state.verifiedAt}.` : ""}`
        );
      } else {
        await promptUpgrade("TeamConfigSync is running in Free mode.");
      }
    })
  );
}

export function deactivate(): void {
  // Nothing to dispose manually; SecretStorage persists the license.
}
