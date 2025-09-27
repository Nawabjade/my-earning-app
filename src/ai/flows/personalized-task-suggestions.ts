'use server';

/**
 * @fileOverview This file defines a Genkit flow for providing personalized task suggestions to users.
 *
 * The flow takes into account the user's past behavior, current BTC price, and referral data to suggest tailored and rewarding tasks.
 * It exports the `getPersonalizedTaskSuggestions` function, the `PersonalizedTaskSuggestionsInput` type, and the `PersonalizedTaskSuggestionsOutput` type.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the input schema
const PersonalizedTaskSuggestionsInputSchema = z.object({
  userId: z.string().describe('The ID of the user.'),
  userHistory: z.array(z.object({
    t: z.string(),
    type: z.string(),
    amt: z.number().optional(),
    note: z.string().optional(),
  })).describe('The user transaction history.'),
  btcPrice: z.number().describe('The current BTC price in INR.'),
  referralCode: z.string().optional().describe('The referral code of the user.'),
});
export type PersonalizedTaskSuggestionsInput = z.infer<typeof PersonalizedTaskSuggestionsInputSchema>;

// Define the output schema
const PersonalizedTaskSuggestionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe('An array of personalized task suggestions for the user.'),
});
export type PersonalizedTaskSuggestionsOutput = z.infer<typeof PersonalizedTaskSuggestionsOutputSchema>;

// Define the tool to fetch user data (simulated here)
const getSampleTasks = ai.defineTool({
  name: 'getSampleTasks',
  description: 'Returns a list of sample tasks that a user can do to earn rewards.',
  inputSchema: z.object({}),
  outputSchema: z.array(z.string()),
}, async () => {
  // In a real application, this would fetch tasks from a database or CMS
  return [
    'Complete Task for 0.20 INR.',
    'Watch Ad for 0.15 INR.',
    'Watch a short video about Bitcoin for 0.10 INR.',
    'Refer a friend and get 0.50 INR bonus.',
  ];
});

// Define the prompt
const personalizedTaskSuggestionsPrompt = ai.definePrompt({
  name: 'personalizedTaskSuggestionsPrompt',
  input: {schema: PersonalizedTaskSuggestionsInputSchema},
  output: {schema: PersonalizedTaskSuggestionsOutputSchema},
  tools: [getSampleTasks],
  prompt: `You are an AI assistant that provides personalized task suggestions to users of a rewards app.

  Consider the following information about the user:
  - User ID: {{{userId}}}
  - Transaction History: {{#if userHistory}}{{#each userHistory}}- {{{this.type}}}: {{{this.note}}} (Amount: {{{this.amt}}}){{/each}}{{else}}No history available{{/if}}
  - Current BTC Price (INR): {{{btcPrice}}}
  - Referral Code: {{#if referralCode}}{{{referralCode}}}{{else}}No referral code{{/if}}

  Based on this information, suggest tasks that would be most relevant and rewarding for the user.

  Your suggestions should:
  1. Encourage diverse app usage.
  2. Maximize potential earnings.
  3. Leverage the current BTC price to educate about cryptocurrency.
  4. Encourage use of referral code if available.

  Use the available tools to get a list of available tasks.
  Then return a JSON array of strings with task suggestions for the user.
  Tasks:
  {{ tools.getSampleTasks }}
  `,config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  },
});

// Define the flow
const personalizedTaskSuggestionsFlow = ai.defineFlow(
  {
    name: 'personalizedTaskSuggestionsFlow',
    inputSchema: PersonalizedTaskSuggestionsInputSchema,
    outputSchema: PersonalizedTaskSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await personalizedTaskSuggestionsPrompt(input);
    return output!;
  }
);

/**
 * Retrieves personalized task suggestions for a user.
 * @param input - The input containing user information and context.
 * @returns A promise that resolves with personalized task suggestions.
 */
export async function getPersonalizedTaskSuggestions(input: PersonalizedTaskSuggestionsInput): Promise<PersonalizedTaskSuggestionsOutput> {
  return personalizedTaskSuggestionsFlow(input);
}
