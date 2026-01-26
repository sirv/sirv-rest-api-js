/**
 * Sirv REST API SDK - Browser Entry Point
 * This file is used to build the IIFE bundle for browsers
 */

import { SirvClient } from './client';
import { SirvApiError } from './types';

// For IIFE builds, explicitly assign to window
if (typeof window !== 'undefined') {
  (window as any).SirvClient = SirvClient;
  (window as any).SirvApiError = SirvApiError;
}

export { SirvClient, SirvApiError };
