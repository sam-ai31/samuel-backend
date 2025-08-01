import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  createDeployment,
  getDeployment,
  listDeployments,
  updateDeployment,
  deleteDeployment,
  verifyDomain,
  getDeploymentLogs,
} from "./routes/deployment";

export function createServer() {
  const app = express();

  // Middleware
  app.use(
    cors({
      origin:
        process.env.NODE_ENV === "production"
          ? ["https://yourdomain.com"] // Add your production domain
          : ["http://localhost:3000", "http://localhost:5173"], // Development origins
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });

  // Health check
  app.get("/api/ping", (_req, res) => {
    res.json({
      message: "SamBizAi API Server v2.0",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
    });
  });

  // Demo routes
  app.get("/api/demo", handleDemo);

  // =============================================================================
  // DEPLOYMENT MANAGEMENT ROUTES
  // =============================================================================
  app.post("/api/deployments", createDeployment);
  app.get("/api/deployments", listDeployments);
  app.get("/api/deployments/:accountantId", getDeployment);
  app.put("/api/deployments/:accountantId", updateDeployment);
  app.delete("/api/deployments/:accountantId", deleteDeployment);
  app.get("/api/deployments/:accountantId/logs", getDeploymentLogs);

  // Domain management routes
  app.post("/api/domains/verify", verifyDomain);

  // =============================================================================
  // ACCOUNTANT MANAGEMENT ROUTES
  // =============================================================================

  // Mock data for accountants
  const mockAccountants = [
    {
      id: "acc-001",
      companyName: "Johnson & Associates CPA",
      contactPerson: "Sarah Johnson",
      email: "sarah@johnsonaccounting.com",
      phone: "(555) 123-4567",
      domain: "platform.johnsonaccounting.com",
      clientCount: 23,
      monthlyFee: 15,
      setupFee: 500,
      status: "active",
      joinDate: "2024-09-15",
      lastInvoiceDate: "2024-11-01",
      nextInvoiceDate: "2024-12-01",
      branding: {
        logoUrl: "https://via.placeholder.com/150x50/2563EB/FFFFFF?text=J%26A",
        primaryColor: "#2563EB",
        secondaryColor: "#10B981",
      },
    },
    {
      id: "acc-002",
      companyName: "Smith Tax Services",
      contactPerson: "Michael Smith",
      email: "mike@smithtax.com",
      phone: "(555) 234-5678",
      domain: "app.smithtaxservices.com",
      clientCount: 18,
      monthlyFee: 15,
      setupFee: 500,
      status: "active",
      joinDate: "2024-10-01",
      lastInvoiceDate: "2024-11-01",
      nextInvoiceDate: "2024-12-01",
      branding: {
        logoUrl: "https://via.placeholder.com/150x50/DC2626/FFFFFF?text=STS",
        primaryColor: "#DC2626",
        secondaryColor: "#F59E0B",
      },
    },
  ];

  // Get all accountants
  app.get("/api/accountants", (req, res) => {
    res.json({ success: true, data: mockAccountants });
  });

  // Get specific accountant
  app.get("/api/accountants/:id", (req, res) => {
    const accountant = mockAccountants.find((a) => a.id === req.params.id);
    if (!accountant) {
      return res
        .status(404)
        .json({ success: false, error: "Accountant not found" });
    }
    res.json({ success: true, data: accountant });
  });

  // Create new accountant
  app.post("/api/accountants", (req, res) => {
    const newAccountant = {
      id: `acc-${Date.now()}`,
      joinDate: new Date().toISOString(),
      ...req.body,
    };
    mockAccountants.push(newAccountant);
    res.status(201).json({ success: true, data: newAccountant });
  });

  // Get accountant statistics
  app.get("/api/accountants/stats", (req, res) => {
    const stats = {
      totalAccountants: mockAccountants.length,
      activeAccountants: mockAccountants.filter((a) => a.status === "active")
        .length,
      totalClients: mockAccountants.reduce((sum, a) => sum + a.clientCount, 0),
      monthlyRevenue: mockAccountants.length * 15,
      pendingInvoices: 3,
    };
    res.json({ success: true, data: stats });
  });

  // =============================================================================
  // INVOICE MANAGEMENT ROUTES
  // =============================================================================

  const mockInvoices = [
    {
      id: "inv-001",
      number: "INV-2024-001",
      clientName: "Acme Corporation",
      clientEmail: "billing@acme.com",
      amount: 5250.0,
      status: "paid",
      dueDate: "2024-11-15",
      issueDate: "2024-10-15",
      description: "Monthly accounting services",
      accountantId: "acc-001",
      items: [
        {
          id: "item-1",
          description: "Bookkeeping Services",
          quantity: 1,
          rate: 2500.0,
          amount: 2500.0,
        },
        {
          id: "item-2",
          description: "Tax Preparation",
          quantity: 1,
          rate: 1500.0,
          amount: 1500.0,
        },
        {
          id: "item-3",
          description: "Financial Consulting",
          quantity: 5,
          rate: 250.0,
          amount: 1250.0,
        },
      ],
    },
    {
      id: "inv-002",
      number: "INV-2024-002",
      clientName: "Tech Startup Inc",
      clientEmail: "finance@techstartup.io",
      amount: 3750.0,
      status: "sent",
      dueDate: "2024-12-05",
      issueDate: "2024-11-05",
      description: "Q4 Financial Services",
      accountantId: "acc-001",
      items: [
        {
          id: "item-4",
          description: "Monthly Bookkeeping",
          quantity: 1,
          rate: 2000.0,
          amount: 2000.0,
        },
        {
          id: "item-5",
          description: "Payroll Processing",
          quantity: 1,
          rate: 1750.0,
          amount: 1750.0,
        },
      ],
    },
  ];

  // Get all invoices
  app.get("/api/invoices", (req, res) => {
    const { accountantId } = req.query;
    let invoices = mockInvoices;
    if (accountantId) {
      invoices = mockInvoices.filter(
        (inv) => inv.accountantId === accountantId,
      );
    }
    res.json({ success: true, data: invoices });
  });

  // Get specific invoice
  app.get("/api/invoices/:id", (req, res) => {
    const invoice = mockInvoices.find((inv) => inv.id === req.params.id);
    if (!invoice) {
      return res
        .status(404)
        .json({ success: false, error: "Invoice not found" });
    }
    res.json({ success: true, data: invoice });
  });

  // Create new invoice
  app.post("/api/invoices", (req, res) => {
    const newInvoice = {
      id: `inv-${Date.now()}`,
      number: `INV-2024-${mockInvoices.length + 1}`.padStart(3, "0"),
      ...req.body,
    };
    mockInvoices.push(newInvoice);
    res.status(201).json({ success: true, data: newInvoice });
  });

  // Get invoice statistics
  app.get("/api/invoices/stats", (req, res) => {
    const { accountantId } = req.query;
    let invoices = mockInvoices;
    if (accountantId) {
      invoices = mockInvoices.filter(
        (inv) => inv.accountantId === accountantId,
      );
    }

    const stats = {
      total: invoices.length,
      paid: invoices.filter((inv) => inv.status === "paid").length,
      sent: invoices.filter((inv) => inv.status === "sent").length,
      overdue: invoices.filter((inv) => inv.status === "overdue").length,
      draft: invoices.filter((inv) => inv.status === "draft").length,
      totalAmount: invoices.reduce((sum, inv) => sum + inv.amount, 0),
      paidAmount: invoices
        .filter((inv) => inv.status === "paid")
        .reduce((sum, inv) => sum + inv.amount, 0),
      pendingAmount: invoices
        .filter((inv) => ["sent", "overdue"].includes(inv.status))
        .reduce((sum, inv) => sum + inv.amount, 0),
    };
    res.json({ success: true, data: stats });
  });

  // =============================================================================
  // CLIENT MANAGEMENT ROUTES
  // =============================================================================

  const mockClients = [
    {
      id: "client-001",
      name: "John Doe",
      email: "john@acmecorp.com",
      company: "Acme Corporation",
      phone: "(555) 987-6543",
      accountantId: "acc-001",
      status: "active",
      plan: "Professional",
      monthlyFee: 150,
      joinDate: "2024-01-15",
      lastActivity: "2024-11-25",
    },
    {
      id: "client-002",
      name: "Jane Smith",
      email: "jane@techstartup.io",
      company: "Tech Startup Inc",
      phone: "(555) 876-5432",
      accountantId: "acc-001",
      status: "active",
      plan: "Basic",
      monthlyFee: 75,
      joinDate: "2024-03-01",
      lastActivity: "2024-11-24",
    },
  ];

  // Get clients for an accountant
  app.get("/api/accountants/:accountantId/clients", (req, res) => {
    const clients = mockClients.filter(
      (c) => c.accountantId === req.params.accountantId,
    );
    res.json({ success: true, data: clients });
  });

  // Get specific client
  app.get("/api/clients/:id", (req, res) => {
    const client = mockClients.find((c) => c.id === req.params.id);
    if (!client) {
      return res
        .status(404)
        .json({ success: false, error: "Client not found" });
    }
    res.json({ success: true, data: client });
  });

  // =============================================================================
  // FINANCIAL DATA ROUTES
  // =============================================================================

  const mockTransactions = [
    {
      id: "txn-001",
      description: "Payment received - Invoice #1234",
      amount: 2500,
      date: "2024-11-25",
      type: "income",
      category: "Revenue",
      clientId: "client-001",
      status: "completed",
    },
    {
      id: "txn-002",
      description: "Office supplies - Staples",
      amount: -156,
      date: "2024-11-24",
      type: "expense",
      category: "Office Supplies",
      clientId: "client-001",
      status: "completed",
    },
  ];

  // Get transactions
  app.get("/api/transactions", (req, res) => {
    const { clientId, accountantId } = req.query;
    let transactions = mockTransactions;

    if (clientId) {
      transactions = transactions.filter((t) => t.clientId === clientId);
    }

    res.json({ success: true, data: transactions });
  });

  // Get dashboard data
  app.get("/api/dashboard", (req, res) => {
    const { clientId, accountantId } = req.query;

    const dashboardData = {
      metrics: {
        currentBalance: 47230,
        monthlyRevenue: 18450,
        monthlyExpenses: 12380,
        outstandingInvoices: 8920,
      },
      recentTransactions: mockTransactions.slice(0, 4),
      insights: [
        {
          id: "insight-1",
          title: "Cash Flow Optimization",
          description:
            "Your accounts receivable has increased by 23% this month.",
          type: "opportunity",
          priority: "high",
          value: 8450,
        },
      ],
    };

    res.json({ success: true, data: dashboardData });
  });

  // =============================================================================
  // AI ASSISTANT ROUTES
  // =============================================================================

  // Send message to AI
  app.post("/api/ai/chat", (req, res) => {
    const { message, context } = req.body;

    // Simulate AI response based on message content
    let responseContent = `I understand you're asking about "${message}". Based on your financial data, I can provide insights on cash flow, tax optimization, and business growth opportunities. What specific area would you like me to analyze?`;

    const aiResponse = {
      id: Date.now().toString(),
      type: "assistant",
      content: responseContent,
      timestamp: new Date(),
      suggestions: [
        "Analyze my cash flow trends",
        "Show me tax-saving opportunities",
        "Create a budget forecast",
        "Review my expense categories",
      ],
    };

    res.json({ success: true, data: aiResponse });
  });

  // Get AI insights
  app.get("/api/ai/insights", (req, res) => {
    const insights = [
      {
        id: "insight-1",
        title: "Cash Flow Optimization",
        description:
          "Your accounts receivable has increased by 23% this month. Consider implementing automated payment reminders.",
        type: "opportunity",
        priority: "high",
        value: 8450,
      },
      {
        id: "insight-2",
        title: "Tax Deduction Alert",
        description:
          "You have $3,200 in uncategorized business expenses that could be tax-deductible.",
        type: "warning",
        priority: "high",
        value: 960,
      },
    ];

    res.json({ success: true, data: insights });
  });

  // =============================================================================
  // AUTHENTICATION ROUTES
  // =============================================================================

  // Mock login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;

    // Simple mock authentication
    if (email && password) {
      const user = {
        id: "user-001",
        email: email,
        name: "John Doe",
        role: email.includes("admin")
          ? "admin"
          : email.includes("accountant")
            ? "accountant"
            : "client",
        accountantId: email.includes("accountant") ? "acc-001" : undefined,
        clientId: email.includes("client") ? "client-001" : undefined,
      };

      const token = `mock-jwt-token-${Date.now()}`;

      res.json({
        success: true,
        data: { user, token },
        message: "Login successful",
      });
    } else {
      res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }
  });

  // Get current user
  app.get("/api/auth/me", (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const user = {
        id: "user-001",
        email: "admin@sambizai.com",
        name: "System Admin",
        role: "admin",
      };
      res.json({ success: true, data: user });
    } else {
      res.status(401).json({ success: false, error: "Not authenticated" });
    }
  });

  // =============================================================================
  // WEBHOOK ROUTES (for integrations)
  // =============================================================================

  const mockWebhooks = [];

  // Register webhook
  app.post("/api/webhooks", (req, res) => {
    const { url, events } = req.body;
    const webhook = {
      id: `webhook-${Date.now()}`,
      url,
      events,
      active: true,
      createdAt: new Date().toISOString(),
    };
    mockWebhooks.push(webhook);
    res.status(201).json({ success: true, data: { webhookId: webhook.id } });
  });

  // Get webhooks
  app.get("/api/webhooks", (req, res) => {
    res.json({ success: true, data: mockWebhooks });
  });

  // =============================================================================
  // ERROR HANDLING
  // =============================================================================

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: `Route ${req.method} ${req.path} not found`,
    });
  });

  // Global error handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error("Server error:", err);
    res.status(500).json({
      success: false,
      error:
        process.env.NODE_ENV === "production"
          ? "Internal server error"
          : err.message,
    });
  });

  return app;
}
