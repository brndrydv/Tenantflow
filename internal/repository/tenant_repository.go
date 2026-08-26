package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/model"
)

type TenantRepository struct {
	db *database.DB
}

func NewTenantRepository(db *database.DB) *TenantRepository {
	return &TenantRepository{db: db}
}

func (r *TenantRepository) Create(ctx context.Context, tenant *model.Tenant) error {
	query := `
		INSERT INTO tenants (
			id, name, slug, tier, status, provider, region, db_host, db_name, 
			db_isolation, app_url, custom_domain, container_replicas, cpu_limit, 
			memory_limit, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
	`
	now := time.Now().UTC()
	tenant.CreatedAt = now
	tenant.UpdatedAt = now

	_, err := r.db.ExecContext(ctx, query,
		tenant.ID, tenant.Name, tenant.Slug, tenant.Tier, tenant.Status,
		tenant.Provider, tenant.Region, tenant.DbHost, tenant.DbName,
		tenant.DbIsolation, tenant.AppURL, tenant.CustomDomain,
		tenant.ContainerReplicas, tenant.CPULimit, tenant.MemoryLimit,
		tenant.CreatedAt, tenant.UpdatedAt,
	)
	if err != nil {
		return fmt.Errorf("failed to insert tenant: %w", err)
	}
	return nil
}

func (r *TenantRepository) GetByID(ctx context.Context, id string) (*model.Tenant, error) {
	query := `
		SELECT id, name, slug, tier, status, provider, region, db_host, db_name, 
		       db_isolation, app_url, COALESCE(custom_domain, ''), container_replicas, 
		       cpu_limit, memory_limit, created_at, updated_at
		FROM tenants WHERE id = $1
	`
	t := &model.Tenant{}
	err := r.db.QueryRowContext(ctx, query, id).Scan(
		&t.ID, &t.Name, &t.Slug, &t.Tier, &t.Status,
		&t.Provider, &t.Region, &t.DbHost, &t.DbName,
		&t.DbIsolation, &t.AppURL, &t.CustomDomain,
		&t.ContainerReplicas, &t.CPULimit, &t.MemoryLimit,
		&t.CreatedAt, &t.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("failed to query tenant: %w", err)
	}
	return t, nil
}

func (r *TenantRepository) UpdateStatus(ctx context.Context, id string, status model.TenantStatus) error {
	query := `UPDATE tenants SET status = $1, updated_at = $2 WHERE id = $3`
	_, err := r.db.ExecContext(ctx, query, status, time.Now().UTC(), id)
	return err
}

func (r *TenantRepository) ListAll(ctx context.Context) ([]model.Tenant, error) {
	query := `
		SELECT id, name, slug, tier, status, provider, region, db_host, db_name, 
		       db_isolation, app_url, COALESCE(custom_domain, ''), container_replicas, 
		       cpu_limit, memory_limit, created_at, updated_at
		FROM tenants ORDER BY created_at DESC
	`
	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tenants []model.Tenant
	for rows.Next() {
		var t model.Tenant
		if err := rows.Scan(
			&t.ID, &t.Name, &t.Slug, &t.Tier, &t.Status,
			&t.Provider, &t.Region, &t.DbHost, &t.DbName,
			&t.DbIsolation, &t.AppURL, &t.CustomDomain,
			&t.ContainerReplicas, &t.CPULimit, &t.MemoryLimit,
			&t.CreatedAt, &t.UpdatedAt,
		); err != nil {
			return nil, err
		}
		tenants = append(tenants, t)
	}
	return tenants, nil
}
