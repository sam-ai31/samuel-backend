import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";

export interface AccountantDeployment {
  accountantId: string;
  customDomain: string;
  branding: {
    companyName: string;
    logoUrl: string;
    primaryColor: string;
    secondaryColor: string;
  };
  status: "pending" | "deploying" | "active" | "failed";
  deploymentUrl?: string;
  createdAt: Date;
}

export class DeploymentService {
  private deployments: Map<string, AccountantDeployment> = new Map();

  /**
   * Create a new deployment for an accountant
   */
  async createDeployment(
    deployment: Omit<AccountantDeployment, "status" | "createdAt">,
  ): Promise<string> {
    const deploymentData: AccountantDeployment = {
      ...deployment,
      status: "pending",
      createdAt: new Date(),
    };

    this.deployments.set(deployment.accountantId, deploymentData);

    // Start deployment process
    this.processDeployment(deployment.accountantId);

    return deployment.accountantId;
  }

  /**
   * Get deployment status
   */
  getDeployment(accountantId: string): AccountantDeployment | undefined {
    return this.deployments.get(accountantId);
  }

  /**
   * List all deployments
   */
  getAllDeployments(): AccountantDeployment[] {
    return Array.from(this.deployments.values());
  }

  /**
   * Process deployment - creates new instance with custom branding
   */
  private async processDeployment(accountantId: string): Promise<void> {
    const deployment = this.deployments.get(accountantId);
    if (!deployment) return;

    try {
      // Update status to deploying
      deployment.status = "deploying";

      // 1. Create custom configuration
      await this.createCustomConfig(deployment);

      // 2. Deploy to platform (Netlify, Vercel, etc.)
      const deploymentUrl = await this.deployToPlatform(deployment);

      // 3. Configure custom domain
      await this.configureDomain(deployment);

      // Update deployment with success
      deployment.status = "active";
      deployment.deploymentUrl = deploymentUrl;
    } catch (error) {
      console.error("Deployment failed:", error);
      deployment.status = "failed";
    }
  }

  /**
   * Create custom configuration for accountant's platform
   */
  private async createCustomConfig(
    deployment: AccountantDeployment,
  ): Promise<void> {
    const configPath = `./deployments/${deployment.accountantId}`;

    // Create deployment directory
    await fs.mkdir(configPath, { recursive: true });

    // Create custom branding config
    const brandingConfig = {
      accountantId: deployment.accountantId,
      branding: deployment.branding,
      customDomain: deployment.customDomain,
      apiEndpoint: `https://${deployment.customDomain}/api`,
      features: {
        whiteLabel: true,
        customBranding: true,
        dataIntegration: true,
      },
    };

    await fs.writeFile(
      path.join(configPath, "config.json"),
      JSON.stringify(brandingConfig, null, 2),
    );

    // Create custom CSS with branding
    const customCSS = this.generateCustomCSS(deployment.branding);
    await fs.writeFile(path.join(configPath, "branding.css"), customCSS);

    // Create deployment manifest
    const manifest = {
      version: "1.0.0",
      accountantId: deployment.accountantId,
      buildCommand: "npm run build:custom",
      deploymentTarget: "netlify", // or 'vercel', 'aws', etc.
      customDomain: deployment.customDomain,
      envVars: {
        VITE_ACCOUNTANT_ID: deployment.accountantId,
        VITE_CUSTOM_DOMAIN: deployment.customDomain,
        VITE_BRANDING_MODE: "custom",
      },
    };

    await fs.writeFile(
      path.join(configPath, "manifest.json"),
      JSON.stringify(manifest, null, 2),
    );
  }

  /**
   * Generate custom CSS for branding
   */
  private generateCustomCSS(
    branding: AccountantDeployment["branding"],
  ): string {
    return `
/* Custom Branding for ${branding.companyName} */
:root {
  --custom-primary: ${branding.primaryColor};
  --custom-secondary: ${branding.secondaryColor};
}

.custom-logo {
  background-image: url('${branding.logoUrl}');
}

.btn-primary {
  background-color: var(--custom-primary);
  border-color: var(--custom-primary);
}

.btn-primary:hover {
  background-color: color-mix(in srgb, var(--custom-primary) 90%, black);
  border-color: color-mix(in srgb, var(--custom-primary) 90%, black);
}

.text-primary {
  color: var(--custom-primary);
}

.bg-primary {
  background-color: var(--custom-primary);
}

.border-primary {
  border-color: var(--custom-primary);
}

/* Navigation branding */
.navbar-brand {
  color: var(--custom-primary) !important;
}

/* Custom header styling */
.custom-header {
  background: linear-gradient(135deg, var(--custom-primary), var(--custom-secondary));
}
`;
  }

  /**
   * Deploy to hosting platform (Netlify example)
   */
  private async deployToPlatform(
    deployment: AccountantDeployment,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      // Example: Deploy to Netlify using CLI
      const deployProcess = spawn("netlify", [
        "deploy",
        "--prod",
        "--site",
        deployment.customDomain.replace(/\./g, "-"),
        "--dir",
        `./deployments/${deployment.accountantId}/dist`,
        "--message",
        `Deploy for ${deployment.branding.companyName}`,
      ]);

      let deploymentUrl = "";

      deployProcess.stdout.on("data", (data) => {
        const output = data.toString();
        // Extract deployment URL from Netlify output
        const urlMatch = output.match(/Website URL: (https:\/\/[^\s]+)/);
        if (urlMatch) {
          deploymentUrl = urlMatch[1];
        }
      });

      deployProcess.on("close", (code) => {
        if (code === 0 && deploymentUrl) {
          resolve(deploymentUrl);
        } else {
          reject(new Error(`Deployment failed with code ${code}`));
        }
      });

      deployProcess.on("error", reject);
    });
  }

  /**
   * Configure custom domain
   */
  private async configureDomain(
    deployment: AccountantDeployment,
  ): Promise<void> {
    // This would integrate with your DNS provider (Cloudflare, Route53, etc.)
    // Example implementation for domain configuration

    console.log(
      `Configuring domain ${deployment.customDomain} for ${deployment.accountantId}`,
    );

    // Add CNAME record pointing to deployment URL
    // Configure SSL certificate
    // Set up CDN if needed

    // For now, this is a placeholder - you'd integrate with your actual DNS provider
    return Promise.resolve();
  }

  /**
   * Update deployment configuration
   */
  async updateDeployment(
    accountantId: string,
    updates: Partial<AccountantDeployment>,
  ): Promise<void> {
    const deployment = this.deployments.get(accountantId);
    if (!deployment) {
      throw new Error("Deployment not found");
    }

    Object.assign(deployment, updates);

    // If branding updated, regenerate custom config and redeploy
    if (updates.branding) {
      await this.processDeployment(accountantId);
    }
  }

  /**
   * Delete deployment
   */
  async deleteDeployment(accountantId: string): Promise<void> {
    const deployment = this.deployments.get(accountantId);
    if (!deployment) {
      throw new Error("Deployment not found");
    }

    // Clean up deployment files
    const configPath = `./deployments/${accountantId}`;
    await fs.rm(configPath, { recursive: true, force: true });

    // Remove from tracking
    this.deployments.delete(accountantId);
  }
}

// Singleton instance
export const deploymentService = new DeploymentService();
