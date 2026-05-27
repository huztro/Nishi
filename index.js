const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActivityType,
  PermissionsBitField,
  REST,
  Routes,
  ApplicationCommandOptionType,
} = require("discord.js");

const { Player } = require("discord-player");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const PREFIX = process.env.PREFIX || ".";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const player = new Player(client);

// ===================== SLASH COMMANDS =====================
const commands = [
  {
    name: "ping",
    description: "Check bot latency",
  },
  {
    name: "join",
    description: "Join your voice channel",
  },
  {
    name: "play",
    description: "Play a song",
    options: [
      {
        name: "query",
        type: ApplicationCommandOptionType.String,
        description: "Song name or URL",
        required: true,
      },
    ],
  },
  {
    name: "skip",
    description: "Skip current song",
  },
  {
    name: "stop",
    description: "Stop music & clear queue",
  },
  {
    name: "help",
    description: "Show bot commands",
  },
];

// ===================== REGISTER SLASH =====================
async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);
  await rest.put(Routes.applicationCommands(CLIENT_ID), {
    body: commands,
  });
  console.log("Slash commands registered");
}

// ===================== BOT READY =====================
client.on("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);

  client.user.setPresence({
    activities: [{ name: "Music 🎵 | /play", type: ActivityType.Listening }],
    status: "online",
  });

  await registerCommands();
});

// ===================== SLASH HANDLER =====================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const queue = player.nodes.create(interaction.guild);

  if (interaction.commandName === "ping") {
    return interaction.reply(`🏓 Pong! ${client.ws.ping}ms`);
  }

  if (interaction.commandName === "help") {
    const embed = new EmbedBuilder()
      .setTitle("🎵 Music Bot Help")
      .setDescription(
        "`/play`, `/skip`, `/stop`, `/join`, `/ping`, `/help`"
      );
    return interaction.reply({ embeds: [embed] });
  }

  if (interaction.commandName === "join") {
    const channel = interaction.member.voice.channel;
    if (!channel)
      return interaction.reply("❌ Join a voice channel first!");

    queue.connect(channel);
    return interaction.reply("🎧 Joined voice channel");
  }

  if (interaction.commandName === "play") {
    const channel = interaction.member.voice.channel;
    if (!channel)
      return interaction.reply("❌ Join a voice channel first!");

    const query = interaction.options.getString("query");

    await interaction.deferReply();

    const result = await player.search(query);
    if (!result.hasTracks())
      return interaction.editReply("❌ No results found");

    queue.connect(channel);
    queue.addTrack(result.tracks[0]);

    if (!queue.node.isPlaying()) {
      await queue.node.play();
    }

    return interaction.editReply(`🎶 Playing: **${result.tracks[0].title}**`);
  }

  if (interaction.commandName === "skip") {
    queue.node.skip();
    return interaction.reply("⏭️ Skipped!");
  }

  if (interaction.commandName === "stop") {
    queue.delete();
    return interaction.reply("⛔ Stopped music & cleared queue");
  }
});

// ===================== PREFIX COMMANDS =====================
client.on("messageCreate", async (message) => {
  if (!message.guild || message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  const queue = player.nodes.create(message.guild);

  if (cmd === "ping") {
    return message.reply(`🏓 Pong! ${client.ws.ping}ms`);
  }

  if (cmd === "help") {
    return message.reply(
      `🎵 Commands: ${PREFIX}play, ${PREFIX}skip, ${PREFIX}stop, ${PREFIX}join`
    );
  }

  if (cmd === "join") {
    const channel = message.member.voice.channel;
    if (!channel) return message.reply("❌ Join voice channel");

    queue.connect(channel);
    return message.reply("🎧 Joined voice channel");
  }

  if (cmd === "play") {
    const channel = message.member.voice.channel;
    if (!channel) return message.reply("❌ Join voice channel");

    const query = args.join(" ");
    if (!query) return message.reply("❌ Provide song name");

    const result = await player.search(query);
    if (!result.hasTracks()) return message.reply("❌ No results");

    queue.connect(channel);
    queue.addTrack(result.tracks[0]);

    if (!queue.node.isPlaying()) {
      await queue.node.play();
    }

    return message.reply(`🎶 Playing: ${result.tracks[0].title}`);
  }

  if (cmd === "skip") {
    queue.node.skip();
    return message.reply("⏭️ Skipped");
  }

  if (cmd === "stop") {
    queue.delete();
    return message.reply("⛔ Stopped");
  }
});

// ===================== LOGIN =====================
client.login(TOKEN);
