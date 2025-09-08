import { MediaFlareEnv, ContentAPI } from './types';

export interface ScheduleJob {
  id: string;
  action: 'publish' | 'unpublish' | 'delete' | 'update';
  contentType: string;
  contentId: string;
  scheduledFor: Date;
  data?: any;
  status: 'pending' | 'running' | 'completed' | 'failed';
  createdAt: Date;
  executedAt?: Date;
  error?: string;
  retryCount: number;
  maxRetries: number;
}

export interface SchedulerConfig {
  maxRetries?: number;
  retryDelay?: number; // ms
  batchSize?: number;
  checkInterval?: number; // ms
}

export class ContentScheduler {
  private config: SchedulerConfig;
  private env: MediaFlareEnv;
  private contentAPI: ContentAPI;
  
  constructor(env: MediaFlareEnv, contentAPI: ContentAPI, config: SchedulerConfig = {}) {
    this.env = env;
    this.contentAPI = contentAPI;
    this.config = {
      maxRetries: config.maxRetries || 3,
      retryDelay: config.retryDelay || 60000, // 1 minute
      batchSize: config.batchSize || 10,
      checkInterval: config.checkInterval || 60000 // 1 minute
    };
  }
  
  // Schedule a job
  async schedule(job: Omit<ScheduleJob, 'id' | 'status' | 'createdAt' | 'retryCount' | 'maxRetries'>): Promise<string> {
    const jobId = this.generateJobId();
    const fullJob: ScheduleJob = {
      id: jobId,
      status: 'pending',
      createdAt: new Date(),
      retryCount: 0,
      maxRetries: this.config.maxRetries!,
      ...job
    };
    
    await this.saveJob(fullJob);
    return jobId;
  }
  
  // Schedule content to be published at a specific time
  async schedulePublish(contentType: string, contentId: string, publishAt: Date): Promise<string> {
    return this.schedule({
      action: 'publish',
      contentType,
      contentId,
      scheduledFor: publishAt,
      data: { status: 'published' }
    });
  }
  
  // Schedule content to be unpublished at a specific time
  async scheduleUnpublish(contentType: string, contentId: string, unpublishAt: Date): Promise<string> {
    return this.schedule({
      action: 'unpublish',
      contentType,
      contentId,
      scheduledFor: unpublishAt,
      data: { status: 'draft' }
    });
  }
  
  // Schedule content deletion
  async scheduleDelete(contentType: string, contentId: string, deleteAt: Date): Promise<string> {
    return this.schedule({
      action: 'delete',
      contentType,
      contentId,
      scheduledFor: deleteAt
    });
  }
  
  // Schedule content update
  async scheduleUpdate(contentType: string, contentId: string, updateAt: Date, data: any): Promise<string> {
    return this.schedule({
      action: 'update',
      contentType,
      contentId,
      scheduledFor: updateAt,
      data
    });
  }
  
  // Cancel a scheduled job
  async cancel(jobId: string): Promise<boolean> {
    try {
      const job = await this.getJob(jobId);
      if (!job || job.status !== 'pending') {
        return false;
      }
      
      job.status = 'completed';
      await this.saveJob(job);
      return true;
    } catch (error) {
      console.error('Error canceling job:', error);
      return false;
    }
  }
  
  // Process pending jobs
  async processPendingJobs(): Promise<void> {
    const now = new Date();
    const jobs = await this.getPendingJobs(now);
    
    console.log(`Processing ${jobs.length} pending jobs`);
    
    for (const job of jobs.slice(0, this.config.batchSize)) {
      await this.executeJob(job);
    }
  }
  
  // Execute a single job
  private async executeJob(job: ScheduleJob): Promise<void> {
    try {
      console.log(`Executing job ${job.id}: ${job.action} on ${job.contentType}/${job.contentId}`);
      
      // Mark job as running
      job.status = 'running';
      job.executedAt = new Date();
      await this.saveJob(job);
      
      // Execute the action
      switch (job.action) {
        case 'publish':
        case 'unpublish':
        case 'update':
          await this.executeUpdateJob(job);
          break;
          
        case 'delete':
          await this.executeDeleteJob(job);
          break;
          
        default:
          throw new Error(`Unknown action: ${job.action}`);
      }
      
      // Mark job as completed
      job.status = 'completed';
      console.log(`Job ${job.id} completed successfully`);
      
    } catch (error) {
      console.error(`Job ${job.id} failed:`, error);
      
      job.retryCount++;
      job.error = error instanceof Error ? error.message : String(error);
      
      if (job.retryCount >= job.maxRetries) {
        job.status = 'failed';
        console.error(`Job ${job.id} failed permanently after ${job.retryCount} retries`);
      } else {
        job.status = 'pending';
        // Schedule retry with delay
        job.scheduledFor = new Date(Date.now() + this.config.retryDelay! * job.retryCount);
        console.log(`Job ${job.id} scheduled for retry ${job.retryCount}/${job.maxRetries} at ${job.scheduledFor}`);
      }
    } finally {
      await this.saveJob(job);
    }
  }
  
  private async executeUpdateJob(job: ScheduleJob): Promise<void> {
    const api = this.contentAPI[job.contentType];
    if (!api) {
      throw new Error(`Content type ${job.contentType} not found`);
    }
    
    const content = await api.get(job.contentId);
    if (!content) {
      throw new Error(`Content ${job.contentId} not found`);
    }
    
    await api.update(job.contentId, job.data || {});
  }
  
  private async executeDeleteJob(job: ScheduleJob): Promise<void> {
    const api = this.contentAPI[job.contentType];
    if (!api) {
      throw new Error(`Content type ${job.contentType} not found`);
    }
    
    await api.delete(job.contentId);
  }
  
  // Get pending jobs that should be executed
  private async getPendingJobs(before: Date): Promise<ScheduleJob[]> {
    if (!this.env.KV) {
      return [];
    }
    
    try {
      // Get all job keys
      const list = await this.env.KV.list({ prefix: 'schedule:job:' });
      const jobs: ScheduleJob[] = [];
      
      for (const key of list.keys) {
        const jobData = await this.env.KV.get(key.name, 'json') as ScheduleJob | null;
        if (jobData && 
            jobData.status === 'pending' && 
            new Date(jobData.scheduledFor) <= before) {
          jobs.push({
            ...jobData,
            scheduledFor: new Date(jobData.scheduledFor),
            createdAt: new Date(jobData.createdAt),
            executedAt: jobData.executedAt ? new Date(jobData.executedAt) : undefined
          });
        }
      }
      
      // Sort by scheduled time
      return jobs.sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime());
    } catch (error) {
      console.error('Error getting pending jobs:', error);
      return [];
    }
  }
  
  // Get all jobs (for admin interface)
  async getAllJobs(limit: number = 100): Promise<ScheduleJob[]> {
    if (!this.env.KV) {
      return [];
    }
    
    try {
      const list = await this.env.KV.list({ prefix: 'schedule:job:', limit });
      const jobs: ScheduleJob[] = [];
      
      for (const key of list.keys) {
        const jobData = await this.env.KV.get(key.name, 'json') as ScheduleJob | null;
        if (jobData) {
          jobs.push({
            ...jobData,
            scheduledFor: new Date(jobData.scheduledFor),
            createdAt: new Date(jobData.createdAt),
            executedAt: jobData.executedAt ? new Date(jobData.executedAt) : undefined
          });
        }
      }
      
      return jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error getting all jobs:', error);
      return [];
    }
  }
  
  // Get job by ID
  private async getJob(id: string): Promise<ScheduleJob | null> {
    if (!this.env.KV) {
      return null;
    }
    
    try {
      const jobData = await this.env.KV.get(`schedule:job:${id}`, 'json') as ScheduleJob | null;
      if (!jobData) {
        return null;
      }
      
      return {
        ...jobData,
        scheduledFor: new Date(jobData.scheduledFor),
        createdAt: new Date(jobData.createdAt),
        executedAt: jobData.executedAt ? new Date(jobData.executedAt) : undefined
      };
    } catch (error) {
      console.error('Error getting job:', error);
      return null;
    }
  }
  
  // Save job to storage
  private async saveJob(job: ScheduleJob): Promise<void> {
    if (!this.env.KV) {
      return;
    }
    
    try {
      // Store for up to 30 days
      await this.env.KV.put(
        `schedule:job:${job.id}`, 
        JSON.stringify(job),
        { expirationTtl: 30 * 24 * 60 * 60 }
      );
    } catch (error) {
      console.error('Error saving job:', error);
      throw error;
    }
  }
  
  // Generate unique job ID
  private generateJobId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Helper: Schedule recurring job (simple cron-like functionality)
  async scheduleRecurring(
    pattern: 'daily' | 'weekly' | 'monthly',
    job: Omit<ScheduleJob, 'id' | 'status' | 'createdAt' | 'retryCount' | 'maxRetries' | 'scheduledFor'>
  ): Promise<string[]> {
    const jobs: string[] = [];
    const now = new Date();
    
    // Schedule next few instances based on pattern
    for (let i = 1; i <= 12; i++) { // Schedule up to 12 instances
      let nextRun: Date;
      
      switch (pattern) {
        case 'daily':
          nextRun = new Date(now.getTime() + (i * 24 * 60 * 60 * 1000));
          break;
        case 'weekly':
          nextRun = new Date(now.getTime() + (i * 7 * 24 * 60 * 60 * 1000));
          break;
        case 'monthly':
          nextRun = new Date(now);
          nextRun.setMonth(nextRun.getMonth() + i);
          break;
      }
      
      const jobId = await this.schedule({
        ...job,
        scheduledFor: nextRun
      });
      
      jobs.push(jobId);
    }
    
    return jobs;
  }
  
  // Clean up old completed/failed jobs
  async cleanup(olderThanDays: number = 7): Promise<number> {
    if (!this.env.KV) {
      return 0;
    }
    
    const cutoff = new Date(Date.now() - (olderThanDays * 24 * 60 * 60 * 1000));
    const list = await this.env.KV.list({ prefix: 'schedule:job:' });
    let cleaned = 0;
    
    for (const key of list.keys) {
      const jobData = await this.env.KV.get(key.name, 'json') as ScheduleJob | null;
      if (jobData && 
          (jobData.status === 'completed' || jobData.status === 'failed') &&
          new Date(jobData.createdAt) < cutoff) {
        await this.env.KV.delete(key.name);
        cleaned++;
      }
    }
    
    console.log(`Cleaned up ${cleaned} old jobs`);
    return cleaned;
  }
}

// Helper function to check if content should be visible based on schedule
export function isContentPublished(content: any): boolean {
  const now = new Date();
  
  // Check publish date
  if (content.published_at && new Date(content.published_at) > now) {
    return false;
  }
  
  // Check unpublish date
  if (content.unpublished_at && new Date(content.unpublished_at) <= now) {
    return false;
  }
  
  // Check status
  if (content.status && content.status !== 'published') {
    return false;
  }
  
  return true;
}

// Middleware to filter content by publication schedule
export function filterPublishedContent<T extends any[]>(content: T): T {
  return content.filter(item => isContentPublished(item)) as T;
}