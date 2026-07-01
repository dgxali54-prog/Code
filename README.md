# 🛡️ SecurityBot — Advanced Discord Security & Moderation Bot

A comprehensive Discord security and moderation bot with a full web dashboard, featuring AntiNuke protection, AutoMod engine, heat system, quarantine, welcome system, and 7-channel logging.

---

## ✨ Features

### 🛡️ AntiNuke Engine (45+ Events)
- **Channel Events:** Create, Delete, Update
- **Role Events:** Create, Delete, Update
- **Webhook Events:** Create, Delete, Update
- **Emoji Events:** Create, Delete, Update
- **Sticker Events:** Create, Delete, Update
- **Member Events:** Ban Add/Remove, Kick, Timeout, Nickname Change
- **Guild Events:** Guild Update, Vanity Update
- **Thread Events:** Create, Delete, Update
- **Bot Events:** Bot Add
- **Permission Events:** Dangerous Permission Add/Remove

### 🤖 AutoMod Engine (23+ Filters)
- **Message:** Spam, Fast Spam, Duplicate Spam, Flood
- **Mention:** Mass Mention, Everyone, Here
- **Content:** Bad Words, Custom Blacklist, Toxic Words
- **Link:** Invite Link, External Link, Scam Link, IP Logger, Shortener
- **Media:** GIF Spam, Image Spam, Video Spam, Attachment Spam
- **User:** New Account, Raid Detection, Suspicious Username/Bio

### 🔥 Heat System
- Progressive punishment based on accumulated violations
- Configurable thresholds (default: 25→warn, 50→timeout, 75→kick, 100→ban)
- Automatic heat decay over time

### 🔒 Quarantine System
- Auto-creates "Quarantined" role
- Strips all dangerous permissions across all channels
- Removes dangerous roles from quarantined user

### 👋 Welcome System
- Channel welcome messages with embeds
- DM welcome messages
- Auto-role assignment on join
- Template variables: {user}, {username}, {server}, {membercount}

### 📋 Logging System (24 Channels)
- Security Logs, AutoMod Logs, Discord AutoMod Rule Logs, Mod Action Logs
- Join Logs, Leave Logs, Ban Logs
- Voice Logs, Message Logs, Channel Pins Logs
- Role Logs, Channel Logs, Thread Logs
- Emoji Logs, Sticker Logs, Invite Logs, Webhook Logs
- Audit Log Events, User Profile Logs, Integration Logs
- Stage Instance Logs, Scheduled Event Logs, Reaction Logs
- Entitlement Logs, Shard Lifecycle Logs

### 🤖 AI AutoMod (NEW)
- **AI-powered message scanning** using HuggingFace `Qwen/Qwen2-VL-7B-Instruct` VLM
- **Multimodal detection**: scans text + images + link-preview embeds + attachments
- **Categories**: spam, nsfw, scam, promotion, grabber, harmful_link, harassment, celebrity_scam, social_promo
- **Severity-based timeouts**: AI decides duration based on severity (1–10) within guild-configured range
- **Discord CDN image fetching** with bot token auth (required since Discord's 2024 CDN change)
- **Dashboard controls**: master toggle, per-module toggles, timeout range, log channel, whitelist (users/roles/channels/domains), test panel, action log
- **Local pre-checks** (no API call needed): profanity/abuse words (English + Roman Urdu/Hindi), NSFW text patterns, scam patterns, grabber patterns, IP loggers, social-media promotion
- **Robust timeout application**: passes duration in milliseconds (not a Date) so "Invalid time value" can never originate from our code; includes a 60s fallback timeout if the original fails

### 🖥️ Web Dashboard
- Discord OAuth2 login
- Server selection with admin check
- Security event configuration
- AutoMod filter management
- Welcome message builder
- Log channel setup
- Whitelist management
- Server settings (prefix, language, timezone)
- Full REST API

### ⌨️ Prefix Commands
`!setup` `!config` `!security` `!automod` `!whitelist` `!heat` `!warn` `!warnings` `!mute` `!unmute` `!kick` `!ban` `!unban` `!purge` `!lock` `!unlock` `!slowmode` `!welcome`

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Discord Bot Application ([Discord Developer Portal](https://discord.com/developers/applications))

### Installation

```bash
# Clone the project
cd SecurityBot

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your bot token, client ID, and client secret
```

### Discord Bot Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Navigate to the "Bot" tab and create a bot
4. Copy the **Bot Token** to your `.env` file
5. Enable all **Privileged Gateway Intents** (Presence, Server Members, Message Content)
6. Copy the **Client ID** and **Client Secret** from the "OAuth2" tab
7. Add a redirect URL: `http://localhost:3000/auth/callback`

### Invite the Bot

Use this URL format with your Client ID:
```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot
```

### Run the Bot

```bash
# Production
npm start

# Development (with auto-restart)
npm run dev
```

---

## 📁 Project Structure

```
SecurityBot/
├── src/
│   ├── index.js                 # Main entry point
│   ├── config/index.js          # Configuration
│   ├── database/index.js        # SQLite + JSON file DB
│   ├── cache/index.js           # In-memory cache layer
│   ├── utils/
│   │   ├── logger.js            # Structured logger
│   │   └── embed.js             # Embed builder utility
│   ├── bot/
│   │   ├── commands/            # Prefix commands (18 commands)
│   │   ├── events/              # Discord.js event handlers (71 events)
│   │   ├── handlers/
│   │   │   ├── CommandHandler.js
│   │   │   └── EventHandler.js
│   │   ├── security/
│   │   │   ├── SecurityEngine.js    # AntiNuke engine
│   │   │   └── QuarantineManager.js # Quarantine system
│   │   ├── automod/
│   │   │   ├── AutomodEngine.js     # AutoMod with 23+ filters
│   │   │   ├── AiAutoModManager.js  # Per-guild AI AutoMod config
│   │   │   ├── AiModerationService.js # HuggingFace Qwen2-VL VLM client
│   │   │   └── AiMessageScanner.js  # AI scanning entry point
│   │   ├── heat/
│   │   │   └── HeatEngine.js        # Heat tracking & thresholds
│   │   ├── welcome/
│   │   │   └── WelcomeManager.js    # Welcome messages & auto-role
│   │   └── logs/
│   │       └── LogDispatcher.js     # 24-channel log routing
│   └── dashboard/
│       ├── Dashboard.js             # Express server + OAuth2
│       ├── routes/pages.js          # Page routes
│       ├── api/index.js             # REST API endpoints
│       ├── middleware/auth.js        # Authentication middleware
│       ├── public/css/main.js       # Dashboard CSS
│       ├── public/js/dashboard.js   # Dashboard JavaScript
│       └── views/                   # EJS templates
├── database/
│   └── guilds/                  # Per-guild JSON config files
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 🔧 Configuration

### Environment Variables (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `BOT_TOKEN` | Discord bot token | Required |
| `BOT_ID` | Discord bot client ID | Required |
| `BOT_SECRET` | Discord bot client secret | Required |
| `DASHBOARD_URL` | Dashboard base URL | http://localhost:3000 |
| `DASHBOARD_PORT` | Dashboard port | 3000 |
| `DASHBOARD_SECRET` | Session secret | Change this! |
| `DEFAULT_PREFIX` | Default command prefix | ! |
| `DEFAULT_LANGUAGE` | Default language | en |
| `DEFAULT_TIMEZONE` | Default timezone | UTC |
| `DB_PATH` | SQLite database path | ./database/securitybot.db |

### In-Server Commands

```
!setup                    # Initial server setup
!config                   # View current configuration
!security list            # View all security events
!security enable <event>  # Enable a security event
!security disable <event> # Disable a security event
!security limit <event> <count> <seconds>  # Set event limits
!security punishment <event> <type>        # Set punishment
!automod list             # View all automod filters
!automod enable <filter>  # Enable a filter
!automod disable <filter> # Disable a filter
!automod heat <filter> <amount>            # Set filter heat
!whitelist list           # View whitelisted users/roles
!whitelist adduser @user  # Add user to whitelist
!whitelist addrole @role  # Add role to whitelist
!heat check @user         # Check user heat level
!heat reset @user         # Reset user heat
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/guilds` | List admin guilds |
| GET | `/api/guild/:id` | Get guild config |
| POST | `/api/security` | Update security event |
| POST | `/api/automod` | Update automod filter |
| POST | `/api/welcome` | Update welcome config |
| POST | `/api/whitelist` | Update whitelist |
| POST | `/api/settings` | Update guild settings |
| POST | `/api/logs` | Update log channels |
| POST | `/api/heat` | Update heat config |
| GET | `/api/stats` | Bot statistics |

---

## 🏗️ Architecture

### Performance Optimizations
- **RAM Cache:** Guild configs cached in memory; disk reads only on first access
- **Save-on-Change:** Database writes only when data changes
- **Heat Decay:** Background interval decays all heat records automatically
- **Audit Log Fetching:** Only triggered on security events, not on every message
- **Modular Events:** Each event type has its own handler file

### Database Design
- **Global Data (SQLite):** Warnings, mod actions, heat records, sessions, stats
- **Per-Guild Data (JSON Files):** Settings, security config, automod config, welcome, heat thresholds, whitelist, log channels

---

## 📜 License

MIT License — Use freely for personal and commercial projects.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

Built with ❤️ using Discord.js v14, Express.js, SQLite, and Passport.js
