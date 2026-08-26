package activities

import (
	"context"
	"log/slog"
	"time"

	"github.com/brndrydv/tenantflow/internal/cloud"
	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/model"
	"github.com/brndrydv/tenantflow/internal/repository"
)

type DeprovisioningActivities struct {
	provider   cloud.Provider
	db         *database.DB
	tenantRepo *repository.TenantRepository
	auditRepo  *repository.AuditRepository
	logger     *slog.Logger
}

func NewDeprovisioningActivities(
	provider cloud.Provider,
	db *database.DB,
	tenantRepo *repository.TenantRepository,
	auditRepo *repository.AuditRepository,
	logger *slog.Logger,
) *DeprovisioningActivities {
	return &DeprovisioningActivities{
		provider:   provider,
		db:         db,
		tenantRepo: tenantRepo,
		auditRepo:  auditRepo,
		logger:     logger,
	}
}

func (a *DeprovisioningActivities) DrainTrafficActivity(ctx context.Context, tenant *model.Tenant) error {
	a.logger.Info("Executing DrainTrafficActivity", "tenant_id", tenant.ID)
	time.Sleep(100 * time.Millisecond)
	return nil
}

func (a *DeprovisioningActivities) BackupDatabaseActivity(ctx context.Context, tenant *model.Tenant) (string, error) {
	a.logger.Info("Executing BackupDatabaseActivity", "tenant_id", tenant.ID)
	snapshotID := "snap-final-" + tenant.Slug
	return snapshotID, nil
}

func (a *DeprovisioningActivities) CleanupDatabaseActivity(ctx context.Context, tenant *model.Tenant) error {
	a.logger.Info("Executing CleanupDatabaseActivity", "tenant_id", tenant.ID)
	return a.tenantRepo.UpdateStatus(ctx, tenant.ID, model.StatusDeprovisioned)
}
