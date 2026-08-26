package repository

import (
	"context"
	"encoding/json"
	"time"

	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/model"
)

type AuditRepository struct {
	db *database.DB
}

func NewAuditRepository(db *database.DB) *AuditRepository {
	return &AuditRepository{db: db}
}

func (r *AuditRepository) RecordEvent(ctx context.Context, event *model.AuditEvent) error {
	query := `
		INSERT INTO audit_events (id, tenant_id, tenant_name, event_type, actor, severity, details, timestamp)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`
	detailsJSON, err := json.Marshal(event.Details)
	if err != nil {
		detailsJSON = []byte("{}")
	}

	if event.Timestamp.IsZero() {
		event.Timestamp = time.Now().UTC()
	}

	_, err = r.db.ExecContext(ctx, query,
		event.ID, event.TenantID, event.TenantName, event.EventType,
		event.Actor, event.Severity, string(detailsJSON), event.Timestamp,
	)
	return err
}

func (r *AuditRepository) ListEvents(ctx context.Context, limit int) ([]model.AuditEvent, error) {
	if limit <= 0 {
		limit = 50
	}
	query := `
		SELECT id, tenant_id, tenant_name, event_type, actor, severity, details, timestamp
		FROM audit_events ORDER BY timestamp DESC LIMIT $1
	`
	rows, err := r.db.QueryContext(ctx, query, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []model.AuditEvent
	for rows.Next() {
		var ev model.AuditEvent
		var rawDetails string
		if err := rows.Scan(
			&ev.ID, &ev.TenantID, &ev.TenantName, &ev.EventType,
			&ev.Actor, &ev.Severity, &rawDetails, &ev.Timestamp,
		); err != nil {
			return nil, err
		}
		_ = json.Unmarshal([]byte(rawDetails), &ev.Details)
		events = append(events, ev)
	}
	return events, nil
}
