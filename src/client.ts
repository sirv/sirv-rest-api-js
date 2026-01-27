/**
 * Sirv REST API SDK - Main Client
 * Works with JavaScript, Node.js, and TypeScript
 * @packageDocumentation
 */

import {
  SirvClientConfig,
  TokenResponse,
  AccountInfo,
  AccountUpdateOptions,
  AccountLimits,
  StorageInfo,
  AccountUser,
  BillingPlan,
  AccountEvent,
  EventSearchParams,
  UserInfo,
  FileInfo,
  FileMeta,
  ProductMeta,
  FolderContents,
  FolderOptions,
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
  SpinConvertParams,
  Video2SpinParams,
  ExportSpinParams,
  PointOfInterest,
  StatsParams,
  HttpStats,
  SpinViewStats,
  StorageStats,
  SirvApiError,
} from './types';

const DEFAULT_BASE_URL = 'https://api.sirv.com';
const DEFAULT_TOKEN_REFRESH_BUFFER = 60;
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_MAX_RETRIES = 3;

// Detect environment
const isNode = typeof process !== 'undefined' && process.versions != null && process.versions.node != null;

/**
 * Internal configuration with all required fields
 */
interface InternalConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  autoRefreshToken: boolean;
  tokenRefreshBuffer: number;
  timeout: number;
  maxRetries: number;
}

/**
 * Sirv REST API Client
 *
 * Works with JavaScript (browser), Node.js, and TypeScript
 *
 * @example
 * ```typescript
 * const client = new SirvClient({
 *   clientId: 'your-client-id',
 *   clientSecret: 'your-client-secret'
 * });
 *
 * await client.connect();
 * const account = await client.getAccountInfo();
 * console.log('CDN URL:', account.cdnURL);
 * ```
 */
export class SirvClient {
  private readonly config: InternalConfig;
  private token: string | null = null;
  private tokenExpiry: number = 0;

  // Node.js specific imports (loaded dynamically)
  private axios: any = null;
  private FormDataNode: any = null;
  private fs: any = null;
  private path: any = null;

  /**
   * Create a new Sirv API client
   * @param config - Client configuration
   * @throws Error if clientId or clientSecret is missing
   */
  constructor(config: SirvClientConfig) {
    if (!config.clientId || !config.clientSecret) {
      throw new Error('clientId and clientSecret are required');
    }

    this.config = {
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
      autoRefreshToken: config.autoRefreshToken ?? true,
      tokenRefreshBuffer: config.tokenRefreshBuffer ?? DEFAULT_TOKEN_REFRESH_BUFFER,
      timeout: config.timeout ?? DEFAULT_TIMEOUT,
      maxRetries: config.maxRetries ?? DEFAULT_MAX_RETRIES,
    };

    // Load Node.js modules if in Node environment
    if (isNode) {
      this.loadNodeModules();
    }
  }

  /**
   * Dynamically load Node.js modules
   */
  private loadNodeModules(): void {
    try {
      this.axios = require('axios');
      this.FormDataNode = require('form-data');
      this.fs = require('fs');
      this.path = require('path');
    } catch (e) {
      // Modules not available (browser environment)
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Check if token is expired or about to expire
   */
  private isTokenExpired(): boolean {
    const buffer = this.config.autoRefreshToken ? this.config.tokenRefreshBuffer * 1000 : 0;
    return Date.now() >= (this.tokenExpiry - buffer);
  }

  /**
   * Get valid token, refreshing if necessary
   */
  private async getToken(): Promise<string> {
    if (!this.token || this.isTokenExpired()) {
      await this.connect();
    }
    return this.token!;
  }

  /**
   * Delay helper for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Make an API request (browser)
   */
  private async fetchRequest<T>(
    method: string,
    endpoint: string,
    data?: unknown,
    headers?: Record<string, string>
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    if (data && method !== 'GET') {
      fetchOptions.body = JSON.stringify(data);
    }

    let finalUrl = url;
    if (data && method === 'GET') {
      const params = new URLSearchParams(data as Record<string, string>);
      finalUrl = `${url}?${params}`;
    }

    const response = await fetch(finalUrl, fetchOptions);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new SirvApiError(
        error.message || `HTTP ${response.status}`,
        response.status,
        error.error
      );
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return response.json();
    }

    return response.text() as unknown as T;
  }

  /**
   * Make an API request (Node.js)
   */
  private async axiosRequest<T>(
    method: string,
    endpoint: string,
    data?: unknown,
    config?: any
  ): Promise<T> {
    const requestConfig: any = {
      ...config,
      method,
      url: endpoint,
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        ...config?.headers,
      },
    };

    if (data !== undefined) {
      if (method.toUpperCase() === 'GET') {
        requestConfig.params = data;
      } else {
        requestConfig.data = data;
      }
    }

    try {
      const response = await this.axios.request(requestConfig);
      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new SirvApiError(
          error.response.data?.message || error.message,
          error.response.status,
          error.response.data?.error
        );
      }
      throw error;
    }
  }

  /**
   * Make an authenticated API request with retry logic
   */
  private async request<T>(
    method: string,
    endpoint: string,
    data?: unknown,
    config?: any,
    retries: number = 0
  ): Promise<T> {
    try {
      const token = await this.getToken();
      const headers = {
        ...config?.headers,
        Authorization: `Bearer ${token}`,
      };

      if (isNode && this.axios) {
        return await this.axiosRequest<T>(method, endpoint, data, { ...config, headers });
      } else {
        return await this.fetchRequest<T>(method, endpoint, data, headers);
      }
    } catch (error: any) {
      // Retry on 5xx errors
      if (retries < this.config.maxRetries && error.statusCode >= 500) {
        await this.delay(Math.pow(2, retries) * 1000);
        return this.request<T>(method, endpoint, data, config, retries + 1);
      }
      throw error;
    }
  }

  // ============================================================================
  // Authentication
  // ============================================================================

  /**
   * Authenticate and obtain a bearer token
   * @param expiresIn - Optional token expiry time in seconds (5-604800). Default is 1200 (20 minutes).
   * @returns Token response with token, expiration, and scopes
   */
  async connect(expiresIn?: number): Promise<TokenResponse> {
    const body: Record<string, unknown> = {
      clientId: this.config.clientId,
      clientSecret: this.config.clientSecret,
    };

    if (expiresIn !== undefined) {
      if (expiresIn < 5 || expiresIn > 604800) {
        throw new SirvApiError('expiresIn must be between 5 and 604800 seconds', 400);
      }
      body.expiresIn = expiresIn;
    }

    let data: TokenResponse;

    if (isNode && this.axios) {
      const response = await this.axios.post(`${this.config.baseUrl}/v2/token`, body, {
        headers: { 'Content-Type': 'application/json' }
      });
      data = response.data;
    } else {
      const response = await fetch(`${this.config.baseUrl}/v2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new SirvApiError('Authentication failed', response.status);
      }

      data = await response.json();
    }

    this.token = data.token;
    this.tokenExpiry = Date.now() + (data.expiresIn * 1000);
    return data;
  }

  /**
   * Check if client is connected with a valid token
   */
  isConnected(): boolean {
    return this.token !== null && !this.isTokenExpired();
  }

  /**
   * Get the current token (useful for external integrations)
   */
  getAccessToken(): string | null {
    return this.token;
  }

  // ============================================================================
  // Account API
  // ============================================================================

  /**
   * Get account information
   */
  async getAccountInfo(): Promise<AccountInfo> {
    return this.request<AccountInfo>('GET', '/v2/account');
  }

  /**
   * Update account settings
   */
  async updateAccount(options: AccountUpdateOptions): Promise<void> {
    await this.request<void>('POST', '/v2/account', options);
  }

  /**
   * Get API rate limits
   */
  async getAccountLimits(): Promise<AccountLimits> {
    return this.request<AccountLimits>('GET', '/v2/account/limits');
  }

  /**
   * Get storage usage information
   */
  async getStorageInfo(): Promise<StorageInfo> {
    return this.request<StorageInfo>('GET', '/v2/account/storage');
  }

  /**
   * Get all account users
   */
  async getAccountUsers(): Promise<AccountUser[]> {
    return this.request<AccountUser[]>('GET', '/v2/account/users');
  }

  /**
   * Get billing plan details
   */
  async getBillingPlan(): Promise<BillingPlan> {
    return this.request<BillingPlan>('GET', '/v2/billing/plan');
  }

  /**
   * Search account events
   */
  async searchEvents(params: EventSearchParams): Promise<AccountEvent[]> {
    return this.request<AccountEvent[]>('POST', '/v2/account/events/search', params);
  }

  /**
   * Mark events as seen
   */
  async markEventsSeen(eventIds: string[]): Promise<void> {
    await this.request<void>('POST', '/v2/account/events/seen', eventIds);
  }

  // ============================================================================
  // User API
  // ============================================================================

  /**
   * Get user information
   * @param userId - User ID (optional, defaults to current user)
   */
  async getUserInfo(userId?: string): Promise<UserInfo> {
    const params = userId ? { userId } : undefined;
    return this.request<UserInfo>('GET', '/v2/user', params);
  }

  // ============================================================================
  // Files API - Reading
  // ============================================================================

  /**
   * Get file information
   */
  async getFileInfo(filename: string): Promise<FileInfo> {
    return this.request<FileInfo>('GET', '/v2/files/stat', { filename });
  }

  /**
   * Read folder contents
   */
  async readFolderContents(dirname: string, continuation?: string): Promise<FolderContents> {
    const params: Record<string, string> = { dirname };
    if (continuation) {
      params.continuation = continuation;
    }
    return this.request<FolderContents>('GET', '/v2/files/readdir', params);
  }

  /**
   * Iterate through all items in a folder (handles pagination automatically)
   * Node.js/TypeScript only
   */
  async *iterateFolderContents(dirname: string): AsyncGenerator<FileInfo, void, unknown> {
    let continuation: string | undefined;
    do {
      const result = await this.readFolderContents(dirname, continuation);
      for (const item of result.contents) {
        yield item;
      }
      continuation = result.continuation;
    } while (continuation);
  }

  /**
   * Get folder options
   */
  async getFolderOptions(dirname: string): Promise<FolderOptions> {
    return this.request<FolderOptions>('GET', '/v2/files/options', { dirname });
  }

  /**
   * Set folder options
   */
  async setFolderOptions(dirname: string, options: FolderOptions): Promise<void> {
    await this.request<void>('POST', '/v2/files/options', { dirname, ...options });
  }

  /**
   * Search files
   */
  async searchFiles(params: SearchParams): Promise<SearchResult> {
    const raw = await this.request<any>('POST', '/v2/files/search', params);
    return this.transformSearchResult(raw);
  }

  /**
   * Continue paginated search
   */
  async scrollSearch(scrollId: string): Promise<SearchResult> {
    const raw = await this.request<any>('POST', '/v2/files/search/scroll', { scrollId });
    return this.transformSearchResult(raw);
  }

  /**
   * Transform Elasticsearch-style search response to our format
   */
  private transformSearchResult(raw: any): SearchResult {
    const hits: FileInfo[] = (raw.hits || []).map((hit: any) => {
      const source = hit._source || hit;
      return {
        filename: source.filename,
        dirname: source.dirname,
        basename: source.basename,
        isDirectory: source.isDirectory,
        size: source.size,
        ctime: source.ctime,
        mtime: source.mtime,
        contentType: source.contentType,
        meta: source.meta,
      };
    });
    return {
      hits,
      total: typeof raw.total === 'object' ? raw.total.value : raw.total,
      scrollId: raw.scrollId,
    };
  }

  /**
   * Iterate through all search results (handles pagination automatically)
   * Node.js/TypeScript only
   */
  async *iterateSearchResults(params: SearchParams): AsyncGenerator<FileInfo, void, unknown> {
    let result = await this.searchFiles(params);
    for (const hit of result.hits) {
      yield hit;
    }

    while (result.scrollId && result.hits.length > 0) {
      result = await this.scrollSearch(result.scrollId);
      for (const hit of result.hits) {
        yield hit;
      }
    }
  }

  /**
   * Download a file as Buffer (Node.js) or ArrayBuffer (Browser)
   */
  async downloadFile(filename: string): Promise<Buffer | ArrayBuffer> {
    const token = await this.getToken();

    if (isNode && this.axios) {
      const response = await this.axios.get(`${this.config.baseUrl}/v2/files/download`, {
        params: { filename },
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer',
      });
      return Buffer.from(response.data);
    } else {
      const params = new URLSearchParams({ filename });
      const response = await fetch(`${this.config.baseUrl}/v2/files/download?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new SirvApiError('Download failed', response.status);
      }
      return response.arrayBuffer();
    }
  }

  /**
   * Download a file to local path (Node.js only)
   */
  async downloadFileTo(filename: string, localPath: string): Promise<void> {
    if (!isNode || !this.fs) {
      throw new Error('downloadFileTo is only available in Node.js');
    }
    const buffer = await this.downloadFile(filename) as Buffer;
    this.fs.writeFileSync(localPath, buffer);
  }

  // ============================================================================
  // Files API - Writing
  // ============================================================================

  /**
   * Upload a file
   * - Browser: Pass File or Blob
   * - Node.js: Pass Buffer, file path (string), or Readable stream
   */
  async uploadFile(
    targetPath: string,
    content: Buffer | File | Blob | string | NodeJS.ReadableStream,
    options?: UploadOptions
  ): Promise<void> {
    const token = await this.getToken();

    if (isNode && this.axios && this.FormDataNode) {
      // Node.js upload
      const form = new this.FormDataNode();

      if (typeof content === 'string') {
        // File path
        const fileStream = this.fs.createReadStream(content);
        const filename = options?.filename || this.path.basename(content);
        form.append('file', fileStream, { filename });
      } else if (Buffer.isBuffer(content)) {
        const filename = options?.filename || this.path.basename(targetPath);
        form.append('file', content, { filename });
      } else {
        // Stream
        const filename = options?.filename || this.path.basename(targetPath);
        form.append('file', content, { filename });
      }

      await this.axios.post(
        `${this.config.baseUrl}/v2/files/upload?filename=${encodeURIComponent(targetPath)}`,
        form,
        {
          headers: {
            ...form.getHeaders(),
            Authorization: `Bearer ${token}`,
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        }
      );
    } else {
      // Browser upload
      const formData = new FormData();
      formData.append('file', content as File | Blob);

      const response = await fetch(
        `${this.config.baseUrl}/v2/files/upload?filename=${encodeURIComponent(targetPath)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        throw new SirvApiError('Upload failed', response.status);
      }
    }
  }

  /**
   * Create a new folder
   */
  async createFolder(dirname: string): Promise<void> {
    await this.request<void>('POST', '/v2/files/mkdir', { dirname });
  }

  /**
   * Delete a file or empty folder
   */
  async deleteFile(filename: string): Promise<void> {
    await this.request<void>('POST', '/v2/files/delete', { filename });
  }

  /**
   * Delete multiple files/folders
   */
  async batchDelete(filenames: string[]): Promise<BatchDeleteResult> {
    return this.request<BatchDeleteResult>('POST', '/v2/files/delete', filenames);
  }

  /**
   * Get batch delete job status
   */
  async getBatchDeleteStatus(jobId: string): Promise<BatchDeleteResult> {
    return this.request<BatchDeleteResult>('GET', `/v2/files/delete/${jobId}`);
  }

  /**
   * Copy a file
   */
  async copyFile(params: CopyParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/copy', params);
  }

  /**
   * Rename or move a file/folder
   */
  async renameFile(params: RenameParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/rename', params);
  }

  /**
   * Fetch file from external URL
   */
  async fetchUrl(params: FetchUrlParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/fetch', params);
  }

  /**
   * Create ZIP archive from multiple files
   */
  async batchZip(params: BatchZipParams): Promise<BatchZipResult> {
    return this.request<BatchZipResult>('POST', '/v2/files/zip', params);
  }

  /**
   * Get ZIP job status
   */
  async getZipStatus(jobId: string): Promise<BatchZipResult> {
    return this.request<BatchZipResult>('GET', `/v2/files/zip/${jobId}`);
  }

  // ============================================================================
  // Metadata API
  // ============================================================================

  /**
   * Get all file metadata
   */
  async getFileMeta(filename: string): Promise<FileMeta> {
    return this.request<FileMeta>('GET', '/v2/files/meta', { filename });
  }

  /**
   * Set file metadata
   */
  async setFileMeta(filename: string, meta: FileMeta): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta', { filename, ...meta });
  }

  /**
   * Get file title
   */
  async getFileTitle(filename: string): Promise<{ title: string }> {
    return this.request<{ title: string }>('GET', '/v2/files/meta/title', { filename });
  }

  /**
   * Set file title
   */
  async setFileTitle(filename: string, title: string): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta/title', { filename, title });
  }

  /**
   * Get file description
   */
  async getFileDescription(filename: string): Promise<{ description: string }> {
    return this.request<{ description: string }>('GET', '/v2/files/meta/description', { filename });
  }

  /**
   * Set file description
   */
  async setFileDescription(filename: string, description: string): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta/description', { filename, description });
  }

  /**
   * Get file tags
   */
  async getFileTags(filename: string): Promise<{ tags: string[] }> {
    return this.request<{ tags: string[] }>('GET', '/v2/files/meta/tags', { filename });
  }

  /**
   * Add tags to file
   */
  async addFileTags(filename: string, tags: string[]): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta/tags', { filename, tags });
  }

  /**
   * Remove tags from file
   */
  async removeFileTags(filename: string, tags: string[]): Promise<void> {
    await this.request<void>('DELETE', '/v2/files/meta/tags', { filename, tags });
  }

  /**
   * Get product metadata
   */
  async getProductMeta(filename: string): Promise<ProductMeta> {
    return this.request<ProductMeta>('GET', '/v2/files/meta/product', { filename });
  }

  /**
   * Set product metadata
   */
  async setProductMeta(filename: string, meta: ProductMeta): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta/product', { filename, ...meta });
  }

  /**
   * Get approval flag
   */
  async getApprovalFlag(filename: string): Promise<{ approved: boolean }> {
    return this.request<{ approved: boolean }>('GET', '/v2/files/meta/approval', { filename });
  }

  /**
   * Set approval flag
   */
  async setApprovalFlag(filename: string, approved: boolean): Promise<void> {
    await this.request<void>('POST', '/v2/files/meta/approval', { filename, approved });
  }

  // ============================================================================
  // JWT API
  // ============================================================================

  /**
   * Generate JWT protected URL
   */
  async generateJwt(params: JwtParams): Promise<JwtResponse> {
    return this.request<JwtResponse>('POST', '/v2/files/jwt', params);
  }

  // ============================================================================
  // Spins/360 API
  // ============================================================================

  /**
   * Convert spin to video
   */
  async spin2Video(params: SpinConvertParams): Promise<{ filename: string }> {
    return this.request<{ filename: string }>('POST', '/v2/files/spin2video', params);
  }

  /**
   * Convert video to spin
   */
  async video2Spin(params: Video2SpinParams): Promise<{ filename: string }> {
    return this.request<{ filename: string }>('POST', '/v2/files/video2spin', params);
  }

  /**
   * Export spin to Amazon
   */
  async exportSpinToAmazon(params: ExportSpinParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/spin/export/amazon', params);
  }

  /**
   * Export spin to Walmart
   */
  async exportSpinToWalmart(params: ExportSpinParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/spin/export/walmart', params);
  }

  /**
   * Export spin to Home Depot
   */
  async exportSpinToHomeDepot(params: ExportSpinParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/spin/export/homedepot', params);
  }

  /**
   * Export spin to Lowe's
   */
  async exportSpinToLowes(params: ExportSpinParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/spin/export/lowes', params);
  }

  /**
   * Export spin to Grainger
   */
  async exportSpinToGrainger(params: ExportSpinParams): Promise<void> {
    await this.request<void>('POST', '/v2/files/spin/export/grainger', params);
  }

  // ============================================================================
  // Points of Interest API
  // ============================================================================

  /**
   * Get points of interest for a file
   */
  async getPointsOfInterest(filename: string): Promise<PointOfInterest[]> {
    return this.request<PointOfInterest[]>('GET', '/v2/files/poi', { filename });
  }

  /**
   * Set point of interest
   */
  async setPointOfInterest(filename: string, poi: PointOfInterest): Promise<void> {
    await this.request<void>('POST', '/v2/files/poi', { filename, ...poi });
  }

  /**
   * Delete point of interest
   */
  async deletePointOfInterest(filename: string, name: string): Promise<void> {
    await this.request<void>('DELETE', '/v2/files/poi', { filename, name });
  }

  // ============================================================================
  // Statistics API
  // ============================================================================

  /**
   * Get HTTP transfer statistics
   */
  async getHttpStats(params: StatsParams): Promise<HttpStats[]> {
    return this.request<HttpStats[]>('GET', '/v2/stats/http', params);
  }

  /**
   * Get spin views statistics (max 5-day range)
   */
  async getSpinViewsStats(params: StatsParams): Promise<SpinViewStats[]> {
    return this.request<SpinViewStats[]>('GET', '/v2/stats/spins/views', params);
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(params: StatsParams): Promise<StorageStats[]> {
    return this.request<StorageStats[]>('GET', '/v2/stats/storage', params);
  }
}

export default SirvClient;
