import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';

import { scanFolder, copyFileNoClobber, copyDirNoClobber } from '../services/fs.service';
import { buildNamingPlan } from '../services/naming.service';
import {
  simulateCreateMondayItem,
  simulateGeneratedBaseName,
  simulateUploadImageToMonday,
} from '../services/monday.service';
import { simulateCreateBannersSubfolder, simulateUploadToSharePoint } from '../services/graph.service';
import { verifyDryRun } from '../services/verify.service';
import { AuditService } from '../services/audit.service';
import { checkApprovalPhrase, checkApprovalMatchesPlan, hashPlan } from '../safety/approval';
import { assertDryRunOnly } from '../safety/mode';
import { assertNotSystemPath, assertPathAllowed } from '../safety/paths';
import type {
  AppMode,
  FileResult,
  RunReport,
  RunState,
  ScanResult,
  UploadPlan,
} from '../../shared/types';

interface RunRecord {
  id: string;
  mode: AppMode;
  folderPath: string;
  campaignName: string;
  baseName?: string;
  mondayItemId?: string;
  mondayItemUrl?: string;
  sharepointFolderUrl?: string;
  scan?: ScanResult;
  plan?: UploadPlan;
  approvedPlanHash?: string;
  report?: RunReport;
  state: RunState;
}

/**
 * Drives one run through the workflow described in docs/ARCHITECTURE.md.
 * In Phase 0/1 every run is forced to mode DRY_RUN — execute() never calls
 * a real network API, it only calls the simulate* service functions and
 * writes duplicated/renamed copies under working_copies/<runId>/.
 */
export class RunOrchestrator {
  private runs = new Map<string, RunRecord>();

  constructor(
    private readonly db: Database.Database,
    private readonly audit: AuditService,
    private readonly projectRoot: string,
  ) {}

  private workingCopiesDirFor(runId: string): string {
    return path.join(this.projectRoot, 'working_copies', runId);
  }

  private persist(run: RunRecord): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO runs (id, mode, folder_path, campaign_name, base_name, monday_item_id, monday_item_url, sharepoint_folder_url, state, plan_hash, created_at, updated_at)
         VALUES (@id, @mode, @folderPath, @campaignName, @baseName, @mondayItemId, @mondayItemUrl, @sharepointFolderUrl, @state, @planHash, @createdAt, @updatedAt)
         ON CONFLICT(id) DO UPDATE SET
           base_name = @baseName,
           monday_item_id = @mondayItemId,
           monday_item_url = @mondayItemUrl,
           sharepoint_folder_url = @sharepointFolderUrl,
           state = @state,
           plan_hash = @planHash,
           updated_at = @updatedAt`,
      )
      .run({
        id: run.id,
        mode: run.mode,
        folderPath: run.folderPath,
        campaignName: run.campaignName,
        baseName: run.baseName ?? null,
        mondayItemId: run.mondayItemId ?? null,
        mondayItemUrl: run.mondayItemUrl ?? null,
        sharepointFolderUrl: run.sharepointFolderUrl ?? null,
        state: run.state,
        planHash: run.plan ? hashPlan(run.plan) : null,
        createdAt: now,
        updatedAt: now,
      });
  }

  private getOrThrow(runId: string): RunRecord {
    const run = this.runs.get(runId);
    if (!run) throw new Error(`Unknown runId: ${runId}`);
    return run;
  }

  createRun(folderPath: string, campaignName: string): RunRecord {
    assertNotSystemPath(folderPath);
    assertPathAllowed(folderPath, [folderPath]);

    const id = randomUUID();
    const run: RunRecord = {
      id,
      mode: 'DRY_RUN',
      folderPath,
      campaignName,
      state: 'ENTER_CAMPAIGN',
    };
    this.runs.set(id, run);
    this.persist(run);
    this.audit.log({
      runId: id,
      type: 'createRun',
      simulated: false,
      requestSummary: `folder=${folderPath} campaign=${campaignName}`,
      resultSummary: `run ${id} created`,
    });
    return run;
  }

  createMondayItem(runId: string): RunRecord {
    const run = this.getOrThrow(runId);
    const { itemId, itemUrl } = simulateCreateMondayItem(run.campaignName, run.id);
    run.mondayItemId = itemId;
    run.mondayItemUrl = itemUrl;
    run.state = 'CREATE_MONDAY_ITEM';
    this.persist(run);
    this.audit.log({
      runId,
      type: 'createMondayItem',
      simulated: true,
      requestSummary: `campaign=${run.campaignName}`,
      resultSummary: `itemId=${itemId} url=${itemUrl}`,
    });
    return run;
  }

  readBaseName(runId: string): RunRecord {
    const run = this.getOrThrow(runId);
    run.baseName = simulateGeneratedBaseName(run.campaignName, run.id);
    run.state = 'READ_GENERATED_NAME';
    this.persist(run);
    this.audit.log({
      runId,
      type: 'readBaseName',
      simulated: true,
      requestSummary: `itemId=${run.mondayItemId}`,
      resultSummary: `baseName=${run.baseName}`,
    });
    return run;
  }

  scan(runId: string): ScanResult {
    const run = this.getOrThrow(runId);
    const result = scanFolder(run.folderPath);
    run.scan = result;
    run.state = 'SCAN_INPUT';
    this.persist(run);
    this.audit.log({
      runId,
      type: 'scan',
      simulated: false,
      requestSummary: `folder=${run.folderPath}`,
      resultSummary: `images=${result.images.length} psds=${result.psds.length} sourceFolders=${result.sourceFolders.length}`,
    });
    return result;
  }

  buildPlan(runId: string): UploadPlan {
    const run = this.getOrThrow(runId);
    if (!run.scan) throw new Error('Cannot build a plan before scanning the folder.');
    if (!run.baseName) throw new Error('Cannot build a plan before a base name has been generated.');
    if (!run.mondayItemId || !run.mondayItemUrl) {
      throw new Error('Cannot build a plan before the monday item has been created.');
    }

    const workingCopiesDir = this.workingCopiesDirFor(run.id);
    const files = buildNamingPlan({
      baseName: run.baseName,
      scan: run.scan,
      workingCopiesDir,
    });

    const plan: UploadPlan = {
      runId: run.id,
      baseName: run.baseName,
      campaignName: run.campaignName,
      mondayItemId: run.mondayItemId,
      mondayItemUrl: run.mondayItemUrl,
      files,
      createdAt: new Date().toISOString(),
    };

    run.plan = plan;
    run.state = 'BUILD_PLAN';
    this.persist(run);
    this.audit.log({
      runId,
      type: 'buildPlan',
      simulated: false,
      requestSummary: `baseName=${run.baseName}`,
      resultSummary: `files=${files.length} planHash=${hashPlan(plan)}`,
    });
    return plan;
  }

  approve(runId: string, phrase: string, planHash: string): void {
    const run = this.getOrThrow(runId);
    if (!run.plan) throw new Error('No plan to approve.');

    checkApprovalPhrase(phrase);
    checkApprovalMatchesPlan(planHash, run.plan);

    run.approvedPlanHash = planHash;
    run.state = 'AWAIT_APPROVAL';
    this.persist(run);

    this.db
      .prepare(
        `INSERT INTO approvals (run_id, phrase, plan_hash, created_at) VALUES (?, ?, ?, ?)`,
      )
      .run(run.id, phrase, planHash, new Date().toISOString());

    this.audit.log({
      runId,
      type: 'approve',
      simulated: false,
      requestSummary: `planHash=${planHash}`,
      resultSummary: 'approved',
    });
  }

  /**
   * Executes the (dry-run) plan: duplicates + renames files into
   * working_copies/<runId>/, then records simulated upload results. Throws
   * via assertDryRunOnly() if anyone ever calls this with mode='LIVE' —
   * there is no real upload code path in this build.
   */
  async execute(runId: string): Promise<RunReport> {
    const run = this.getOrThrow(runId);
    assertDryRunOnly(run.mode);

    if (!run.plan) throw new Error('No plan to execute.');
    if (!run.approvedPlanHash || run.approvedPlanHash !== hashPlan(run.plan)) {
      throw new Error('Plan has not been approved (or approval is stale). Re-approve before executing.');
    }

    run.state = 'EXECUTING';
    this.persist(run);

    const workingCopiesDir = this.workingCopiesDirFor(run.id);
    const allowedRoots = [run.folderPath, workingCopiesDir];

    const sharepointFolder = simulateCreateBannersSubfolder(run.plan.baseName);
    run.sharepointFolderUrl = sharepointFolder.folderUrl;

    const fileResults: FileResult[] = [];
    const errors: string[] = [];

    for (const file of run.plan.files) {
      try {
        if (file.kind === 'source') {
          await copyDirNoClobber(file.originalPath, file.copyPath, allowedRoots);
        } else {
          await copyFileNoClobber(file.originalPath, file.copyPath, allowedRoots);
        }

        const remoteUrl =
          file.destination === 'monday'
            ? simulateUploadImageToMonday(run.mondayItemId!, file.newName).remoteUrl
            : simulateUploadToSharePoint(sharepointFolder.folderUrl, file.newName).remoteUrl;

        fileResults.push({
          originalName: file.originalName,
          newName: file.newName,
          destination: file.destination,
          simulated: true,
          remoteUrl,
          status: 'simulated-success',
        });

        this.audit.log({
          runId,
          type: 'fileExecuted',
          simulated: true,
          requestSummary: `${file.originalName} -> ${file.newName} (${file.destination})`,
          resultSummary: remoteUrl,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${file.originalName}: ${message}`);
        fileResults.push({
          originalName: file.originalName,
          newName: file.newName,
          destination: file.destination,
          simulated: true,
          remoteUrl: '',
          status: 'simulated-failure',
        });
        this.audit.log({
          runId,
          type: 'fileExecuted',
          simulated: true,
          requestSummary: `${file.originalName} -> ${file.newName}`,
          resultSummary: 'failed',
          error: message,
        });
      }
    }

    const verification = verifyDryRun();
    const success = errors.length === 0 && verification.verified;

    const report: RunReport = {
      runId: run.id,
      mode: run.mode,
      campaignName: run.campaignName,
      baseName: run.plan.baseName,
      mondayItemUrl: run.mondayItemUrl!,
      sharepointFolderUrl: sharepointFolder.folderUrl,
      files: fileResults,
      success,
      errors,
      generatedAt: new Date().toISOString(),
    };

    run.report = report;
    run.state = success ? 'DONE' : 'FAILED';
    this.persist(run);

    this.audit.log({
      runId,
      type: 'execute',
      simulated: true,
      requestSummary: `files=${run.plan.files.length}`,
      resultSummary: success ? 'success' : `failed: ${errors.join('; ')}`,
    });

    return report;
  }

  getReport(runId: string): RunReport {
    const run = this.getOrThrow(runId);
    if (!run.report) throw new Error('Run has not been executed yet.');
    return run.report;
  }

  getState(runId: string): RunState {
    return this.getOrThrow(runId).state;
  }
}
