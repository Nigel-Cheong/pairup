'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating customized email invitations
 * with personalized greetings and suggested meet-up topics based on the trainee's profile.
 *
 * - generateCustomizedEmailInvitations - A function that generates customized email invitations.
 * - GenerateCustomizedEmailInvitationsInput - The input type for the generateCustomizedEmailInvitations function.
 * - GenerateCustomizedEmailInvitationsOutput - The return type for the generateCustomizedEmailInvitations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCustomizedEmailInvitationsInputSchema = z.object({
  traineeAName: z.string().describe('Name of trainee A'),
  traineeAEmail: z.string().email().describe('Email of trainee A'),
  traineeBName: z.string().describe('Name of trainee B'),
  traineeBEmail: z.string().email().describe('Email of trainee B'),
});

export type GenerateCustomizedEmailInvitationsInput = z.infer<
  typeof GenerateCustomizedEmailInvitationsInputSchema
>;

const GenerateCustomizedEmailInvitationsOutputSchema = z.object({
  emailContent: z.string().describe('The content of the customized email invitation.'),
});

export type GenerateCustomizedEmailInvitationsOutput = z.infer<
  typeof GenerateCustomizedEmailInvitationsOutputSchema
>;

export async function generateCustomizedEmailInvitations(
  input: GenerateCustomizedEmailInvitationsInput
): Promise<GenerateCustomizedEmailInvitationsOutput> {
  return generateCustomizedEmailInvitationsFlow(input);
}

const generateCustomizedEmailInvitationsPrompt = ai.definePrompt({
  name: 'generateCustomizedEmailInvitationsPrompt',
  input: {schema: GenerateCustomizedEmailInvitationsInputSchema},
  output: {schema: GenerateCustomizedEmailInvitationsOutputSchema},
  prompt: `You are an AI assistant tasked with generating customized email invitations for trainee pairings.

  Given the information about the two trainees, create an engaging and personalized email invitation.
  Include a personalized greeting to both trainees, and suggest potential meet-up topics based on their general profiles.

  Trainee A Name: {{{traineeAName}}}
  Trainee A Email: {{{traineeAEmail}}}
  Trainee B Name: {{{traineeBName}}}
  Trainee B Email: {{{traineeBEmail}}}

  The email should be friendly, professional, and encouraging.
  Ensure the email includes a placeholder for the date, time, and location of the meet-up.
  The email should be valid and use proper grammar.
  Output should be the email content only.
  `,
});

const generateCustomizedEmailInvitationsFlow = ai.defineFlow(
  {
    name: 'generateCustomizedEmailInvitationsFlow',
    inputSchema: GenerateCustomizedEmailInvitationsInputSchema,
    outputSchema: GenerateCustomizedEmailInvitationsOutputSchema,
  },
  async input => {
    const {output} = await generateCustomizedEmailInvitationsPrompt(input);
    return output!;
  }
);
