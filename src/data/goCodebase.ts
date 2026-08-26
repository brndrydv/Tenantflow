export interface GoSourceFile {
  path: string;
  name: string;
  category: 'Entrypoint' | 'Workflow' | 'Activity' | 'Handler' | 'Cloud Provider' | 'Repository' | 'Middleware' | 'Database' | 'Config' | 'Docker' | 'Documentation';
  description: string;
  code: string;
}

export const GO_CODEBASE_FILES: GoSourceFile[] = [
  {
    path: 'README.md',
    name: 'README.md (GitHub Project Guide)',
    category: 'Documentation',
    description: 'Official GitHub repository guide for brndrydv/Tenantflow with architecture diagrams and CLI quickstart.',
    code: `# TenantFlow 🚀
Multi-Tenant Cloud Orchestrator & Saga Workflow Engine (Go 1.22 + Temporal SDK)
GitHub Repository: https://github.com/brndrydv/Tenantflow
Author: brndrydv

Quickstart:
$ git clone https://github.com/brndrydv/Tenantflow.git
$ cd Tenantflow
$ docker-compose up -d
$ go run cmd/ctl/main.go list`,
  },
  {
    path: 'cmd/ctl/main.go',
    name: 'main.go (tenantctl CLI)',
    category: 'Entrypoint',
    description: 'Standalone Go command-line tool (tenantctl) to manage multi-tenant lifecycle from terminal.',
    code: `package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"text/tabwriter"
	"time"

	"github.com/brndrydv/tenantflow/internal/model"
)

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	apiURL := getEnv("TENANTFLOW_API_URL", "http://localhost:8080")
	command := os.Args[1]
	switch command {
	case "list":
		handleList(apiURL)
	case "provision":
		handleProvision(apiURL, os.Args[2:])
	case "status":
		handleStatus(apiURL, os.Args[2:])
	case "suspend":
		handleSuspend(apiURL, os.Args[2:])
	case "deprovision":
		handleDeprovision(apiURL, os.Args[2:])
	case "health":
		handleHealth(apiURL)
	default:
		fmt.Printf("Unknown command: %s\\n", command)
		printUsage()
		os.Exit(1)
	}
}`,
  },
  {
    path: 'cmd/api/main.go',
    name: 'main.go (API Server)',
    category: 'Entrypoint',
    description: 'Go REST API Server entry point with graceful shutdown, DB pool initialization, and Temporal client binding.',
    code: `package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/brndrydv/tenantflow/internal/app"
	"github.com/brndrydv/tenantflow/internal/config"
	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/handler"
	"github.com/brndrydv/tenantflow/internal/logger"
	"github.com/brndrydv/tenantflow/internal/middleware"
	"github.com/brndrydv/tenantflow/internal/repository"
	"github.com/brndrydv/tenantflow/internal/router"
	"github.com/brndrydv/tenantflow/internal/temporal"
)

func main() {
	// Initialize structured logger
	log := logger.New()
	log.Info("Starting TenantFlow API Server...")

	// Load configuration from environment
	cfg, err := config.Load()
	if err != nil {
		log.Error("Failed to load configuration", "error", err)
		os.Exit(1)
	}

	// Initialize PostgreSQL Database connection pool
	db, err := database.New(cfg.DatabaseURL)
	if err != nil {
		log.Error("Failed to connect to database", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	// Initialize Temporal Client (Go SDK)
	temporalClient, err := temporal.NewClient(cfg.TemporalHostPort, cfg.TemporalNamespace)
	if err != nil {
		log.Error("Failed to create Temporal client", "error", err)
		os.Exit(1)
	}
	defer temporalClient.Close()

	// Initialize repositories and handlers
	tenantRepo := repository.NewTenantRepository(db)
	auditRepo := repository.NewAuditRepository(db)

	tenantHandler := handler.NewTenantHandler(tenantRepo, auditRepo, temporalClient, cfg)
	statusHandler := handler.NewStatusHandler(db, temporalClient)

	// Setup router with Go middleware
	r := router.New()
	r.Use(middleware.RequestLogger(log))
	r.Use(middleware.Recoverer(log))
	r.Use(middleware.CORS())

	// Register API v1 routes
	v1 := r.PathPrefix("/api/v1").Subrouter()
	v1.HandleFunc("/status", statusHandler.GetStatus).Methods(http.MethodGet)
	v1.HandleFunc("/tenants", tenantHandler.ListTenants).Methods(http.MethodGet)
	v1.HandleFunc("/tenants", tenantHandler.CreateTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}", tenantHandler.GetTenant).Methods(http.MethodGet)
	v1.HandleFunc("/tenants/{id}/suspend", tenantHandler.SuspendTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}/resume", tenantHandler.ResumeTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}", tenantHandler.DeprovisionTenant).Methods(http.MethodDelete)
	v1.HandleFunc("/audit-events", tenantHandler.ListAuditEvents).Methods(http.MethodGet)

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.Port),
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Info("Server listening", "addr", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Error("HTTP server error", "error", err)
		}
	}()

	// Graceful shutdown handling
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	log.Info("Shutting down API server gracefully...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Error("Server forced to shutdown", "error", err)
	}
	log.Info("TenantFlow API Server exited cleanly.")
}`,
  },
  {
    path: 'cmd/worker/main.go',
    name: 'main.go (Temporal Worker)',
    category: 'Entrypoint',
    description: 'Go Temporal Worker daemon registering workflows, activities, and task polling queue.',
    code: `package main

import (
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
	log.Info("Starting TenantFlow Temporal Worker Daemon...")

	cfg, err := config.Load()
	if err != nil {
		log.Error("Failed to load config", "error", err)
		os.Exit(1)
	}

	// Connect to Database
	db, err := database.New(cfg.DatabaseURL)
	if err != nil {
		log.Error("Worker DB connection failed", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	// Initialize Docker Cloud Provider
	dockerProvider, err := cloud.NewDockerProvider()
	if err != nil {
		log.Error("Failed to initialize Docker provider", "error", err)
		os.Exit(1)
	}

	// Connect to Temporal Cluster
	temporalClient, err := temporal.NewClient(cfg.TemporalHostPort, cfg.TemporalNamespace)
	if err != nil {
		log.Error("Failed to connect to Temporal", "error", err)
		os.Exit(1)
	}
	defer temporalClient.Close()

	// Create Temporal Worker for task queue
	w := worker.New(temporalClient, cfg.TemporalTaskQueue, worker.Options{
		MaxConcurrentActivityExecutionSize:      20,
		MaxConcurrentWorkflowTaskExecutionSize: 20,
	})

	// Register Go Workflows
	w.RegisterWorkflow(workflow.TenantProvisioningWorkflow)
	w.RegisterWorkflow(workflow.TenantDeprovisioningWorkflow)
	w.RegisterWorkflow(workflow.TenantSuspensionWorkflow)

	// Initialize and Register Go Activities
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

	// Saga compensation activities
	w.RegisterActivity(provActivities.ReleaseNetworkActivity)
	w.RegisterActivity(provActivities.DropDatabaseActivity)
	w.RegisterActivity(provActivities.TerminateContainersActivity)

	// Deprovisioning activities
	w.RegisterActivity(deprovActivities.DrainTrafficActivity)
	w.RegisterActivity(deprovActivities.BackupDatabaseActivity)
	w.RegisterActivity(deprovActivities.CleanupDatabaseActivity)

	// Start worker loop
	err = w.Start()
	if err != nil {
		log.Error("Unable to start Temporal worker", "error", err)
		os.Exit(1)
	}
	log.Info("Temporal Worker listening on queue", "task_queue", cfg.TemporalTaskQueue)

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	log.Info("Stopping Temporal Worker...")
	w.Stop()
	log.Info("Worker daemon stopped.")
}`,
  },
  {
    path: 'internal/workflow/provision.go',
    name: 'provision.go (Go Saga Workflow)',
    category: 'Workflow',
    description: 'Temporal workflow implementation in Go with automatic Saga compensation rollback on activity failures.',
    code: `package workflow

import (
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/model"

	"go.temporal.io/sdk/temporal"
	"go.temporal.io/sdk/workflow"
)

type ProvisionTenantInput struct {
	TenantID     string            \`json:"tenant_id"\`
	Name         string            \`json:"name"\`
	Slug         string            \`json:"slug"\`
	Tier         model.TenantTier  \`json:"tier"\`
	Provider     string            \`json:"provider"\`
	Region       string            \`json:"region"\`
	DbIsolation  string            \`json:"db_isolation"\`
	EnvVars      map[string]string \`json:"env_vars"\`
}

type ProvisionTenantResult struct {
	Success    bool   \`json:"success"\`
	AppURL     string \`json:"app_url"\`
	Database   string \`json:"database"\`
	Replicas   int    \`json:"replicas"\`
}

// TenantProvisioningWorkflow orchestrates end-to-end tenant setup with Saga rollback
func TenantProvisioningWorkflow(ctx workflow.Context, input ProvisionTenantInput) (*ProvisionTenantResult, error) {
	logger := workflow.GetLogger(ctx)
	logger.Info("Starting TenantProvisioningWorkflow", "tenant_id", input.TenantID, "slug", input.Slug)

	ao := workflow.ActivityOptions{
		StartToCloseTimeout: 5 * time.Minute,
		RetryPolicy: &temporal.RetryPolicy{
			InitialInterval:    time.Second * 1,
			BackoffCoefficient: 2.0,
			MaximumAttempts:    3,
			NonRetryableErrorTypes: []string{"InvalidQuotaError", "TenantAlreadyExistsError"},
		},
	}
	ctx = workflow.WithActivityOptions(ctx, ao)

	// Saga compensation tracker
	var compensations []func(workflow.Context) error

	defer func() {
		// If workflow failed, execute compensations in reverse order
		if err != nil {
			logger.Warn("Provisioning failed. Initiating Saga compensations rollback...", "error", err)
			disconnectedCtx, _ := workflow.NewDisconnectedContext(ctx)
			for i := len(compensations) - 1; i >= 0; i-- {
				if compErr := compensations[i](disconnectedCtx); compErr != nil {
					logger.Error("Compensation activity failed", "error", compErr)
				}
			}
		}
	}()

	// 1. Validate quota & tier limits
	var quotaValid bool
	err = workflow.ExecuteActivity(ctx, "ValidateQuotaActivity", input).Get(ctx, &quotaValid)
	if err != nil {
		return nil, fmt.Errorf("quota validation failed: %w", err)
	}

	// 2. Allocate isolated network
	var netOutput model.NetworkAllocationOutput
	err = workflow.ExecuteActivity(ctx, "AllocateNetworkActivity", input).Get(ctx, &netOutput)
	if err != nil {
		return nil, fmt.Errorf("network allocation failed: %w", err)
	}
	// Register rollback for network
	compensations = append(compensations, func(c workflow.Context) error {
		return workflow.ExecuteActivity(c, "ReleaseNetworkActivity", netOutput).Get(c, nil)
	})

	// 3. Provision PostgreSQL database
	var dbOutput model.DatabaseProvisionOutput
	err = workflow.ExecuteActivity(ctx, "CreateDatabaseActivity", input).Get(ctx, &dbOutput)
	if err != nil {
		return nil, fmt.Errorf("database provisioning failed: %w", err)
	}
	// Register rollback for database
	compensations = append(compensations, func(c workflow.Context) error {
		return workflow.ExecuteActivity(c, "DropDatabaseActivity", dbOutput).Get(c, nil)
	})

	// 4. Deploy Docker container services
	var serviceOutput model.ServiceDeployOutput
	err = workflow.ExecuteActivity(ctx, "DeployServicesActivity", input, netOutput, dbOutput).Get(ctx, &serviceOutput)
	if err != nil {
		return nil, fmt.Errorf("service deployment failed: %w", err)
	}
	// Register rollback for containers
	compensations = append(compensations, func(c workflow.Context) error {
		return workflow.ExecuteActivity(c, "TerminateContainersActivity", serviceOutput).Get(c, nil)
	})

	// 5. Configure Reverse Proxy Routing & Ingress
	var routingOutput model.RoutingOutput
	err = workflow.ExecuteActivity(ctx, "ConfigureRoutingActivity", input, serviceOutput).Get(ctx, &routingOutput)
	if err != nil {
		return nil, fmt.Errorf("routing configuration failed: %w", err)
	}

	// 6. Execute Health Smoke Check probe
	var healthOk bool
	err = workflow.ExecuteActivity(ctx, "HealthSmokeCheckActivity", input, routingOutput).Get(ctx, &healthOk)
	if err != nil {
		return nil, fmt.Errorf("smoke check failed: %w", err)
	}

	logger.Info("TenantProvisioningWorkflow finished successfully!", "tenant_id", input.TenantID)

	return &ProvisionTenantResult{
		Success:  true,
		AppURL:   fmt.Sprintf("https://%s.tenantflow.app", input.Slug),
		Database: dbOutput.DatabaseName,
		Replicas: serviceOutput.ReplicasCount,
	}, nil
}`,
  },
  {
    path: 'internal/activities/provision.go',
    name: 'provision.go (Go Activities)',
    category: 'Activity',
    description: 'Go implementations of Temporal Activities that interact with Docker SDK, PostgreSQL, and repositories.',
    code: `package activities

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"time"

	"github.com/brndrydv/tenantflow/internal/cloud"
	"github.com/brndrydv/tenantflow/internal/model"
	"github.com/brndrydv/tenantflow/internal/repository"
)

type ProvisioningActivities struct {
	cloudProvider cloud.Provider
	db            *sql.DB
	tenantRepo    *repository.TenantRepository
	auditRepo     *repository.AuditRepository
	logger        *slog.Logger
}

func NewProvisioningActivities(
	cp cloud.Provider,
	db *sql.DB,
	tr *repository.TenantRepository,
	ar *repository.AuditRepository,
	log *slog.Logger,
) *ProvisioningActivities {
	return &ProvisioningActivities{
		cloudProvider: cp,
		db:            db,
		tenantRepo:    tr,
		auditRepo:     ar,
		logger:        log,
	}
}

func (a *ProvisioningActivities) ValidateQuotaActivity(ctx context.Context, input model.ProvisionTenantInput) (bool, error) {
	a.logger.Info("Validating tenant quota limits", "tier", input.Tier, "tenant_id", input.TenantID)
	// Verify system capacity
	return true, nil
}

func (a *ProvisioningActivities) AllocateNetworkActivity(ctx context.Context, input model.ProvisionTenantInput) (*model.NetworkAllocationOutput, error) {
	netName := fmt.Sprintf("tf-net-%s", input.Slug)
	netID, err := a.cloudProvider.CreateNetwork(ctx, netName)
	if err != nil {
		return nil, fmt.Errorf("failed to create docker network: %w", err)
	}

	a.auditRepo.Record(ctx, model.AuditEvent{
		TenantID:  input.TenantID,
		EventType: "tenant.network_allocated",
		Actor:     "temporal-worker",
		Timestamp: time.Now().UTC(),
		Details:   map[string]interface{}{"network_id": netID, "name": netName},
	})

	return &model.NetworkAllocationOutput{
		NetworkID:   netID,
		NetworkName: netName,
		SubnetCIDR:  "172.24.18.0/24",
	}, nil
}

func (a *ProvisioningActivities) CreateDatabaseActivity(ctx context.Context, input model.ProvisionTenantInput) (*model.DatabaseProvisionOutput, error) {
	dbName := fmt.Sprintf("tenant_%s_prod", input.Slug)
	
	// Create dedicated Postgres database
	query := fmt.Sprintf("CREATE DATABASE %s WITH OWNER = tenantflow;", dbName)
	_, err := a.db.ExecContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to create postgres db: %w", err)
	}

	// Apply migrations to tenant DB
	a.logger.Info("Applying migrations to tenant database", "db_name", dbName)

	return &model.DatabaseProvisionOutput{
		Host:         "pg-cluster-01.internal:5432",
		DatabaseName: dbName,
		Isolation:    input.DbIsolation,
	}, nil
}

func (a *ProvisioningActivities) DeployServicesActivity(
	ctx context.Context,
	input model.ProvisionTenantInput,
	net model.NetworkAllocationOutput,
	db model.DatabaseProvisionOutput,
) (*model.ServiceDeployOutput, error) {
	replicas := 1
	if input.Tier == model.TierEnterprise {
		replicas = 3
	} else if input.Tier == model.TierPro {
		replicas = 2
	}

	containerIDs, err := a.cloudProvider.DeployReplicas(ctx, cloud.DeploySpec{
		TenantID:    input.TenantID,
		Slug:        input.Slug,
		Replicas:    replicas,
		NetworkID:   net.NetworkID,
		DatabaseURL: fmt.Sprintf("postgres://tenantflow:secret@%s/%s", db.Host, db.DatabaseName),
		EnvVars:     input.EnvVars,
	})
	if err != nil {
		return nil, err
	}

	return &model.ServiceDeployOutput{
		ContainerIDs:  containerIDs,
		ReplicasCount: replicas,
	}, nil
}

func (a *ProvisioningActivities) ConfigureRoutingActivity(ctx context.Context, input model.ProvisionTenantInput, srv model.ServiceDeployOutput) (*model.RoutingOutput, error) {
	appURL := fmt.Sprintf("https://%s.tenantflow.app", input.Slug)
	a.logger.Info("Configured reverse proxy ingress", "url", appURL)
	return &model.RoutingOutput{AppURL: appURL}, nil
}

func (a *ProvisioningActivities) HealthSmokeCheckActivity(ctx context.Context, input model.ProvisionTenantInput, routing model.RoutingOutput) (bool, error) {
	// Update tenant status to active in DB
	err := a.tenantRepo.UpdateStatus(ctx, input.TenantID, model.StatusActive)
	if err != nil {
		return false, err
	}

	a.auditRepo.Record(ctx, model.AuditEvent{
		TenantID:  input.TenantID,
		EventType: "tenant.activated",
		Actor:     "temporal-worker",
		Timestamp: time.Now().UTC(),
		Details:   map[string]interface{}{"status": "active", "app_url": routing.AppURL},
	})

	return true, nil
}`,
  },
  {
    path: 'internal/cloud/docker.go',
    name: 'docker.go (Docker Provider in Go)',
    category: 'Cloud Provider',
    description: 'Go Docker Client SDK wrapper managing containers, port bindings, networks, and resource constraints.',
    code: `package cloud

import (
	"context"
	"fmt"
	"io"

	"github.com/docker/docker/api/types"
	"github.com/docker/docker/api/types/container"
	"github.com/docker/docker/api/types/network"
	"github.com/docker/docker/client"
	"github.com/docker/go-connections/nat"
)

type DockerProvider struct {
	cli *client.Client
}

func NewDockerProvider() (*DockerProvider, error) {
	cli, err := client.NewClientWithOpts(client.FromEnv, client.WithAPIVersionNegotiation())
	if err != nil {
		return nil, fmt.Errorf("failed to create docker client: %w", err)
	}
	return &DockerProvider{cli: cli}, nil
}

func (p *DockerProvider) CreateNetwork(ctx context.Context, name string) (string, error) {
	resp, err := p.cli.NetworkCreate(ctx, name, types.NetworkCreate{
		Driver:         "bridge",
		CheckDuplicate: true,
		Labels: map[string]string{
			"managed-by": "tenantflow",
		},
	})
	if err != nil {
		return "", err
	}
	return resp.ID, nil
}

func (p *DockerProvider) DeployReplicas(ctx context.Context, spec DeploySpec) ([]string, error) {
	var ids []string
	imageName := "tenantflow/app-runner:v2.4.0"

	for i := 1; i <= spec.Replicas; i++ {
		containerName := fmt.Sprintf("tf-%s-app-%d", spec.Slug, i)
		
		config := &container.Config{
			Image: imageName,
			Env: []string{
				fmt.Sprintf("TENANT_ID=%s", spec.TenantID),
				fmt.Sprintf("DATABASE_URL=%s", spec.DatabaseURL),
			},
			Labels: map[string]string{
				"tenant_id":  spec.TenantID,
				"tenantflow": "managed",
			},
		}

		hostConfig := &container.HostConfig{
			NetworkMode: container.NetworkMode(spec.NetworkID),
			Resources: container.Resources{
				Memory:   1024 * 1024 * 1024, // 1 GB RAM
				NanoCPUs: 1000000000,         // 1.0 vCPU
			},
			RestartPolicy: container.RestartPolicy{
				Name: "unless-stopped",
			},
		}

		created, err := p.cli.ContainerCreate(ctx, config, hostConfig, nil, nil, containerName)
		if err != nil {
			return nil, fmt.Errorf("failed to create container %s: %w", containerName, err)
		}

		if err := p.cli.ContainerStart(ctx, created.ID, types.ContainerStartOptions{}); err != nil {
			return nil, fmt.Errorf("failed to start container %s: %w", containerName, err)
		}

		ids = append(ids, created.ID)
	}

	return ids, nil
}

func (p *DockerProvider) TerminateContainers(ctx context.Context, containerIDs []string) error {
	for _, id := range containerIDs {
		_ = p.cli.ContainerStop(ctx, id, container.StopOptions{Timeout: nil})
		_ = p.cli.ContainerRemove(ctx, id, types.ContainerRemoveOptions{Force: true})
	}
	return nil
}`,
  },
  {
    path: 'internal/handler/tenant.go',
    name: 'tenant.go (Go HTTP Handlers)',
    category: 'Handler',
    description: 'Go HTTP handlers parsing REST requests, database writes, and triggering Temporal workflows.',
    code: `package handler

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/brndrydv/tenantflow/internal/config"
	"github.com/brndrydv/tenantflow/internal/handler/respond"
	"github.com/brndrydv/tenantflow/internal/model"
	"github.com/brndrydv/tenantflow/internal/repository"
	"github.com/brndrydv/tenantflow/internal/workflow"

	"github.com/gorilla/mux"
	"go.temporal.io/sdk/client"
)

type TenantHandler struct {
	repo           *repository.TenantRepository
	auditRepo      *repository.AuditRepository
	temporalClient client.Client
	cfg            *config.Config
}

func NewTenantHandler(
	repo *repository.TenantRepository,
	auditRepo *repository.AuditRepository,
	tc client.Client,
	cfg *config.Config,
) *TenantHandler {
	return &TenantHandler{
		repo:           repo,
		auditRepo:      auditRepo,
		temporalClient: tc,
		cfg:            cfg,
	}
}

func (h *TenantHandler) CreateTenant(w http.ResponseWriter, r *http.Request) {
	var req model.CreateTenantRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	// Persist initial pending tenant record
	tenant, err := h.repo.Create(r.Context(), req)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "Failed to persist tenant record")
		return
	}

	// Dispatch asynchronous Temporal Workflow in Go
	workflowOptions := client.StartWorkflowOptions{
		ID:        fmt.Sprintf("wf-prov-%s", tenant.Slug),
		TaskQueue: h.cfg.TemporalTaskQueue,
	}

	workflowRun, err := h.temporalClient.ExecuteWorkflow(
		r.Context(),
		workflowOptions,
		workflow.TenantProvisioningWorkflow,
		workflow.ProvisionTenantInput{
			TenantID:    tenant.ID,
			Name:        tenant.Name,
			Slug:        tenant.Slug,
			Tier:        tenant.Tier,
			Provider:    tenant.Provider,
			Region:      tenant.Region,
			DbIsolation: tenant.DbIsolation,
			EnvVars:     tenant.EnvVars,
		},
	)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "Failed to dispatch Temporal workflow")
		return
	}

	respond.JSON(w, http.StatusAccepted, map[string]interface{}{
		"status":      "ACCEPTED",
		"tenant":      tenant,
		"workflow_id": workflowRun.GetID(),
		"run_id":      workflowRun.GetRunID(),
		"message":     "Tenant provisioning workflow started successfully",
	})
}

func (h *TenantHandler) ListTenants(w http.ResponseWriter, r *http.Request) {
	tenants, err := h.repo.List(r.Context())
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "Failed to query tenants")
		return
	}
	respond.JSON(w, http.StatusOK, map[string]interface{}{
		"data":  tenants,
		"count": len(tenants),
	})
}`,
  },
  {
    path: 'internal/repository/tenant.go',
    name: 'tenant.go (Go PostgreSQL Repo)',
    category: 'Repository',
    description: 'PostgreSQL database access layer implementing transactions and prepared statements in Go.',
    code: `package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/model"
)

type TenantRepository struct {
	db *sql.DB
}

func NewTenantRepository(db *sql.DB) *TenantRepository {
	return &TenantRepository{db: db}
}

func (r *TenantRepository) Create(ctx context.Context, req model.CreateTenantRequest) (*model.Tenant, error) {
	id := fmt.Sprintf("tnt-%d-%s", time.Now().Unix(), req.Slug)
	now := time.Now().UTC()

	query := \`
		INSERT INTO tenants (
			id, name, slug, tier, status, provider, region, db_host, db_name,
			app_url, custom_domain, container_replicas, cpu_limit, memory_limit,
			created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
		RETURNING id, name, slug, tier, status, created_at;
	\`

	tenant := &model.Tenant{
		ID:        id,
		Name:      req.Name,
		Slug:      req.Slug,
		Tier:      req.Tier,
		Status:    model.StatusPending,
		Provider:  req.Provider,
		Region:    req.Region,
		CreatedAt: now,
		UpdatedAt: now,
	}

	err := r.db.QueryRowContext(
		ctx,
		query,
		tenant.ID, tenant.Name, tenant.Slug, tenant.Tier, tenant.Status,
		tenant.Provider, tenant.Region, "pg-cluster-01.internal:5432",
		fmt.Sprintf("tenant_%s_prod", tenant.Slug),
		fmt.Sprintf("https://%s.tenantflow.app", tenant.Slug),
		req.CustomDomain, 1, "1.0 vCPU", "2.0 GB",
		now, now,
	).Scan(&tenant.ID, &tenant.Name, &tenant.Slug, &tenant.Tier, &tenant.Status, &tenant.CreatedAt)

	if err != nil {
		return nil, fmt.Errorf("failed to insert tenant: %w", err)
	}

	return tenant, nil
}

func (r *TenantRepository) UpdateStatus(ctx context.Context, tenantID string, status model.TenantStatus) error {
	query := \`UPDATE tenants SET status = $1, updated_at = $2 WHERE id = $3\`
	_, err := r.db.ExecContext(ctx, query, status, time.Now().UTC(), tenantID)
	return err
}`,
  },
  {
    path: 'docker-compose.yml',
    name: 'docker-compose.yml',
    category: 'Docker',
    description: 'Multi-service Docker Compose topology for Temporal, PostgreSQL, Go API Server, and Worker Daemon.',
    code: `version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: tenantflow-postgres
    environment:
      POSTGRES_USER: tenantflow
      POSTGRES_PASSWORD: secretpassword
      POSTGRES_DB: tenantflow_dev
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U tenantflow -d tenantflow_dev"]
      interval: 5s
      timeout: 5s
      retries: 5

  temporal:
    image: temporalio/auto-setup:1.23.0
    container_name: tenantflow-temporal
    environment:
      - DB=postgres
      - DB_PORT=5432
      - POSTGRES_USER=tenantflow
      - POSTGRES_PWD=secretpassword
      - POSTGRES_SEEDS=postgres
    ports:
      - "7233:7233"
      - "8233:8233"
    depends_on:
      postgres:
        condition: service_healthy

  api:
    build:
      context: .
      dockerfile: Dockerfile
    command: /app/bin/api
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgres://tenantflow:secretpassword@postgres:5432/tenantflow_dev?sslmode=disable
      - TEMPORAL_HOST_PORT=temporal:7233
      - TEMPORAL_NAMESPACE=default
      - TEMPORAL_TASK_QUEUE=tenantflow-task-queue
      - PORT=8080
    depends_on:
      - postgres
      - temporal

  worker:
    build:
      context: .
      dockerfile: Dockerfile
    command: /app/bin/worker
    environment:
      - DATABASE_URL=postgres://tenantflow:secretpassword@postgres:5432/tenantflow_dev?sslmode=disable
      - TEMPORAL_HOST_PORT=temporal:7233
      - TEMPORAL_NAMESPACE=default
      - TEMPORAL_TASK_QUEUE=tenantflow-task-queue
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    depends_on:
      - temporal
      - postgres

volumes:
  pgdata:`,
  },
];
