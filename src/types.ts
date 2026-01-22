/**
 * Sirv REST API SDK - Type Definitions
 * @packageDocumentation
 */

// ============================================================================
// Configuration Types
// ============================================================================

/**
 * Configuration options for the Sirv client
 */
export interface SirvClientConfig {
  /** Your Sirv API client ID (required) */
  clientId: string;
  /** Your Sirv API client secret (required) */
  clientSecret: string;
  /** Base URL for API (default: https://api.sirv.com) */
  baseUrl?: string;
  /** Auto-refresh token before expiry (default: true) */
  autoRefreshToken?: boolean;
  /** Seconds before token expiry to trigger refresh (default: 60) */
  tokenRefreshBuffer?: number;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Maximum number of retries for failed requests (default: 3) */
  maxRetries?: number;
}

/**
 * Response from authentication endpoint
 */
export interface TokenResponse {
  /** JWT bearer token */
  token: string;
  /** Token lifetime in seconds */
  expiresIn: number;
  /** Array of authorized permission scopes */
  scope: string[];
}

// ============================================================================
// Account Types
// ============================================================================

/**
 * Account information
 */
export interface AccountInfo {
  /** Account alias/identifier */
  alias: string;
  /** CDN URL for serving files */
  cdnURL: string;
  /** Account creation date */
  dateCreated: string;
  /** Fetching configuration */
  fetching?: FetchingOptions;
  /** Minification settings */
  minify?: MinifyOptions;
  /** Additional domain aliases */
  aliases?: string[];
  /** Maximum file size limit in bytes */
  fileSizeLimit?: number;
}

/**
 * HTTP fetching configuration
 */
export interface FetchingOptions {
  /** Whether fetching is enabled */
  enabled?: boolean;
  /** Fetching type */
  type?: 'http' | 'cloudwatch' | 'custom';
  /** HTTP fetching configuration */
  http?: {
    /** Authentication settings */
    auth?: {
      enabled: boolean;
      username?: string;
      password?: string;
    };
    /** Source URL for fetching */
    url?: string;
  };
}

/**
 * Minification settings
 */
export interface MinifyOptions {
  /** Whether minification is enabled */
  enabled?: boolean;
}

/**
 * Options for updating account settings
 */
export interface AccountUpdateOptions {
  /** Fetching configuration to update */
  fetching?: FetchingOptions;
  /** Minification settings to update */
  minify?: MinifyOptions;
  /** Domain aliases to update */
  aliases?: string[];
}

/**
 * Rate limit information for a specific endpoint type
 */
export interface RateLimitInfo {
  /** Maximum requests allowed */
  limit: number;
  /** Remaining requests in current window */
  remaining: number;
  /** Time when the rate limit resets */
  reset: string;
  /** Current request count */
  count: number;
}

/**
 * API rate limits for different endpoint types
 */
export interface AccountLimits {
  /** S3 API rate limits */
  s3?: RateLimitInfo;
  /** REST API rate limits */
  rest?: RateLimitInfo;
  /** FTP rate limits */
  ftp?: RateLimitInfo;
}

/**
 * Storage usage information
 */
export interface StorageInfo {
  /** Storage allowance in bytes */
  allowance: number;
  /** Storage currently used in bytes */
  used: number;
  /** Total number of files */
  files: number;
  /** Burstable storage in bytes */
  burstable?: number;
}

/**
 * Account user information
 */
export interface AccountUser {
  /** User ID */
  userId: string;
  /** User email address */
  email: string;
  /** User first name */
  firstName?: string;
  /** User last name */
  lastName?: string;
  /** User role (admin, user, etc.) */
  role: string;
  /** User creation date */
  dateCreated?: string;
}

/**
 * Billing plan information
 */
export interface BillingPlan {
  /** Plan name */
  name: string;
  /** Storage allowance in bytes */
  storage: number;
  /** Data transfer limit in bytes */
  dataTransferLimit?: number;
  /** Plan price */
  price?: number;
  /** Price currency */
  currency?: string;
}

/**
 * Account event log entry
 */
export interface AccountEvent {
  /** Event ID */
  id: string;
  /** Event module (files, account, etc.) */
  module: string;
  /** Event type */
  type: string;
  /** Event severity level */
  level: 'error' | 'warn' | 'info';
  /** Event message */
  message: string;
  /** Related filename (if applicable) */
  filename?: string;
  /** Event timestamp */
  timestamp: string;
  /** Whether event has been seen */
  seen?: boolean;
}

/**
 * Parameters for searching account events
 */
export interface EventSearchParams {
  /** Filter by module */
  module?: string;
  /** Filter by event type */
  type?: string;
  /** Filter by severity level */
  level?: 'error' | 'warn' | 'info';
  /** Filter by filename */
  filename?: string;
  /** Start date for search range */
  from?: string;
  /** End date for search range */
  to?: string;
}

// ============================================================================
// User Types
// ============================================================================

/**
 * User information
 */
export interface UserInfo {
  /** User ID */
  userId: string;
  /** User email address */
  email: string;
  /** User first name */
  firstName?: string;
  /** User last name */
  lastName?: string;
  /** User creation date */
  dateCreated?: string;
  /** S3 access key */
  s3Key?: string;
  /** S3 secret key */
  s3Secret?: string;
}

// ============================================================================
// Files Types
// ============================================================================

/**
 * File or folder information
 */
export interface FileInfo {
  /** Full filename/path */
  filename: string;
  /** Directory name */
  dirname?: string;
  /** Base filename without path */
  basename?: string;
  /** Whether this is a directory */
  isDirectory: boolean;
  /** File size in bytes */
  size?: number;
  /** Creation time */
  ctime?: string;
  /** Modification time */
  mtime?: string;
  /** MIME content type */
  contentType?: string;
  /** File metadata */
  meta?: FileMeta;
}

/**
 * File metadata
 */
export interface FileMeta {
  /** File title */
  title?: string;
  /** File description */
  description?: string;
  /** File tags */
  tags?: string[];
  /** Approval status */
  approved?: boolean;
  /** Additional custom metadata */
  [key: string]: unknown;
}

/**
 * Product-specific metadata
 */
export interface ProductMeta {
  /** Product ID */
  id?: string;
  /** Product name */
  name?: string;
  /** Product brand */
  brand?: string;
  /** Product category */
  category?: string;
  /** Product SKU */
  sku?: string;
  /** Additional product metadata */
  [key: string]: unknown;
}

/**
 * Folder contents response
 */
export interface FolderContents {
  /** Array of files and folders */
  contents: FileInfo[];
  /** Continuation token for pagination */
  continuation?: string;
}

/**
 * Folder options/settings
 */
export interface FolderOptions {
  /** Whether to scan for spins in this folder */
  scanSpins?: boolean;
  /** Whether to allow directory listing */
  allowListing?: boolean;
  /** Additional folder options */
  [key: string]: unknown;
}

/**
 * Sort options for search
 */
export interface SortOptions {
  /** Field to sort by */
  field: string;
  /** Sort order */
  order: 'asc' | 'desc';
}

/**
 * Search filters
 */
export interface SearchFilters {
  /** Filter by directory */
  dirname?: string;
  /** Filter by filename pattern */
  filename?: string;
  /** Filter by base filename */
  basename?: string;
  /** Filter by file extension(s) */
  extension?: string | string[];
  /** Filter by content type(s) */
  contentType?: string | string[];
  /** Minimum file size in bytes */
  minSize?: number;
  /** Maximum file size in bytes */
  maxSize?: number;
  /** Minimum modification date */
  minDate?: string;
  /** Maximum modification date */
  maxDate?: string;
  /** Additional filters */
  [key: string]: unknown;
}

/**
 * Parameters for file search
 */
export interface SearchParams {
  /** Search query string */
  query?: string;
  /** Starting offset for pagination */
  from?: number;
  /** Number of results to return */
  size?: number;
  /** Sort options */
  sort?: SortOptions;
  /** Search filters */
  filters?: SearchFilters;
}

/**
 * Search results
 */
export interface SearchResult {
  /** Array of matching files */
  hits: FileInfo[];
  /** Total number of matches */
  total: number;
  /** Scroll ID for pagination */
  scrollId?: string;
}

/**
 * Upload options
 */
export interface UploadOptions {
  /** Override filename */
  filename?: string;
  /** Content type */
  contentType?: string;
}

/**
 * Parameters for fetching file from URL
 */
export interface FetchUrlParams {
  /** Source URL to fetch from */
  url: string;
  /** Target filename on Sirv */
  filename: string;
  /** Wait for completion */
  wait?: boolean;
}

/**
 * Copy operation parameters
 */
export interface CopyParams {
  /** Source path */
  from: string;
  /** Destination path */
  to: string;
}

/**
 * Rename/move operation parameters
 */
export interface RenameParams {
  /** Current path */
  from: string;
  /** New path */
  to: string;
}

/**
 * Batch delete operation result
 */
export interface BatchDeleteResult {
  /** Job ID for tracking */
  jobId?: string;
  /** Operation status */
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  /** Results for each file */
  results?: Array<{
    filename: string;
    success: boolean;
    error?: string;
  }>;
}

/**
 * Batch ZIP operation parameters
 */
export interface BatchZipParams {
  /** Files to include in ZIP */
  filenames: string[];
  /** Output ZIP filename */
  filename: string;
}

/**
 * Batch ZIP operation result
 */
export interface BatchZipResult {
  /** Job ID for tracking */
  jobId?: string;
  /** Operation status */
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  /** Output filename */
  filename?: string;
}

/**
 * JWT generation parameters
 */
export interface JwtParams {
  /** File to generate JWT for */
  filename: string;
  /** Expiration time in seconds */
  expiresIn?: number;
  /** Additional secure parameters */
  secureParams?: Record<string, string>;
}

/**
 * JWT generation response
 */
export interface JwtResponse {
  /** Full URL with JWT */
  url: string;
  /** JWT token */
  token: string;
}

// ============================================================================
// Spin Types
// ============================================================================

/**
 * Spin to video conversion parameters
 */
export interface SpinConvertParams {
  /** Spin filename */
  filename: string;
  /** Conversion options */
  options?: {
    /** Output width */
    width?: number;
    /** Output height */
    height?: number;
    /** Number of loops */
    loops?: number;
    /** Output format */
    format?: string;
  };
}

/**
 * Video to spin conversion parameters
 */
export interface Video2SpinParams {
  /** Video filename */
  filename: string;
  /** Target spin filename */
  targetFilename?: string;
  /** Conversion options */
  options?: {
    /** Number of frames to extract */
    frames?: number;
    /** Start time in seconds */
    start?: number;
    /** Duration in seconds */
    duration?: number;
  };
}

/**
 * Spin export parameters
 */
export interface ExportSpinParams {
  /** Spin filename */
  filename: string;
  /** Amazon ASIN (for Amazon export) */
  asin?: string;
  /** Product ID (for other marketplaces) */
  productId?: string;
  /** Additional export parameters */
  [key: string]: unknown;
}

/**
 * Point of interest on a spin
 */
export interface PointOfInterest {
  /** POI name/identifier */
  name: string;
  /** X coordinate (0-1) */
  x: number;
  /** Y coordinate (0-1) */
  y: number;
  /** Frame number */
  frame?: number;
  /** Additional POI data */
  [key: string]: unknown;
}

// ============================================================================
// Statistics Types
// ============================================================================

/**
 * Date range parameters for statistics
 */
export interface StatsParams {
  /** Start date (ISO format) */
  from: string;
  /** End date (ISO format) */
  to: string;
}

/**
 * HTTP transfer statistics entry
 */
export interface HttpStats {
  /** Date */
  date: string;
  /** Data transferred in bytes */
  transfer: number;
  /** Number of requests */
  requests?: number;
}

/**
 * Spin view statistics entry
 */
export interface SpinViewStats {
  /** Date */
  date: string;
  /** Number of views */
  views: number;
  /** Number of spin interactions */
  spins?: number;
  /** Number of zoom interactions */
  zooms?: number;
  /** Number of fullscreen views */
  fullscreens?: number;
  /** User agent string */
  userAgent?: string;
  /** Country code */
  country?: string;
}

/**
 * Storage statistics entry
 */
export interface StorageStats {
  /** Date */
  date: string;
  /** Storage used in bytes */
  storage: number;
  /** Number of files */
  files?: number;
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * API error response
 */
export interface ApiError {
  /** Error code */
  error: string;
  /** Error message */
  message: string;
  /** HTTP status code */
  statusCode: number;
}

/**
 * Custom error class for Sirv API errors
 */
export class SirvApiError extends Error {
  public readonly statusCode: number;
  public readonly errorCode?: string;

  constructor(message: string, statusCode: number, errorCode?: string) {
    super(message);
    this.name = 'SirvApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}
