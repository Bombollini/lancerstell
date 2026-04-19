/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'CLIENT' | 'FREELANCER';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
  skills: string[];
  bio: string;
  walletAddress?: string;
  rating: number;
}

export type ProjectStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Project {
  id: string;
  title: string;
  description: string;
  budget: string; // in XLM or USDC
  currency: 'XLM' | 'USDC';
  duration: string;
  clientId: string;
  freelancerId?: string;
  status: ProjectStatus;
  skillsRequired: string[];
  createdAt: string;
}

export interface Application {
  id: string;
  projectId: string;
  freelancerId: string;
  proposal: string;
  bid: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
}
