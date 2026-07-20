import type {
  CandidateContract,
  MissionResultPackage,
  ResultPackageValidationIssue,
  ResultPackageValidationResult,
} from '@/contracts/API_TYPES';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function issue(path: string, code: string, message: string): ResultPackageValidationIssue {
  return { path, code, message };
}

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateCandidate(value: unknown, index: number): ResultPackageValidationIssue[] {
  const path = `candidates[${index}]`;
  if (!isObject(value)) return [issue(path, 'TYPE', 'Candidate must be an object.')];
  const issues: ResultPackageValidationIssue[] = [];
  if (typeof value.id !== 'string' || value.id.length === 0) issues.push(issue(`${path}.id`, 'REQUIRED', 'Candidate id is required.'));
  if (!Number.isInteger(value.rank) || Number(value.rank) < 1) issues.push(issue(`${path}.rank`, 'RANGE', 'Rank must be a positive integer.'));
  if (!finiteNumber(value.probability) || value.probability < 0 || value.probability > 1) {
    issues.push(issue(`${path}.probability`, 'RANGE', 'Probability must be a finite value from 0 to 1.'));
  }
  if (!finiteNumber(value.confidence) || value.confidence < 0 || value.confidence > 1) {
    issues.push(issue(`${path}.confidence`, 'RANGE', 'Confidence must be a finite value from 0 to 1.'));
  }
  if (isObject(value.coordinate)) {
    const { latitude, longitude } = value.coordinate;
    if (!finiteNumber(latitude) || latitude < -90 || latitude > 90) issues.push(issue(`${path}.coordinate.latitude`, 'RANGE', 'Latitude must be between -90 and 90.'));
    if (!finiteNumber(longitude) || longitude < -180 || longitude > 180) issues.push(issue(`${path}.coordinate.longitude`, 'RANGE', 'Longitude must be between -180 and 180.'));
  }
  if (!isObject(value.uncertainty) || !finiteNumber(value.uncertainty.score)) {
    issues.push(issue(`${path}.uncertainty`, 'REQUIRED', 'A finite uncertainty score is required.'));
  }
  if (!isObject(value.ood) || !['in_domain', 'borderline', 'out_of_domain', 'unknown'].includes(String(value.ood.status))) {
    issues.push(issue(`${path}.ood.status`, 'ENUM', 'OOD status is missing or invalid.'));
  }
  return issues;
}

export function validateResultPackage(value: unknown): ResultPackageValidationResult {
  const issues: ResultPackageValidationIssue[] = [];
  if (!isObject(value)) return { valid: false, issues: [issue('$', 'TYPE', 'Result package must be a JSON object.')] };

  if (value.schemaVersion !== '1.0.0') issues.push(issue('schemaVersion', 'VERSION', 'Expected schemaVersion 1.0.0.'));
  if (!['demo', 'imported', 'live'].includes(String(value.mode))) issues.push(issue('mode', 'ENUM', 'Mode must be demo, imported, or live.'));
  if (!isObject(value.mission)) {
    issues.push(issue('mission', 'REQUIRED', 'Mission object is required.'));
  } else {
    if (typeof value.mission.id !== 'string' || value.mission.id.length === 0) issues.push(issue('mission.id', 'REQUIRED', 'Mission id is required.'));
    if (!isObject(value.mission.aoi)) issues.push(issue('mission.aoi', 'REQUIRED', 'Mission AOI is required.'));
  }
  if (!isObject(value.model) || typeof value.model.name !== 'string' || typeof value.model.version !== 'string') {
    issues.push(issue('model', 'REQUIRED', 'Model name and version are required.'));
  }
  if (!isObject(value.preprocessor) || typeof value.preprocessor.name !== 'string' || typeof value.preprocessor.version !== 'string') {
    issues.push(issue('preprocessor', 'REQUIRED', 'Preprocessor name and version are required.'));
  }
  if (!Array.isArray(value.candidates)) {
    issues.push(issue('candidates', 'REQUIRED', 'Candidates must be an array.'));
  } else {
    value.candidates.forEach((candidate, index) => issues.push(...validateCandidate(candidate, index)));
  }
  for (const key of ['sensors', 'evidenceLayers', 'logs', 'exports', 'limitations']) {
    if (!Array.isArray(value[key])) issues.push(issue(key, 'TYPE', `${key} must be an array.`));
  }
  if (!isObject(value.integrity)) issues.push(issue('integrity', 'REQUIRED', 'Integrity metadata is required.'));

  return issues.length > 0
    ? { valid: false, issues }
    : { valid: true, issues: [], package: value as unknown as MissionResultPackage };
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"' && quoted && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') i += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = '';
    } else field += char;
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function candidatesFromCsv(text: string): CandidateContract[] {
  const rows = parseCsvRows(text);
  const headers = rows.shift()?.map((header) => header.toLowerCase()) ?? [];
  const at = (row: string[], ...names: string[]) => row[headers.findIndex((header) => names.includes(header))];
  return rows.map((row, index) => {
    const latitude = Number(at(row, 'latitude', 'lat'));
    const longitude = Number(at(row, 'longitude', 'lon', 'lng'));
    const probability = Number(at(row, 'probability', 'score', 'model_probability'));
    const confidenceRaw = Number(at(row, 'confidence'));
    const confidence = Number.isFinite(confidenceRaw) ? confidenceRaw : probability;
    return {
      id: at(row, 'id', 'candidate_id', 'sample_id') || `imported-${index + 1}`,
      rank: Number(at(row, 'rank')) || index + 1,
      targetClass: at(row, 'target_class', 'class', 'type') || 'UNSPECIFIED',
      coordinate: Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : undefined,
      probability,
      confidence,
      uncertainty: { method: at(row, 'uncertainty_method') || 'not_supplied', score: Number(at(row, 'uncertainty')) || 0 },
      ood: { status: (at(row, 'ood_status') || 'unknown') as CandidateContract['ood']['status'] },
      depthM: Number(at(row, 'depth_m')) || undefined,
      areaSqm: Number(at(row, 'area_sqm')) || undefined,
      evidenceLayerIds: [],
      reviewState: 'unreviewed',
    };
  });
}

export async function loadResultPackageFiles(files: File[]): Promise<ResultPackageValidationResult> {
  const jsonFiles = files.filter((file) => file.name.toLowerCase().endsWith('.json'));
  const manifestFile = jsonFiles.find((file) => /(^|[_-])manifest\.json$/i.test(file.name)) ?? jsonFiles[0];
  if (!manifestFile) return { valid: false, issues: [issue('$', 'MISSING_MANIFEST', 'No JSON manifest was selected.')] };

  let value: unknown;
  try {
    value = JSON.parse(await manifestFile.text());
  } catch (error) {
    return { valid: false, issues: [issue(manifestFile.name, 'INVALID_JSON', error instanceof Error ? error.message : 'Manifest JSON could not be parsed.')] };
  }
  if (!isObject(value)) return validateResultPackage(value);

  const csv = files.find((file) => /candidates?.*\.csv$/i.test(file.name));
  if ((!Array.isArray(value.candidates) || value.candidates.length === 0) && csv) {
    value.candidates = candidatesFromCsv(await csv.text());
  }
  const logFile = files.find((file) => /execution.*\.(log|txt)$/i.test(file.name));
  if ((!Array.isArray(value.logs) || value.logs.length === 0) && logFile) {
    value.logs = (await logFile.text()).split(/\r?\n/).filter(Boolean).map((message) => ({
      timestamp: new Date().toISOString(),
      level: 'info',
      message,
    }));
  }
  value.mode = 'imported';
  return validateResultPackage(value);
}
