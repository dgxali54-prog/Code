const { Client, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config');
const database = require('./database');
const cache = require('./cache');
const CommandHandler = require('./bot/handlers/CommandHandler');
const EventHandler = require('./bot/handlers/EventHandler');
const SecurityEngine = require('./bot/security/SecurityEngine');
const AutomodEngine = require('./bot/automod/AutomodEngine');
const HeatEngine = require('./bot/heat/HeatEngine');
const QuarantineManager = require('./bot/security/QuarantineManager');
const JoinGateEngine = require('./bot/joingate/JoinGateEngine');
const LogDispatcher = require('./bot/logs/LogDispatcher');
const WelcomeManager = require('./bot/welcome/WelcomeManager');
const PremiumManager = require('./bot/premium/PremiumManager');
const NoPrefixManager = require('./bot/premium/NoPrefixManager');
const AiAutoModManager = require('./bot/automod/AiAutoModManager');
const AiModerationService = require('./bot/automod/AiModerationService');
const AiMessageScanner = require('./bot/automod/AiMessageScanner');
const Logger = require('./utils/logger');
const EmbedUtil = require('./utils/embed');
const Dashboard = require('./dashboard/Dashboard');

const log = new Logger('Main');

class SecurityBot {
  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildBans,
        GatewayIntentBits.GuildEmojisAndStickers,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.GuildWebhooks,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Message, Partials.Channel, Partials.Reaction],
    });

    // Maps for commands, aliases, cooldowns
    this.client.commands = new Map();
    this.client.aliases = new Map();
    this.client.cooldowns = new Map();

    // Systems
    this.client.database = database;
    this.client.cache = cache;
    this.client.config = config;

    // Bind methods
    this.client.isWhitelisted = (guildId, userId, roles = []) => {
      return database.isWhitelisted(guildId, userId, roles);
    };
  }

  async start() {
    log.info('Starting SecurityBot...');

    // Initialize database
    database.init();

    // Initialize engines
    this.quarantineManager = new QuarantineManager(this.client);
    this.logDispatcher = new LogDispatcher(this.client);
    this.securityEngine = new SecurityEngine(this.client, this.quarantineManager, this.logDispatcher);
    this.heatEngine = new HeatEngine(this.client, this.logDispatcher);
    this.automodEngine = new AutomodEngine(this.client, this.heatEngine, this.logDispatcher);
    this.joinGateEngine = new JoinGateEngine(this.client, this.logDispatcher);
    this.welcomeManager = new WelcomeManager(this.client);
    this.premiumManager = new PremiumManager(this.client);
    this.noPrefixManager = new NoPrefixManager(this.client);
    this.aiAutoModManager = new AiAutoModManager(this.client);
    this.aiModerationService = new AiModerationService();
    this.aiMessageScanner = new AiMessageScanner(this.client, this.aiAutoModManager, this.aiModerationService);

    // Attach engines to client for access in commands
    this.client.security = this.securityEngine;
    this.client.automod = this.automodEngine;
    this.client.joinGate = this.joinGateEngine;
    this.client.heat = this.heatEngine;
    this.client.quarantine = this.quarantineManager;
    this.client.logs = this.logDispatcher;
    this.client.welcome = this.welcomeManager;
    this.client.premium = this.premiumManager;
    this.client.noprefix = this.noPrefixManager;
    this.client.aiAutoMod = this.aiAutoModManager;
    this.client.aiModService = this.aiModerationService;
    this.client.aiScanner = this.aiMessageScanner;

    // Load commands & events
    const commandHandler = new CommandHandler(this.client);
    commandHandler.loadCommands();
    this.client.commandHandler = commandHandler;

    const eventHandler = new EventHandler(this.client);
    eventHandler.loadEvents();

    // Start heat decay interval
    this.heatEngine.startDecay();

    // Login
    await this.client.login(config.bot.token);

    // Pass the bot token to AiModerationService so it can fetch Discord CDN
    // images (which require bot token auth since Discord's 2024 CDN change).
    // Must happen AFTER client.login() because client.token is set by login().
    if (this.aiModerationService && typeof this.aiModerationService.setDiscordToken === 'function') {
      this.aiModerationService.setDiscordToken(this.client.token);
    }

    // Bind client to EmbedUtil so all embeds auto-apply branded footer
    EmbedUtil.bindClient(this.client);

    // Start dashboard
    this.dashboard = new Dashboard(this.client);
    this.dashboard.start();

    log.success('SecurityBot is online!');
  }
}

// Start
const bot = new SecurityBot();
bot.start().catch((err) => {
  log.error('Failed to start bot', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  log.info('Shutting down...');
  bot.client.destroy();
  process.exit(0);
});

process.on('unhandledRejection', (err) => {
  log.error('Unhandled rejection', err);
});
