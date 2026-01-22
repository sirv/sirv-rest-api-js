/**
 * Sirv REST API SDK
 *
 * Official SDK for the Sirv REST API
 * Works with JavaScript, Node.js, and TypeScript
 *
 * @example
 * ```typescript
 * import { SirvClient } from 'sirv-rest-api-js';
 *
 * const client = new SirvClient({
 *   clientId: 'your-client-id',
 *   clientSecret: 'your-client-secret'
 * });
 *
 * await client.connect();
 * const account = await client.getAccountInfo();
 * console.log('CDN URL:', account.cdnURL);
 * ```
 *
 * @packageDocumentation
 */

export { SirvClient, SirvClient as default } from './client';

// Configuration types
export type {
  SirvClientConfig,
  TokenResponse,
} from './types';

// Account types
export type {
  AccountInfo,
  AccountUpdateOptions,
  AccountLimits,
  RateLimitInfo,
  StorageInfo,
  AccountUser,
  BillingPlan,
  AccountEvent,
  EventSearchParams,
  FetchingOptions,
  MinifyOptions,
} from './types';

// User types
export type {
  UserInfo,
} from './types';

// File types
export type {
  FileInfo,
  FileMeta,
  ProductMeta,
  FolderContents,
  FolderOptions,
  SortOptions,
  SearchFilters,
  SearchParams,
  SearchResult,
  UploadOptions,
  FetchUrlParams,
  CopyParams,
  RenameParams,
  BatchDeleteResult,
  BatchZipParams,
  BatchZipResult,
  JwtParams,
  JwtResponse,
} from './types';

// Spin types
export type {
  SpinConvertParams,
  Video2SpinParams,
  ExportSpinParams,
  PointOfInterest,
} from './types';

// Statistics types
export type {
  StatsParams,
  HttpStats,
  SpinViewStats,
  StorageStats,
} from './types';

// Error types
export type {
  ApiError,
} from './types';

export {
  SirvApiError,
} from './types';
