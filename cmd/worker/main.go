package main

import (
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/brndrydv/tenantflow/internal/activities"
	"github.com/brndrydv/tenantflow/internal/cloud"
	"github.com/brndrydv/tenantflow/internal/config"
	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/logger"
	"github.com/brndrydv/tenantflow/internal/repository"
	"github.com/brndrydv/tenantflow/internal/temporal"
	"github.com/brndrydv/tenantflow/internal/workflow"

	"go.temporal.io/sdk/worker"
)

func main() {
	log := logger.New()
	slog.SetDefault(log)
	log.Info("Starting TenantFlow Temporal Worker Daemon (Go)...")

	cfg, err := config.Load()
	if err != nil {
		log.Error("Failed to load config", "error", err)
		os.Exit(1)
	}

	// Initialize Postgres Database
	db, err := database.New(cfg.DatabaseURL)
	if err != nil {
		log.Error("Failed to connect to database in worker", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	// Initialize Docker Cloud Provider
	dockerProvider, err := cloud.NewDockerProvider()
	if err != nil {
		log.Error("Failed to initialize Docker Provider", "error", err)
		os.Exit(1)
	}

	// Connect to Temporal
	temporalClient, err := temporal.NewClient(cfg.TemporalHostPort, cfg.TemporalNamespace)
	if err != nil {
		log.Error("Failed to connect to Temporal", "error", err)
		os.Exit(1)
	}
	defer temporalClient.Close()

	// Initialize Temporal Worker
	w := worker.New(temporalClient, cfg.TemporalTaskQueue, worker.Options{
		MaxConcurrentActivityExecutionSize:      20,
		MaxConcurrentWorkflowTaskExecutionSize: 20,
	})

	// Register Workflows
	w.RegisterWorkflow(workflow.TenantProvisioningWorkflow)
	w.RegisterWorkflow(workflow.TenantDeprovisioningWorkflow)

	// Register Activities
	tenantRepo := repository.NewTenantRepository(db)
	auditRepo := repository.NewAuditRepository(db)
	provActivities := activities.NewProvisioningActivities(dockerProvider, db, tenantRepo, auditRepo, log)
	deprovActivities := activities.NewDeprovisioningActivities(dockerProvider, db, tenantRepo, auditRepo, log)

	w.RegisterActivity(provActivities.ValidateQuotaActivity)
	w.RegisterActivity(provActivities.AllocateNetworkActivity)
	w.RegisterActivity(provActivities.CreateDatabaseActivity)
	w.RegisterActivity(provActivities.DeployServicesActivity)
	w.RegisterActivity(provActivities.ConfigureRoutingActivity)
	w.RegisterActivity(provActivities.HealthSmokeCheckActivity)

	// Compensation activities
	w.RegisterActivity(provActivities.ReleaseNetworkActivity)
	w.RegisterActivity(provActivities.DropDatabaseActivity)
	w.RegisterActivity(provActivities.TerminateContainersActivity)

	// Deprovisioning activities
	w.RegisterActivity(deprovActivities.DrainTrafficActivity)
	w.RegisterActivity(deprovActivities.BackupDatabaseActivity)
	w.RegisterActivity(deprovActivities.CleanupDatabaseActivity)

	// Start worker
	err = w.Start()
	if err != nil {
		log.Error("Unable to start Temporal worker", "error", err)
		os.Exit(1)
	}
	log.Info("Temporal worker started successfully", "task_queue", cfg.TemporalTaskQueue)

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)
	<-quit

	log.Info("Stopping Temporal Worker...")
	w.Stop()
	log.Info("Temporal Worker stopped.")
}
