import { Request, Response } from "express";
import {
  deploymentService,
  AccountantDeployment,
} from "../services/DeploymentService";

/**
 * Create new accountant deployment
 */
export async function createDeployment(req: Request, res: Response) {
  try {
    const { accountantId, customDomain, branding } = req.body;

    // Validate required fields
    if (!accountantId || !customDomain || !branding) {
      return res.status(400).json({
        error: "Missing required fields: accountantId, customDomain, branding",
      });
    }

    // Validate domain format
    const domainRegex =
      /^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.([a-zA-Z]{2,})+$/;
    if (!domainRegex.test(customDomain)) {
      return res.status(400).json({
        error: "Invalid domain format",
      });
    }

    // Check if deployment already exists
    const existingDeployment = deploymentService.getDeployment(accountantId);
    if (existingDeployment) {
      return res.status(409).json({
        error: "Deployment already exists for this accountant",
        deployment: existingDeployment,
      });
    }

    // Create deployment
    const deploymentId = await deploymentService.createDeployment({
      accountantId,
      customDomain,
      branding,
    });

    res.status(201).json({
      message: "Deployment created successfully",
      deploymentId,
      status: "pending",
    });
  } catch (error) {
    console.error("Error creating deployment:", error);
    res.status(500).json({
      error: "Failed to create deployment",
    });
  }
}

/**
 * Get deployment status
 */
export function getDeployment(req: Request, res: Response) {
  try {
    const { accountantId } = req.params;

    const deployment = deploymentService.getDeployment(accountantId);
    if (!deployment) {
      return res.status(404).json({
        error: "Deployment not found",
      });
    }

    res.json({
      deployment,
    });
  } catch (error) {
    console.error("Error getting deployment:", error);
    res.status(500).json({
      error: "Failed to get deployment",
    });
  }
}

/**
 * List all deployments (admin only)
 */
export function listDeployments(req: Request, res: Response) {
  try {
    const deployments = deploymentService.getAllDeployments();

    res.json({
      deployments,
      total: deployments.length,
    });
  } catch (error) {
    console.error("Error listing deployments:", error);
    res.status(500).json({
      error: "Failed to list deployments",
    });
  }
}

/**
 * Update deployment configuration
 */
export async function updateDeployment(req: Request, res: Response) {
  try {
    const { accountantId } = req.params;
    const updates = req.body;

    await deploymentService.updateDeployment(accountantId, updates);

    const updatedDeployment = deploymentService.getDeployment(accountantId);

    res.json({
      message: "Deployment updated successfully",
      deployment: updatedDeployment,
    });
  } catch (error) {
    console.error("Error updating deployment:", error);
    res.status(500).json({
      error: "Failed to update deployment",
    });
  }
}

/**
 * Delete deployment
 */
export async function deleteDeployment(req: Request, res: Response) {
  try {
    const { accountantId } = req.params;

    await deploymentService.deleteDeployment(accountantId);

    res.json({
      message: "Deployment deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting deployment:", error);
    res.status(500).json({
      error: "Failed to delete deployment",
    });
  }
}

/**
 * Verify domain ownership
 */
export function verifyDomain(req: Request, res: Response) {
  try {
    const { customDomain, verificationCode } = req.body;

    // In a real implementation, you would:
    // 1. Check DNS TXT record for verification code
    // 2. Validate domain ownership
    // 3. Return verification status

    // For now, simulating verification
    const isVerified = verificationCode === "sambizai-verify-domain";

    res.json({
      domain: customDomain,
      verified: isVerified,
      message: isVerified
        ? "Domain verified successfully"
        : "Domain verification failed",
    });
  } catch (error) {
    console.error("Error verifying domain:", error);
    res.status(500).json({
      error: "Failed to verify domain",
    });
  }
}

/**
 * Get deployment logs
 */
export function getDeploymentLogs(req: Request, res: Response) {
  try {
    const { accountantId } = req.params;

    const deployment = deploymentService.getDeployment(accountantId);
    if (!deployment) {
      return res.status(404).json({
        error: "Deployment not found",
      });
    }

    // Mock deployment logs - in reality, these would come from your deployment platform
    const logs = [
      {
        timestamp: new Date(Date.now() - 300000).toISOString(),
        level: "info",
        message: "Starting deployment process",
      },
      {
        timestamp: new Date(Date.now() - 240000).toISOString(),
        level: "info",
        message: "Building custom configuration",
      },
      {
        timestamp: new Date(Date.now() - 180000).toISOString(),
        level: "info",
        message: "Generating custom branding assets",
      },
      {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        level: "info",
        message: "Deploying to hosting platform",
      },
      {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        level: "info",
        message: "Configuring custom domain",
      },
      {
        timestamp: new Date().toISOString(),
        level: deployment.status === "active" ? "success" : "info",
        message:
          deployment.status === "active"
            ? "Deployment completed successfully"
            : `Deployment status: ${deployment.status}`,
      },
    ];

    res.json({
      accountantId,
      logs,
    });
  } catch (error) {
    console.error("Error getting deployment logs:", error);
    res.status(500).json({
      error: "Failed to get deployment logs",
    });
  }
}
