const { EmbedBuilder } = require('discord.js');
const config = require('../config');

/**
 * EmbedUtil — Premium embed builder with consistent branding.
 *
 * DESIGN PHILOSOPHY
 * ─────────────────
 * Every embed produced by SecurityBot should:
 *   1. Have a refined color from the configured palette.
 *   2. Carry a footer with the bot's name + (optionally) the guild name.
 *   3. Show the bot's avatar in the footer for brand recognition.
 *   4. Include a timestamp.
 *
 * HOW BRANDING WORKS
 * ──────────────────
 * `EmbedUtil.bindClient(client)` is called once at startup (see src/index.js).
 * After that, EVERY static method auto-applies the footer — so all existing
 * call sites (`EmbedUtil.success('Title', 'Desc')`) upgrade automatically
 * without any code changes.
 *
 * For per-guild context, pass `{ guild }` in the options bag and the guild
 * name will appear in the footer.
 */
class EmbedUtil {
  /** @type {import('discord.js').Client|null} */
  static _client = null;

  /**
   * Bind the Discord client so all embeds can auto-apply the brand footer.
   * Called once at startup.
   */
  static bindClient(client) {
    EmbedUtil._client = client;
  }

  /** @private Build the default footer object. */
  static _footer(guild) {
    const client = EmbedUtil._client;
    const botName = client?.user?.username || 'SecurityBot';
    const guildName = guild?.name;
    const text = guildName ? `${botName} • ${guildName}` : `${botName} • Security & Moderation`;
    const iconURL = client?.user?.displayAvatarURL?.({ size: 64 });
    return { text, iconURL };
  }

  /** @private Apply timestamp + footer to any embed. */
  static _brand(embed, guild) {
    embed.setTimestamp();
    embed.setFooter(EmbedUtil._footer(guild));
    return embed;
  }

  // ═════════════════════════════════════════════════════════════════
  // CORE EMBED FACTORIES
  // ═════════════════════════════════════════════════════════════════

  /**
   * Success embed (emerald green, ✓ icon).
   * @param {string} title
   * @param {string} description
   * @param {{ guild?: import('discord.js').Guild, thumbnail?: string, image?: string, fields?: Array }} [opts]
   */
  static success(title, description, opts = {}) {
    const e = new EmbedBuilder()
      .setColor(config.colors.success)
      .setTitle(`✅ ${title}`)
      .setDescription(description);
    if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
    if (opts.image) e.setImage(opts.image);
    if (opts.fields?.length) e.addFields(opts.fields);
    return EmbedUtil._brand(e, opts.guild);
  }

  /**
   * Error embed (crimson red, ✖ icon).
   */
  static error(title, description, opts = {}) {
    const e = new EmbedBuilder()
      .setColor(config.colors.error)
      .setTitle(`✖ ${title}`)
      .setDescription(description);
    if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
    if (opts.fields?.length) e.addFields(opts.fields);
    return EmbedUtil._brand(e, opts.guild);
  }

  /**
   * Warning embed (gold, ⚠ icon).
   */
  static warning(title, description, opts = {}) {
    const e = new EmbedBuilder()
      .setColor(config.colors.warning)
      .setTitle(`⚠️ ${title}`)
      .setDescription(description);
    if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
    if (opts.fields?.length) e.addFields(opts.fields);
    return EmbedUtil._brand(e, opts.guild);
  }

  /**
   * Info embed (sky blue, ℹ icon).
   */
  static info(title, description, opts = {}) {
    const e = new EmbedBuilder()
      .setColor(config.colors.info)
      .setTitle(`ℹ️ ${title}`)
      .setDescription(description);
    if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
    if (opts.image) e.setImage(opts.image);
    if (opts.fields?.length) e.addFields(opts.fields);
    return EmbedUtil._brand(e, opts.guild);
  }

  /**
   * Primary embed (blurple, no icon — used for branded display).
   */
  static primary(title, description, opts = {}) {
    const e = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle(title)
      .setDescription(description);
    if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
    if (opts.image) e.setImage(opts.image);
    if (opts.fields?.length) e.addFields(opts.fields);
    if (opts.author) e.setAuthor(opts.author);
    return EmbedUtil._brand(e, opts.guild);
  }

  // ═════════════════════════════════════════════════════════════════
  // SPECIALIZED EMBEDS — MODERATION
  // ═════════════════════════════════════════════════════════════════

  /**
   * Moderation action result embed — rich layout with Target / Moderator / Reason.
   * Used for ban / kick / mute / warn / etc.
   *
   * @param {Object} params
   * @param {string} params.action       — Human-readable action ("Banned", "Kicked", etc.)
   * @param {string} params.emoji        — Emoji prefix ("🔨", "👢", "⏰", etc.)
   * @param {import('discord.js').User} params.target
   * @param {import('discord.js').User} params.moderator
   * @param {string} params.reason
   * @param {import('discord.js').Guild} [params.guild]
   * @param {string} [params.color]      — Hex/number override; defaults to mod red.
   * @param {Array}  [params.extraFields]
   * @param {string} [params.thumbnail]  — Target avatar URL.
   */
  static modAction(params) {
    const {
      action, emoji, target, moderator, reason,
      guild, color, extraFields = [], thumbnail,
    } = params;

    const e = new EmbedBuilder()
      .setColor(color || config.colors.mod)
      .setTitle(`${emoji} ${action}`)
      .setDescription(null)
      .addFields(
        { name: '🎯 Target', value: `<@${target.id}>\n\`${target.tag}\`\n\`${target.id}\``, inline: true },
        { name: '🛡️ Moderator', value: `<@${moderator.id}>\n\`${moderator.tag}\``, inline: true },
        { name: '📝 Reason', value: reason || 'No reason provided', inline: false },
        ...extraFields,
      );
    if (thumbnail) e.setThumbnail(thumbnail);
    return EmbedUtil._brand(e, guild);
  }

  /**
   * Generic moderation result embed (for bulk actions like massban, lockall).
   * Shows counts in a clean grid.
   *
   * @param {Object} params
   * @param {string} params.action
   * @param {string} params.emoji
   * @param {string} params.summary  — Short summary text.
   * @param {Array}  [params.fields]
   * @param {import('discord.js').Guild} [params.guild]
   * @param {number} [params.color]
   */
  static modResult(params) {
    const { action, emoji, summary, fields = [], guild, color } = params;
    const e = new EmbedBuilder()
      .setColor(color || config.colors.success)
      .setTitle(`${emoji} ${action}`)
      .setDescription(summary);
    if (fields.length) e.addFields(fields);
    return EmbedUtil._brand(e, guild);
  }

  // ═════════════════════════════════════════════════════════════════
  // SPECIALIZED EMBEDS — SECURITY / AUTOMOD / HEAT
  // ═════════════════════════════════════════════════════════════════

  static security(event, user, punishment, details = '', guild) {
    const e = new EmbedBuilder()
      .setColor(config.colors.danger)
      .setTitle(`🛡️ Anti-Nuke: ${event}`)
      .setDescription([
        `**User:** <@${user.id}> (${user.tag})`,
        `**Action:** ${punishment}`,
        details ? `**Details:** ${details}` : '',
      ].filter(Boolean).join('\n'));
    return EmbedUtil._brand(e, guild);
  }

  static automod(filter, user, action, details = '', guild) {
    const e = new EmbedBuilder()
      .setColor(config.colors.warning)
      .setTitle(`🔧 AutoMod: ${filter}`)
      .setDescription([
        `**User:** <@${user.id}> (${user.tag})`,
        `**Action:** ${action}`,
        details ? `**Details:** ${details}` : '',
      ].filter(Boolean).join('\n'));
    return EmbedUtil._brand(e, guild);
  }

  static heat(user, heatLevel, action, guild) {
    const e = new EmbedBuilder()
      .setColor(heatLevel >= 75 ? config.colors.error : config.colors.warning)
      .setTitle('🔥 Heat Alert')
      .setDescription([
        `**User:** <@${user.id}> (${user.tag})`,
        `**Heat Level:** ${heatLevel}`,
        `**Action:** ${action}`,
      ].join('\n'));
    return EmbedUtil._brand(e, guild);
  }

  // ═════════════════════════════════════════════════════════════════
  // SPECIALIZED EMBEDS — INFO / DISPLAY
  // ═════════════════════════════════════════════════════════════════

  /**
   * Rich info-display embed for information commands.
   * Auto-applies footer + timestamp + optional thumbnail.
   *
   * @param {Object} params
   * @param {string} params.title
   * @param {string} [params.description]
   * @param {Array}  [params.fields]
   * @param {string} [params.thumbnail]
   * @param {string} [params.image]
   * @param {number} [params.color]
   * @param {{ name: string, iconURL: string }} [params.author]
   * @param {import('discord.js').Guild} [params.guild]
   */
  static rich(params) {
    const {
      title, description, fields = [], thumbnail, image, color, author, guild,
    } = params;
    const e = new EmbedBuilder()
      .setColor(color || config.colors.info)
      .setTitle(title);
    if (description) e.setDescription(description);
    if (fields.length) e.addFields(fields);
    if (thumbnail) e.setThumbnail(thumbnail);
    if (image) e.setImage(image);
    if (author) e.setAuthor(author);
    return EmbedUtil._brand(e, guild);
  }

  /**
   * Build a brand-only "shell" embed that callers can extend themselves.
   * Use this when you need full control over title/fields but still want
   * the consistent footer/timestamp/color branding.
   */
  static shell(color, guild) {
    const e = new EmbedBuilder().setColor(color || config.colors.primary);
    return EmbedUtil._brand(e, guild);
  }
}

module.exports = EmbedUtil;
