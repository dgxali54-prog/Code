/**
 * In-memory cache layer for guild configurations.
 * Uses native Map for zero external dependencies.
 * Reads from disk only on first access; subsequent reads hit RAM.
 * Writes propagate to disk immediately (save-on-change strategy).
 */
class GuildCache {
  constructor() {
    /** @type {Map<string, object>} guildId -> settings */
    this.settings = new Map();
    /** @type {Map<string, object>} guildId -> security config */
    this.security = new Map();
    /** @type {Map<string, object>} guildId -> automod config */
    this.automod = new Map();
    /** @type {Map<string, object>} guildId -> welcome config */
    this.welcome = new Map();
    /** @type {Map<string, object>} guildId -> heat config */
    this.heat = new Map();
    /** @type {Map<string, object>} guildId -> whitelist */
    this.whitelist = new Map();
    /** @type {Map<string, object>} guildId -> log channels */
    this.logs = new Map();
    /** @type {Map<string, object>} guildId -> join gate config */
    this.joingate = new Map();
    /** @type {Map<string, object>} guildId -> verification config */
    this.verification = new Map();
  }

  // ─── Generic getter / setter ─────────────────────────────────────

  _get(store, guildId, dbGetter) {
    if (store.has(guildId)) return store.get(guildId);
    const data = dbGetter(guildId);
    store.set(guildId, data);
    return data;
  }

  _set(store, guildId, data) {
    store.set(guildId, data);
  }

  _invalidate(store, guildId) {
    store.delete(guildId);
  }

  // ─── Settings ────────────────────────────────────────────────────

  getSettings(guildId, db) {
    return this._get(this.settings, guildId, (id) => db.getSettings(id));
  }

  setSettings(guildId, data) {
    this._set(this.settings, guildId, data);
  }

  // ─── Security ────────────────────────────────────────────────────

  getSecurity(guildId, db) {
    return this._get(this.security, guildId, (id) => db.getSecurity(id));
  }

  setSecurity(guildId, data) {
    this._set(this.security, guildId, data);
  }

  // ─── Automod ─────────────────────────────────────────────────────

  getAutomod(guildId, db) {
    return this._get(this.automod, guildId, (id) => db.getAutomod(id));
  }

  setAutomod(guildId, data) {
    this._set(this.automod, guildId, data);
  }

  // ─── Welcome ─────────────────────────────────────────────────────

  getWelcome(guildId, db) {
    return this._get(this.welcome, guildId, (id) => db.getWelcome(id));
  }

  setWelcome(guildId, data) {
    this._set(this.welcome, guildId, data);
  }

  // ─── Heat ────────────────────────────────────────────────────────

  getHeatConfig(guildId, db) {
    return this._get(this.heat, guildId, (id) => db.getHeatConfig(id));
  }

  setHeatConfig(guildId, data) {
    this._set(this.heat, guildId, data);
  }

  // ─── Whitelist ───────────────────────────────────────────────────

  getWhitelist(guildId, db) {
    return this._get(this.whitelist, guildId, (id) => db.getWhitelist(id));
  }

  setWhitelist(guildId, data) {
    this._set(this.whitelist, guildId, data);
  }

  // ─── Logs ────────────────────────────────────────────────────────

  getLogs(guildId, db) {
    return this._get(this.logs, guildId, (id) => db.getLogs(id));
  }

  setLogs(guildId, data) {
    this._set(this.logs, guildId, data);
  }

  // ─── Join Gate ──────────────────────────────────────────────────

  getJoinGate(guildId, db) {
    return this._get(this.joingate, guildId, (id) => db.getJoinGate(id));
  }

  setJoinGate(guildId, data) {
    this._set(this.joingate, guildId, data);
  }

  // ─── Verification ───────────────────────────────────────────────

  getVerification(guildId, db) {
    return this._get(this.verification, guildId, (id) => db.getVerification(id));
  }

  setVerification(guildId, data) {
    this._set(this.verification, guildId, data);
  }

  // ─── Bulk invalidate ────────────────────────────────────────────

  invalidateGuild(guildId) {
    this.settings.delete(guildId);
    this.security.delete(guildId);
    this.automod.delete(guildId);
    this.welcome.delete(guildId);
    this.heat.delete(guildId);
    this.whitelist.delete(guildId);
    this.logs.delete(guildId);
    this.joingate.delete(guildId);
    this.verification.delete(guildId);
  }

  invalidateAll() {
    this.settings.clear();
    this.security.clear();
    this.automod.clear();
    this.welcome.clear();
    this.heat.clear();
    this.whitelist.clear();
    this.logs.clear();
    this.joingate.clear();
    this.verification.clear();
  }
}

module.exports = new GuildCache();
