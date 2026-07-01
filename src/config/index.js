require('dotenv').config();

module.exports = {
  bot: {
    token: process.env.BOT_TOKEN,
    id: process.env.BOT_ID,
    secret: process.env.BOT_SECRET,
    defaultPrefix: process.env.DEFAULT_PREFIX || '!',
    defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
    defaultTimezone: process.env.DEFAULT_TIMEZONE || 'UTC',
    ownerIds: (process.env.OWNER_IDS || '').split(','),
    intents: [
      'Guilds',
      'GuildMembers',
      'GuildBans',
      'GuildEmojisAndStickers',
      'GuildIntegrations',
      'GuildWebhooks',
      'GuildMessages',
      'GuildMessageReactions',
      'MessageContent',
    ],
  },

  dashboard: {
    url: process.env.DASHBOARD_URL || 'http://localhost:3000',
    port: parseInt(process.env.DASHBOARD_PORT) || 3000,
    secret: process.env.DASHBOARD_SECRET || 'change_this_secret',
  },

  database: {
    path: process.env.DB_PATH || './database/securitybot.db',
    guildsDir: './database/guilds',
  },

  security: {
    defaultLimits: {
      // Each event: enabled, limit (max actions), duration (rolling window ms),
      // punishment (warn/timeout/kick/ban/quarantine),
      // timeoutDuration (ms, only used if punishment='timeout'),
      // banDeleteSeconds (seconds of msgs to delete, only used if punishment='ban')
      channelCreate: { enabled: true, limit: 3, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      channelDelete: { enabled: true, limit: 3, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      channelUpdate: { enabled: true, limit: 5, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      roleCreate: { enabled: true, limit: 3, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      roleDelete: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      roleUpdate: { enabled: true, limit: 5, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      webhookCreate: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      webhookDelete: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      webhookUpdate: { enabled: true, limit: 3, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      emojiCreate: { enabled: true, limit: 5, duration: 10000, punishment: 'kick', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      emojiDelete: { enabled: true, limit: 3, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      emojiUpdate: { enabled: false, limit: 5, duration: 10000, punishment: 'warn', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      stickerCreate: { enabled: true, limit: 3, duration: 10000, punishment: 'kick', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      stickerDelete: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      stickerUpdate: { enabled: false, limit: 5, duration: 10000, punishment: 'warn', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      banAdd: { enabled: true, limit: 3, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      banRemove: { enabled: true, limit: 3, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      kick: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      memberTimeout: { enabled: true, limit: 3, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      botAdd: { enabled: true, limit: 1, duration: 30000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      guildUpdate: { enabled: true, limit: 1, duration: 30000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      vanityUpdate: { enabled: true, limit: 1, duration: 30000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      threadCreate: { enabled: false, limit: 5, duration: 10000, punishment: 'warn', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      threadDelete: { enabled: false, limit: 5, duration: 10000, punishment: 'warn', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      dangerousPermAdd: { enabled: true, limit: 2, duration: 10000, punishment: 'ban', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
      dangerousPermRemove: { enabled: false, limit: 3, duration: 10000, punishment: 'quarantine', timeoutDuration: 3600000, banDeleteSeconds: 3600 },
    },
  },

  automod: {
    defaults: {
      spam: { enabled: true, heat: 10 },
      fastSpam: { enabled: true, heat: 10 },
      duplicateSpam: { enabled: true, heat: 10 },
      flood: { enabled: true, heat: 10 },
      massMention: { enabled: true, heat: 15, limit: 5 },
      everyoneMention: { enabled: true, heat: 15 },
      hereMention: { enabled: true, heat: 15 },
      badWords: { enabled: true, heat: 20 },
      customBlacklist: { enabled: false, heat: 25, words: [] },
      toxicWords: { enabled: false, heat: 20 },
      inviteLink: { enabled: true, heat: 25 },
      externalLink: { enabled: false, heat: 10 },
      scamLink: { enabled: true, heat: 50 },
      ipLogger: { enabled: true, heat: 50 },
      shortener: { enabled: false, heat: 10 },
      gifSpam: { enabled: false, heat: 10, limit: 3 },
      imageSpam: { enabled: false, heat: 10, limit: 3 },
      videoSpam: { enabled: false, heat: 10, limit: 2 },
      attachmentSpam: { enabled: false, heat: 10, limit: 3 },
      newAccount: { enabled: true, heat: 30, minAge: 604800000 },
      newMemberRaid: { enabled: true, heat: 35, limit: 5, duration: 10000 },
      suspiciousUsername: { enabled: false, heat: 15 },
      suspiciousBio: { enabled: false, heat: 15 },
      nsfw: { enabled: true, heat: 50 },
    },
  },

  heat: {
    defaults: {
      thresholds: {
        25: 'warn',
        50: 'timeout',
        75: 'timeout',
        100: 'kick',
        150: 'ban',
      },
      // Timeout duration at threshold 50 (5 minutes)
      timeoutDurationLow: 300000, // 5 min
      // Timeout duration at threshold 75 (30 minutes)
      timeoutDurationHigh: 1800000, // 30 min
      // How long (ms) a timeout punishment lasts when heat triggers it (fallback)
      timeoutDuration: 300000, // 5 min default
      // How many seconds of messages to delete when heat triggers a ban
      banDeleteSeconds: 3600, // 1 hour default
      // Maximum heat a user can accumulate
      maxHeat: 200,
      decayRate: 5,
      decayInterval: 300000, // 5 minutes
    },
  },

  quarantine: {
    roleName: 'Quarantined',
    deniedPermissions: [
      'SendMessages',
      'ManageChannels',
      'ManageRoles',
      'BanMembers',
      'KickMembers',
      'Administrator',
      'Connect',
      'Speak',
      'AddReactions',
      'CreatePublicThreads',
      'CreatePrivateThreads',
      'SendMessagesInThreads',
      'ManageWebhooks',
      'ManageEmojisAndStickers',
      'ManageGuild',
    ],
  },

  punishments: ['warn', 'timeout', 'kick', 'ban', 'quarantine'],

  joingate: {
    defaults: {
      enabled: false,
      dmPunished: false,
      // Default timeout duration for timeout punishment (ms)
      timeoutDuration: 3600000,
      // Default ban delete seconds for ban punishment
      banDeleteSeconds: 3600,
      botAdditions: { enabled: false, punishment: 'kick', duration: 0 },
      unverifiedBots: { enabled: false, punishment: 'kick', duration: 0 },
      noAvatar: { enabled: false, punishment: 'kick', duration: 0 },
      suspiciousAccount: { enabled: false, punishment: 'kick', minAge: 24, ageUnit: 'hours', duration: 0 },
      advertisingName: { enabled: false, punishment: 'kick', duration: 0 },
      accountAge: { enabled: false, punishment: 'kick', minAge: 7, ageUnit: 'days', duration: 0 },
      username: { enabled: false, punishment: 'kick', postJoin: false, strictWords: [], wildcardWords: [], duration: 0 },
    },
  },

  colors: {
    // Refined premium palette — deeper, more sophisticated tones
    // (instead of neon pure RGB, these read as "professional Discord bot")
    success: 0x2ECC71, // Emerald green
    error:   0xE74C3C, // Warm crimson
    warning: 0xF1C40F, // Warm gold
    info:    0x3498DB, // Sky blue
    primary: 0x5865F2, // Discord blurple (kept for brand recognition)
    // Extended palette for specialized contexts
    mod:     0xE74C3C, // Mod action red
    danger:  0xC0392B, // Darker red for irreversible actions
    premium: 0xF39C12, // Premium gold-orange
    neutral: 0x95A5A6, // Neutral grey
    dark:    0x2C3E50, // Dark slate
  },
};
