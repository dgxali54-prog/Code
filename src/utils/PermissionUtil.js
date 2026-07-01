/**
 * PermissionUtil — role hierarchy + moderation permission checks.
 *
 * SECURITY RULE (per owner's spec):
 *   To USE any moderation command, the moderator must have a role whose
 *   position is HIGHER THAN OR EQUAL TO the bot's highest role.
 *   Server owner is always allowed.
 *
 *   To TARGET a user, the target's highest role must be STRICTLY LOWER
 *   than BOTH the moderator's highest role AND the bot's highest role.
 *   The server owner can never be targeted.
 */
class PermissionUtil {
  /**
   * Check whether a moderator is allowed to USE a moderation command.
   * Rule: mod's highest role position >= bot's highest role position
   *       (server owner always allowed).
   *
   * @param {import('discord.js').GuildMember} moderator
   * @param {import('discord.js').GuildMember} botMember
   * @returns {{ ok: boolean, reason?: string }}
   */
  static canUseModCommand(moderator, botMember) {
    if (!moderator || !botMember || !moderator.guild) {
      return { ok: false, reason: '❌ Invalid context.' };
    }
    // Server owner bypasses everything
    if (moderator.id === moderator.guild.ownerId) return { ok: true };
    // Bot owner (config-level) bypasses
    try {
      const config = require('../config');
      const envOwners = (config.bot?.ownerIds || [])
        .concat(process.env.OWNER_ID ? [process.env.OWNER_ID] : [])
        .filter(Boolean);
      if (envOwners.includes(moderator.id)) return { ok: true };
    } catch (_) {}

    const modHigh = moderator.roles.highest?.position || 0;
    const botHigh = botMember.roles.highest?.position || 0;

    if (modHigh < botHigh) {
      return {
        ok: false,
        reason:
          `❌ You need a role **higher than or equal to my highest role** to use moderation commands.\n` +
          `> Your highest role position: **${modHigh}**\n` +
          `> My highest role position: **${botHigh}**\n` +
          `Ask an admin to give you a role above mine.`,
      };
    }
    return { ok: true };
  }

  /**
   * Check whether the moderator can target a specific member.
   * Rules:
   *   1. Server owner cannot be targeted (except by themselves).
   *   2. Moderator cannot target themselves.
   *   3. Moderator cannot target the bot.
   *   4. Target's highest role must be STRICTLY LOWER than moderator's.
   *   5. (Optional) Target's highest role must be STRICTLY LOWER than bot's.
   *
   * @param {import('discord.js').GuildMember} moderator
   * @param {import('discord.js').GuildMember} target
   * @param {import('discord.js').GuildMember} botMember
   * @param {{ checkBot?: boolean }} options
   * @returns {{ ok: boolean, reason?: string }}
   */
  static canTarget(moderator, target, botMember, options = {}) {
    if (!target) return { ok: false, reason: '❌ Target member not found.' };
    if (target.id === moderator.id) {
      return { ok: false, reason: '❌ You cannot target yourself.' };
    }
    if (botMember && target.id === botMember.id) {
      return { ok: false, reason: '❌ You cannot target me.' };
    }
    if (target.id === target.guild.ownerId) {
      return { ok: false, reason: '❌ You cannot target the server owner.' };
    }

    // Moderator's role hierarchy
    if (moderator.id !== moderator.guild.ownerId) {
      const modHigh = moderator.roles.highest?.position || 0;
      const targetHigh = target.roles.highest?.position || 0;
      if (targetHigh >= modHigh) {
        return {
          ok: false,
          reason:
            `❌ You cannot target <@${target.id}> — their highest role ` +
            `(position ${targetHigh}) is equal to or higher than yours (${modHigh}).`,
        };
      }
    }

    // Bot's role hierarchy (only if requested)
    if (options.checkBot !== false && botMember) {
      const botHigh = botMember.roles.highest?.position || 0;
      const targetHigh = target.roles.highest?.position || 0;
      if (targetHigh >= botHigh) {
        return {
          ok: false,
          reason:
            `❌ I cannot act on <@${target.id}> — their highest role ` +
            `(position ${targetHigh}) is equal to or higher than mine (${botHigh}). ` +
            `Move my role above theirs in the server role list.`,
        };
      }
    }

    return { ok: true };
  }

  /**
   * Resolve a target member from a message (mention, ID, or tag).
   * @returns {Promise<import('discord.js').GuildMember|null>}
   */
  static async resolveTargetMember(message, arg) {
    if (!arg) return null;
    // Mention
    const mention = message.mentions.members?.first();
    if (mention) return mention;
    // Strip <@!123> wrapper
    const id = arg.replace(/[<@!>]/g, '');
    if (!/^\d+$/.test(id)) return null;
    try {
      return await message.guild.members.fetch(id);
    } catch (_) {
      return null;
    }
  }

  /**
   * Resolve multiple target members from args (mentions / IDs).
   * Skips invalid ones, returns array of resolved members.
   */
  static async resolveTargetMembers(message, args) {
    const ids = new Set();
    for (const a of args) {
      const cleaned = a.replace(/[<@!>]/g, '');
      if (/^\d+$/.test(cleaned)) ids.add(cleaned);
    }
    const out = [];
    for (const id of ids) {
      try {
        const m = await message.guild.members.fetch(id);
        if (m) out.push(m);
      } catch (_) {}
    }
    return out;
  }

  /**
   * Resolve a target user (not necessarily a member) — for ban by ID.
   */
  static async resolveTargetUser(message, arg) {
    if (!arg) return null;
    const mention = message.mentions.users?.first();
    if (mention) return mention;
    const id = arg.replace(/[<@!>]/g, '');
    if (!/^\d+$/.test(id)) return null;
    try {
      return await message.client.users.fetch(id);
    } catch (_) {
      return null;
    }
  }

  /**
   * Resolve a role by mention, ID, or name (case-insensitive).
   */
  static resolveRole(message, arg) {
    if (!arg) return null;
    const mention = message.mentions.roles?.first();
    if (mention) return mention;
    const id = arg.replace(/[<@&>]/g, '');
    if (/^\d+$/.test(id)) {
      const r = message.guild.roles.cache.get(id);
      if (r) return r;
    }
    const lower = arg.toLowerCase();
    return (
      message.guild.roles.cache.find((r) => r.name.toLowerCase() === lower) ||
      message.guild.roles.cache.find((r) => r.name.toLowerCase().includes(lower)) ||
      null
    );
  }

  /**
   * Resolve a channel by mention, ID, or name.
   */
  static resolveChannel(message, arg) {
    if (!arg) return null;
    const mention = message.mentions.channels?.first();
    if (mention) return mention;
    const id = arg.replace(/[<#>]/g, '');
    if (/^\d+$/.test(id)) {
      const c = message.guild.channels.cache.get(id);
      if (c) return c;
    }
    const lower = arg.toLowerCase();
    return (
      message.guild.channels.cache.find((c) => c.name.toLowerCase() === lower) ||
      message.guild.channels.cache.find((c) => c.name.toLowerCase().includes(lower)) ||
      null
    );
  }

  /**
   * Format a duration (ms) as a friendly string.
   */
  static formatDuration(ms) {
    if (!ms || ms <= 0) return 'permanent';
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const parts = [];
    if (d) parts.push(`${d}d`);
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    if (sec && !d && !h) parts.push(`${sec}s`);
    return parts.join(' ') || '0s';
  }

  /**
   * Parse a duration string ("1d", "30m", "2h", "10s") into ms.
   * Returns null on invalid input.
   */
  static parseDuration(str) {
    if (!str) return null;
    const m = String(str).match(/^(\d+)\s*(s|m|h|d|w)$/i);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    const unit = m[2].toLowerCase();
    const mult = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
    return n * mult[unit];
  }

  /**
   * Format a Date as a Discord-style relative timestamp.
   * Returns string like "<t:1700000000:R>".
   */
  static discordTimestamp(date, style = 'R') {
    if (!date) return '';
    const ts = Math.floor(new Date(date).getTime() / 1000);
    return `<t:${ts}:${style}>`;
  }
}

module.exports = PermissionUtil;
