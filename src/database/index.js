const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');

class GuildDatabase {
  constructor() {
    this.db = null;
    this.guildsDir = path.resolve(config.database.guildsDir);
    this._ensureGuildsDir();
  }

  /** Initialize the SQLite database for global data */
  init() {
    const dbPath = path.resolve(config.database.path);
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this._createTables();
    console.log('[Database] SQLite initialized');
    return this;
  }

  _createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS warnings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        reason TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );

      CREATE TABLE IF NOT EXISTS mod_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        action TEXT NOT NULL,
        reason TEXT,
        duration INTEGER,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );

      CREATE TABLE IF NOT EXISTS heat_records (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        heat INTEGER DEFAULT 0,
        last_updated INTEGER DEFAULT (strftime('%s', 'now')),
        PRIMARY KEY (guild_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS dashboard_sessions (
        sid TEXT PRIMARY KEY,
        session TEXT NOT NULL,
        expires INTEGER
      );

      CREATE TABLE IF NOT EXISTS bot_stats (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);
  }

  _ensureGuildsDir() {
    if (!fs.existsSync(this.guildsDir)) {
      fs.mkdirSync(this.guildsDir, { recursive: true });
    }
  }

  // ─── Guild Config File System ──────────────────────────────────────

  _guildDir(guildId) {
    return path.join(this.guildsDir, guildId);
  }

  _ensureGuildDir(guildId) {
    const dir = this._guildDir(guildId);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  _readGuildFile(guildId, filename) {
    const filePath = path.join(this._guildDir(guildId), filename);
    if (!fs.existsSync(filePath)) return null;
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      return null;
    }
  }

  _writeGuildFile(guildId, filename, data) {
    this._ensureGuildDir(guildId);
    const filePath = path.join(this._guildDir(guildId), filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  // ─── Settings ──────────────────────────────────────────────────────

  getSettings(guildId) {
    let settings = this._readGuildFile(guildId, 'settings.json');
    if (!settings) {
      settings = {
        prefix: config.bot.defaultPrefix,
        language: config.bot.defaultLanguage,
        timezone: config.bot.defaultTimezone,
        setup: false,
        // Everything ships DISABLED by default — user configures themselves
        antiNukeEnabled: false,
        automodEnabled: false,
        automodMode: 'moderate',
        securityMode: 'moderate',
        securityLogActions: false,
        defaultPunishment: 'ban',
        securityDefaultWindow: 10,
        securityDefaultLimit: 3,
        quarantineRoleName: 'Quarantined',
        quarantineStrip: true,
        quarantineAllChannels: true,
        panicMode: false,
        panicModeActivatedAt: null,
        panicLockdownMode: 'full',
        panicAutoDeactivate: 30,
        panicDisableInvites: true,
        panicLockChannels: true,
        panicKickRecent: true,
        panicMaxAntinuke: true,
        panicKickWindow: 10,
        panicKickBots: false,
        panicDmKicked: false,
        panicLogChannel: '',
        panicNotifyActivation: true,
        panicNotifyDeactivation: true,
        panicFilterBanwave: true,
        panicFilterChandel: true,
        panicFilterRoledel: true,
        panicFilterAdmincomp: false,
        panicFilterWebhook: false,
        panicBanwaveThreshold: 3,
        panicChandelThreshold: 3,
        panicDetectionWindow: 10,
        panicWhitelistedUsers: [],
        panicWhitelistedRoles: [],
        raidMode: false,
        raidModeActivatedAt: null,
        raidModeType: 'auto',
        raidAutoDeactivate: 30,
        raidThreshold: 10,
        raidAction: 'kick',
        raidWindow: 60,
        raidCooldown: 300,
        raidSecondaryAction: 'none',
        raidEscalationCount: 3,
        raidDmPunished: false,
        raidAlertChannel: '',
        raidAlertDetection: true,
        raidAlertAction: true,
        raidMentionMods: false,
        raidFilterNewaccount: true,
        raidFilterNoavatar: true,
        raidFilterBot: false,
        raidFilterSimilarname: false,
        raidFilterSuspiciousname: false,
        raidNewaccountAge: 7,
        raidSimilarityThreshold: 70,
        raidMinFilterSize: 5,
        raidWhitelistedUsers: [],
        raidWhitelistedRoles: [],
      };
      this._writeGuildFile(guildId, 'settings.json', settings);
    }
    return settings;
  }

  updateSettings(guildId, updates) {
    const settings = this.getSettings(guildId);
    const merged = { ...settings, ...updates };
    this._writeGuildFile(guildId, 'settings.json', merged);
    return merged;
  }

  // ─── Security Config ───────────────────────────────────────────────

  getSecurity(guildId) {
    let security = this._readGuildFile(guildId, 'security.json');
    if (!security) {
      // Build defaults with every event DISABLED — user sets up themselves
      const defaults = JSON.parse(JSON.stringify(config.security.defaultLimits));
      Object.keys(defaults).forEach((eventKey) => {
        if (defaults[eventKey] && typeof defaults[eventKey] === 'object') {
          defaults[eventKey].enabled = false;
        }
      });
      security = defaults;
      this._writeGuildFile(guildId, 'security.json', security);
    }
    return security;
  }

  updateSecurity(guildId, eventKey, updates) {
    const security = this.getSecurity(guildId);
    if (security[eventKey]) {
      security[eventKey] = { ...security[eventKey], ...updates };
    } else {
      security[eventKey] = updates;
    }
    this._writeGuildFile(guildId, 'security.json', security);
    return security;
  }

  // ─── Automod Config ────────────────────────────────────────────────

  getAutomod(guildId) {
    let automod = this._readGuildFile(guildId, 'automod.json');
    if (!automod) {
      // Build defaults with every filter DISABLED — user sets up themselves
      const defaults = JSON.parse(JSON.stringify(config.automod.defaults));
      Object.keys(defaults).forEach((filterKey) => {
        if (defaults[filterKey] && typeof defaults[filterKey] === 'object') {
          defaults[filterKey].enabled = false;
        }
      });
      automod = defaults;
      this._writeGuildFile(guildId, 'automod.json', automod);
    }
    return automod;
  }

  updateAutomod(guildId, filterKey, updates) {
    const automod = this.getAutomod(guildId);
    if (automod[filterKey]) {
      automod[filterKey] = { ...automod[filterKey], ...updates };
    } else {
      automod[filterKey] = updates;
    }
    this._writeGuildFile(guildId, 'automod.json', automod);
    return automod;
  }

  // ─── Welcome Config ────────────────────────────────────────────────

  getWelcome(guildId) {
    let welcome = this._readGuildFile(guildId, 'welcome.json');
    if (!welcome) {
      welcome = {
        enabled: false,
        channel: '',
        message: 'Welcome {user} to {server}!',
        embed: true,
        color: '#5865f2',
        title: 'Welcome!',
        image: '',
        thumbnail: '',
        dmEnabled: false,
        dmMessage: 'Welcome to {server}!',
        autoRole: '',
      };
      this._writeGuildFile(guildId, 'welcome.json', welcome);
    }
    return welcome;
  }

  updateWelcome(guildId, updates) {
    const welcome = this.getWelcome(guildId);
    const merged = { ...welcome, ...updates };
    this._writeGuildFile(guildId, 'welcome.json', merged);
    return merged;
  }

  // ─── Verification Config ───────────────────────────────────────────
  // Stored in verification.json — Wick-style captcha verification module

  getVerification(guildId) {
    let verification = this._readGuildFile(guildId, 'verification.json');
    if (!verification) {
      verification = {
        enabled: false,
        quarantineOnJoin: false,
        setAutoroles: true,
        targets: 'everyone',
        failAction: 'keep_unverified',
        mode: 'wick_captcha_channel',
        displayHelpfulNotes: true,
        duration: 2,
        durationUnit: 'minutes',
        channel: '',
        autoRoles: [],
        captcha: {
          height: 100,
          width: 300,
          fontSize: 40,
          fontColor: '#ffffff',
          answer: 'AZ',
          decoyTrace: true,
          decoyMixed: true,
          decoySpread: true,
          decoyColor: '#888888',
        },
      };
      this._writeGuildFile(guildId, 'verification.json', verification);
    }
    // Migration: ensure captcha sub-object exists for old configs
    if (!verification.captcha) {
      verification.captcha = {
        height: 100, width: 300, fontSize: 40, fontColor: '#ffffff',
        answer: 'AZ', decoyTrace: true, decoyMixed: true, decoySpread: true,
        decoyColor: '#888888',
      };
    }
    return verification;
  }

  updateVerification(guildId, updates) {
    const verification = this.getVerification(guildId);
    const merged = { ...verification, ...updates };
    // Deep-merge captcha sub-object if provided
    if (updates.captcha && typeof updates.captcha === 'object') {
      merged.captcha = { ...verification.captcha, ...updates.captcha };
    }
    this._writeGuildFile(guildId, 'verification.json', merged);
    return merged;
  }

  // ─── Heat Config ───────────────────────────────────────────────────

  getHeatConfig(guildId) {
    let heat = this._readGuildFile(guildId, 'heat.json');
    if (!heat) {
      heat = {
        thresholds: { ...config.heat.defaults.thresholds },
        timeoutDuration: config.heat.defaults.timeoutDuration || 300000,
        timeoutDurationLow: config.heat.defaults.timeoutDurationLow || 300000,
        timeoutDurationHigh: config.heat.defaults.timeoutDurationHigh || 1800000,
        banDeleteSeconds: config.heat.defaults.banDeleteSeconds || 3600,
        maxHeat: config.heat.defaults.maxHeat || 200,
        decayRate: config.heat.defaults.decayRate || 5,
        decayInterval: config.heat.defaults.decayInterval || 300000,
      };
      this._writeGuildFile(guildId, 'heat.json', heat);
    }
    // Ensure new fields exist on old configs (migration)
    if (heat.timeoutDuration === undefined) {
      heat.timeoutDuration = config.heat.defaults.timeoutDuration || 300000;
    }
    if (heat.timeoutDurationLow === undefined) {
      heat.timeoutDurationLow = config.heat.defaults.timeoutDurationLow || 300000;
    }
    if (heat.timeoutDurationHigh === undefined) {
      heat.timeoutDurationHigh = config.heat.defaults.timeoutDurationHigh || 1800000;
    }
    if (heat.banDeleteSeconds === undefined) {
      heat.banDeleteSeconds = config.heat.defaults.banDeleteSeconds || 3600;
    }
    if (heat.maxHeat === undefined) {
      heat.maxHeat = config.heat.defaults.maxHeat || 200;
    }
    if (heat.decayRate === undefined) {
      heat.decayRate = config.heat.defaults.decayRate || 5;
    }
    if (heat.decayInterval === undefined) {
      heat.decayInterval = config.heat.defaults.decayInterval || 300000;
    }
    // Always write back if any field was missing
    this._writeGuildFile(guildId, 'heat.json', heat);
    return heat;
  }

  updateHeatConfig(guildId, updates) {
    const heat = this.getHeatConfig(guildId);
    const merged = { ...heat, ...updates };
    this._writeGuildFile(guildId, 'heat.json', merged);
    return merged;
  }

  // ─── Whitelist ─────────────────────────────────────────────────────

  getWhitelist(guildId) {
    let whitelist = this._readGuildFile(guildId, 'whitelist.json');
    if (!whitelist) {
      whitelist = { users: [], roles: [] };
      this._writeGuildFile(guildId, 'whitelist.json', whitelist);
    }
    return whitelist;
  }

  addWhitelistUser(guildId, userId) {
    const whitelist = this.getWhitelist(guildId);
    if (!whitelist.users.includes(userId)) {
      whitelist.users.push(userId);
      this._writeGuildFile(guildId, 'whitelist.json', whitelist);
    }
    return whitelist;
  }

  removeWhitelistUser(guildId, userId) {
    const whitelist = this.getWhitelist(guildId);
    whitelist.users = whitelist.users.filter((id) => id !== userId);
    this._writeGuildFile(guildId, 'whitelist.json', whitelist);
    return whitelist;
  }

  addWhitelistRole(guildId, roleId) {
    const whitelist = this.getWhitelist(guildId);
    if (!whitelist.roles.includes(roleId)) {
      whitelist.roles.push(roleId);
      this._writeGuildFile(guildId, 'whitelist.json', whitelist);
    }
    return whitelist;
  }

  removeWhitelistRole(guildId, roleId) {
    const whitelist = this.getWhitelist(guildId);
    whitelist.roles = whitelist.roles.filter((id) => id !== roleId);
    this._writeGuildFile(guildId, 'whitelist.json', whitelist);
    return whitelist;
  }

  isWhitelisted(guildId, userId, memberRoles = []) {
    const whitelist = this.getWhitelist(guildId);
    if (whitelist.users.includes(userId)) return true;
    if (memberRoles.some((r) => whitelist.roles.includes(r))) return true;
    return false;
  }

  // ─── Logs Config ───────────────────────────────────────────────────

  getLogs(guildId) {
    let logs = this._readGuildFile(guildId, 'logs.json');
    if (!logs) {
      logs = {
        securityLogs: '',
        automodLogs: '',
        modLogs: '',
        joinLogs: '',
        leaveLogs: '',
        voiceLogs: '',
        messageLogs: '',
        // New log channels (v5) — default to empty so existing guilds keep
        // their current behavior until the owner explicitly sets one.
        roleLogs: '',
        channelLogs: '',
        threadLogs: '',
        emojiLogs: '',
        stickerLogs: '',
        webhookLogs: '',
        inviteLogs: '',
        auditLogs: '',
        userLogs: '',
        integrationLogs: '',
        stageLogs: '',
        eventLogs: '',
        reactionLogs: '',
        // New log channels (v6) — added alongside the new event handlers
        // for emoji/sticker/thread/ban/guildUpdate/webhook/AutoMod-rule/
        // entitlement/shard logs.
        banLogs: '',
        autoModerationRuleLogs: '',
        entitlementLogs: '',
        shardLogs: '',
      };
      this._writeGuildFile(guildId, 'logs.json', logs);
    }
    // Backfill missing keys for legacy guilds that have an older logs.json
    // written before v6 — ensures new log channels default to '' (disabled)
    // rather than being undefined and crashing the dashboard select.
    const defaults = {
      securityLogs: '', automodLogs: '', modLogs: '', joinLogs: '', leaveLogs: '',
      voiceLogs: '', messageLogs: '', roleLogs: '', channelLogs: '', threadLogs: '',
      emojiLogs: '', stickerLogs: '', webhookLogs: '', inviteLogs: '', auditLogs: '',
      userLogs: '', integrationLogs: '', stageLogs: '', eventLogs: '', reactionLogs: '',
      banLogs: '', autoModerationRuleLogs: '', entitlementLogs: '', shardLogs: '',
    };
    let dirty = false;
    for (const k of Object.keys(defaults)) {
      if (logs[k] === undefined) { logs[k] = ''; dirty = true; }
    }
    if (dirty) this._writeGuildFile(guildId, 'logs.json', logs);
    return logs;
  }

  updateLogs(guildId, updates) {
    const logs = this.getLogs(guildId);
    const merged = { ...logs, ...updates };
    this._writeGuildFile(guildId, 'logs.json', merged);
    return merged;
  }

  // ─── Join Gate Config ──────────────────────────────────────────────

  getJoinGate(guildId) {
    let joingate = this._readGuildFile(guildId, 'joingate.json');
    if (!joingate) {
      joingate = {
        enabled: false,
        dmPunished: false,
        timeoutDuration: config.joingate.defaults.timeoutDuration || 3600000,
        banDeleteSeconds: config.joingate.defaults.banDeleteSeconds || 3600,
        botAdditions: { enabled: false, punishment: 'kick', duration: 0 },
        unverifiedBots: { enabled: false, punishment: 'kick', duration: 0 },
        noAvatar: { enabled: false, punishment: 'kick', duration: 0 },
        suspiciousAccount: { enabled: false, punishment: 'kick', minAge: 24, ageUnit: 'hours', duration: 0 },
        advertisingName: { enabled: false, punishment: 'kick', duration: 0 },
        accountAge: { enabled: false, punishment: 'kick', minAge: 7, ageUnit: 'days', duration: 0 },
        username: { enabled: false, punishment: 'kick', postJoin: false, strictWords: [], wildcardWords: [], duration: 0 },
      };
      this._writeGuildFile(guildId, 'joingate.json', joingate);
    }
    // Ensure new fields exist on old configs (migration)
    if (joingate.timeoutDuration === undefined) {
      joingate.timeoutDuration = config.joingate.defaults.timeoutDuration || 3600000;
      this._writeGuildFile(guildId, 'joingate.json', joingate);
    }
    if (joingate.banDeleteSeconds === undefined) {
      joingate.banDeleteSeconds = config.joingate.defaults.banDeleteSeconds || 3600;
      this._writeGuildFile(guildId, 'joingate.json', joingate);
    }
    return joingate;
  }

  updateJoinGate(guildId, updates) {
    const joingate = this.getJoinGate(guildId);
    const merged = { ...joingate, ...updates };
    this._writeGuildFile(guildId, 'joingate.json', merged);
    return merged;
  }

  // ─── Warnings (SQLite) ─────────────────────────────────────────────

  addWarning(guildId, userId, moderatorId, reason) {
    const stmt = this.db.prepare(
      'INSERT INTO warnings (guild_id, user_id, moderator_id, reason) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(guildId, userId, moderatorId, reason);
    return result.lastInsertRowid;
  }

  getWarnings(guildId, userId) {
    const stmt = this.db.prepare(
      'SELECT * FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC'
    );
    return stmt.all(guildId, userId);
  }

  clearWarnings(guildId, userId) {
    const stmt = this.db.prepare(
      'DELETE FROM warnings WHERE guild_id = ? AND user_id = ?'
    );
    return stmt.run(guildId, userId);
  }

  // ─── Mod Actions (SQLite) ──────────────────────────────────────────

  addModAction(guildId, userId, moderatorId, action, reason, duration = null) {
    const stmt = this.db.prepare(
      'INSERT INTO mod_actions (guild_id, user_id, moderator_id, action, reason, duration) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(guildId, userId, moderatorId, action, reason, duration);
    return result.lastInsertRowid;
  }

  getModActions(guildId, userId) {
    const stmt = this.db.prepare(
      'SELECT * FROM mod_actions WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC'
    );
    return stmt.all(guildId, userId);
  }

  // ─── Heat Records (SQLite) ─────────────────────────────────────────

  getHeat(guildId, userId) {
    const stmt = this.db.prepare(
      'SELECT heat FROM heat_records WHERE guild_id = ? AND user_id = ?'
    );
    const row = stmt.get(guildId, userId);
    return row ? row.heat : 0;
  }

  addHeat(guildId, userId, amount, maxHeat = 200) {
    const current = this.getHeat(guildId, userId);
    const cap = maxHeat || 200;
    const newHeat = Math.min(current + amount, cap);
    const stmt = this.db.prepare(
      `INSERT INTO heat_records (guild_id, user_id, heat, last_updated)
       VALUES (?, ?, ?, strftime('%s', 'now'))
       ON CONFLICT(guild_id, user_id) DO UPDATE SET heat = ?, last_updated = strftime('%s', 'now')`
    );
    stmt.run(guildId, userId, newHeat, newHeat);
    return newHeat;
  }

  resetHeat(guildId, userId) {
    const stmt = this.db.prepare(
      'DELETE FROM heat_records WHERE guild_id = ? AND user_id = ?'
    );
    stmt.run(guildId, userId);
  }

  /**
   * Set a user's heat to an exact value.
   * Used by removeHeat() to set heat after subtraction.
   * @param {string} guildId
   * @param {string} userId
   * @param {number} heat
   */
  setHeat(guildId, userId, heat) {
    const clampedHeat = Math.max(0, heat);
    const stmt = this.db.prepare(
      `INSERT INTO heat_records (guild_id, user_id, heat, last_updated)
       VALUES (?, ?, ?, strftime('%s', 'now'))
       ON CONFLICT(guild_id, user_id) DO UPDATE SET heat = ?, last_updated = strftime('%s', 'now')`
    );
    stmt.run(guildId, userId, clampedHeat, clampedHeat);
  }

  /**
   * Remove a specific amount of heat from a user.
   * Heat cannot go below 0.
   * @param {string} guildId
   * @param {string} userId
   * @param {number} amount
   * @returns {number} New heat level
   */
  removeHeat(guildId, userId, amount) {
    const current = this.getHeat(guildId, userId);
    const newHeat = Math.max(0, current - amount);
    this.setHeat(guildId, userId, newHeat);
    return newHeat;
  }

  decayAllHeat(decayRate) {
    const stmt = this.db.prepare(
      `UPDATE heat_records SET heat = MAX(0, heat - ?) WHERE heat > 0`
    );
    stmt.run(decayRate);
  }

  /**
   * Decay heat for a specific guild only.
   * @param {string} guildId
   * @param {number} decayRate
   */
  decayGuildHeat(guildId, decayRate) {
    const stmt = this.db.prepare(
      `UPDATE heat_records SET heat = MAX(0, heat - ?) WHERE guild_id = ? AND heat > 0`
    );
    stmt.run(decayRate, guildId);
  }

  /**
   * Reset all heat records for a specific guild.
   * @param {string} guildId
   */
  resetAllGuildHeat(guildId) {
    const stmt = this.db.prepare(
      'DELETE FROM heat_records WHERE guild_id = ?'
    );
    stmt.run(guildId);
  }

  // ─── Stats ─────────────────────────────────────────────────────────

  getStat(key) {
    const stmt = this.db.prepare('SELECT value FROM bot_stats WHERE key = ?');
    const row = stmt.get(key);
    return row ? row.value : null;
  }

  setStat(key, value) {
    const stmt = this.db.prepare(
      'INSERT INTO bot_stats (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?'
    );
    stmt.run(key, String(value), String(value));
  }

  // ─── Guild Cleanup ─────────────────────────────────────────────────

  deleteGuild(guildId) {
    const dir = this._guildDir(guildId);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    const stmt1 = this.db.prepare('DELETE FROM warnings WHERE guild_id = ?');
    const stmt2 = this.db.prepare('DELETE FROM mod_actions WHERE guild_id = ?');
    const stmt3 = this.db.prepare('DELETE FROM heat_records WHERE guild_id = ?');
    stmt1.run(guildId);
    stmt2.run(guildId);
    stmt3.run(guildId);
  }
}

module.exports = new GuildDatabase();
