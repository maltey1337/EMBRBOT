import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { logger } from '../../utils/logger.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { isBotOwner, addBotOwner } from '../../config/bot.js';

export default {
    data: new SlashCommandBuilder()
        .setName("owner")
        .setDescription("Make a user a bot owner (bot owners only)")
        .addUserOption(o => o.setName("user").setDescription("The user").setRequired(true)),
    category: "core",

    async execute(interaction) {
        const deferSuccess = await InteractionHelper.safeDefer(interaction);
        if (!deferSuccess) return;
        try {
            if (!isBotOwner(interaction.user.id)) {
                return await InteractionHelper.safeEditReply(interaction, {
                    embeds: [createEmbed({ title: 'Not allowed', description: 'Only bot owners can use this command.', color: 'error' })],
                });
            }
            const target = interaction.options.getUser("user");
            const changed = await addBotOwner(target.id);
            const description = changed ? `${target} is now a bot owner.` : `${target} is already a bot owner.`;
            return await InteractionHelper.safeEditReply(interaction, {
                embeds: [createEmbed({ title: 'Owner', description, color: changed ? 'success' : 'error' })],
            });
        } catch (error) {
            logger.error('owner command error:', error);
            return await InteractionHelper.safeEditReply(interaction, {
                embeds: [createEmbed({ title: 'Error', description: 'Something went wrong.', color: 'error' })],
            });
        }
    }
};
