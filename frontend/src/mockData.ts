/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project, User } from './types';

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    name: 'Sarah Drasner',
    role: 'CLIENT',
    avatar: 'https://picsum.photos/seed/sarah/100/100',
    skills: [],
    bio: 'Founder of TechBloom. Looking for Stellar developers.',
    rating: 4.9,
    walletAddress: 'GD23...4567',
  },
  {
    id: 'u2',
    name: 'Alex Rivera',
    role: 'FREELANCER',
    avatar: 'https://picsum.photos/seed/alex/100/100',
    skills: ['React', 'TypeScript', 'Tailwind', 'Stellar SDK'],
    bio: 'Fullstack developer specializing in Stellar ecosystem integrations.',
    rating: 5.0,
    walletAddress: 'GA12...7890',
  },
];

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'p1',
    title: 'Stellar Wallet Integration',
    description: 'We need a senior developer to integrate Albedo and Freighter wallets into our existing React dashboard.',
    budget: '1500',
    currency: 'USDC',
    duration: '2 weeks',
    clientId: 'u1',
    status: 'OPEN',
    skillsRequired: ['React', 'Stellar SDK', 'TypeScript'],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'p2',
    title: 'Landing Page for Stellar DeFi',
    description: 'Looking for a designer-developer hybrid to create a high-converting landing page for our new DeFi protocol on Soroban.',
    budget: '2500',
    currency: 'XLM',
    duration: '1 month',
    clientId: 'u1',
    status: 'IN_PROGRESS',
    freelancerId: 'u2',
    skillsRequired: ['Framer Motion', 'Tailwind', 'Copywriting'],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'p3',
    title: 'Soroban Smart Contract Audit',
    description: 'Need an expert to review our rust-based smart contracts for a lending pool.',
    budget: '5000',
    currency: 'USDC',
    duration: '3 weeks',
    clientId: 'u1',
    status: 'OPEN',
    skillsRequired: ['Rust', 'Soroban', 'Security'],
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
];
