package activities

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/brndrydv/tenantflow/internal/cloud"
	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/model"
	"github.com/brndrydv/tenantflow/internal/repository"
)

type ProvisioningActivities struct {
	provider   cloud.Provider
	db         *database.DB
	tenantRepo *repository.TenantRepository
	auditRepo  *repository.AuditRepository
	logger     *slog.Logger
}

func NewProvisioningActivities(
	provider cloud.Provider,
	db *database.DB,
	tenantRepo *repository.TenantRepository,
	auditRepo *repository.AuditRepository,
	logger *slog.Logger,
) *ProvisioningActivities {
	return &ProvisioningActivities{
		provider:   provider,
		db:         db,
		tenantRepo: tenantRepo,
		auditRepo:  auditRepo,
		logger:     logger,
	}
}

func (a *ProvisioningActivities) ValidateQuotaActivity(ctx context.Context, tenant *model.Tenant) error {
	a.logger.Info("Executing ValidateQuotaActivity", "tenant_id", tenant.ID, "tier", tenant.Tier)
	time.Sleep(50 * time.Millisecond)
	return nil
}

func (a *ProvisioningActivities) AllocateNetworkActivity(ctx context.Context, tenant *model.Tenant) (*model.NetworkAllocationOutput, error) {
	a.logger.Info("Executing AllocateNetworkActivity", "tenant_id", tenant.ID)
	return a.provider.AllocateNetwork(ctx, tenant)
}

func (a *ProvisioningActivities) CreateDatabaseActivity(ctx context.Context, tenant *model.Tenant) (*model.DatabaseProvisionOutput, error) {
	a.logger.Info("Executing CreateDatabaseActivity", "tenant_id", tenant.ID)
	return a.provider.CreateDatabase(ctx, tenant)
}

func (a *ProvisioningActivities) DeployServicesActivity(ctx context.Context, tenant *model.Tenant, netAlloc *model.NetworkAllocationOutput) (*model.ServiceDeployOutput, error) {
	a.logger.Info("Executing DeployServicesActivity", "tenant_id", tenant.ID)
	return a.provider.DeployServices(ctx, tenant, netAlloc)
}

func (a *ProvisioningActivities) ConfigureRoutingActivity(ctx context.Context, tenant *model.Tenant) (*model.RoutingOutput, error) {
	a.logger.Info("Executing ConfigureRoutingActivity", "tenant_id", tenant.ID)
	return a.provider.ConfigureRouting(ctx, tenant)
}

func (a *ProvisioningActivities) HealthSmokeCheckActivity(ctx context.Context, appURL string) error {
	a.logger.Info("Executing HealthSmokeCheckActivity", "url", appURL)
	return a.provider.HealthCheck(ctx, appURL)
}

// Compensation Activities (Saga Rollback)
func (a *ProvisioningActivities) ReleaseNetworkActivity(ctx context.Context, networkID string) error {
	a.logger.Warn("Executing Compensation: ReleaseNetworkActivity", "network_id", networkID)
	return a.provider.ReleaseNetwork(ctx, networkID)
}

func (a *ProvisioningActivities) DropDatabaseActivity(ctx context.Context, dbName string) error {
	a.logger.Warn("Executing Compensation: DropDatabaseActivity", "database", dbName)
	return a.provider.DropDatabase(ctx, dbName)
}

func (a *ProvisioningActivities) TerminateContainersActivity(ctx context.Context, containerIDs []string) error {
	a.logger.Warn("Executing Compensation: TerminateContainersActivity", "count", len(containerIDs))
	return a.provider.TerminateContainers(ctx, containerIDs)
}
