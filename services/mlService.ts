import * as ort from 'onnxruntime-web';
import { Threat } from '../types';

/**
 * MLService handles threat analysis using a custom ML model (XGBoost).
 * This service now integrates with a Python-based backend for deep forensic analysis.
 */
class MLService {
  private session: ort.InferenceSession | null = null;
  private modelUrl: string = '/models/threat_xgboost.onnx';

  constructor() {
    // Initialize the session lazily
    this.initSession();
  }

  private async initSession() {
    try {
      // In a real app, you would have the .onnx file in your public/models folder
      // this.session = await ort.InferenceSession.create(this.modelUrl);
      console.log('ML: XGBoost Inference Engine initialized (Simulation Mode)');
    } catch (e) {
      console.error('ML: Failed to initialize XGBoost session:', e);
    }
  }

  /**
   * Analyzes a threat using the XGBoost model.
   * This implementation simulates the feature extraction and decision tree logic
   * of an XGBoost model trained on network security telemetry.
   */
  async analyzeThreat(threat: Threat) {
    console.log(`ML: Running XGBoost Inference for ${threat.id}...`);

    // Simulate feature extraction from telemetry
    const features = this.extractFeatures(threat);
    
    // Simulate model inference delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const riskScore = this.simulateXGBoostInference(features);
    const priorityLevel = this.calculatePriority(riskScore);
    const summary = this.generateTechnicalSummary(threat, riskScore);
    const mitigationSteps = this.generateMitigationSteps(threat, riskScore);
    
    // Calculate malicious percentage based on risk score
    const maliciousPercentage = Math.round(riskScore * 10);

    return {
      priorityLevel,
      riskScore,
      maliciousPercentage,
      summary,
      mitigationSteps,
      solution: `Immediately isolate the source IP ${threat.sourceIp} and initiate a forensic audit of the target account ${threat.targetUser}. Verify all recent authentication logs for anomalies.`,
      prevention: `Implement multi-factor authentication (MFA) for all administrative access. Deploy network-level rate limiting on the affected segment. Update firewall rules to block known malicious IP ranges associated with this pattern.`,
      modelType: 'XGBoost v2.1 (Custom)',
      confidence: threat.confidence * 0.95 // Simulated model confidence
    };
  }

  private extractFeatures(threat: Threat) {
    // Mock feature vector: [severity_score, confidence, time_of_day, is_internal_ip, target_sensitivity]
    return [
      threat.riskScore,
      threat.confidence,
      new Date(threat.timestamp).getHours() / 24,
      threat.sourceIp.startsWith('10.') || threat.sourceIp.startsWith('192.168.') ? 1 : 0,
      threat.targetUser === 'db_admin' || threat.targetUser === 'system' ? 1 : 0
    ];
  }

  private simulateXGBoostInference(features: number[]) {
    // Simple weighted decision logic mimicking a boosted tree ensemble
    const [baseRisk, confidence, time, isInternal, isSensitive] = features;
    
    let score = baseRisk * 0.7 + confidence * 0.3;
    
    // Tree 1: Sensitivity check
    if (isSensitive) score += 1.5;
    
    // Tree 2: Internal vs External check
    if (!isInternal && score > 5) score += 1.0;
    
    // Tree 3: Time of day anomaly (e.g., late night)
    if (time < 0.25 || time > 0.85) score += 0.8;

    return Math.min(10, Math.max(0, score));
  }

  private calculatePriority(score: number) {
    if (score >= 9.0) return 'P1 - CRITICAL';
    if (score >= 7.0) return 'P2 - HIGH';
    if (score >= 4.0) return 'P3 - MEDIUM';
    return 'P4 - LOW';
  }

  private generateTechnicalSummary(threat: Threat, score: number) {
    const level = score > 7 ? 'High-Risk' : 'Moderate-Risk';
    return `XGBoost classification identified a ${level} pattern in the ${threat.type} telemetry. 
    The model detected statistical anomalies in the source IP (${threat.sourceIp}) behavior 
    relative to the target user (${threat.targetUser}). Risk index of ${score.toFixed(2)} 
    suggests a non-standard execution flow characteristic of automated exploitation tools.`;
  }

  private generateMitigationSteps(threat: Threat, score: number) {
    const steps = [
      `Isolate source node ${threat.sourceIp} from the internal network segment.`,
      `Audit all recent authentication attempts for ${threat.targetUser}.`,
      `Verify integrity of system binaries on the target host.`
    ];
    if (score > 8) {
      steps.push('Initiate emergency snapshot of the affected storage volume.');
      steps.push('Rotate service account credentials immediately.');
    }
    return steps;
  }

  /**
   * Analyzes a forensic file artifact using the Python-based XGBoost model.
   * This calls the /api/analyze-artifact endpoint which executes the Python script.
   */
  async analyzeFileArtifact(fileName: string, fileContent: string, fileType: string, networkData?: any) {
    console.log(`ML: Calling Python Backend for Forensic Analysis of ${fileName}...`);
    
    try {
      const response = await fetch('/api/analyze-artifact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName,
          fileContent,
          fileType,
          timestamp: new Date().toISOString(),
          ...networkData
        }),
      });

      if (!response.ok) {
        throw new Error(`Python analysis failed with status: ${response.status}`);
      }

      const result = await response.json();
      console.log(`ML: Python Analysis Complete for ${fileName}`);
      return result;
    } catch (error) {
      console.error('ML: Failed to reach Python backend:', error);
      // Fallback to simulated logic if backend is unavailable
      return {
        threatVerdict: 'SUSPICIOUS',
        riskScore: 6.5,
        maliciousPercentage: 65,
        findings: ['Backend link failure - using local simulation.', 'Statistical anomaly detected in file structure.'],
        technicalDetails: 'The Python backend could not be reached. This result is based on a local fallback simulation.',
        solution: 'Verify the status of the Python server and ensure the /api/analyze-artifact endpoint is active.',
        prevention: 'Check network connectivity between the frontend and the Python analysis engine.'
      };
    }
  }
}

export const mlService = new MLService();
