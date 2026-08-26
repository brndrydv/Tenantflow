package workflow

import (
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/activities"
	"github.com/brndrydv/tenantflow/internal/model"

	"go.temporal.io/sdk/temporal"
	"go.temporal.io/sdk/workflow"
)

func TenantProvisioningWorkflow(ctx workflow.Context, tenant *model.Tenant) error {
	logger := workflow.GetLogger(ctx)
	logger.Info("Starting Tenant Provisioning Saga Workflow", "tenant_id", tenant.ID, "slug", tenant.Slug)

	// Saga compensation tracker
	saga := NewSaga()

	activityOptions := workflow.ActivityOptions{
		StartToCloseTimeout: 2 * time.Minute,
		RetryPolicy: &temporal.RetryPolicy{
			InitialInterval:    1 * time.Second,
			BackoffCoefficient: 2.0,
			MaximumInterval:    30 * time.Second,
			MaximumAttempts:    3,
		},
	}
	ctx = workflow.WithActivityOptions(ctx, activityOptions)

	var acts *activities.ProvisioningActivities

	// Step 1: Validate Quota
	err := workflow.ExecuteActivity(ctx, acts.ValidateQuotaActivity, tenant).Get(ctx, nil)
	if err != nil {
		logger.Error("Step 1 failed: ValidateQuotaActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("quota validation failed: %w", err)
	}

	// Step 2: Allocate Network
	var netAlloc model.NetworkAllocationOutput
	err = workflow.ExecuteActivity(ctx, acts.AllocateNetworkActivity, tenant).Get(ctx, &netAlloc)
	if err != nil {
		logger.Error("Step 2 failed: AllocateNetworkActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("network allocation failed: %w", err)
	}
	// Register Compensation for Step 2
	saga.AddCompensation(func(compCtx workflow.Context) error {
		logger.Warn("Executing compensation: ReleaseNetworkActivity", "network_id", netAlloc.NetworkID)
		return workflow.ExecuteActivity(compCtx, acts.ReleaseNetworkActivity, netAlloc.NetworkID).Get(compCtx, nil)
	})

	// Step 3: Create Database
	var dbAlloc model.DatabaseProvisionOutput
	err = workflow.ExecuteActivity(ctx, acts.CreateDatabaseActivity, tenant).Get(ctx, &dbAlloc)
	if err != nil {
		logger.Error("Step 3 failed: CreateDatabaseActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("database provisioning failed: %w", err)
	}
	// Register Compensation for Step 3
	saga.AddCompensation(func(compCtx workflow.Context) error {
		logger.Warn("Executing compensation: DropDatabaseActivity", "database", dbAlloc.DatabaseName)
		return workflow.ExecuteActivity(compCtx, acts.DropDatabaseActivity, dbAlloc.DatabaseName).Get(compCtx, nil)
	})

	// Step 4: Deploy Container Services
	var svcAlloc model.ServiceDeployOutput
	err = workflow.ExecuteActivity(ctx, acts.DeployServicesActivity, tenant, &netAlloc).Get(ctx, &svcAlloc)
	if err != nil {
		logger.Error("Step 4 failed: DeployServicesActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("service deployment failed: %w", err)
	}
	// Register Compensation for Step 4
	saga.AddCompensation(func(compCtx workflow.Context) error {
		logger.Warn("Executing compensation: TerminateContainersActivity", "containers", svcAlloc.ContainerIDs)
		return workflow.ExecuteActivity(compCtx, acts.TerminateContainersActivity, svcAlloc.ContainerIDs).Get(compCtx, nil)
	})

	// Step 5: Configure Routing
	var routeAlloc model.RoutingOutput
	err = workflow.ExecuteActivity(ctx, acts.ConfigureRoutingActivity, tenant).Get(ctx, &routeAlloc)
	if err != nil {
		logger.Error("Step 5 failed: ConfigureRoutingActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("routing configuration failed: %w", err)
	}

	// Step 6: Health Check
	err = workflow.ExecuteActivity(ctx, acts.HealthSmokeCheckActivity, routeAlloc.AppURL).Get(ctx, nil)
	if err != nil {
		logger.Error("Step 6 failed: HealthSmokeCheckActivity", "error", err)
		saga.Compensate(ctx)
		return fmt.Errorf("health check smoke test failed: %w", err)
	}

	logger.Info("Tenant Provisioning Workflow completed successfully", "tenant_id", tenant.ID, "url", routeAlloc.AppURL)
	return nil
}
