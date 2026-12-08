import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { successEmbed, createEmbed } from '../../utils/embeds.js';
import { logEvent } from '../../utils/moderation.js';
import { logger } from '../../utils/logger.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { replyUserError, ErrorTypes } from '../../utils/errorHandler.js';

const DELAY_MS = 1500; // pause between DMs to avoid Discord rate limits

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default {
    data: new SlashCommandBuilder()
        .setName("dmall")
        .setDescription("Send a direct message to every member of this server (Admin only)")
        .addStringOption(option =>
            option.setName("message").setDescription("The message to send").setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setDMPermission(false),
    category: "moderation",

    async execute(interaction, config, client) {
        const deferSuccess = await InteractionHelper.safeDefer(interaction);
        if (!deferSuccess) return;

        const message = interaction.options.getString("message");

        try {
            if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
                return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: 'Only administrators can use this command.' });
            }
            if (message.length > 2000) {
                return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: 'Messages must be under 2000 characters.' });
            }

            const dmEmbed = createEmbed({ title: interaction.guild.name, description: message });

            const members = await interaction.guild.members.fetch();
            const targets = [...members.values()].filter(m => !m.user.bot);

            await InteractionHelper.safeEditReply(interaction, {
                embeds: [successEmbed("DM All Started", `Sending to ${targets.length} members. This takes about ${Math.ceil(targets.length * DELAY_MS / 60000)} minute(s).`)],
            });

            let sent = 0, failed = 0;
            for (const member of targets) {
                try {
                    await member.user.send({ embeds: [dmEmbed] });
                    sent++;
                } catch (err) {
                    failed++;
                    logger.debug(`dmall: failed to DM ${member.id}: ${err.message}`);
                }
                await sleep(DELAY_MS);
            }

            await logEvent({
                client: interaction.client,
                guild: interaction.guild,
                event: {
                    action: "DM All Sent",
                    target: `${sent} members`,
                    executor: `${interaction.user.tag} (${interaction.user.id})`,
                    metadata: { sent, failed, moderatorId: interaction.user.id, messageLength: message.length }
                }
            });

            return await InteractionHelper.safeEditReply(interaction, {
                embeds: [successEmbed("DM All Complete", `Delivered: ${sent}\nFailed (DMs closed): ${failed}`)],
            });
        } catch (error) {
            logger.error('DMAll command error:', error);
            return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: `Failed to DM all: ${error.message}` });
        }
    }
};
