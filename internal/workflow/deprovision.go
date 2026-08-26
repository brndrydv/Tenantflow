package workflow

import (
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/activities"
	"github.com/brndrydv/tenantflow/internal/model"

	"go.temporal.io/sdk/temporal"
	"go.temporal.io/sdk/workflow"
)

func TenantDeprovisioningWorkflow(ctx workflow.Context, tenant *model.Tenant) error {
	logger := workflow.GetLogger(ctx)
	logger.Info("Starting Tenant Deprovisioning Workflow", "tenant_id", tenant.ID, "slug", tenant.Slug)

	activityOptions := workflow.ActivityOptions{
		StartToCloseTimeout: 3 * time.Minute,
		RetryPolicy: &temporal.RetryPolicy{
			InitialInterval: 1 * time.Second,
			MaximumAttempts: 3,
		},
	}
	ctx = workflow.WithActivityOptions(ctx, activityOptions)

	var acts *activities.DeprovisioningActivities

	// Step 1: Drain Traffic
	err := workflow.ExecuteActivity(ctx, acts.DrainTrafficActivity, tenant).Get(ctx, nil)
	if err != nil {
		return fmt.Errorf("drain traffic failed: %w", err)
	}

	// Step 2: Backup Database
	var snapshotID string
	err = workflow.ExecuteActivity(ctx, acts.BackupDatabaseActivity, tenant).Get(ctx, &snapshotID)
	if err != nil {
		return fmt.Errorf("backup database failed: %w", err)
	}

	// Step 3: Cleanup Database & Resources
	err = workflow.ExecuteActivity(ctx, acts.CleanupDatabaseActivity, tenant).Get(ctx, nil)
	if err != nil {
		return fmt.Errorf("cleanup database failed: %w", err)
	}

	logger.Info("Tenant Deprovisioning completed successfully", "tenant_id", tenant.ID, "snapshot", snapshotID)
	return nil
}
