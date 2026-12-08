import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { logger } from '../../utils/logger.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { isBotOwner, removeBotOwner } from '../../config/bot.js';

export default {
    data: new SlashCommandBuilder()
        .setName("unowner")
        .setDescription("Remove a user as bot owner (bot owners only)")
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
            const changed = await removeBotOwner(target.id);
            const description = changed ? `${target} is no longer a bot owner.` : `${target} was not added with /owner (owners from OWNER_IDS can only be removed by editing that variable).`;
            return await InteractionHelper.safeEditReply(interaction, {
                embeds: [createEmbed({ title: 'Unowner', description, color: changed ? 'success' : 'error' })],
            });
        } catch (error) {
            logger.error('unowner command error:', error);
            return await InteractionHelper.safeEditReply(interaction, {
                embeds: [createEmbed({ title: 'Error', description: 'Something went wrong.', color: 'error' })],
            });
        }
    }
};
