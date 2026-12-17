import type { Request, Response } from 'express';

function notImplemented(_req: Request, res: Response): void {
  res.status(501).json({ success: false, error: 'not_implemented' });
}

export const getAlertOwnership = notImplemented;
export const updateAlertOwnership = notImplemented;
export const startAlertDrill = notImplemented;
export const createIncidentEvidenceBundle = notImplemented;
export const getIncidentEvidenceBundle = notImplemented;
export const getClockSkewReport = notImplemented;
